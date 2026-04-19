-- ╔══════════════════════════════════════════════════════════════╗
-- ║     DISASTER RELIEF COORDINATION SYSTEM — SEED DATA         ║
-- ║                                                              ║
-- ║  File    : 02_seed_data.sql                                  ║
-- ║  Purpose : Populates the database with realistic sample      ║
-- ║            data for testing & demonstration.                  ║
-- ║  Depends : 01_schema.sql must be executed first.             ║
-- ║                                                              ║
-- ║  Data Inserted:                                              ║
-- ║    • 3 disasters   (1 Active/Critical, 1 Active/High,        ║
-- ║                      1 Resolved)                             ║
-- ║    • 8 relief camps (3 Assam, 3 TN, 2 Gujarat-closed)       ║
-- ║    • 55 victims    (across all priorities & statuses)         ║
-- ║    • 6 rescue teams (NDRF, Army, Red Cross, MSF, etc.)      ║
-- ║    • 20 volunteers  (varied skills & availability)           ║
-- ║    • 15 volunteer assignments                                ║
-- ║    • 10 resource types                                       ║
-- ║    • 42 camp resource inventory records                      ║
-- ║    • 32 resource distributions                               ║
-- ║    • 15 donations (Corporate, Govt, NGO, Individual, etc.)  ║
-- ║    • 7 alerts & notifications                                ║
-- ║    • 12 activity log entries                                 ║
-- ║                                                              ║
-- ║  NOTE: Victim INSERTs will fire BEFORE and AFTER INSERT      ║
-- ║  triggers, automatically updating camp occupancies.           ║
-- ╚══════════════════════════════════════════════════════════════╝

USE disaster_relief_db;

-- ────────────────────────────────────────
-- DISASTERS (3)
-- ────────────────────────────────────────
INSERT INTO disasters (disaster_name, disaster_type, severity_level, location_state, location_district, location_coordinates, start_date, end_date, status, estimated_affected_population, description) VALUES
('Assam Floods 2025',         'Flood',      'Critical', 'Assam',       'Kamrup',    '26.1445,91.7362', '2025-06-15', NULL,         'Active',   620000, 'Devastating floods caused by early monsoon and Brahmaputra overflow. Multiple districts submerged with widespread displacement and infrastructure damage.'),
('Tamil Nadu Cyclone 2025',   'Cyclone',    'High',     'Tamil Nadu',  'Chennai',   '13.0827,80.2707', '2025-07-20', NULL,         'Active',   480000, 'Severe cyclonic storm Nivar making landfall near Chennai with wind speeds exceeding 130 kmph. Coastal areas heavily impacted.'),
('Gujarat Earthquake 2024',   'Earthquake', 'High',     'Gujarat',     'Kutch',     '23.2420,69.6669', '2024-09-10', '2024-11-15', 'Resolved', 175000, 'Magnitude 6.4 earthquake in the Kutch region causing significant structural damage. Relief operations completed.');

-- ────────────────────────────────────────
-- RELIEF CAMPS (8)
-- ────────────────────────────────────────
INSERT INTO relief_camps (disaster_id, camp_name, camp_type, location_address, location_district, total_capacity, current_occupancy, camp_status, camp_manager_name, camp_contact_phone, opened_date, closed_date) VALUES
-- Assam Floods (disaster_id=1) — 3 camps
(1, 'Guwahati Central Relief Camp',    'Multi-Purpose',            'Nehru Stadium, Guwahati, Kamrup',              'Kamrup',    600,  0, 'Operational', 'Bhaskar Das',        '9854000001', '2025-06-16', NULL),
(1, 'Barpeta Flood Shelter',           'Temporary Shelter',        'Government High School, Barpeta Town',         'Barpeta',   400,  0, 'Operational', 'Anupama Deka',       '9854000002', '2025-06-17', NULL),
(1, 'Kamrup Medical Camp',             'Medical Camp',             'District Hospital Annex, Amingaon',            'Kamrup',    200,  0, 'Operational', 'Dr. Hemanta Sarma',  '9854000003', '2025-06-17', NULL),

-- Tamil Nadu Cyclone (disaster_id=2) — 3 camps
(2, 'Marina Community Relief Center',  'Multi-Purpose',            'Corporation School, Triplicane, Chennai',      'Chennai',   800,  0, 'Operational', 'Karthik Rajan',      '9944000001', '2025-07-20', NULL),
(2, 'Adyar Emergency Shelter',         'Temporary Shelter',        'Government Arts College, Adyar',               'Chennai',   500,  0, 'Operational', 'Meena Sundaram',     '9944000002', '2025-07-21', NULL),
(2, 'Tambaram Food & Medical Hub',     'Food Distribution Center', 'Railway Community Hall, Tambaram',             'Chennai',   350,  0, 'Operational', 'Dr. Bala Murugan',   '9944000003', '2025-07-21', NULL),

-- Gujarat Earthquake (disaster_id=3) — 2 camps (Closed)
(3, 'Bhuj Central Relief Camp',        'Multi-Purpose',            'Stadium Ground, Bhuj, Kutch',                  'Kutch',     700,  0, 'Closed',      'Amit Patel',         '9823000001', '2024-09-10', '2024-11-15'),
(3, 'Anjar Medical Camp',              'Medical Camp',             'Civil Hospital Extension, Anjar',              'Kutch',     250,  0, 'Closed',      'Dr. Rekha Shah',     '9823000002', '2024-09-11', '2024-11-10');


