-- ╔══════════════════════════════════════════════════════════════╗
-- ║     DISASTER RELIEF COORDINATION SYSTEM — TRIGGERS          ║
-- ║                                                              ║
-- ║  File    : 03_triggers.sql                                   ║
-- ║  Purpose : 8 triggers for automated data integrity &         ║
-- ║            real-time camp occupancy tracking.                 ║
-- ║  Depends : 01_schema.sql                                     ║
-- ║                                                              ║
-- ║  Triggers Created (8):                                       ║
-- ║    1. trg_after_victim_assigned_to_camp (AFTER UPDATE)       ║
-- ║       → Increments occupancy when victim gets a camp         ║
-- ║    2. trg_after_victim_leaves_camp (AFTER UPDATE)            ║
-- ║       → Decrements occupancy on Relocated/Hospitalized       ║
-- ║    3. trg_after_victim_insert_to_camp (AFTER INSERT)         ║
-- ║       → Handles occupancy on direct INSERT with camp_id      ║
-- ║    4. trg_before_victim_insert_check_capacity (BEFORE INSERT)║
-- ║       → Blocks INSERT if camp is over capacity               ║
-- ║    5. trg_after_resource_distribution (AFTER INSERT)         ║
-- ║       → Decrements stock, generates low-stock alerts         ║
-- ║    6. trg_before_resource_distribution_check_stock (BEFORE)  ║
-- ║       → Blocks distribution if insufficient stock            ║
-- ║    7. trg_after_rescue_team_deployed (AFTER UPDATE)          ║
-- ║       → Logs deployment + generates alert                    ║
-- ║    8. trg_after_camp_closed (AFTER UPDATE)                   ║
-- ║       → Warns if victims remain when camp closes             ║
-- ╚══════════════════════════════════════════════════════════════╝

USE disaster_relief_db;

DELIMITER $$

-- ────────────────────────────────────────────────────────────
-- TRIGGER 1: trg_after_victim_assigned_to_camp
-- AFTER UPDATE on victims
-- When a victim's camp_id changes from NULL to a valid camp,
-- increment current_occupancy by family_size.
-- If capacity is reached → set camp_status = 'Full' + alert.
-- ────────────────────────────────────────────────────────────
CREATE TRIGGER trg_after_victim_assigned_to_camp
AFTER UPDATE ON victims
FOR EACH ROW
BEGIN
    DECLARE v_capacity   INT UNSIGNED;
    DECLARE v_occupancy  INT UNSIGNED;
    DECLARE v_camp_name  VARCHAR(200);
    DECLARE v_disaster_id INT;

    IF OLD.camp_id IS NULL AND NEW.camp_id IS NOT NULL THEN
        -- Increment occupancy
        UPDATE relief_camps
           SET current_occupancy = current_occupancy + NEW.family_size
         WHERE camp_id = NEW.camp_id;

        -- Fetch updated values
        SELECT total_capacity, current_occupancy, camp_name, disaster_id
          INTO v_capacity, v_occupancy, v_camp_name, v_disaster_id
          FROM relief_camps
         WHERE camp_id = NEW.camp_id;

        -- If camp is now full
        IF v_occupancy >= v_capacity THEN
            UPDATE relief_camps
               SET camp_status = 'Full'
             WHERE camp_id = NEW.camp_id;

            INSERT INTO alerts_and_notifications
                (disaster_id, camp_id, alert_type, severity, message)
            VALUES
                (v_disaster_id, NEW.camp_id, 'Camp Full', 'Critical',
                 CONCAT(v_camp_name, ' has reached full capacity (',
                        v_occupancy, '/', v_capacity,
                        '). No further admissions possible.'));
        END IF;

        -- Audit log
        INSERT INTO activity_log
            (action_type, table_name, record_id, action_description, performed_by)
        VALUES
            ('VICTIM_ASSIGNED_TO_CAMP', 'victims', NEW.victim_id,
             CONCAT(NEW.full_name, ' (family size ', NEW.family_size,
                    ') assigned to camp ', v_camp_name, ' (camp_id=', NEW.camp_id, ')'),
             'System (Trigger)');
    END IF;
