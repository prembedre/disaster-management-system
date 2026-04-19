-- ╔══════════════════════════════════════════════════════════════╗
-- ║     DISASTER RELIEF COORDINATION SYSTEM                      ║
-- ║     STORED PROCEDURES & FUNCTIONS                            ║
-- ║                                                              ║
-- ║  File    : 05_procedures_functions.sql                       ║
-- ║  Purpose : 8 stored procedures + 5 scalar functions for      ║
-- ║            core business logic. All procedures use            ║
-- ║            transaction control (START TRANSACTION / COMMIT /  ║
-- ║            ROLLBACK) and DECLARE HANDLER FOR SQLEXCEPTION.    ║
-- ║  Depends : 01_schema.sql                                     ║
-- ║                                                              ║
-- ║  Stored Procedures (8):                                      ║
-- ║    1. sp_allocate_resources_by_priority                      ║
-- ║       → CURSOR-based priority allocation with SAVEPOINT      ║
-- ║    2. sp_register_victim                                     ║
-- ║       → Auto-assign best camp with SAVEPOINT                 ║
-- ║    3. sp_transfer_victim                                     ║
-- ║       → 3-phase transfer with per-phase SAVEPOINT            ║
-- ║    4. sp_restock_camp_resource                               ║
-- ║       → INSERT/UPDATE with alert resolution                  ║
-- ║    5. sp_deploy_rescue_team                                  ║
-- ║       → Deploy team with validation                          ║
-- ║    6. sp_assign_volunteer                                    ║
-- ║       → Conflict-checked assignment with SAVEPOINT           ║
-- ║    7. sp_generate_disaster_report                            ║
-- ║       → Read-only multi-result-set report                    ║
-- ║    8. sp_close_disaster                                      ║
-- ║       → 5-phase teardown with per-phase SAVEPOINT            ║
-- ║                                                              ║
-- ║  Functions (5):                                              ║
-- ║    1. fn_get_camp_availability        → Available spots      ║
-- ║    2. fn_get_victim_priority_score    → Numeric score        ║
-- ║    3. fn_get_resource_shortage_percentage → Shortage %       ║
-- ║    4. fn_get_total_donations_for_disaster → Donation sum     ║
-- ║    5. fn_get_camp_utilization_rate    → Utilisation %        ║
-- ║                                                              ║
-- ║  Transaction Handling (Part 10):                             ║
-- ║    • DECLARE EXIT HANDLER FOR SQLEXCEPTION with ROLLBACK     ║
-- ║    • GET DIAGNOSTICS CONDITION 1 for error messages          ║
-- ║    • SAVEPOINT at each critical phase of multi-step procs    ║
-- ╚══════════════════════════════════════════════════════════════╝

USE disaster_relief_db;

DELIMITER $$