-- ────────────────────────────────────────
-- VICTIMS (55)
-- ────────────────────────────────────────

-- === ASSAM FLOODS — Camp 1: Guwahati Central (20 victims) ===
INSERT INTO victims (disaster_id, camp_id, full_name, age, gender, contact_phone, family_size, medical_condition, priority_level, status, rescue_date, special_needs) VALUES
(1, 1, 'Rajesh Borah',         42, 'Male',   '9854100001', 5, NULL,                                  'Medium',   'In Camp',      '2025-06-16 08:00:00', NULL),
(1, 1, 'Kamala Devi',          75, 'Female', '9854100002', 2, 'Hypertension, partial paralysis',     'Critical', 'In Camp',      '2025-06-16 09:30:00', 'Wheelchair, BP medication, nurse attendant'),
(1, 1, 'Aminul Haque',        35, 'Male',   '9854100003', 6, NULL,                                  'Medium',   'In Camp',      '2025-06-16 10:00:00', NULL),
(1, 1, 'Priyanka Sharma',     28, 'Female', '9854100004', 3, 'Pregnant, 8 months',                  'Critical', 'In Camp',      '2025-06-16 11:00:00', 'Prenatal vitamins, medical monitoring, ambulance on standby'),
(1, 1, 'Hiranya Kalita',      65, 'Male',   '9854100005', 2, 'Diabetic, insulin dependent',         'High',     'In Camp',      '2025-06-16 13:00:00', 'Insulin vials, glucose monitor'),
(1, 1, 'Manju Bora',          22, 'Female', '9854100006', 1, NULL,                                  'Low',      'In Camp',      '2025-06-16 14:00:00', NULL),
(1, 1, 'Tarun Das',           50, 'Male',   '9854100007', 4, 'Fractured right arm',                 'High',     'Hospitalized', '2025-06-16 15:30:00', 'Orthopaedic cast, painkillers'),
(1, 1, 'Baby Rina',            1, 'Female', NULL,          4, 'Severe dehydration, fever',           'Critical', 'In Camp',      '2025-06-17 06:00:00', 'Infant formula, pediatric care, ORS'),
(1, 1, 'Gopal Nath',          55, 'Male',   '9854100009', 3, 'Chronic bronchitis',                  'High',     'In Camp',      '2025-06-17 07:30:00', 'Inhaler, respiratory medication'),
(1, 1, 'Anjali Baruah',       30, 'Female', '9854100010', 2, NULL,                                  'Medium',   'In Camp',      '2025-06-17 08:00:00', NULL),
(1, 1, 'Dipak Saikia',        40, 'Male',   '9854100011', 5, NULL,                                  'Medium',   'In Camp',      '2025-06-17 09:00:00', NULL),
(1, 1, 'Rupali Gogoi',        18, 'Female', '9854100012', 1, 'Minor cuts and bruises',              'Low',      'In Camp',      '2025-06-17 10:00:00', NULL),

-- === ASSAM FLOODS — Camp 2: Barpeta Flood Shelter (10 victims) ===
(1, 2, 'Nabin Choudhury',     48, 'Male',   '9854100013', 7, NULL,                                  'Medium',   'In Camp',      '2025-06-17 08:00:00', NULL),
(1, 2, 'Jyotsna Devi',        70, 'Female', '9854100014', 1, 'Heart condition, pacemaker',          'Critical', 'In Camp',      '2025-06-17 09:00:00', 'Cardiac medication, ECG monitoring'),
(1, 2, 'Rahim Ahmed',         33, 'Male',   '9854100015', 4, 'Deep wound on left leg',              'High',     'In Camp',      '2025-06-17 10:30:00', 'Wound dressing, antibiotics'),
(1, 2, 'Sunita Barman',       25, 'Female', '9854100016', 2, NULL,                                  'Low',      'In Camp',      '2025-06-17 11:00:00', NULL),
(1, 2, 'Baby Arjun',           3, 'Male',   NULL,          5, 'Malnutrition, fever',                 'Critical', 'In Camp',      '2025-06-17 12:00:00', 'Baby formula, pediatric supplements'),
(1, 2, 'Rajen Deka',          60, 'Male',   '9854100018', 3, 'Kidney disease, needs dialysis',      'Critical', 'Hospitalized', '2025-06-17 14:00:00', 'Dialysis access, special transport'),
(1, NULL, 'Kamal Nath',       38, 'Male',   '9854100019', 1, NULL,                                  'Medium',   'Missing',      NULL,                   NULL),
(1, NULL, 'Parveen Begum',    45, 'Female', '9854100020', 3, NULL,                                  'Medium',   'Missing',      NULL,                   NULL),

-- === ASSAM FLOODS — Camp 3: Kamrup Medical Camp (3 victims) ===
(1, 3, 'Dr. (Patient) Mohan', 55, 'Male',   '9854100021', 1, 'Snake bite during evacuation',        'Critical', 'In Camp',      '2025-06-18 07:00:00', 'Antivenom, ICU monitoring'),
(1, 3, 'Lakhi Barua',         62, 'Female', '9854100022', 2, 'Pneumonia from flood exposure',       'High',     'In Camp',      '2025-06-18 09:00:00', 'Antibiotics, oxygen support'),
(1, 3, 'Ratul Ahmed',         10, 'Male',   NULL,          3, 'Diarrheal disease, dehydration',      'High',     'In Camp',      '2025-06-18 10:00:00', 'ORS, IV fluids');

