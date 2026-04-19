-- ╔══════════════════════════════════════════════════════════════╗
-- ║     DISASTER RELIEF COORDINATION SYSTEM                      ║
-- ║     SCHEDULED EVENTS & ANALYTICAL QUERIES                    ║
-- ║                                                              ║
-- ║  File    : 06_events_queries.sql                             ║
-- ║  Purpose : MySQL scheduled events for automation +           ║
-- ║            15 complex analytical queries.                     ║
-- ║  Depends : 01_schema.sql, 04_views.sql, 05_procedures.sql   ║
-- ║                                                              ║
-- ║  Events Created (3):                                         ║
-- ║    1. evt_daily_low_resource_check          (every 1 day)    ║
-- ║    2. evt_hourly_camp_status_update         (every 1 hour)   ║
-- ║    3. evt_weekly_perishable_resource_expiry_check (weekly)   ║
-- ║                                                              ║
-- ║  Queries (15):                                               ║
-- ║    Q1  – Top 5 camps with most low-stock resources           ║
-- ║    Q2  – Victims without food in 48 hours                    ║
-- ║    Q3  – Avg consumption rate per day (Assam Floods)         ║
-- ║    Q4  – Available medical volunteers                        ║
-- ║    Q5  – Camp-wise distribution by category (%)              ║
-- ║    Q6  – Busiest rescue teams                                ║
-- ║    Q7  – Cross-tabulation: disaster × resource category      ║
-- ║    Q8  – High-util camps with unmet critical needs           ║
-- ║    Q9  – Volunteer ranking (RANK, DENSE_RANK)                ║
-- ║    Q10 – Victim registration timeline by day                 ║
-- ║    Q11 – Unresolved critical alerts > 24h                    ║
-- ║    Q12 – Donations per disaster/donor type (ROLLUP)          ║
-- ║    Q13 – Resources below min in > 50% of camps              ║
-- ║    Q14 – Rescued victims without camp > 24h (bottleneck)     ║
-- ║    Q15 – Comprehensive side-by-side disaster comparison      ║
-- ╚══════════════════════════════════════════════════════════════╝

USE disaster_relief_db;

-- ────────────────────────────────────────────────────────────
-- Ensure event scheduler is ON
-- ────────────────────────────────────────────────────────────
SET GLOBAL event_scheduler = ON;

DELIMITER $$

-- ────────────────────────────────────────────────────────────
-- EVENT 1: evt_daily_low_resource_check
-- Runs daily. Checks all operational camps for resources
-- below minimum threshold. Generates 'Low Resource' alerts.
-- ────────────────────────────────────────────────────────────
CREATE EVENT IF NOT EXISTS evt_daily_low_resource_check
ON SCHEDULE EVERY 1 DAY
STARTS CURRENT_TIMESTAMP
DO
BEGIN
    INSERT INTO alerts_and_notifications
        (disaster_id, camp_id, alert_type, severity, message)
    SELECT
        c.disaster_id,
        cr.camp_id,
        'Low Resource',
        'Warning',
        CONCAT('LOW STOCK ALERT: ', r.resource_name, ' at ', c.camp_name,
               ' — Available: ', cr.quantity_available, ' ', r.unit_of_measurement,
               ', Minimum Required: ', cr.minimum_required, ' ', r.unit_of_measurement,
               '. Shortage: ',
               ROUND(((cr.minimum_required - cr.quantity_available) / cr.minimum_required) * 100, 1), '%')
      FROM camp_resources cr
      JOIN relief_camps  c ON cr.camp_id     = c.camp_id
      JOIN resources     r ON cr.resource_id  = r.resource_id
     WHERE c.camp_status IN ('Operational', 'Full')
       AND cr.quantity_available < cr.minimum_required
       -- Avoid duplicate alerts for the same resource at the same camp
       AND NOT EXISTS (
            SELECT 1
              FROM alerts_and_notifications an
             WHERE an.camp_id    = cr.camp_id
               AND an.alert_type = 'Low Resource'
               AND an.is_resolved = FALSE
               AND an.message LIKE CONCAT('%', r.resource_name, '%')
       );
END$$