-- ============================================================
-- STORED PROCEDURES
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- SP 1: sp_allocate_resources_by_priority
-- Priority-Based Resource Allocation (Core Procedure)
--
-- Distributes a resource to victims in a camp ordered by
-- priority (Critical→High→Medium→Low), then family_size DESC.
-- Share per tier: Critical=2.0×, High=1.5×, Medium=1.0×, Low=0.75×
-- Uses a CURSOR to loop through eligible victims.
-- Transaction-wrapped with ROLLBACK on failure.
-- ────────────────────────────────────────────────────────────
CREATE PROCEDURE sp_allocate_resources_by_priority(
    IN p_camp_id                    INT,
    IN p_resource_id                INT,
    IN p_total_quantity_to_distribute DECIMAL(12,2)
)
BEGIN
    DECLARE v_camp_resource_id  INT;
    DECLARE v_available         DECIMAL(12,2);
    DECLARE v_remaining         DECIMAL(12,2);
    DECLARE v_victim_id         INT;
    DECLARE v_priority          VARCHAR(10);
    DECLARE v_family_size       SMALLINT;
    DECLARE v_share             DECIMAL(12,2);
    DECLARE v_to_give           DECIMAL(12,2);
    DECLARE v_total_served      INT DEFAULT 0;
    DECLARE v_total_distributed DECIMAL(12,2) DEFAULT 0;
    DECLARE v_done              INT DEFAULT 0;
    DECLARE v_error_msg         VARCHAR(500);

    -- Cursor: victims in camp, not yet served today, ordered by priority then family size
    DECLARE cur_victims CURSOR FOR
        SELECT v.victim_id, v.priority_level, v.family_size
          FROM victims v
         WHERE v.camp_id = p_camp_id
           AND v.status IN ('In Camp', 'Rescued')
           AND NOT EXISTS (
                SELECT 1
                  FROM resource_distributions rd
                  JOIN camp_resources cr ON rd.camp_resource_id = cr.camp_resource_id
                 WHERE rd.victim_id = v.victim_id
                   AND cr.resource_id = p_resource_id
                   AND DATE(rd.distribution_date) = CURDATE()
           )
         ORDER BY FIELD(v.priority_level, 'Critical', 'High', 'Medium', 'Low'),
                  v.family_size DESC;

    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

    -- Error handler: rollback on any SQL exception
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_error_msg = MESSAGE_TEXT;
        ROLLBACK;
        SELECT CONCAT('❌ ERROR in sp_allocate_resources_by_priority: ', v_error_msg) AS error;
    END;

    -- Find the camp_resource record
    SELECT camp_resource_id, quantity_available
      INTO v_camp_resource_id, v_available
      FROM camp_resources
     WHERE camp_id = p_camp_id AND resource_id = p_resource_id;

    IF v_camp_resource_id IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Resource not available at this camp.';
    END IF;

    -- Cap distribution to available stock
    SET v_remaining = LEAST(p_total_quantity_to_distribute, v_available);

    IF v_remaining <= 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'No stock available for distribution.';
    END IF;

    -- ── BEGIN TRANSACTION ──
    START TRANSACTION;

    OPEN cur_victims;

    alloc_loop: LOOP
        FETCH cur_victims INTO v_victim_id, v_priority, v_family_size;
        IF v_done THEN LEAVE alloc_loop; END IF;

        -- Calculate share based on priority tier
        SET v_share = CASE v_priority
            WHEN 'Critical' THEN v_family_size * 2.0
            WHEN 'High'     THEN v_family_size * 1.5
            WHEN 'Medium'   THEN v_family_size * 1.0
            WHEN 'Low'      THEN v_family_size * 0.75
            ELSE v_family_size * 1.0
        END;

        -- Determine actual amount to give
        IF v_share <= v_remaining THEN
            SET v_to_give = v_share;
        ELSE
            SET v_to_give = v_remaining;
        END IF;

        IF v_to_give > 0 THEN
            -- SAVEPOINT for each victim distribution
            SAVEPOINT sp_before_victim_dist;

            -- Insert distribution record (triggers handle stock reduction)
            INSERT INTO resource_distributions
                (camp_resource_id, victim_id, distributed_by_volunteer_id,
                 quantity_distributed, priority_at_distribution, notes)
            VALUES
                (v_camp_resource_id, v_victim_id, NULL,
                 v_to_give, v_priority,
                 CONCAT('Priority-based allocation: ', v_priority,
                        ' tier, family_size=', v_family_size));

            SET v_remaining = v_remaining - v_to_give;
            SET v_total_distributed = v_total_distributed + v_to_give;
            SET v_total_served = v_total_served + 1;
        END IF;

        -- Stop if nothing left
        IF v_remaining <= 0 THEN LEAVE alloc_loop; END IF;
    END LOOP;

    CLOSE cur_victims;

    COMMIT;
    -- ── END TRANSACTION ──

    -- Return summary
    SELECT v_total_served       AS victims_served,
           v_total_distributed  AS quantity_distributed,
           v_remaining          AS remaining_qty,
           (v_available - v_total_distributed) AS updated_stock;
END$$


