-- ╔══════════════════════════════════════════════════════════════╗
-- ║     DISASTER RELIEF COORDINATION SYSTEM — VIEWS             ║
-- ║                                                              ║
-- ║  File    : 04_views.sql                                      ║
-- ║  Purpose : 6 production views for dashboards, monitoring,    ║
-- ║            and operational decision-making.                   ║
-- ║  Depends : 01_schema.sql                                     ║
-- ║                                                              ║
-- ║  Views Created (6):                                          ║
-- ║    1. vw_active_disaster_dashboard                           ║
-- ║       → Active disasters with aggregated KPIs                ║
-- ║    2. vw_camp_live_status                                    ║
-- ║       → Real-time camp utilisation, critical victims, stock  ║
-- ║    3. vw_critical_victims                                    ║
-- ║       → Critical/High-priority victims with medical info     ║
-- ║    4. vw_resource_shortage_alert                             ║
-- ║       → Resources below minimum with shortage percentage     ║
-- ║    5. vw_volunteer_workload                                  ║
-- ║       → Volunteer hours, assignments, current role           ║
-- ║    6. vw_donation_summary_by_disaster                        ║
-- ║       → Donations by disaster with donor type breakdown      ║
-- ╚══════════════════════════════════════════════════════════════╝

USE disaster_relief_db;

-- ────────────────────────────────────────────────────────────
-- VIEW 1: vw_active_disaster_dashboard
-- Shows all active disasters with total victims, total camps,
-- total rescue teams, total donations.
-- ────────────────────────────────────────────────────────────
CREATE OR REPLACE VIEW vw_active_disaster_dashboard AS
SELECT
    d.disaster_id,
    d.disaster_name,
    d.disaster_type,
    d.severity_level,
    d.location_state,
    d.location_district,
    d.start_date,
    d.status,
    d.estimated_affected_population,

    -- Total victims registered
    (SELECT COUNT(*)
       FROM victims v
      WHERE v.disaster_id = d.disaster_id) AS total_victims,

    -- Total camps (all statuses except Closed)
    (SELECT COUNT(*)
       FROM relief_camps rc
      WHERE rc.disaster_id = d.disaster_id
        AND rc.camp_status != 'Closed') AS total_active_camps,

    -- Total rescue teams deployed
    (SELECT COUNT(*)
       FROM rescue_teams rt
      WHERE rt.disaster_id = d.disaster_id
        AND rt.deployment_status IN ('Deployed', 'On Mission')) AS total_deployed_teams,

    -- Total monetary donations
    (SELECT IFNULL(SUM(dn.monetary_amount), 0)
       FROM donations dn
      WHERE dn.disaster_id = d.disaster_id) AS total_donations_inr,

    -- Total donation count
    (SELECT COUNT(*)
       FROM donations dn
      WHERE dn.disaster_id = d.disaster_id) AS donation_count

FROM disasters d
WHERE d.status IN ('Active', 'Contained');


-- ────────────────────────────────────────────────────────────
-- VIEW 2: vw_camp_live_status
-- Shows all operational camps with: camp name, disaster name,
-- capacity, current occupancy, availability, utilisation %,
-- number of critical victims inside, low-stock resource count.
-- ────────────────────────────────────────────────────────────
CREATE OR REPLACE VIEW vw_camp_live_status AS
SELECT
    rc.camp_id,
    rc.camp_name,
    rc.camp_type,
    d.disaster_name,
    d.disaster_type,
    rc.total_capacity,
    rc.current_occupancy,
    (rc.total_capacity - rc.current_occupancy)                         AS availability,
    ROUND((rc.current_occupancy / rc.total_capacity) * 100, 1)        AS utilization_pct,
    rc.camp_status,
    rc.camp_manager_name,
    rc.camp_contact_phone,
    rc.opened_date,

    -- Number of critical victims inside this camp
    (SELECT COUNT(*)
       FROM victims v
      WHERE v.camp_id = rc.camp_id
        AND v.priority_level = 'Critical'
        AND v.status = 'In Camp') AS critical_victims_count,

    -- Count of resources that are below minimum_required
    (SELECT COUNT(*)
       FROM camp_resources cr
      WHERE cr.camp_id = rc.camp_id
        AND cr.quantity_available < cr.minimum_required) AS low_stock_resource_count

FROM relief_camps rc
JOIN disasters d ON rc.disaster_id = d.disaster_id
WHERE rc.camp_status IN ('Setting Up', 'Operational', 'Full')
ORDER BY utilization_pct DESC;


-- ────────────────────────────────────────────────────────────
-- VIEW 3: vw_critical_victims
-- Shows all victims with priority 'Critical' or 'High' along
-- with their camp name, disaster name, medical conditions,
-- and special needs.
-- ────────────────────────────────────────────────────────────
CREATE OR REPLACE VIEW vw_critical_victims AS
SELECT
    v.victim_id,
    v.full_name,
    v.age,
    v.gender,
    v.contact_phone,
    v.family_size,
    v.priority_level,
    v.status              AS victim_status,
    v.medical_condition,
    v.special_needs,
    v.rescue_date,
    d.disaster_name,
    d.disaster_type,
    IFNULL(rc.camp_name, '** UNASSIGNED **') AS camp_name,
    IFNULL(rc.camp_contact_phone, '—')       AS camp_phone
FROM victims v
JOIN disasters d         ON v.disaster_id = d.disaster_id
LEFT JOIN relief_camps rc ON v.camp_id     = rc.camp_id
WHERE v.priority_level IN ('Critical', 'High')
ORDER BY
    FIELD(v.priority_level, 'Critical', 'High'),
    v.rescue_date;