END$$


-- ────────────────────────────────────────────────────────────
-- TRIGGER 2: trg_after_victim_leaves_camp
-- AFTER UPDATE on victims
-- When status changes to 'Relocated' or 'Hospitalized' and
-- victim had a camp → decrement occupancy.
-- If camp was 'Full' and now has space → set 'Operational'.
-- ────────────────────────────────────────────────────────────
CREATE TRIGGER trg_after_victim_leaves_camp
AFTER UPDATE ON victims
FOR EACH ROW
BEGIN
    DECLARE v_camp_status VARCHAR(20);
    DECLARE v_camp_name   VARCHAR(200);

    IF NEW.status IN ('Relocated', 'Hospitalized')
       AND OLD.status NOT IN ('Relocated', 'Hospitalized')
       AND OLD.camp_id IS NOT NULL THEN

        -- Decrement occupancy (never go below 0)
        UPDATE relief_camps
           SET current_occupancy = GREATEST(0, CAST(current_occupancy AS SIGNED) - OLD.family_size)
         WHERE camp_id = OLD.camp_id;

        -- Check if camp was Full and now has space
        SELECT camp_status, camp_name
          INTO v_camp_status, v_camp_name
          FROM relief_camps
         WHERE camp_id = OLD.camp_id;

        IF v_camp_status = 'Full' THEN
            -- Re-read after decrement to confirm space
            UPDATE relief_camps
               SET camp_status = 'Operational'
             WHERE camp_id = OLD.camp_id
               AND current_occupancy < total_capacity;
        END IF;

        -- Audit log
        INSERT INTO activity_log
            (action_type, table_name, record_id, action_description, performed_by)
        VALUES
            ('VICTIM_LEFT_CAMP', 'victims', NEW.victim_id,
             CONCAT(NEW.full_name, ' left camp ', v_camp_name,
                    ' — status changed to ', NEW.status),
             'System (Trigger)');
    END IF;
END$$


-- ────────────────────────────────────────────────────────────
-- TRIGGER 3: trg_after_victim_insert_to_camp
-- AFTER INSERT on victims
-- If camp_id is NOT NULL on insert → increment occupancy.
-- Check capacity and update camp_status accordingly.
-- ────────────────────────────────────────────────────────────
CREATE TRIGGER trg_after_victim_insert_to_camp
AFTER INSERT ON victims
FOR EACH ROW
BEGIN
    DECLARE v_capacity    INT UNSIGNED;
    DECLARE v_occupancy   INT UNSIGNED;
    DECLARE v_camp_name   VARCHAR(200);
    DECLARE v_disaster_id INT;

    IF NEW.camp_id IS NOT NULL THEN
        -- Increment occupancy
        UPDATE relief_camps
           SET current_occupancy = current_occupancy + NEW.family_size
         WHERE camp_id = NEW.camp_id;

        -- Fetch updated values
        SELECT total_capacity, current_occupancy, camp_name, disaster_id
          INTO v_capacity, v_occupancy, v_camp_name, v_disaster_id
          FROM relief_camps
         WHERE camp_id = NEW.camp_id;

        -- Update camp status based on occupancy
        IF v_occupancy >= v_capacity THEN
            UPDATE relief_camps
               SET camp_status = 'Full'
             WHERE camp_id = NEW.camp_id;

            INSERT INTO alerts_and_notifications
                (disaster_id, camp_id, alert_type, severity, message)
            VALUES
                (v_disaster_id, NEW.camp_id, 'Camp Full', 'Critical',
                 CONCAT(v_camp_name, ' has reached full capacity (',
                        v_occupancy, '/', v_capacity,
                        '). Divert new arrivals to another camp.'));
        ELSEIF v_occupancy > 0 THEN
            UPDATE relief_camps
               SET camp_status = 'Operational'
             WHERE camp_id = NEW.camp_id
               AND camp_status = 'Setting Up';
        END IF;

        -- Audit log
        INSERT INTO activity_log
            (action_type, table_name, record_id, action_description, performed_by)
        VALUES
            ('VICTIM_ADMITTED', 'victims', NEW.victim_id,
             CONCAT(NEW.full_name, ' (family size ', NEW.family_size,
                    ') admitted to ', v_camp_name),
             'System (Trigger)');
    END IF;