-- ────────────────────────────────────────────────────────────
-- SP 2: sp_register_victim
-- Register a new victim and auto-assign to best available camp
-- ────────────────────────────────────────────────────────────
CREATE PROCEDURE sp_register_victim(
    IN p_disaster_id      INT,
    IN p_full_name        VARCHAR(200),
    IN p_age              TINYINT UNSIGNED,
    IN p_gender           VARCHAR(10),
    IN p_phone            VARCHAR(15),
    IN p_family_size      SMALLINT UNSIGNED,
    IN p_medical          TEXT,
    IN p_priority         VARCHAR(10),
    IN p_status           VARCHAR(20),
    IN p_rescue_date      DATETIME,
    IN p_special_needs    TEXT
)
BEGIN
    DECLARE v_camp_id   INT DEFAULT NULL;
    DECLARE v_victim_id INT;
    DECLARE v_error_msg VARCHAR(500);

    -- Error handler
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_error_msg = MESSAGE_TEXT;
        ROLLBACK;
        SELECT CONCAT('❌ ERROR in sp_register_victim: ', v_error_msg) AS error;
    END;

    -- ── BEGIN TRANSACTION ──
    START TRANSACTION;

    -- Find operational camp with most available capacity
    SELECT camp_id INTO v_camp_id
      FROM relief_camps
     WHERE disaster_id = p_disaster_id
       AND camp_status IN ('Setting Up', 'Operational')
       AND (total_capacity - current_occupancy) >= p_family_size
     ORDER BY (total_capacity - current_occupancy) DESC
     LIMIT 1;

    SAVEPOINT sp_after_camp_search;

    -- Insert victim (triggers handle occupancy if camp_id is set)
    INSERT INTO victims
        (disaster_id, camp_id, full_name, age, gender, contact_phone,
         family_size, medical_condition, priority_level, status,
         rescue_date, special_needs)
    VALUES
        (p_disaster_id, v_camp_id, p_full_name, p_age, p_gender, p_phone,
         p_family_size, p_medical,
         IFNULL(p_priority, 'Medium'),
         IFNULL(p_status, 'Rescued'),
         IFNULL(p_rescue_date, NOW()), p_special_needs);

    SET v_victim_id = LAST_INSERT_ID();

    SAVEPOINT sp_after_victim_insert;

    -- If no camp was available, create an alert
    IF v_camp_id IS NULL THEN
        INSERT INTO alerts_and_notifications
            (disaster_id, camp_id, alert_type, severity, message)
        VALUES
            (p_disaster_id, NULL, 'Camp Full', 'Critical',
             CONCAT('No camp capacity available for victim ', p_full_name,
                    ' (family of ', p_family_size, '). ',
                    'Victim registered as ID=', v_victim_id,
                    ' without camp assignment.'));
    END IF;

    COMMIT;
    -- ── END TRANSACTION ──

    IF v_camp_id IS NULL THEN
        SELECT CONCAT('⚠ Victim registered (ID=', v_victim_id,
                       ') but NO CAMP available. Alert generated.') AS result;
    ELSE
        SELECT CONCAT('✅ Victim ', p_full_name, ' (ID=', v_victim_id,
                       ') admitted to camp_id=', v_camp_id) AS result;
    END IF;
END$$


-- ────────────────────────────────────────────────────────────
-- SP 3: sp_transfer_victim
-- Transfer a victim from one camp to another
-- Multi-step with SAVEPOINTs for each critical phase
-- ────────────────────────────────────────────────────────────
CREATE PROCEDURE sp_transfer_victim(
    IN p_victim_id      INT,
    IN p_new_camp_id    INT
)
BEGIN
    DECLARE v_old_camp     INT;
    DECLARE v_family_size  SMALLINT;
    DECLARE v_new_capacity INT UNSIGNED;
    DECLARE v_new_occupancy INT UNSIGNED;
    DECLARE v_victim_name  VARCHAR(200);
    DECLARE v_error_msg    VARCHAR(500);

    -- Error handler
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_error_msg = MESSAGE_TEXT;
        ROLLBACK;
        SELECT CONCAT('❌ ERROR in sp_transfer_victim: ', v_error_msg) AS error;
    END;

    -- Get victim info
    SELECT camp_id, family_size, full_name
      INTO v_old_camp, v_family_size, v_victim_name
      FROM victims
     WHERE victim_id = p_victim_id;

    IF v_victim_name IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Victim not found.';
    END IF;

    -- Validate new camp capacity
    SELECT total_capacity, current_occupancy
      INTO v_new_capacity, v_new_occupancy
      FROM relief_camps
     WHERE camp_id = p_new_camp_id;

    IF v_new_capacity IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Target camp not found.';
    END IF;

    IF (v_new_occupancy + v_family_size) > v_new_capacity THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Target camp does not have sufficient capacity for this transfer.';
    END IF;

    -- ── BEGIN TRANSACTION ──
    START TRANSACTION;

    -- Phase 1: Decrement old camp occupancy
    SAVEPOINT sp_before_old_camp_update;

    IF v_old_camp IS NOT NULL THEN
        UPDATE relief_camps
           SET current_occupancy = GREATEST(0, CAST(current_occupancy AS SIGNED) - v_family_size)
         WHERE camp_id = v_old_camp;

        UPDATE relief_camps
           SET camp_status = 'Operational'
         WHERE camp_id = v_old_camp
           AND camp_status = 'Full'
           AND current_occupancy < total_capacity;
    END IF;

    -- Phase 2: Increment new camp occupancy
    SAVEPOINT sp_before_new_camp_update;

    UPDATE relief_camps
       SET current_occupancy = current_occupancy + v_family_size
     WHERE camp_id = p_new_camp_id;

    UPDATE relief_camps
       SET camp_status = 'Full'
     WHERE camp_id = p_new_camp_id
       AND current_occupancy >= total_capacity;

    -- Phase 3: Update victim record
    SAVEPOINT sp_before_victim_update;

    UPDATE victims
       SET camp_id = p_new_camp_id,
           status  = 'In Camp'
     WHERE victim_id = p_victim_id;

    -- Audit log
    INSERT INTO activity_log
        (action_type, table_name, record_id, action_description, performed_by)
    VALUES
        ('VICTIM_TRANSFERRED', 'victims', p_victim_id,
         CONCAT(v_victim_name, ' transferred from camp_id=',
                IFNULL(v_old_camp, 'NONE'), ' to camp_id=', p_new_camp_id),
         'System (Procedure)');

    COMMIT;
    -- ── END TRANSACTION ──

    SELECT CONCAT('✅ ', v_victim_name, ' (ID=', p_victim_id,
                   ') transferred from camp_id=', IFNULL(v_old_camp, 'NONE'),
                   ' to camp_id=', p_new_camp_id) AS result;