-- === TAMIL NADU CYCLONE — Camp 4: Marina Community (12 victims) ===
INSERT INTO victims (disaster_id, camp_id, full_name, age, gender, contact_phone, family_size, medical_condition, priority_level, status, rescue_date, special_needs) VALUES
(2, 4, 'Murugan Selvam',      38, 'Male',   '9944100001', 6, NULL,                                  'Medium',   'In Camp',      '2025-07-20 16:00:00', NULL),
(2, 4, 'Padma Lakshmi',       72, 'Female', '9944100002', 1, 'Asthma, respiratory distress',        'Critical', 'In Camp',      '2025-07-20 17:00:00', 'Nebulizer, inhaler, oxygen cylinder'),
(2, 4, 'Karthik S.',          42, 'Male',   '9944100003', 4, 'Crush injury — collapsed wall',       'Critical', 'Hospitalized', '2025-07-20 18:00:00', 'Emergency surgery, ICU'),
(2, 4, 'Selvi Devi',          29, 'Female', '9944100004', 3, NULL,                                  'Medium',   'In Camp',      '2025-07-20 19:00:00', NULL),
(2, 4, 'Baby Thara',           2, 'Female', NULL,          4, 'High fever, crying continuously',     'Critical', 'In Camp',      '2025-07-21 06:00:00', 'Infant formula, pediatric care'),
(2, 4, 'Ravi Chandran',       58, 'Male',   '9944100006', 2, 'Hypertension, chest pain',            'High',     'In Camp',      '2025-07-21 07:00:00', 'Cardiac medication, monitoring'),
(2, 4, 'Janaki Ammal',        82, 'Female', '9944100007', 1, 'Bed-ridden, dementia',                'Critical', 'In Camp',      '2025-07-21 08:00:00', 'Bed, adult diapers, nurse attendant'),
(2, 4, 'Arun Kumar T.',       25, 'Male',   '9944100008', 1, NULL,                                  'Low',      'Rescued',      '2025-07-21 09:00:00', NULL),
(2, 4, 'Lakshmi Narayanan',   45, 'Male',   '9944100009', 5, 'Minor head laceration',               'Medium',   'In Camp',      '2025-07-21 10:00:00', NULL),
(2, 4, 'Meenakshi A.',        34, 'Female', '9944100010', 3, NULL,                                  'Low',      'In Camp',      '2025-07-21 11:00:00', NULL),
(2, 4, 'Shanmugam P.',        67, 'Male',   '9944100011', 2, 'Diabetic, foot ulcer from floodwater','High',     'In Camp',      '2025-07-21 12:00:00', 'Diabetic wound care, insulin'),
(2, 4, 'Kavitha R.',          20, 'Female', '9944100012', 1, NULL,                                  'Low',      'In Camp',      '2025-07-21 13:00:00', NULL);

-- === TAMIL NADU CYCLONE — Camp 5: Adyar Emergency (5 victims) ===
INSERT INTO victims (disaster_id, camp_id, full_name, age, gender, contact_phone, family_size, medical_condition, priority_level, status, rescue_date, special_needs) VALUES
(2, 5, 'Vijay Kumar',         40, 'Male',   '9944100013', 5, NULL,                                  'Medium',   'In Camp',      '2025-07-21 08:00:00', NULL),
(2, 5, 'Saraswathi D.',       68, 'Female', '9944100014', 2, 'Arthritis, mobility impaired',        'High',     'In Camp',      '2025-07-21 09:00:00', 'Wheelchair, pain medication'),
(2, 5, 'Mohammed Rafiq',      30, 'Male',   '9944100015', 4, 'Fractured ribs from debris',          'High',     'Hospitalized', '2025-07-21 10:00:00', 'Painkillers, chest bandage'),
(2, 5, 'Priya Natarajan',     26, 'Female', '9944100016', 2, 'Pregnant, 6 months',                  'Critical', 'In Camp',      '2025-07-21 11:00:00', 'Prenatal care, folic acid, ultrasound'),
(2, 5, 'Ganesh M.',           15, 'Male',   '9944100017', 3, 'Sprained ankle',                      'Low',      'In Camp',      '2025-07-21 12:00:00', 'Crepe bandage');

-- === TAMIL NADU CYCLONE — Camp 6: Tambaram (3 victims) ===
INSERT INTO victims (disaster_id, camp_id, full_name, age, gender, contact_phone, family_size, medical_condition, priority_level, status, rescue_date, special_needs) VALUES
(2, 6, 'Sundar Rajan',        50, 'Male',   '9944100018', 4, NULL,                                  'Medium',   'In Camp',      '2025-07-21 14:00:00', NULL),
(2, 6, 'Rani Petchimuthu',    35, 'Female', '9944100019', 3, NULL,                                  'Low',      'In Camp',      '2025-07-22 08:00:00', NULL),
(2, 6, 'Arumugam K.',         78, 'Male',   '9944100020', 1, 'COPD, oxygen dependent',              'Critical', 'In Camp',      '2025-07-22 09:00:00', 'Oxygen concentrator, nebulizer');