END$$


-- ────────────────────────────────────────────────────────────
-- TRIGGER 4: trg_before_victim_insert_check_capacity
-- BEFORE INSERT on victims
-- If camp_id is provided, verify that the camp has enough
-- capacity. If not → SIGNAL error.
-- ────────────────────────────────────────────────────────────
CREATE TRIGGER trg_before_victim_insert_check_capacity
BEFORE INSERT ON victims
FOR EACH ROW
BEGIN
    DECLARE v_capacity   INT UNSIGNED;
    DECLARE v_occupancy  INT UNSIGNED;

    IF NEW.camp_id IS NOT NULL THEN
        SELECT total_capacity, current_occupancy
          INTO v_capacity, v_occupancy
          FROM relief_camps
         WHERE camp_id = NEW.camp_id;

        IF (v_occupancy + NEW.family_size) > v_capacity THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Camp capacity exceeded. Cannot admit victim.';
        END IF;
    END IF;
END$$


-- ────────────────────────────────────────────────────────────
-- TRIGGER 5: trg_after_resource_distribution
-- AFTER INSERT on resource_distributions
-- Decrease quantity_available in camp_resources.
-- If stock falls below minimum_required → 'Low Resource' alert.
-- ────────────────────────────────────────────────────────────
CREATE TRIGGER trg_after_resource_distribution
AFTER INSERT ON resource_distributions
FOR EACH ROW
BEGIN
    DECLARE v_available   DECIMAL(12,2);
    DECLARE v_min_req     DECIMAL(12,2);
    DECLARE v_res_name    VARCHAR(200);
    DECLARE v_camp_name   VARCHAR(200);
    DECLARE v_camp_id     INT;
    DECLARE v_disaster_id INT;

    -- Decrease available quantity
    UPDATE camp_resources
       SET quantity_available = quantity_available - NEW.quantity_distributed
     WHERE camp_resource_id = NEW.camp_resource_id;

    -- Fetch updated stock info
    SELECT cr.quantity_available, cr.minimum_required, cr.camp_id,
           r.resource_name, c.camp_name, c.disaster_id
      INTO v_available, v_min_req, v_camp_id, v_res_name, v_camp_name, v_disaster_id
      FROM camp_resources cr
      JOIN resources r      ON cr.resource_id = r.resource_id
      JOIN relief_camps c   ON cr.camp_id     = c.camp_id
     WHERE cr.camp_resource_id = NEW.camp_resource_id;

    -- Generate low-resource alert if below minimum threshold
    IF v_available < v_min_req THEN
        INSERT INTO alerts_and_notifications
            (disaster_id, camp_id, alert_type, severity, message)
        VALUES
            (v_disaster_id, v_camp_id, 'Low Resource', 'Warning',
             CONCAT('LOW STOCK ALERT: ', v_res_name, ' at ', v_camp_name,
                    ' has fallen below minimum required level (Available: ',
                    v_available, ', Minimum: ', v_min_req,
                    '). Immediate restocking required.'));
    END IF;

    -- Audit log
    INSERT INTO activity_log
        (action_type, table_name, record_id, action_description, performed_by)
    VALUES
        ('RESOURCE_DISTRIBUTED', 'resource_distributions', NEW.distribution_id,
         CONCAT(NEW.quantity_distributed, ' units of ', v_res_name,
                ' distributed to victim_id=', NEW.victim_id,
                ' at ', v_camp_name),
         'System (Trigger)');
END$$