-- ────────────────────────────────────────────────────────────
-- EVENT 2: evt_hourly_camp_status_update
-- Runs every hour. Updates camp statuses based on current
-- occupancy: 'Full' if at capacity, 'Operational' if below.
-- ────────────────────────────────────────────────────────────
CREATE EVENT IF NOT EXISTS evt_hourly_camp_status_update
ON SCHEDULE EVERY 1 HOUR
STARTS CURRENT_TIMESTAMP
DO
BEGIN
    -- Set camps to 'Full' if occupancy has reached or exceeded capacity
    UPDATE relief_camps
       SET camp_status = 'Full'
     WHERE camp_status IN ('Setting Up', 'Operational')
       AND current_occupancy >= total_capacity;

    -- Set camps back to 'Operational' if they were 'Full' but now have space
    UPDATE relief_camps
       SET camp_status = 'Operational'
     WHERE camp_status = 'Full'
       AND current_occupancy < total_capacity;

    -- Set new camps with occupants to 'Operational' if still 'Setting Up'
    UPDATE relief_camps
       SET camp_status = 'Operational'
     WHERE camp_status = 'Setting Up'
       AND current_occupancy > 0;
END$$


-- ────────────────────────────────────────────────────────────
-- EVENT 3: evt_weekly_perishable_resource_expiry_check
-- Runs weekly. Checks camp_resources joined with resources
-- for perishable items where days since restock > shelf_life_days.
-- Generates 'Resource Expired' alerts.
-- ────────────────────────────────────────────────────────────
CREATE EVENT IF NOT EXISTS evt_weekly_perishable_resource_expiry_check
ON SCHEDULE EVERY 1 WEEK
STARTS CURRENT_TIMESTAMP
DO
BEGIN
    INSERT INTO alerts_and_notifications
        (disaster_id, camp_id, alert_type, severity, message)
    SELECT
        c.disaster_id,
        cr.camp_id,
        'Resource Expired',
        'Critical',
        CONCAT('EXPIRY ALERT: ', r.resource_name, ' at ', c.camp_name,
               ' has likely expired. Last restocked: ',
               DATE_FORMAT(cr.last_restocked_at, '%Y-%m-%d %H:%i'),
               ', Shelf life: ', r.shelf_life_days, ' days',
               ', Days since restock: ', DATEDIFF(NOW(), cr.last_restocked_at),
               '. Remaining qty: ', cr.quantity_available, ' ', r.unit_of_measurement,
               '. Immediate inspection and disposal required.')
      FROM camp_resources cr
      JOIN relief_camps  c ON cr.camp_id     = c.camp_id
      JOIN resources     r ON cr.resource_id  = r.resource_id
     WHERE r.is_perishable = TRUE
       AND r.shelf_life_days IS NOT NULL
       AND cr.last_restocked_at IS NOT NULL
       AND cr.quantity_available > 0
       AND DATEDIFF(NOW(), cr.last_restocked_at) > r.shelf_life_days
       AND c.camp_status IN ('Operational', 'Full')
       -- Avoid duplicate alerts
       AND NOT EXISTS (
            SELECT 1
              FROM alerts_and_notifications an
             WHERE an.camp_id    = cr.camp_id
               AND an.alert_type = 'Resource Expired'
               AND an.is_resolved = FALSE
               AND an.message LIKE CONCAT('%', r.resource_name, '%')
       );
END$$

DELIMITER ;


-- ============================================================
-- PART 9: COMPLEX ANALYTICAL QUERIES (15)
-- ============================================================


-- ────────────────────────────────────────────────────────────
-- Q1: Top 5 camps running low on most resources
-- (most resource types below minimum threshold)
-- ────────────────────────────────────────────────────────────
SELECT
    rc.camp_id,
    rc.camp_name,
    d.disaster_name,
    rc.camp_status,
    COUNT(*) AS low_stock_resource_types,
    GROUP_CONCAT(
        CONCAT(r.resource_name, ' (', cr.quantity_available, '/', cr.minimum_required, ')')
        ORDER BY (cr.minimum_required - cr.quantity_available) DESC
        SEPARATOR ', '
    ) AS low_stock_details