END$$


-- ────────────────────────────────────────────────────────────
-- SP 4: sp_restock_camp_resource
-- Add resource stock to a camp (INSERT or UPDATE)
-- ────────────────────────────────────────────────────────────
CREATE PROCEDURE sp_restock_camp_resource(
    IN p_camp_id        INT,
    IN p_resource_id    INT,
    IN p_quantity       DECIMAL(12,2),
    IN p_restocked_by   VARCHAR(200)
)
BEGIN
    DECLARE v_error_msg VARCHAR(500);

    -- Error handler
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_error_msg = MESSAGE_TEXT;
        ROLLBACK;
        SELECT CONCAT('❌ ERROR in sp_restock_camp_resource: ', v_error_msg) AS error;
    END;

    -- ── BEGIN TRANSACTION ──
    START TRANSACTION;

    -- INSERT if not exists, UPDATE if exists
    INSERT INTO camp_resources (camp_id, resource_id, quantity_available, last_restocked_at)
    VALUES (p_camp_id, p_resource_id, p_quantity, NOW())
    ON DUPLICATE KEY UPDATE
        quantity_available = quantity_available + p_quantity,
        last_restocked_at  = NOW();

    SAVEPOINT sp_after_restock;

    -- Resolve any unresolved 'Low Resource' alerts for this camp + resource
    UPDATE alerts_and_notifications an
       SET an.is_resolved = TRUE,
           an.resolved_at = NOW()
     WHERE an.camp_id = p_camp_id
       AND an.alert_type = 'Low Resource'
       AND an.is_resolved = FALSE
       AND an.message LIKE CONCAT('%',
            (SELECT resource_name FROM resources WHERE resource_id = p_resource_id),
            '%');

    -- Activity log
    INSERT INTO activity_log
        (action_type, table_name, record_id, action_description, performed_by)
    VALUES
        ('RESOURCE_RESTOCKED', 'camp_resources', NULL,
         CONCAT('Restocked ', p_quantity, ' units of resource_id=', p_resource_id,
                ' at camp_id=', p_camp_id),
         p_restocked_by);

    COMMIT;
    -- ── END TRANSACTION ──

    SELECT CONCAT('✅ Restocked ', p_quantity, ' units of resource_id=',
                   p_resource_id, ' at camp_id=', p_camp_id) AS result;
END$$


-- ────────────────────────────────────────────────────────────
-- SP 5: sp_deploy_rescue_team
-- Deploy a team to an area
-- ────────────────────────────────────────────────────────────
CREATE PROCEDURE sp_deploy_rescue_team(
    IN p_team_id        INT,
    IN p_area_assigned  VARCHAR(200)
)
BEGIN
    DECLARE v_team_name      VARCHAR(200);
    DECLARE v_current_status VARCHAR(20);
    DECLARE v_error_msg      VARCHAR(500);

    -- Error handler
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_error_msg = MESSAGE_TEXT;
        ROLLBACK;
        SELECT CONCAT('❌ ERROR in sp_deploy_rescue_team: ', v_error_msg) AS error;
    END;

    SELECT team_name, deployment_status
      INTO v_team_name, v_current_status
      FROM rescue_teams
     WHERE team_id = p_team_id;

    IF v_team_name IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Rescue team not found.';
    END IF;

    IF v_current_status IN ('Decommissioned') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Cannot deploy a decommissioned team.';
    END IF;

    -- ── BEGIN TRANSACTION ──
    START TRANSACTION;

    -- Update team (triggers handle alert + activity log)
    UPDATE rescue_teams
       SET deployment_status = 'Deployed',
           deployment_date   = NOW(),
           area_assigned     = p_area_assigned
     WHERE team_id = p_team_id;

    COMMIT;
    -- ── END TRANSACTION ──

    SELECT CONCAT('✅ ', v_team_name, ' (ID=', p_team_id,
                   ') deployed to ', p_area_assigned) AS result;
END$$