-- ────────────────────────────────────────
-- RESCUE TEAMS (6)
-- ────────────────────────────────────────
INSERT INTO rescue_teams (disaster_id, team_name, team_type, organization, team_leader_name, team_leader_contact, member_count, deployment_status, deployment_date, area_assigned) VALUES
-- Assam Floods
(1, 'NDRF Battalion 12 Alpha',     'Search and Rescue',   'NDRF',                    'Col. Vikram Borah',     '9800100001', 45, 'On Mission', '2025-06-16 06:00:00', 'Kamrup Metropolitan, Guwahati'),
(1, 'Indian Army 57 Engineer Regt','Engineering',          'Indian Army',             'Maj. Prashant Singh',   '9800100002', 30, 'Deployed',   '2025-06-17 08:00:00', 'Barpeta Road and Bridge Repair'),
(1, 'Red Cross Medical Team NE',   'Medical',             'Indian Red Cross Society','Dr. Nandita Baruah',    '9800100003', 15, 'Deployed',   '2025-06-17 10:00:00', 'Kamrup District Hospitals'),

-- Tamil Nadu Cyclone
(2, 'NDRF Battalion 4 Bravo',      'Search and Rescue',   'NDRF',                    'Col. Ramu Pillai',      '9800100004', 50, 'On Mission', '2025-07-20 14:00:00', 'Marina Beach, Triplicane Coast'),
(2, 'TN State DRF Unit 7',         'Evacuation',          'TN State DRF',            'SP Karthik Velmurugan', '9800100005', 35, 'Deployed',   '2025-07-20 15:00:00', 'Adyar, Velachery, Tambaram'),
(2, 'MSF Emergency Medical India', 'Medical',             'Médecins Sans Frontières','Dr. Sarah Johnson',     '9800100006', 20, 'Deployed',   '2025-07-21 09:00:00', 'Chennai Government Hospital');


-- ────────────────────────────────────────
-- VOLUNTEERS (20)
-- ────────────────────────────────────────
INSERT INTO volunteers (full_name, age, gender, contact_phone, contact_email, skills, availability_status, blood_group, id_proof_type, id_proof_number) VALUES
('Aditya Sharma',       27, 'Male',   '9900100001', 'aditya.sharma@gmail.com',    'First Aid,Driving,Swimming',           'Assigned',   'O+',  'Aadhaar', '1234-5678-0001'),
('Sneha Reddy',         24, 'Female', '9900100002', 'sneha.reddy@gmail.com',      'Medical,First Aid,Counseling',         'Assigned',   'A+',  'Aadhaar', '1234-5678-0002'),
('Mohammed Irfan',      32, 'Male',   '9900100003', 'irfan.m@gmail.com',          'Cooking,Driving',                      'Assigned',   'B+',  'Voter ID','IRF9876543'),
('Divya Menon',         29, 'Female', '9900100004', 'divya.menon@gmail.com',      'Counseling,Communication',             'Assigned',   'AB+', 'Aadhaar', '1234-5678-0004'),
('Rahul Gupta',         35, 'Male',   '9900100005', 'rahul.gupta@gmail.com',      'Construction,Driving,Swimming',        'Assigned',   'O-',  'PAN',     'ABCPG1234F'),
('Priya Iyer',          26, 'Female', '9900100006', 'priya.iyer@gmail.com',       'First Aid,Medical',                    'Available',  'A-',  'Aadhaar', '1234-5678-0006'),
('Vikram Singh',        40, 'Male',   '9900100007', 'vikram.s@gmail.com',         'Driving,Construction,Communication',   'Assigned',   'B-',  'Driving License', 'DL-142011001'),
('Ananya Das',          23, 'Female', '9900100008', 'ananya.das@gmail.com',       'IT Support,Communication',             'Assigned',   'O+',  'Aadhaar', '1234-5678-0008'),
('Sunil Yadav',         38, 'Male',   '9900100009', 'sunil.yadav@gmail.com',      'Cooking,First Aid',                    'Available',  'A+',  'Voter ID','SYD6543210'),
('Meghna Bose',         31, 'Female', '9900100010', 'meghna.bose@gmail.com',      'Medical,Counseling,First Aid',         'Assigned',   'B+',  'Aadhaar', '1234-5678-0010'),
('Karan Malhotra',      28, 'Male',   '9900100011', 'karan.m@gmail.com',          'Swimming,First Aid,Driving',           'Available',  'AB-', 'PAN',     'FGHKM5678K'),
('Fatima Sheikh',       33, 'Female', '9900100012', 'fatima.sheikh@gmail.com',    'Cooking,Counseling',                   'Inactive',   'O+',  'Aadhaar', '1234-5678-0012'),
('Arjun Nair',          30, 'Male',   '9900100013', 'arjun.nair@gmail.com',       'IT Support,Communication,Driving',     'Assigned',   'A+',  'Aadhaar', '1234-5678-0013'),
('Pooja Thakur',        25, 'Female', '9900100014', 'pooja.thakur@gmail.com',     'First Aid,Cooking,Other',              'Available',  'B-',  'Voter ID','PTH1234567'),
('Deepak Joshi',        45, 'Male',   '9900100015', 'deepak.joshi@gmail.com',     'Construction,Driving',                 'On Leave',   'O-',  'Driving License', 'RJ-142013005'),
('Ritu Kumari',         27, 'Female', '9900100016', 'ritu.kumari@gmail.com',      'Medical,First Aid,Swimming',           'Assigned',   'A+',  'Aadhaar', '1234-5678-0016'),
('Sanjay Patel',        36, 'Male',   '9900100017', 'sanjay.patel@gmail.com',     'Driving,Construction,Communication',   'Assigned',   'B+',  'PAN',     'DEFSP7890L'),
('Neha Kapoor',         24, 'Female', '9900100018', 'neha.kapoor@gmail.com',      'Counseling,Communication,IT Support',  'Available',  'AB+', 'Aadhaar', '1234-5678-0018'),
('Prakash Rao',         42, 'Male',   '9900100019', 'prakash.rao@gmail.com',      'Cooking,Driving,First Aid',            'Assigned',   'O+',  'Voter ID','PRO9871234'),
('Amrita Sen',          29, 'Female', '9900100020', 'amrita.sen@gmail.com',       'Medical,Counseling',                   'Assigned',   'A-',  'Aadhaar', '1234-5678-0020');