FROM camp_resources cr
JOIN relief_camps rc ON cr.camp_id    = rc.camp_id
JOIN resources r     ON cr.resource_id = r.resource_id
JOIN disasters d     ON rc.disaster_id = d.disaster_id
WHERE cr.quantity_available < cr.minimum_required
  AND rc.camp_status IN ('Operational', 'Full')
GROUP BY rc.camp_id
ORDER BY low_stock_resource_types DESC
LIMIT 5;


-- ────────────────────────────────────────────────────────────
-- Q2: Victims who have NOT received any food-category resource
-- in the last 48 hours, ordered by priority
-- ────────────────────────────────────────────────────────────
SELECT
    v.victim_id,
    v.full_name,
    v.priority_level,
    v.family_size,
    v.status,
    rc.camp_name,
    d.disaster_name,
    (SELECT MAX(rd.distribution_date)
       FROM resource_distributions rd
       JOIN camp_resources cr2 ON rd.camp_resource_id = cr2.camp_resource_id
       JOIN resources r2       ON cr2.resource_id      = r2.resource_id
      WHERE rd.victim_id = v.victim_id
        AND r2.resource_category = 'Food'
    ) AS last_food_received
FROM victims v
JOIN disasters d            ON v.disaster_id = d.disaster_id
LEFT JOIN relief_camps rc   ON v.camp_id     = rc.camp_id
WHERE v.status IN ('In Camp', 'Rescued')
  AND NOT EXISTS (
      SELECT 1
        FROM resource_distributions rd
        JOIN camp_resources cr2 ON rd.camp_resource_id = cr2.camp_resource_id
        JOIN resources r2       ON cr2.resource_id      = r2.resource_id
       WHERE rd.victim_id = v.victim_id
         AND r2.resource_category = 'Food'
         AND rd.distribution_date >= NOW() - INTERVAL 48 HOUR
  )
ORDER BY FIELD(v.priority_level, 'Critical', 'High', 'Medium', 'Low'),
         v.family_size DESC;


-- ────────────────────────────────────────────────────────────
-- Q3: Average resource consumption rate per day per camp
-- for the active "Assam Floods 2025" disaster
-- ────────────────────────────────────────────────────────────
SELECT
    rc.camp_id,
    rc.camp_name,
    r.resource_name,
    r.resource_category,
    SUM(rd.quantity_distributed)                                    AS total_distributed,
    DATEDIFF(NOW(), MIN(rd.distribution_date))                     AS days_active,
    ROUND(
        SUM(rd.quantity_distributed) /
        GREATEST(DATEDIFF(NOW(), MIN(rd.distribution_date)), 1), 2
    )                                                              AS avg_per_day,
    cr.quantity_available                                           AS current_stock,
    CASE
        WHEN SUM(rd.quantity_distributed) /
             GREATEST(DATEDIFF(NOW(), MIN(rd.distribution_date)), 1) > 0
        THEN ROUND(
                cr.quantity_available /
                (SUM(rd.quantity_distributed) /
                 GREATEST(DATEDIFF(NOW(), MIN(rd.distribution_date)), 1)
                ), 1)
        ELSE NULL
    END                                                            AS est_days_remaining
FROM resource_distributions rd
JOIN camp_resources cr ON rd.camp_resource_id = cr.camp_resource_id
JOIN resources r       ON cr.resource_id      = r.resource_id
JOIN relief_camps rc   ON cr.camp_id          = rc.camp_id
JOIN disasters d       ON rc.disaster_id      = d.disaster_id
WHERE d.disaster_name = 'Assam Floods 2025'
GROUP BY rc.camp_id, cr.camp_resource_id
ORDER BY rc.camp_name, avg_per_day DESC;


-- ────────────────────────────────────────────────────────────
-- Q4: Volunteers with medical skills who are currently available
-- and have NOT been assigned in the last 7 days
-- ────────────────────────────────────────────────────────────
SELECT
    vol.volunteer_id,
    vol.full_name,
    vol.skills,
    vol.contact_phone,
    vol.availability_status,
    vol.blood_group,
    (SELECT MAX(va.shift_start)
       FROM volunteer_assignments va
      WHERE va.volunteer_id = vol.volunteer_id
    ) AS last_assignment_date