-- ────────────────────────────────────────────────────────────
-- SP 6: sp_assign_volunteer
-- Assign a volunteer to a camp or team with conflict checking
-- ────────────────────────────────────────────────────────────
CREATE PROCEDURE sp_assign_volunteer(
    IN p_volunteer_id   INT,
    IN p_disaster_id    INT,
    IN p_camp_id        INT,
    IN p_team_id        INT,
    IN p_role           VARCHAR(200),
    IN p_shift_start    DATETIME,
    IN p_shift_end      DATETIME
)
BEGIN
    DECLARE v_status       VARCHAR(20);
    DECLARE v_vol_name     VARCHAR(200);
    DECLARE v_conflict_cnt INT DEFAULT 0;
    DECLARE v_error_msg    VARCHAR(500);

    -- Error handler
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_error_msg = MESSAGE_TEXT;
        ROLLBACK;
        SELECT CONCAT('❌ ERROR in sp_assign_volunteer: ', v_error_msg) AS error;
    END;

    -- Check volunteer exists and get status
    SELECT availability_status, full_name
      INTO v_status, v_vol_name
      FROM volunteers
     WHERE volunteer_id = p_volunteer_id;

    IF v_vol_name IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Volunteer not found.';
    END IF;

    IF v_status NOT IN ('Available', 'Assigned') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Volunteer is not available for assignment (On Leave or Inactive).';
    END IF;

    -- Check for scheduling conflicts (overlapping active shifts)
    SELECT COUNT(*) INTO v_conflict_cnt
      FROM volunteer_assignments
     WHERE volunteer_id = p_volunteer_id
       AND assignment_status = 'Active'
       AND (
            (p_shift_start BETWEEN shift_start AND IFNULL(shift_end, '9999-12-31'))
            OR (IFNULL(p_shift_end, '9999-12-31') BETWEEN shift_start AND IFNULL(shift_end, '9999-12-31'))
            OR (p_shift_start <= shift_start AND IFNULL(p_shift_end, '9999-12-31') >= IFNULL(shift_end, '9999-12-31'))
       );

    IF v_conflict_cnt > 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Scheduling conflict: volunteer has an overlapping active shift.';
    END IF;

    -- ── BEGIN TRANSACTION ──
    START TRANSACTION;

    -- Create assignment
    SAVEPOINT sp_before_assignment;

    INSERT INTO volunteer_assignments
        (volunteer_id, disaster_id, camp_id, team_id,
         role_assigned, shift_start, shift_end, assignment_status)
    VALUES
        (p_volunteer_id, p_disaster_id, p_camp_id, p_team_id,
         p_role, p_shift_start, p_shift_end, 'Active');

    -- Update volunteer status
    SAVEPOINT sp_before_volunteer_status;

    UPDATE volunteers
       SET availability_status = 'Assigned'
     WHERE volunteer_id = p_volunteer_id;

    -- Activity log
    INSERT INTO activity_log
        (action_type, table_name, record_id, action_description, performed_by)
    VALUES
        ('VOLUNTEER_ASSIGNED', 'volunteer_assignments', LAST_INSERT_ID(),
         CONCAT(v_vol_name, ' assigned as ', p_role,
                ' for disaster_id=', p_disaster_id,
                CASE WHEN p_camp_id IS NOT NULL THEN CONCAT(', camp_id=', p_camp_id) ELSE '' END,
                CASE WHEN p_team_id IS NOT NULL THEN CONCAT(', team_id=', p_team_id) ELSE '' END),
         'System (Procedure)');

    COMMIT;
    -- ── END TRANSACTION ──

    SELECT CONCAT('✅ ', v_vol_name, ' assigned as "', p_role,
                   '" starting ', p_shift_start) AS result;
END$$