-- ────────────────────────────────────────
-- VOLUNTEER ASSIGNMENTS (15)
-- ────────────────────────────────────────
INSERT INTO volunteer_assignments (volunteer_id, disaster_id, camp_id, team_id, role_assigned, shift_start, shift_end, assignment_status) VALUES
-- Assam Floods assignments
(1,  1, 1,    NULL, 'Search & Rescue Support',    '2025-06-16 06:00:00', '2025-06-16 18:00:00', 'Completed'),
(1,  1, 1,    NULL, 'Camp Logistics Coordinator',  '2025-06-17 06:00:00', NULL,                  'Active'),
(2,  1, 3,    NULL, 'Medical Assistant',           '2025-06-17 08:00:00', NULL,                  'Active'),
(3,  1, 1,    NULL, 'Food Distribution Helper',    '2025-06-17 07:00:00', '2025-06-19 19:00:00', 'Completed'),
(4,  1, 1,    NULL, 'Trauma Counselor',            '2025-06-18 09:00:00', NULL,                  'Active'),
(10, 1, 2,    NULL, 'Medical Counselor',           '2025-06-18 08:00:00', NULL,                  'Active'),
(16, 1, 3,    3,    'Medical Support Swimmer',     '2025-06-17 06:00:00', NULL,                  'Active'),

-- Tamil Nadu Cyclone assignments
(5,  2, 4,    NULL, 'Debris Clearing & Repair',    '2025-07-20 16:00:00', NULL,                  'Active'),
(7,  2, 4,    4,    'Evacuation Driver',           '2025-07-20 14:00:00', '2025-07-22 20:00:00', 'Completed'),
(8,  2, 6,    NULL, 'IT & Communication Setup',    '2025-07-21 08:00:00', NULL,                  'Active'),
(13, 2, 5,    NULL, 'Camp Records Manager',        '2025-07-21 10:00:00', NULL,                  'Active'),
(17, 2, 4,    NULL, 'Infrastructure Repair',       '2025-07-21 07:00:00', NULL,                  'Active'),
(19, 2, 6,    NULL, 'Food Distribution Cook',      '2025-07-21 06:00:00', NULL,                  'Active'),
(20, 2, 5,    6,    'Medical Counselor',           '2025-07-21 09:00:00', NULL,                  'Active'),

-- Cross-disaster
(3,  2, 6,    NULL, 'Food Distribution Helper',    '2025-07-22 07:00:00', '2025-07-24 19:00:00', 'Completed');


-- ────────────────────────────────────────
-- RESOURCES (10 types)
-- ────────────────────────────────────────
INSERT INTO resources (resource_name, resource_category, unit_of_measurement, is_perishable, shelf_life_days) VALUES
('Rice (25 kg bag)',           'Food',          'bags',     FALSE, 365),
('Water Bottles (1L)',         'Water',         'bottles',  FALSE, 180),
('Paracetamol 500mg',         'Medicine',      'strips',   FALSE, 730),
('Tents (4-person)',           'Shelter',       'units',    FALSE, NULL),
('Blankets (Wool)',            'Clothing',      'units',    FALSE, NULL),
('ORS Packets',                'Medicine',      'packets',  FALSE, 730),
('Antibiotics (Amoxicillin)',  'Medicine',      'strips',   FALSE, 545),
('Baby Formula (400g tin)',    'Baby Supplies', 'tins',     TRUE,   90),
('Tarpaulin Sheet (12x18)',    'Shelter',       'units',    FALSE, NULL),
('First Aid Kits',             'Medicine',      'kits',     FALSE, NULL);


-- ────────────────────────────────────────
-- CAMP RESOURCES (inventory at all active camps)
-- ────────────────────────────────────────
INSERT INTO camp_resources (camp_id, resource_id, quantity_available, quantity_reserved, minimum_required, last_restocked_at) VALUES
-- Camp 1: Guwahati Central Relief Camp
(1, 1,    60.00,  10.00,  80.00, '2025-06-18 14:00:00'),  -- Rice (LOW!)
(1, 2,  1500.00, 200.00, 600.00, '2025-06-19 09:00:00'),  -- Water
(1, 3,   250.00,  30.00, 100.00, '2025-06-18 14:00:00'),  -- Paracetamol
(1, 4,    40.00,  10.00,  30.00, '2025-06-17 12:00:00'),  -- Tents
(1, 5,   200.00,  30.00, 100.00, '2025-06-18 14:00:00'),  -- Blankets
(1, 6,   400.00,  50.00, 200.00, '2025-06-18 14:00:00'),  -- ORS
(1, 7,   100.00,  15.00,  50.00, '2025-06-18 14:00:00'),  -- Antibiotics
(1, 8,    15.00,   5.00,  20.00, '2025-06-18 14:00:00'),  -- Baby Formula (LOW!)
(1, 9,    80.00,  20.00,  50.00, '2025-06-17 12:00:00'),  -- Tarpaulin
(1,10,    20.00,   5.00,  10.00, '2025-06-17 12:00:00'),  -- First Aid Kits