FROM volunteers vol
WHERE vol.availability_status = 'Available'
  AND vol.skills LIKE '%Medical%'
  AND NOT EXISTS (
      SELECT 1
        FROM volunteer_assignments va
       WHERE va.volunteer_id = vol.volunteer_id
         AND va.shift_start >= NOW() - INTERVAL 7 DAY
  )
ORDER BY vol.full_name;


-- ────────────────────────────────────────────────────────────
-- Q5: Camp-wise distribution summary — for each camp,
-- total resources distributed by category with percentage of total
-- ────────────────────────────────────────────────────────────
SELECT
    rc.camp_id,
    rc.camp_name,
    r.resource_category,
    SUM(rd.quantity_distributed)                                        AS category_qty_distributed,
    (SELECT SUM(rd2.quantity_distributed)
       FROM resource_distributions rd2
       JOIN camp_resources cr2 ON rd2.camp_resource_id = cr2.camp_resource_id
      WHERE cr2.camp_id = rc.camp_id
    )                                                                  AS camp_total_distributed,
    ROUND(
        SUM(rd.quantity_distributed) * 100.0 /
        (SELECT SUM(rd2.quantity_distributed)
           FROM resource_distributions rd2
           JOIN camp_resources cr2 ON rd2.camp_resource_id = cr2.camp_resource_id
          WHERE cr2.camp_id = rc.camp_id
        ), 1
    )                                                                  AS pct_of_camp_total
FROM resource_distributions rd
JOIN camp_resources cr ON rd.camp_resource_id = cr.camp_resource_id
JOIN resources r       ON cr.resource_id      = r.resource_id
JOIN relief_camps rc   ON cr.camp_id          = rc.camp_id
GROUP BY rc.camp_id, r.resource_category
ORDER BY rc.camp_name, pct_of_camp_total DESC;


-- ────────────────────────────────────────────────────────────
-- Q6: Identify the busiest rescue team
-- Most missions, most area coverage
-- ────────────────────────────────────────────────────────────
SELECT
    rt.team_id,
    rt.team_name,
    rt.team_type,
    rt.organization,
    rt.team_leader_name,
    rt.member_count,
    rt.deployment_status,
    rt.area_assigned,
    d.disaster_name,
    DATEDIFF(NOW(), rt.deployment_date) AS days_deployed,
    (SELECT COUNT(*)
       FROM activity_log al
      WHERE al.table_name = 'rescue_teams'
        AND al.record_id  = rt.team_id
    ) AS logged_actions
FROM rescue_teams rt
JOIN disasters d ON rt.disaster_id = d.disaster_id
WHERE rt.deployment_status IN ('Deployed', 'On Mission')
ORDER BY days_deployed DESC, rt.member_count DESC;


-- ────────────────────────────────────────────────────────────
-- Q7: Cross-tabulation: For each disaster, show a matrix of
-- resource categories vs. total quantity distributed
-- ────────────────────────────────────────────────────────────
SELECT
    d.disaster_name,
    SUM(CASE WHEN r.resource_category = 'Food'          THEN rd.quantity_distributed ELSE 0 END) AS food,
    SUM(CASE WHEN r.resource_category = 'Water'         THEN rd.quantity_distributed ELSE 0 END) AS water,
    SUM(CASE WHEN r.resource_category = 'Medicine'      THEN rd.quantity_distributed ELSE 0 END) AS medicine,
    SUM(CASE WHEN r.resource_category = 'Shelter'       THEN rd.quantity_distributed ELSE 0 END) AS shelter,
    SUM(CASE WHEN r.resource_category = 'Clothing'      THEN rd.quantity_distributed ELSE 0 END) AS clothing,
    SUM(CASE WHEN r.resource_category = 'Baby Supplies' THEN rd.quantity_distributed ELSE 0 END) AS baby_supplies,
    SUM(rd.quantity_distributed)                                                                  AS grand_total