-- ────────────────────────────────────────────────────────────
-- SP 7: sp_generate_disaster_report
-- Generate a comprehensive multi-result-set report
-- (Read-only — no transaction needed, but handler included)
-- ────────────────────────────────────────────────────────────
CREATE PROCEDURE sp_generate_disaster_report(
    IN p_disaster_id INT
)
BEGIN
    DECLARE v_error_msg VARCHAR(500);

    -- Error handler for read-only failures
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_error_msg = MESSAGE_TEXT;
        SELECT CONCAT('❌ ERROR in sp_generate_disaster_report: ', v_error_msg) AS error;
    END;

    -- 1. Disaster Summary Info
    SELECT '=== DISASTER SUMMARY ===' AS report_section;
    SELECT disaster_id, disaster_name, disaster_type, severity_level,
           location_state, location_district, start_date, end_date,
           status, estimated_affected_population, description
      FROM disasters
     WHERE disaster_id = p_disaster_id;

    -- 2. Total Victims by Status and Priority
    SELECT '=== VICTIMS BY STATUS & PRIORITY ===' AS report_section;
    SELECT
        priority_level,
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'Rescued'      THEN 1 ELSE 0 END) AS rescued,
        SUM(CASE WHEN status = 'In Camp'       THEN 1 ELSE 0 END) AS in_camp,
        SUM(CASE WHEN status = 'Hospitalized'  THEN 1 ELSE 0 END) AS hospitalized,
        SUM(CASE WHEN status = 'Relocated'     THEN 1 ELSE 0 END) AS relocated,
        SUM(CASE WHEN status = 'Missing'       THEN 1 ELSE 0 END) AS missing,
        SUM(CASE WHEN status = 'Deceased'      THEN 1 ELSE 0 END) AS deceased
      FROM victims
     WHERE disaster_id = p_disaster_id
     GROUP BY priority_level
     ORDER BY FIELD(priority_level, 'Critical', 'High', 'Medium', 'Low');

    -- 3. Camp Utilization
    SELECT '=== CAMP UTILIZATION ===' AS report_section;
    SELECT
        camp_id, camp_name, camp_type, camp_status,
        total_capacity, current_occupancy,
        ROUND((current_occupancy / total_capacity) * 100, 1) AS occupancy_pct,
        camp_manager_name, opened_date, closed_date
      FROM relief_camps
     WHERE disaster_id = p_disaster_id
     ORDER BY occupancy_pct DESC;

    -- 4. Resource Status across All Camps
    SELECT '=== RESOURCE STATUS ===' AS report_section;
    SELECT
        rc.camp_name,
        r.resource_name,
        r.resource_category,
        cr.quantity_available,
        cr.minimum_required,
        CASE
            WHEN cr.quantity_available <= 0                  THEN 'OUT OF STOCK'
            WHEN cr.quantity_available < cr.minimum_required THEN 'LOW STOCK'
            ELSE 'OK'
        END AS stock_status,
        (SELECT IFNULL(SUM(rd.quantity_distributed), 0)
           FROM resource_distributions rd
          WHERE rd.camp_resource_id = cr.camp_resource_id) AS total_distributed,
        cr.last_restocked_at
      FROM camp_resources cr
      JOIN relief_camps rc ON cr.camp_id    = rc.camp_id
      JOIN resources r     ON cr.resource_id = r.resource_id
     WHERE rc.disaster_id = p_disaster_id
     ORDER BY rc.camp_name, r.resource_name;

    -- 5. Rescue Teams and Their Statuses
    SELECT '=== RESCUE TEAMS ===' AS report_section;
    SELECT
        team_id, team_name, team_type, organization,
        team_leader_name, member_count,
        deployment_status, deployment_date, area_assigned
      FROM rescue_teams
     WHERE disaster_id = p_disaster_id
     ORDER BY FIELD(deployment_status, 'On Mission', 'Deployed', 'Standby', 'Returned', 'Decommissioned');

    -- 6. Total Donations Received
    SELECT '=== DONATIONS ===' AS report_section;
    SELECT
        COUNT(*) AS total_donations,
        SUM(CASE WHEN donation_type IN ('Monetary','Both') THEN monetary_amount ELSE 0 END) AS total_monetary_inr,
        SUM(CASE WHEN donation_type IN ('Material','Both') THEN 1 ELSE 0 END) AS material_donations_count,
        GROUP_CONCAT(DISTINCT donor_name ORDER BY monetary_amount DESC SEPARATOR ', ') AS donors
      FROM donations
     WHERE disaster_id = p_disaster_id;

    -- 7. Active Alerts Count
    SELECT '=== ACTIVE ALERTS ===' AS report_section;
    SELECT
        COUNT(*) AS total_active_alerts,
        SUM(CASE WHEN severity = 'Critical' THEN 1 ELSE 0 END) AS critical_alerts,
        SUM(CASE WHEN severity = 'Warning'  THEN 1 ELSE 0 END) AS warning_alerts,
        SUM(CASE WHEN severity = 'Info'     THEN 1 ELSE 0 END) AS info_alerts
      FROM alerts_and_notifications
     WHERE disaster_id = p_disaster_id
       AND is_resolved = FALSE;
END$$