-- ────────────────────────────────────────────────────────────
-- VIEW 4: vw_resource_shortage_alert
-- Shows all camp-resources where quantity_available < minimum_required
-- with camp name, resource name, quantity available, minimum required,
-- and shortage percentage.
-- ────────────────────────────────────────────────────────────
CREATE OR REPLACE VIEW vw_resource_shortage_alert AS
SELECT
    cr.camp_resource_id,
    rc.camp_id,
    rc.camp_name,
    d.disaster_name,
    r.resource_id,
    r.resource_name,
    r.resource_category,
    r.unit_of_measurement,
    cr.quantity_available,
    cr.minimum_required,
    ROUND(((cr.minimum_required - cr.quantity_available) / cr.minimum_required) * 100, 2)
        AS shortage_pct,
    cr.last_restocked_at,
    r.is_perishable
FROM camp_resources cr
JOIN relief_camps rc ON cr.camp_id    = rc.camp_id
JOIN resources r     ON cr.resource_id = r.resource_id
JOIN disasters d     ON rc.disaster_id = d.disaster_id
WHERE cr.quantity_available < cr.minimum_required
  AND rc.camp_status IN ('Setting Up', 'Operational', 'Full')
ORDER BY shortage_pct DESC;


-- ────────────────────────────────────────────────────────────
-- VIEW 5: vw_volunteer_workload
-- Shows each active volunteer with: total assignments, total
-- hours worked, current assignment details, skills.
-- ────────────────────────────────────────────────────────────
CREATE OR REPLACE VIEW vw_volunteer_workload AS
SELECT
    vol.volunteer_id,
    vol.full_name,
    vol.contact_phone,
    vol.skills,
    vol.availability_status,
    vol.blood_group,

    -- Total assignments (all time)
    (SELECT COUNT(*)
       FROM volunteer_assignments va
      WHERE va.volunteer_id = vol.volunteer_id) AS total_assignments,

    -- Total hours worked (completed + active)
    (SELECT IFNULL(SUM(
                TIMESTAMPDIFF(HOUR,
                    va.shift_start,
                    IFNULL(va.shift_end, NOW())
                )
            ), 0)
       FROM volunteer_assignments va
      WHERE va.volunteer_id = vol.volunteer_id
        AND va.assignment_status IN ('Active', 'Completed')) AS total_hours_worked,

    -- Current active assignment role
    (SELECT va.role_assigned
       FROM volunteer_assignments va
      WHERE va.volunteer_id = vol.volunteer_id
        AND va.assignment_status = 'Active'
      ORDER BY va.shift_start DESC
      LIMIT 1) AS current_role,

    -- Current assignment disaster
    (SELECT d.disaster_name
       FROM volunteer_assignments va
       JOIN disasters d ON va.disaster_id = d.disaster_id
      WHERE va.volunteer_id = vol.volunteer_id
        AND va.assignment_status = 'Active'
      ORDER BY va.shift_start DESC
      LIMIT 1) AS current_disaster,

    -- Current assignment camp
    (SELECT rc.camp_name
       FROM volunteer_assignments va
       LEFT JOIN relief_camps rc ON va.camp_id = rc.camp_id
      WHERE va.volunteer_id = vol.volunteer_id
        AND va.assignment_status = 'Active'
      ORDER BY va.shift_start DESC
      LIMIT 1) AS current_camp

FROM volunteers vol
WHERE vol.availability_status IN ('Available', 'Assigned')
ORDER BY total_hours_worked DESC;


-- ────────────────────────────────────────────────────────────
-- VIEW 6: vw_donation_summary_by_disaster
-- Shows per disaster: total monetary donations, total number
-- of material donations, top donor, donor type breakdown.
-- ────────────────────────────────────────────────────────────
CREATE OR REPLACE VIEW vw_donation_summary_by_disaster AS
SELECT
    d.disaster_id,
    d.disaster_name,
    d.disaster_type,
    d.status AS disaster_status,

    -- Total monetary donations
    IFNULL(SUM(CASE WHEN dn.donation_type IN ('Monetary','Both')
                    THEN dn.monetary_amount ELSE 0 END), 0)  AS total_monetary_inr,

    -- Total material donation count
    SUM(CASE WHEN dn.donation_type IN ('Material','Both')
             THEN 1 ELSE 0 END)                               AS material_donation_count,

    -- Total donation records
    COUNT(dn.donation_id)                                      AS total_donations,

    -- Top donor (by monetary amount)
    (SELECT dn2.donor_name
       FROM donations dn2
      WHERE dn2.disaster_id = d.disaster_id
      ORDER BY dn2.monetary_amount DESC
      LIMIT 1)                                                 AS top_donor,

    -- Donor type breakdown
    SUM(CASE WHEN dn.donor_type = 'Individual'       THEN 1 ELSE 0 END) AS individual_donors,
    SUM(CASE WHEN dn.donor_type = 'Corporate'        THEN 1 ELSE 0 END) AS corporate_donors,
    SUM(CASE WHEN dn.donor_type = 'Government'       THEN 1 ELSE 0 END) AS government_donors,
    SUM(CASE WHEN dn.donor_type = 'NGO'              THEN 1 ELSE 0 END) AS ngo_donors,
    SUM(CASE WHEN dn.donor_type = 'International Org' THEN 1 ELSE 0 END) AS international_donors,
    SUM(CASE WHEN dn.donor_type = 'Anonymous'        THEN 1 ELSE 0 END) AS anonymous_donors

FROM disasters d
LEFT JOIN donations dn ON d.disaster_id = dn.disaster_id
GROUP BY d.disaster_id
ORDER BY total_monetary_inr DESC;