-- Camp 2: Barpeta Flood Shelter
(2, 1,    30.00,   5.00,  50.00, '2025-06-18 15:00:00'),  -- Rice (LOW!)
(2, 2,   600.00, 100.00, 400.00, '2025-06-19 10:00:00'),  -- Water
(2, 3,   100.00,  10.00,  60.00, '2025-06-18 15:00:00'),  -- Paracetamol
(2, 5,    50.00,  10.00,  60.00, '2025-06-18 10:00:00'),  -- Blankets (LOW!)
(2, 6,   150.00,  20.00, 100.00, '2025-06-18 15:00:00'),  -- ORS
(2, 8,     5.00,   2.00,  15.00, '2025-06-18 15:00:00'),  -- Baby Formula (LOW!)
(2, 9,    30.00,   5.00,  25.00, '2025-06-17 12:00:00'),  -- Tarpaulin
(2,10,     8.00,   2.00,  10.00, '2025-06-17 12:00:00'),  -- First Aid (LOW!)

-- Camp 3: Kamrup Medical Camp
(3, 3,   300.00,  40.00,  80.00, '2025-06-18 16:00:00'),  -- Paracetamol
(3, 6,   500.00,  30.00, 150.00, '2025-06-18 16:00:00'),  -- ORS
(3, 7,   200.00,  20.00,  60.00, '2025-06-18 16:00:00'),  -- Antibiotics
(3,10,    15.00,   3.00,   8.00, '2025-06-18 16:00:00'),  -- First Aid Kits

-- Camp 4: Marina Community Relief Center
(4, 1,   120.00,  20.00, 100.00, '2025-07-22 08:00:00'),  -- Rice
(4, 2,  3500.00, 500.00,1000.00, '2025-07-22 10:00:00'),  -- Water
(4, 3,   400.00,  30.00, 150.00, '2025-07-22 08:00:00'),  -- Paracetamol
(4, 4,    60.00,  15.00,  40.00, '2025-07-21 12:00:00'),  -- Tents
(4, 5,   300.00,  50.00, 150.00, '2025-07-21 14:00:00'),  -- Blankets
(4, 6,   600.00,  40.00, 250.00, '2025-07-22 08:00:00'),  -- ORS
(4, 7,   150.00,  20.00,  60.00, '2025-07-22 08:00:00'),  -- Antibiotics
(4, 8,    12.00,   4.00,  15.00, '2025-07-22 08:00:00'),  -- Baby Formula (LOW!)
(4, 9,   100.00,  25.00,  50.00, '2025-07-21 12:00:00'),  -- Tarpaulin
(4,10,    30.00,   8.00,  15.00, '2025-07-21 12:00:00'),  -- First Aid Kits

-- Camp 5: Adyar Emergency Shelter
(5, 1,    45.00,   5.00,  60.00, '2025-07-22 09:00:00'),  -- Rice (LOW!)
(5, 2,  1200.00, 150.00, 500.00, '2025-07-22 10:00:00'),  -- Water
(5, 5,   120.00,  20.00,  80.00, '2025-07-21 14:00:00'),  -- Blankets
(5, 6,   200.00,  15.00, 100.00, '2025-07-22 09:00:00'),  -- ORS
(5, 9,    40.00,  10.00,  30.00, '2025-07-21 12:00:00'),  -- Tarpaulin
(5,10,    10.00,   2.00,   8.00, '2025-07-21 12:00:00'),  -- First Aid Kits

-- Camp 6: Tambaram Food & Medical Hub
(6, 1,    35.00,   5.00,  40.00, '2025-07-22 08:00:00'),  -- Rice (LOW!)
(6, 2,   800.00, 100.00, 300.00, '2025-07-22 10:00:00'),  -- Water
(6, 3,   180.00,  15.00,  50.00, '2025-07-22 08:00:00'),  -- Paracetamol
(6, 6,   250.00,  20.00, 100.00, '2025-07-22 08:00:00'),  -- ORS
(6, 7,    80.00,  10.00,  30.00, '2025-07-22 08:00:00'),  -- Antibiotics
(6,10,    12.00,   3.00,   6.00, '2025-07-22 08:00:00');  -- First Aid Kits