-- ────────────────────────────────────────────────────────────
-- SP 8: sp_close_disaster
-- Mark a disaster as resolved and wind down all operations
-- Multi-step with SAVEPOINTs for each tear-down phase
-- ────────────────────────────────────────────────────────────
CREATE PROCEDURE sp_close_disaster(
    IN p_disaster_id INT
)
BEGIN
    DECLARE v_active_victims  INT DEFAULT 0;
    DECLARE v_disaster_name   VARCHAR(200);
    DECLARE v_error_msg       VARCHAR(500);

    -- Error handler
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_error_msg = MESSAGE_TEXT;
        ROLLBACK;
        SELECT CONCAT('❌ ERROR in sp_close_disaster: ', v_error_msg) AS error;
    END;

    -- Validate disaster exists
    SELECT disaster_name INTO v_disaster_name
      FROM disasters
     WHERE disaster_id = p_disaster_id;

    IF v_disaster_name IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Disaster not found.';
    END IF;

    -- Check all victims are in terminal status
    SELECT COUNT(*) INTO v_active_victims
      FROM victims
     WHERE disaster_id = p_disaster_id
       AND status NOT IN ('Relocated', 'Deceased');

    IF v_active_victims > 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Cannot close disaster: not all victims are in terminal status (Relocated/Deceased). Please relocate or update all victim records first.';
    END IF;

    -- ── BEGIN TRANSACTION ──
    START TRANSACTION;

    -- Phase 1: Close all camps
    SAVEPOINT sp_close_camps;

    UPDATE relief_camps
       SET camp_status  = 'Closed',
           closed_date  = CURDATE(),
           current_occupancy = 0
     WHERE disaster_id = p_disaster_id
       AND camp_status != 'Closed';

    INSERT INTO activity_log
        (action_type, table_name, record_id, action_description, performed_by)
    VALUES
        ('CAMPS_CLOSED', 'relief_camps', NULL,
         CONCAT('All camps closed for disaster: ', v_disaster_name),
         'System (Procedure: sp_close_disaster)');

    -- Phase 2: Decommission all teams
    SAVEPOINT sp_decommission_teams;

    UPDATE rescue_teams
       SET deployment_status = 'Decommissioned'
     WHERE disaster_id = p_disaster_id
       AND deployment_status != 'Decommissioned';

    INSERT INTO activity_log
        (action_type, table_name, record_id, action_description, performed_by)
    VALUES
        ('TEAMS_DECOMMISSIONED', 'rescue_teams', NULL,
         CONCAT('All teams decommissioned for disaster: ', v_disaster_name),
         'System (Procedure: sp_close_disaster)');

    -- Phase 3: Complete all active volunteer assignments
    SAVEPOINT sp_complete_assignments;

    UPDATE volunteer_assignments
       SET assignment_status = 'Completed',
           shift_end = NOW()
     WHERE disaster_id = p_disaster_id
       AND assignment_status = 'Active';

    UPDATE volunteers v
       SET v.availability_status = 'Available'
     WHERE v.volunteer_id IN (
            SELECT va.volunteer_id
              FROM volunteer_assignments va
             WHERE va.disaster_id = p_disaster_id
         )
       AND NOT EXISTS (
            SELECT 1
              FROM volunteer_assignments va2
             WHERE va2.volunteer_id = v.volunteer_id
               AND va2.assignment_status = 'Active'
         );

    INSERT INTO activity_log
        (action_type, table_name, record_id, action_description, performed_by)
    VALUES
        ('ASSIGNMENTS_COMPLETED', 'volunteer_assignments', NULL,
         CONCAT('All volunteer assignments completed for disaster: ', v_disaster_name),
         'System (Procedure: sp_close_disaster)');

    -- Phase 4: Resolve all open alerts
    SAVEPOINT sp_resolve_alerts;

    UPDATE alerts_and_notifications
       SET is_resolved = TRUE,
           resolved_at = NOW()
     WHERE disaster_id = p_disaster_id
       AND is_resolved = FALSE;

    -- Phase 5: Update disaster status to Resolved
    SAVEPOINT sp_resolve_disaster;

    UPDATE disasters
       SET status   = 'Resolved',
           end_date = CURDATE()
     WHERE disaster_id = p_disaster_id;

    INSERT INTO activity_log
        (action_type, table_name, record_id, action_description, performed_by)
    VALUES
        ('DISASTER_CLOSED', 'disasters', p_disaster_id,
         CONCAT(v_disaster_name, ' marked as Resolved. All operations wound down.'),
         'System (Procedure: sp_close_disaster)');

    COMMIT;
    -- ── END TRANSACTION ──

    SELECT CONCAT('✅ Disaster "', v_disaster_name,
                   '" (ID=', p_disaster_id, ') has been fully resolved. ',
                   'All camps closed, teams decommissioned, assignments completed, alerts resolved.')
           AS result;
END$$


-- ============================================================
-- FUNCTIONS (5)
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- FN 1: fn_get_camp_availability
-- Returns number of people that can still be accommodated
-- ────────────────────────────────────────────────────────────
CREATE FUNCTION fn_get_camp_availability(p_camp_id INT)
RETURNS INT
DETERMINISTIC READS SQL DATA
BEGIN
    DECLARE v_capacity   INT UNSIGNED;
    DECLARE v_occupancy  INT UNSIGNED;

    SELECT total_capacity, current_occupancy
      INTO v_capacity, v_occupancy
      FROM relief_camps
     WHERE camp_id = p_camp_id;

    IF v_capacity IS NULL THEN
        RETURN 0;
    END IF;

    RETURN GREATEST(0, CAST(v_capacity AS SIGNED) - CAST(v_occupancy AS SIGNED));