FROM resource_distributions rd
JOIN camp_resources cr ON rd.camp_resource_id = cr.camp_resource_id
JOIN resources r       ON cr.resource_id      = r.resource_id
JOIN relief_camps rc   ON cr.camp_id          = rc.camp_id
JOIN disasters d       ON rc.disaster_id      = d.disaster_id
GROUP BY d.disaster_id
ORDER BY grand_total DESC;


-- ────────────────────────────────────────────────────────────
-- Q8: Camps where utilization > 90% AND have critical victims
-- with unmet medical needs (medical_condition IS NOT NULL
-- but haven't received medicine-category resources)
-- ────────────────────────────────────────────────────────────
SELECT
    rc.camp_id,
    rc.camp_name,
    d.disaster_name,
    ROUND((rc.current_occupancy / rc.total_capacity) * 100, 1) AS utilization_pct,
    v.victim_id,
    v.full_name,
    v.priority_level,
    v.medical_condition,
    v.special_needs
FROM relief_camps rc
JOIN disasters d ON rc.disaster_id = d.disaster_id
JOIN victims v   ON v.camp_id      = rc.camp_id
WHERE rc.camp_status IN ('Operational', 'Full')
  AND (rc.current_occupancy / rc.total_capacity) * 100 > 90
  AND v.priority_level = 'Critical'
  AND v.medical_condition IS NOT NULL
  AND v.status = 'In Camp'
  AND NOT EXISTS (
      SELECT 1
        FROM resource_distributions rd
        JOIN camp_resources cr ON rd.camp_resource_id = cr.camp_resource_id
        JOIN resources r       ON cr.resource_id      = r.resource_id
       WHERE rd.victim_id = v.victim_id
         AND r.resource_category = 'Medicine'
  )
ORDER BY rc.camp_name, v.priority_level;


-- ────────────────────────────────────────────────────────────
-- Q9: Rank volunteers by total hours contributed
-- using RANK() and DENSE_RANK() window functions
-- ────────────────────────────────────────────────────────────
SELECT
    vol.volunteer_id,
    vol.full_name,
    vol.skills,
    vol.availability_status,
    COUNT(va.assignment_id)                                                    AS total_assignments,
    ROUND(SUM(TIMESTAMPDIFF(MINUTE, va.shift_start,
              IFNULL(va.shift_end, NOW()))) / 60.0, 1)                        AS total_hours,
    RANK()       OVER (ORDER BY SUM(TIMESTAMPDIFF(MINUTE, va.shift_start,
                       IFNULL(va.shift_end, NOW()))) DESC)                    AS rank_by_hours,
    DENSE_RANK() OVER (ORDER BY SUM(TIMESTAMPDIFF(MINUTE, va.shift_start,
                       IFNULL(va.shift_end, NOW()))) DESC)                    AS dense_rank_by_hours,
    GROUP_CONCAT(DISTINCT d.disaster_name SEPARATOR ', ')                     AS disasters_served
FROM volunteers vol
JOIN volunteer_assignments va ON vol.volunteer_id = va.volunteer_id
JOIN disasters d              ON va.disaster_id   = d.disaster_id
GROUP BY vol.volunteer_id
ORDER BY total_hours DESC;


-- ────────────────────────────────────────────────────────────
-- Q10: Timeline of victim registrations per day for active disasters
-- using date grouping
-- ────────────────────────────────────────────────────────────
SELECT
    d.disaster_name,
    DATE(v.rescue_date)                                    AS registration_date,
    COUNT(*)                                               AS victims_registered,
    SUM(v.family_size)                                     AS total_people,
    SUM(CASE WHEN v.priority_level = 'Critical' THEN 1 ELSE 0 END) AS critical,
    SUM(CASE WHEN v.priority_level = 'High'     THEN 1 ELSE 0 END) AS high,
    SUM(CASE WHEN v.priority_level = 'Medium'   THEN 1 ELSE 0 END) AS medium,
    SUM(CASE WHEN v.priority_level = 'Low'      THEN 1 ELSE 0 END) AS low
FROM victims v
JOIN disasters d ON v.disaster_id = d.disaster_id
WHERE d.status = 'Active'
  AND v.rescue_date IS NOT NULL
GROUP BY d.disaster_id, DATE(v.rescue_date)
ORDER BY d.disaster_name, registration_date;


-- ────────────────────────────────────────────────────────────
-- Q11: All unresolved CRITICAL alerts older than 24 hours
-- indicating delayed response
-- ────────────────────────────────────────────────────────────
SELECT
    an.alert_id,
    d.disaster_name,
    IFNULL(rc.camp_name, 'N/A')                              AS camp_name,
    an.alert_type,
    an.severity,
    an.message,
    an.generated_at,
    TIMESTAMPDIFF(HOUR, an.generated_at, NOW())              AS hours_unresolved,
    CONCAT(
        FLOOR(TIMESTAMPDIFF(HOUR, an.generated_at, NOW()) / 24), 'd ',
        MOD(TIMESTAMPDIFF(HOUR, an.generated_at, NOW()), 24), 'h'
    )                                                        AS age_readable
FROM alerts_and_notifications an
JOIN disasters d         ON an.disaster_id = d.disaster_id
LEFT JOIN relief_camps rc ON an.camp_id    = rc.camp_id
WHERE an.is_resolved = FALSE
  AND an.severity = 'Critical'
  AND TIMESTAMPDIFF(HOUR, an.generated_at, NOW()) > 24
ORDER BY an.generated_at ASC;


-- ────────────────────────────────────────────────────────────
-- Q12: Total donation amount per disaster and per donor type
-- using GROUP BY with ROLLUP
-- ────────────────────────────────────────────────────────────
SELECT
    IFNULL(d.disaster_name, '** GRAND TOTAL **')       AS disaster_name,
    IFNULL(dn.donor_type,   '** Subtotal **')          AS donor_type,
    COUNT(dn.donation_id)                              AS num_donations,
    SUM(CASE WHEN dn.donation_type IN ('Monetary','Both')
             THEN dn.monetary_amount ELSE 0 END)       AS total_monetary_inr,
    SUM(CASE WHEN dn.donation_type IN ('Material','Both')
             THEN 1 ELSE 0 END)                        AS material_count
FROM donations dn
JOIN disasters d ON dn.disaster_id = d.disaster_id
GROUP BY d.disaster_name, dn.donor_type WITH ROLLUP;


-- ────────────────────────────────────────────────────────────
-- Q13: Resource types below minimum threshold in more than
-- 50% of camps for disaster_id = 1 (Assam Floods)
-- ────────────────────────────────────────────────────────────
SELECT
    r.resource_id,
    r.resource_name,
    r.resource_category,
    COUNT(CASE WHEN cr.quantity_available < cr.minimum_required THEN 1 END) AS camps_below_min,
    COUNT(cr.camp_resource_id)                                              AS total_camps_stocking,
    ROUND(
        COUNT(CASE WHEN cr.quantity_available < cr.minimum_required THEN 1 END) * 100.0 /
        COUNT(cr.camp_resource_id), 1
    )                                                                       AS pct_camps_below_min
FROM camp_resources cr
JOIN resources r     ON cr.resource_id = r.resource_id
JOIN relief_camps rc ON cr.camp_id     = rc.camp_id
WHERE rc.disaster_id = 1
  AND rc.camp_status IN ('Operational', 'Full')
GROUP BY r.resource_id
HAVING pct_camps_below_min > 50
ORDER BY pct_camps_below_min DESC;


-- ────────────────────────────────────────────────────────────
-- Q14: Victims in 'Rescued' status for > 24 hours without
-- camp assignment — indicating admission bottleneck
-- ────────────────────────────────────────────────────────────
SELECT
    v.victim_id,
    v.full_name,
    v.priority_level,
    v.family_size,
    v.medical_condition,
    v.special_needs,
    v.rescue_date,
    d.disaster_name,
    TIMESTAMPDIFF(HOUR, v.rescue_date, NOW()) AS hours_since_rescue,
    CONCAT(
        FLOOR(TIMESTAMPDIFF(HOUR, v.rescue_date, NOW()) / 24), 'd ',
        MOD(TIMESTAMPDIFF(HOUR, v.rescue_date, NOW()), 24), 'h'
    ) AS wait_time_readable
FROM victims v
JOIN disasters d ON v.disaster_id = d.disaster_id
WHERE v.status = 'Rescued'
  AND v.camp_id IS NULL
  AND v.rescue_date IS NOT NULL
  AND TIMESTAMPDIFF(HOUR, v.rescue_date, NOW()) > 24
ORDER BY FIELD(v.priority_level, 'Critical', 'High', 'Medium', 'Low'),
         hours_since_rescue DESC;


-- ────────────────────────────────────────────────────────────
-- Q15: Comprehensive disaster comparison — side-by-side
-- comparison of all disasters with key metrics
-- ────────────────────────────────────────────────────────────
SELECT
    d.disaster_id,
    d.disaster_name,
    d.disaster_type,
    d.severity_level,
    d.status                                                             AS disaster_status,
    d.start_date,
    d.end_date,
    DATEDIFF(IFNULL(d.end_date, CURDATE()), d.start_date)               AS duration_days,
    d.estimated_affected_population,

    -- Victim metrics
    (SELECT COUNT(*)     FROM victims v    WHERE v.disaster_id = d.disaster_id) AS total_victims,
    (SELECT SUM(v.family_size) FROM victims v WHERE v.disaster_id = d.disaster_id) AS total_people_affected,
    (SELECT COUNT(*) FROM victims v WHERE v.disaster_id = d.disaster_id AND v.priority_level = 'Critical') AS critical_victims,
    (SELECT COUNT(*) FROM victims v WHERE v.disaster_id = d.disaster_id AND v.status = 'In Camp')          AS victims_in_camps,
    (SELECT COUNT(*) FROM victims v WHERE v.disaster_id = d.disaster_id AND v.status = 'Hospitalized')     AS victims_hospitalized,
    (SELECT COUNT(*) FROM victims v WHERE v.disaster_id = d.disaster_id AND v.status = 'Missing')          AS victims_missing,

    -- Camp metrics
    (SELECT COUNT(*) FROM relief_camps rc WHERE rc.disaster_id = d.disaster_id)                            AS total_camps,
    (SELECT COUNT(*) FROM relief_camps rc WHERE rc.disaster_id = d.disaster_id AND rc.camp_status IN ('Operational','Full')) AS active_camps,
    (SELECT IFNULL(SUM(rc.total_capacity), 0) FROM relief_camps rc WHERE rc.disaster_id = d.disaster_id AND rc.camp_status != 'Closed') AS total_camp_capacity,
    (SELECT IFNULL(SUM(rc.current_occupancy), 0) FROM relief_camps rc WHERE rc.disaster_id = d.disaster_id AND rc.camp_status != 'Closed') AS total_camp_occupancy,

    -- Resource metrics
    (SELECT IFNULL(SUM(rd.quantity_distributed), 0)
       FROM resource_distributions rd
       JOIN camp_resources cr ON rd.camp_resource_id = cr.camp_resource_id
       JOIN relief_camps rc   ON cr.camp_id          = rc.camp_id
      WHERE rc.disaster_id = d.disaster_id)                             AS total_resources_distributed,

    -- Rescue team metrics
    (SELECT COUNT(*) FROM rescue_teams rt WHERE rt.disaster_id = d.disaster_id)                             AS total_teams,
    (SELECT IFNULL(SUM(rt.member_count), 0) FROM rescue_teams rt WHERE rt.disaster_id = d.disaster_id)      AS total_team_members,

    -- Donation metrics
    (SELECT IFNULL(SUM(CASE WHEN dn.donation_type IN ('Monetary','Both') THEN dn.monetary_amount ELSE 0 END), 0)
       FROM donations dn WHERE dn.disaster_id = d.disaster_id)          AS total_monetary_donations_inr,
    (SELECT COUNT(*) FROM donations dn WHERE dn.disaster_id = d.disaster_id) AS total_donation_records,

    -- Alert metrics
    (SELECT COUNT(*) FROM alerts_and_notifications an WHERE an.disaster_id = d.disaster_id AND an.is_resolved = FALSE) AS unresolved_alerts

FROM disasters d
ORDER BY FIELD(d.status, 'Active', 'Contained', 'Resolved'), d.start_date DESC;