-- ────────────────────────────────────────
-- RESOURCE DISTRIBUTIONS (32)
-- ────────────────────────────────────────
INSERT INTO resource_distributions (camp_resource_id, victim_id, distributed_by_volunteer_id, quantity_distributed, distribution_date, priority_at_distribution, notes) VALUES
-- Guwahati Central (camp 1) distributions
(1,  1,  3,  2.00, '2025-06-17 12:00:00', 'Medium',   'Rice for family of 5'),
(2,  1,  3, 10.00, '2025-06-17 12:00:00', 'Medium',   'Water bottles for family'),
(6,  1,  3,  2.00, '2025-06-17 12:05:00', 'Medium',   'ORS packets'),
(1,  2,  3,  1.00, '2025-06-17 12:15:00', 'Critical', 'Rice for elderly lady'),
(2,  2,  3,  4.00, '2025-06-17 12:15:00', 'Critical', 'Water bottles'),
(6,  2,  2,  5.00, '2025-06-17 13:00:00', 'Critical', 'ORS — dehydration prevention'),
(5,  2,  2,  2.00, '2025-06-17 13:05:00', 'Critical', 'Blankets for elderly patient'),
(8,  8,  2,  3.00, '2025-06-17 18:00:00', 'Critical', 'Baby formula for 1-year-old Baby Rina'),
(7,  9,  2,  2.00, '2025-06-17 18:30:00', 'High',     'Antibiotics for bronchitis'),
(1,  3,  3,  3.00, '2025-06-17 12:30:00', 'Medium',   'Rice for family of 6'),
(2,  3,  3, 12.00, '2025-06-17 12:30:00', 'Medium',   'Water bottles for larger family'),
(5,  3,  3,  3.00, '2025-06-17 12:35:00', 'Medium',   'Blankets for family'),
(1,  4,  4,  2.00, '2025-06-18 08:00:00', 'Critical', 'Rice for pregnant woman family'),
(2,  4,  4,  6.00, '2025-06-18 08:00:00', 'Critical', 'Extra water for pregnant woman'),
(3,  5,  2,  3.00, '2025-06-18 09:00:00', 'High',     'Paracetamol for diabetic patient'),
(10, 7,  2,  1.00, '2025-06-18 10:00:00', 'High',     'First aid kit for fracture patient — supplementary'),
(1, 11,  3,  2.00, '2025-06-18 11:00:00', 'Medium',   'Rice for family of 5'),

-- Barpeta Shelter (camp 2) distributions
(11, 13, 10,  3.00, '2025-06-18 12:00:00', 'Medium',   'Rice for large family of 7'),
(12, 13, 10,  7.00, '2025-06-18 12:00:00', 'Medium',   'Water for large family'),
(16, 17, 10,  2.00, '2025-06-18 13:00:00', 'Critical', 'Baby formula for malnourished child'),
(15, 15, 10,  3.00, '2025-06-18 13:30:00', 'High',     'ORS for wound patient'),
(14, 14, 10,  2.00, '2025-06-18 14:00:00', 'Critical', 'Blankets for cardiac patient'),
(18, 15, 10,  1.00, '2025-06-18 14:30:00', 'High',     'First aid kit for wound dressing'),

-- Marina Community (camp 4) distributions
(23, 26,  5,  3.00, '2025-07-21 12:00:00', 'Medium',   'Rice for family of 6'),
(24, 26,  5, 12.00, '2025-07-21 12:00:00', 'Medium',   'Water bottles for family'),
(28, 27,  5,  5.00, '2025-07-21 13:00:00', 'Critical', 'ORS for asthma patient'),
(30, 30,  5,  3.00, '2025-07-21 13:30:00', 'Critical', 'Baby formula for infant'),
(25, 31, 17,  3.00, '2025-07-21 14:00:00', 'High',     'Paracetamol for chest pain patient'),
(27, 32, 17,  2.00, '2025-07-21 14:30:00', 'Critical', 'Blankets for bed-ridden elderly'),
(29, 36, 17,  2.00, '2025-07-21 15:00:00', 'High',     'Antibiotics for diabetic foot ulcer'),
(32, 34, 17,  1.00, '2025-07-21 15:30:00', 'Medium',   'First aid kit for head laceration'),

-- Adyar Emergency (camp 5) distribution
(34, 39, 13,  3.00, '2025-07-22 10:00:00', 'High',     'ORS for arthritic lady');


-- ────────────────────────────────────────
-- DONATIONS (15)
-- ────────────────────────────────────────
INSERT INTO donations (disaster_id, donor_name, donor_type, donation_type, monetary_amount, currency, material_description, donation_date, acknowledgment_sent) VALUES
-- Assam Floods
(1, 'Tata Trusts',                   'Corporate',          'Monetary',  5000000.00, 'INR', NULL,                                                    '2025-06-17', TRUE),
(1, 'Government of India — NDRF',    'Government',         'Both',     25000000.00, 'INR', '500 tarpaulins, 2000 blankets, 50 rescue boats',         '2025-06-16', TRUE),
(1, 'Chief Minister Relief Fund',    'Government',         'Monetary', 10000000.00, 'INR', NULL,                                                    '2025-06-16', TRUE),
(1, 'Indian Red Cross Society',      'NGO',                'Material',        0.00, 'INR', '200 First-Aid kits, 1000 ORS packets, medical supplies', '2025-06-18', TRUE),
(1, 'Rajeev Chandrasekhar',          'Individual',         'Monetary',   100000.00, 'INR', NULL,                                                    '2025-06-19', TRUE),
(1, 'Anonymous Well-Wisher',         'Anonymous',          'Monetary',   250000.00, 'INR', NULL,                                                    '2025-06-20', FALSE),

-- Tamil Nadu Cyclone
(2, 'Infosys Foundation',            'Corporate',          'Monetary',  8000000.00, 'INR', NULL,                                                    '2025-07-21', TRUE),
(2, 'Tamil Nadu CM Relief Fund',     'Government',         'Monetary', 15000000.00, 'INR', NULL,                                                    '2025-07-20', TRUE),
(2, 'UNICEF India',                  'International Org',  'Both',      3000000.00, 'USD', 'Water purification tablets, baby supplies, hygiene kits', '2025-07-22', TRUE),
(2, 'Wipro Cares Foundation',        'Corporate',          'Material',        0.00, 'INR', '500 hygiene kits, 1000 mosquito nets, 200 blankets',     '2025-07-23', FALSE),
(2, 'Sundaram Pillai',               'Individual',         'Monetary',    50000.00, 'INR', NULL,                                                    '2025-07-22', TRUE),