END$$

-- ────────────────────────────────────────────────────────────
-- FN 2: fn_get_victim_priority_score
-- Returns a numeric priority score based on:
--   - priority_level  (Critical=40, High=30, Medium=20, Low=10)
--   - age bonus       (infant ≤5: +15, elderly ≥60: +15)
--   - medical_condition (non-null: +10)
--   - family_size     (+2 per family member, capped at +10)
-- Maximum possible score: 40 + 15 + 10 + 10 = 75
-- ────────────────────────────────────────────────────────────
CREATE FUNCTION fn_get_victim_priority_score(p_victim_id INT)
RETURNS DECIMAL(5,2)
DETERMINISTIC READS SQL DATA
BEGIN
    DECLARE v_priority     VARCHAR(10);
    DECLARE v_age          TINYINT UNSIGNED;
    DECLARE v_medical      TEXT;
    DECLARE v_family_size  SMALLINT UNSIGNED;
    DECLARE v_score        DECIMAL(5,2) DEFAULT 0;

    SELECT priority_level, age, medical_condition, family_size
      INTO v_priority, v_age, v_medical, v_family_size
      FROM victims
     WHERE victim_id = p_victim_id;

    IF v_priority IS NULL THEN
        RETURN 0;
    END IF;

    SET v_score = CASE v_priority
        WHEN 'Critical' THEN 40.00
        WHEN 'High'     THEN 30.00
        WHEN 'Medium'   THEN 20.00
        WHEN 'Low'      THEN 10.00
        ELSE 10.00
    END;

    IF v_age IS NOT NULL THEN
        IF v_age <= 5 OR v_age >= 60 THEN
            SET v_score = v_score + 15.00;
        END IF;
    END IF;

    IF v_medical IS NOT NULL AND v_medical != '' THEN
        SET v_score = v_score + 10.00;
    END IF;

    SET v_score = v_score + LEAST(v_family_size * 2.00, 10.00);

    RETURN v_score;
END$$

-- ────────────────────────────────────────────────────────────
-- FN 3: fn_get_resource_shortage_percentage
-- Returns ((minimum_required - quantity_available) / minimum_required) × 100
-- Returns 0 if no shortage
-- ────────────────────────────────────────────────────────────
CREATE FUNCTION fn_get_resource_shortage_percentage(p_camp_id INT, p_resource_id INT)
RETURNS DECIMAL(5,2)
DETERMINISTIC READS SQL DATA
BEGIN
    DECLARE v_available   DECIMAL(12,2);
    DECLARE v_min_req     DECIMAL(12,2);
    DECLARE v_shortage    DECIMAL(5,2);

    SELECT quantity_available, minimum_required
      INTO v_available, v_min_req
      FROM camp_resources
     WHERE camp_id = p_camp_id AND resource_id = p_resource_id;

    IF v_min_req IS NULL OR v_min_req <= 0 THEN
        RETURN 0.00;
    END IF;

    IF v_available >= v_min_req THEN
        RETURN 0.00;
    END IF;

    SET v_shortage = ROUND(((v_min_req - v_available) / v_min_req) * 100, 2);

    RETURN v_shortage;
END$$

-- ────────────────────────────────────────────────────────────
-- FN 4: fn_get_total_donations_for_disaster
-- Returns total monetary donations for a disaster
-- ────────────────────────────────────────────────────────────
CREATE FUNCTION fn_get_total_donations_for_disaster(p_disaster_id INT)
RETURNS DECIMAL(15,2)
DETERMINISTIC READS SQL DATA
BEGIN
    DECLARE v_total DECIMAL(15,2);

    SELECT IFNULL(SUM(monetary_amount), 0)
      INTO v_total
      FROM donations
     WHERE disaster_id = p_disaster_id;

    RETURN v_total;
END$$

-- ────────────────────────────────────────────────────────────
-- FN 5: fn_get_camp_utilization_rate
-- Returns (current_occupancy / total_capacity) × 100
-- ────────────────────────────────────────────────────────────
CREATE FUNCTION fn_get_camp_utilization_rate(p_camp_id INT)
RETURNS DECIMAL(5,2)
DETERMINISTIC READS SQL DATA
BEGIN
    DECLARE v_capacity   INT UNSIGNED;
    DECLARE v_occupancy  INT UNSIGNED;

    SELECT total_capacity, current_occupancy
      INTO v_capacity, v_occupancy
      FROM relief_camps
     WHERE camp_id = p_camp_id;

    IF v_capacity IS NULL OR v_capacity = 0 THEN
        RETURN 0.00;
    END IF;

    RETURN ROUND((v_occupancy / v_capacity) * 100, 2);
END$$

DELIMITER ;