-- ────────────────────────────────────────────────────────────
-- TRIGGER 6: trg_before_resource_distribution_check_stock
-- BEFORE INSERT on resource_distributions
-- Verify quantity_distributed does not exceed quantity_available.
-- If it does → SIGNAL error.
-- ────────────────────────────────────────────────────────────
CREATE TRIGGER trg_before_resource_distribution_check_stock
BEFORE INSERT ON resource_distributions
FOR EACH ROW
BEGIN
    DECLARE v_available DECIMAL(12,2);

    SELECT quantity_available
      INTO v_available
      FROM camp_resources
     WHERE camp_resource_id = NEW.camp_resource_id;

    IF NEW.quantity_distributed > v_available THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Insufficient resource stock for distribution.';
    END IF;
END$$


-- ────────────────────────────────────────────────────────────
-- TRIGGER 7: trg_after_rescue_team_deployed
-- AFTER UPDATE on rescue_teams
-- When deployment_status changes to 'Deployed' or 'On Mission',
-- log in activity_log + create 'Team Deployed' alert.
-- ────────────────────────────────────────────────────────────
CREATE TRIGGER trg_after_rescue_team_deployed
AFTER UPDATE ON rescue_teams
FOR EACH ROW
BEGIN
    IF OLD.deployment_status != NEW.deployment_status
       AND NEW.deployment_status IN ('Deployed', 'On Mission') THEN

        -- Activity log
        INSERT INTO activity_log
            (action_type, table_name, record_id, action_description, performed_by)
        VALUES
            ('TEAM_DEPLOYED', 'rescue_teams', NEW.team_id,
             CONCAT(NEW.team_name, ' (', IFNULL(NEW.organization, 'N/A'),
                    ') status changed to ', NEW.deployment_status,
                    '. Area: ', IFNULL(NEW.area_assigned, 'Unassigned')),
             'System (Trigger)');

        -- Alert
        INSERT INTO alerts_and_notifications
            (disaster_id, camp_id, alert_type, severity, message)
        VALUES
            (NEW.disaster_id, NULL, 'Team Deployed', 'Info',
             CONCAT(NEW.team_name, ' (', IFNULL(NEW.organization, 'N/A'),
                    ', ', NEW.member_count, ' members) ',
                    NEW.deployment_status, ' to ',
                    IFNULL(NEW.area_assigned, 'unassigned area'), '.'));
    END IF;
END$$


-- ────────────────────────────────────────────────────────────
-- TRIGGER 8: trg_after_camp_closed
-- AFTER UPDATE on relief_camps
-- When camp_status changes to 'Closed', check if there are
-- still victims with status 'In Camp'. If yes → warning alert.
-- ────────────────────────────────────────────────────────────
CREATE TRIGGER trg_after_camp_closed
AFTER UPDATE ON relief_camps
FOR EACH ROW
BEGIN
    DECLARE v_victims_in_camp INT DEFAULT 0;

    IF OLD.camp_status != 'Closed' AND NEW.camp_status = 'Closed' THEN

        -- Count victims still marked 'In Camp' at this camp
        SELECT COUNT(*)
          INTO v_victims_in_camp
          FROM victims
         WHERE camp_id = NEW.camp_id
           AND status = 'In Camp';

        IF v_victims_in_camp > 0 THEN
            INSERT INTO alerts_and_notifications
                (disaster_id, camp_id, alert_type, severity, message)
            VALUES
                (NEW.disaster_id, NEW.camp_id, 'Custom', 'Warning',
                 CONCAT('WARNING: ', NEW.camp_name,
                        ' has been closed but still has ', v_victims_in_camp,
                        ' victim(s) with status "In Camp". ',
                        'Immediate relocation required.'));
        END IF;

        -- Audit log
        INSERT INTO activity_log
            (action_type, table_name, record_id, action_description, performed_by)
        VALUES
            ('CAMP_CLOSED', 'relief_camps', NEW.camp_id,
             CONCAT(NEW.camp_name, ' closed.',
                    CASE WHEN v_victims_in_camp > 0
                         THEN CONCAT(' WARNING: ', v_victims_in_camp, ' victims still in camp.')
                         ELSE ' All victims relocated.'
                    END),
             'System (Trigger)');
    END IF;
END$$

DELIMITER ;