-- Gujarat Earthquake (resolved)
(3, 'Adani Foundation',              'Corporate',          'Monetary', 10000000.00, 'INR', NULL,                                                    '2024-09-11', TRUE),
(3, 'Gujarat CM Relief Fund',        'Government',         'Monetary', 20000000.00, 'INR', NULL,                                                    '2024-09-10', TRUE),
(3, 'Goonj NGO',                     'NGO',                'Material',        0.00, 'INR', 'Clothing, dignity kits, school supplies, cookware',      '2024-09-15', TRUE),
(3, 'World Bank Emergency Fund',     'International Org',  'Monetary',  5000000.00, 'USD', NULL,                                                    '2024-09-12', TRUE);


-- ────────────────────────────────────────
-- ALERTS AND NOTIFICATIONS (7)
-- ────────────────────────────────────────
INSERT INTO alerts_and_notifications (disaster_id, camp_id, alert_type, severity, message, is_resolved, generated_at, resolved_at) VALUES
(1, 1,    'Low Resource',    'Warning',  'LOW STOCK: Rice at Guwahati Central Relief Camp — Available: 60 bags, Minimum: 80 bags. Immediate restocking needed.',              FALSE, '2025-06-19 08:00:00', NULL),
(1, 2,    'Low Resource',    'Warning',  'LOW STOCK: Baby Formula at Barpeta Flood Shelter — Available: 5 tins, Minimum: 15 tins. Critical — infants in camp.',                FALSE, '2025-06-19 08:00:00', NULL),
(1, NULL, 'Critical Victim', 'Critical', 'Baby Rina (victim_id=8), 1 year old, severe dehydration & fever — requires immediate pediatric ICU care.',                           FALSE, '2025-06-17 06:30:00', NULL),
(1, NULL, 'New Disaster',    'Info',     'Assam Floods 2025 activated — Kamrup, Barpeta districts. Estimated affected: 620,000.',                                              TRUE,  '2025-06-15 18:00:00', '2025-06-15 18:30:00'),
(1, NULL, 'Team Deployed',   'Info',     'NDRF Battalion 12 Alpha deployed to Kamrup Metropolitan, Guwahati.',                                                                  TRUE,  '2025-06-16 06:15:00', '2025-06-16 06:30:00'),
(2, 4,    'Low Resource',    'Warning',  'LOW STOCK: Baby Formula at Marina Community Relief Center — Available: 12 tins, Minimum: 15 tins.',                                  FALSE, '2025-07-22 09:00:00', NULL),
(2, 5,    'Low Resource',    'Warning',  'LOW STOCK: Rice at Adyar Emergency Shelter — Available: 45 bags, Minimum: 60 bags. Restocking required.',                            FALSE, '2025-07-22 10:00:00', NULL);


-- ────────────────────────────────────────
-- ACTIVITY LOG (sample entries)
-- ────────────────────────────────────────
INSERT INTO activity_log (action_type, table_name, record_id, action_description, performed_by, action_timestamp) VALUES
('DISASTER_CREATED',      'disasters',       1, 'Assam Floods 2025 registered as Critical disaster.',                  'System Admin',             '2025-06-15 18:00:00'),
('CAMP_OPENED',           'relief_camps',    1, 'Guwahati Central Relief Camp opened with capacity 600.',              'Bhaskar Das',              '2025-06-16 06:30:00'),
('CAMP_OPENED',           'relief_camps',    2, 'Barpeta Flood Shelter opened with capacity 400.',                     'Anupama Deka',             '2025-06-17 07:00:00'),
('TEAM_DEPLOYED',         'rescue_teams',    1, 'NDRF Battalion 12 Alpha deployed to Kamrup Metropolitan.',            'System Admin',             '2025-06-16 06:00:00'),
('VICTIM_ADMITTED',       'victims',         1, 'Rajesh Borah (family of 5) admitted to Guwahati Central Camp.',       'Volunteer: Aditya Sharma', '2025-06-16 08:00:00'),
('VICTIM_ADMITTED',       'victims',         2, 'Kamala Devi — Critical priority, wheelchair required.',                'Volunteer: Aditya Sharma', '2025-06-16 09:30:00'),
('RESOURCE_DISTRIBUTED',  'resource_distributions', 1, 'Rice (2 bags) distributed to Rajesh Borah family.',            'Volunteer: Mohammed Irfan','2025-06-17 12:00:00'),
('DISASTER_CREATED',      'disasters',       2, 'Tamil Nadu Cyclone 2025 registered as High severity disaster.',       'System Admin',             '2025-07-20 12:00:00'),
('CAMP_OPENED',           'relief_camps',    4, 'Marina Community Relief Center opened with capacity 800.',            'Karthik Rajan',            '2025-07-20 14:30:00'),
('TEAM_DEPLOYED',         'rescue_teams',    4, 'NDRF Battalion 4 Bravo deployed to Marina Beach coast.',              'System Admin',             '2025-07-20 14:00:00'),
('VICTIM_CRITICAL',       'victims',        28, 'Karthik S. — crush injury from collapsed wall, transferred to hospital.', 'Dr. Bala Murugan',    '2025-07-20 18:00:00'),
('RESOURCE_DISTRIBUTED',  'resource_distributions', 24, 'Rice (3 bags) distributed to Murugan Selvam family.',         'Volunteer: Rahul Gupta',   '2025-07-21 12:00:00');
