-- ╔══════════════════════════════════════════════════════════════╗
-- ║     DISASTER RELIEF COORDINATION SYSTEM — DATABASE          ║
-- ║                                                              ║
-- ║  File    : 01_schema.sql                                     ║
-- ║  Purpose : Creates the database and all 12 tables +          ║
-- ║            performance indexes. This is the foundation       ║
-- ║            file and must be executed FIRST.                   ║
-- ║  Engine  : MySQL 8.0+ (InnoDB)                               ║
-- ║  Charset : utf8mb4 / utf8mb4_unicode_ci                      ║
-- ║                                                              ║
-- ║  Tables Created (12):                                        ║
-- ║    1. disasters               – Disaster events              ║
-- ║    2. relief_camps            – Relief camps per disaster     ║
-- ║    3. victims                 – Affected individuals          ║
-- ║    4. rescue_teams            – Rescue / response teams       ║
-- ║    5. volunteers              – Individual volunteers         ║
-- ║    6. volunteer_assignments   – Volunteer shift assignments   ║
-- ║    7. resources               – Master resource types         ║
-- ║    8. camp_resources          – Resource stock at each camp   ║
-- ║    9. resource_distributions  – Distribution log              ║
-- ║   10. donations               – Monetary & material donations ║
-- ║   11. alerts_and_notifications– System-generated alerts       ║
-- ║   12. activity_log            – Audit trail                   ║
-- ║                                                              ║
-- ║  Indexes Created: 25+ composite & single-column indexes      ║
-- ║                                                              ║
-- ║  Execution Order: 01 → 02 → 03 → 04 → 05 → 06              ║
-- ╚══════════════════════════════════════════════════════════════╝

DROP DATABASE IF EXISTS disaster_relief_db;
CREATE DATABASE disaster_relief_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE disaster_relief_db;

-- ============================================================
-- TABLE 1: disasters
-- Tracks each disaster event
-- ============================================================
CREATE TABLE disasters (
    disaster_id               INT AUTO_INCREMENT PRIMARY KEY,
    disaster_name             VARCHAR(200)    NOT NULL,
    disaster_type             ENUM('Flood','Earthquake','Cyclone','Tsunami','Drought',
                                   'Wildfire','Landslide','Pandemic','Other') NOT NULL,
    severity_level            ENUM('Low','Medium','High','Critical') NOT NULL,
    location_state            VARCHAR(100)    NOT NULL,
    location_district         VARCHAR(100)    NOT NULL,
    location_coordinates      VARCHAR(50)     NULL COMMENT 'lat,lng format e.g. 9.9312,76.2673',
    start_date                DATE            NOT NULL,
    end_date                  DATE            NULL COMMENT 'NULL means ongoing',
    status                    ENUM('Active','Contained','Resolved') NOT NULL DEFAULT 'Active',
    estimated_affected_population INT UNSIGNED NULL,
    description               TEXT            NULL,
    created_at                TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- TABLE 2: relief_camps
-- Tracks each relief camp set up for a disaster
-- ============================================================
CREATE TABLE relief_camps (
    camp_id                   INT AUTO_INCREMENT PRIMARY KEY,
    disaster_id               INT             NOT NULL,
    camp_name                 VARCHAR(200)    NOT NULL,
    camp_type                 ENUM('Temporary Shelter','Medical Camp','Food Distribution Center',
                                   'Multi-Purpose') NOT NULL,
    location_address          TEXT            NOT NULL,
    location_district         VARCHAR(100)    NULL,
    total_capacity            INT UNSIGNED    NOT NULL,
    current_occupancy         INT UNSIGNED    NOT NULL DEFAULT 0,
    camp_status               ENUM('Setting Up','Operational','Full','Closed')
                                              NOT NULL DEFAULT 'Setting Up',
    camp_manager_name         VARCHAR(150)    NULL,
    camp_contact_phone        VARCHAR(15)     NULL,
    opened_date               DATE            NOT NULL,
    closed_date               DATE            NULL,
    created_at                TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_camp_disaster
        FOREIGN KEY (disaster_id) REFERENCES disasters(disaster_id)
        ON DELETE CASCADE ON UPDATE CASCADE,

    CONSTRAINT chk_camp_occupancy
        CHECK (current_occupancy <= total_capacity)
) ENGINE=InnoDB;

-- ============================================================
-- TABLE 3: victims
-- Tracks affected individuals / families
-- ============================================================
CREATE TABLE victims (
    victim_id                 INT AUTO_INCREMENT PRIMARY KEY,
    disaster_id               INT             NOT NULL,
    camp_id                   INT             NULL COMMENT 'NULL = not yet assigned to a camp',
    full_name                 VARCHAR(200)    NOT NULL,
    age                       TINYINT UNSIGNED NULL,
    gender                    ENUM('Male','Female','Other') NULL,
    contact_phone             VARCHAR(15)     NULL,
    family_size               SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    medical_condition         TEXT            NULL COMMENT 'Description of injuries / illnesses',
    priority_level            ENUM('Low','Medium','High','Critical') NOT NULL DEFAULT 'Medium',
    status                    ENUM('Rescued','In Camp','Hospitalized','Relocated',
                                   'Deceased','Missing') NOT NULL DEFAULT 'Rescued',
    rescue_date               DATETIME        NULL,
    special_needs             TEXT            NULL COMMENT 'e.g. wheelchair, infant formula, dialysis',
    created_at                TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_victim_disaster
        FOREIGN KEY (disaster_id) REFERENCES disasters(disaster_id)
        ON DELETE CASCADE ON UPDATE CASCADE,

    CONSTRAINT fk_victim_camp
        FOREIGN KEY (camp_id) REFERENCES relief_camps(camp_id)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- TABLE 4: rescue_teams
-- Tracks rescue / response teams
-- ============================================================
CREATE TABLE rescue_teams (
    team_id                   INT AUTO_INCREMENT PRIMARY KEY,
    disaster_id               INT             NOT NULL,
    team_name                 VARCHAR(200)    NOT NULL,
    team_type                 ENUM('Search and Rescue','Medical','Evacuation',
                                   'Supply Distribution','Engineering','Communication') NOT NULL,
    organization              VARCHAR(200)    NULL COMMENT 'e.g. NDRF, Army, Red Cross',
    team_leader_name          VARCHAR(150)    NOT NULL,
    team_leader_contact       VARCHAR(15)     NULL,
    member_count              SMALLINT UNSIGNED NOT NULL,
    deployment_status         ENUM('Standby','Deployed','On Mission','Returned',
                                   'Decommissioned') NOT NULL DEFAULT 'Standby',
    deployment_date           DATETIME        NULL,
    area_assigned             VARCHAR(200)    NULL,
    created_at                TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_team_disaster
        FOREIGN KEY (disaster_id) REFERENCES disasters(disaster_id)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- TABLE 5: volunteers
-- Tracks individual volunteers
-- ============================================================
CREATE TABLE volunteers (
    volunteer_id              INT AUTO_INCREMENT PRIMARY KEY,
    full_name                 VARCHAR(200)    NOT NULL,
    age                       TINYINT UNSIGNED NULL,
    gender                    ENUM('Male','Female','Other') NULL,
    contact_phone             VARCHAR(15)     NOT NULL,
    contact_email             VARCHAR(200)    NULL,
    skills                    SET('First Aid','Driving','Cooking','Counseling','Medical',
                                  'Construction','Communication','IT Support','Swimming','Other') NULL,
    availability_status       ENUM('Available','Assigned','On Leave','Inactive')
                                              NOT NULL DEFAULT 'Available',
    blood_group               ENUM('A+','A-','B+','B-','AB+','AB-','O+','O-') NULL,
    id_proof_type             VARCHAR(50)     NULL,
    id_proof_number           VARCHAR(50)     NULL,
    created_at                TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- TABLE 6: volunteer_assignments
-- Maps volunteers to camps / teams for specific disaster shifts
-- ============================================================
CREATE TABLE volunteer_assignments (
    assignment_id             INT AUTO_INCREMENT PRIMARY KEY,
    volunteer_id              INT             NOT NULL,
    disaster_id               INT             NOT NULL,
    camp_id                   INT             NULL,
    team_id                   INT             NULL,
    role_assigned             VARCHAR(200)    NULL,
    shift_start               DATETIME        NOT NULL,
    shift_end                 DATETIME        NULL,
    assignment_status         ENUM('Active','Completed','Cancelled') NOT NULL DEFAULT 'Active',
    created_at                TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_va_volunteer
        FOREIGN KEY (volunteer_id) REFERENCES volunteers(volunteer_id)
        ON DELETE CASCADE ON UPDATE CASCADE,

    CONSTRAINT fk_va_disaster
        FOREIGN KEY (disaster_id) REFERENCES disasters(disaster_id)
        ON DELETE CASCADE ON UPDATE CASCADE,

    CONSTRAINT fk_va_camp
        FOREIGN KEY (camp_id) REFERENCES relief_camps(camp_id)
        ON DELETE SET NULL ON UPDATE CASCADE,

    CONSTRAINT fk_va_team
        FOREIGN KEY (team_id) REFERENCES rescue_teams(team_id)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- TABLE 7: resources
-- Master inventory of relief resource types
-- ============================================================
CREATE TABLE resources (
    resource_id               INT AUTO_INCREMENT PRIMARY KEY,
    resource_name             VARCHAR(200)    NOT NULL,
    resource_category         ENUM('Food','Water','Medicine','Shelter','Clothing',
                                   'Hygiene Kit','Baby Supplies','Tools',
                                   'Communication Equipment','Other') NOT NULL,
    unit_of_measurement       VARCHAR(50)     NOT NULL COMMENT 'e.g. kg, liters, units, packets',
    is_perishable             BOOLEAN         NOT NULL DEFAULT FALSE,
    shelf_life_days           INT UNSIGNED    NULL,
    created_at                TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- TABLE 8: camp_resources
-- Resource stock at each camp
-- ============================================================
CREATE TABLE camp_resources (
    camp_resource_id          INT AUTO_INCREMENT PRIMARY KEY,
    camp_id                   INT             NOT NULL,
    resource_id               INT             NOT NULL,
    quantity_available        DECIMAL(12,2) UNSIGNED NOT NULL DEFAULT 0,
    quantity_reserved         DECIMAL(12,2) UNSIGNED NOT NULL DEFAULT 0
                              COMMENT 'Allocated but not yet distributed',
    minimum_required          DECIMAL(12,2) UNSIGNED NOT NULL DEFAULT 0
                              COMMENT 'Threshold for low-stock alerts',
    last_restocked_at         DATETIME        NULL,
    created_at                TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_cr_camp
        FOREIGN KEY (camp_id) REFERENCES relief_camps(camp_id)
        ON DELETE CASCADE ON UPDATE CASCADE,

    CONSTRAINT fk_cr_resource
        FOREIGN KEY (resource_id) REFERENCES resources(resource_id)
        ON DELETE CASCADE ON UPDATE CASCADE,

    CONSTRAINT uq_camp_resource
        UNIQUE (camp_id, resource_id)
) ENGINE=InnoDB;

-- ============================================================
-- TABLE 9: resource_distributions
-- Logs every resource distribution event to victims
-- ============================================================
CREATE TABLE resource_distributions (
    distribution_id           INT AUTO_INCREMENT PRIMARY KEY,
    camp_resource_id          INT             NOT NULL,
    victim_id                 INT             NOT NULL,
    distributed_by_volunteer_id INT           NULL,
    quantity_distributed      DECIMAL(12,2) UNSIGNED NOT NULL,
    distribution_date         DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    priority_at_distribution  ENUM('Low','Medium','High','Critical') NULL,
    notes                     TEXT            NULL,
    created_at                TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_rd_camp_resource
        FOREIGN KEY (camp_resource_id) REFERENCES camp_resources(camp_resource_id)
        ON DELETE CASCADE ON UPDATE CASCADE,

    CONSTRAINT fk_rd_victim
        FOREIGN KEY (victim_id) REFERENCES victims(victim_id)
        ON DELETE CASCADE ON UPDATE CASCADE,

    CONSTRAINT fk_rd_volunteer
        FOREIGN KEY (distributed_by_volunteer_id) REFERENCES volunteers(volunteer_id)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- TABLE 10: donations
-- Tracks monetary and material donations
-- ============================================================
CREATE TABLE donations (
    donation_id               INT AUTO_INCREMENT PRIMARY KEY,
    disaster_id               INT             NOT NULL,
    donor_name                VARCHAR(200)    NOT NULL,
    donor_type                ENUM('Individual','Corporate','Government','NGO',
                                   'International Org','Anonymous') NULL,
    donation_type             ENUM('Monetary','Material','Both') NOT NULL,
    monetary_amount           DECIMAL(15,2)   NOT NULL DEFAULT 0,
    currency                  VARCHAR(10)     NOT NULL DEFAULT 'INR',
    material_description      TEXT            NULL,
    donation_date             DATE            NOT NULL,
    acknowledgment_sent       BOOLEAN         NOT NULL DEFAULT FALSE,
    created_at                TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_donation_disaster
        FOREIGN KEY (disaster_id) REFERENCES disasters(disaster_id)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- TABLE 11: alerts_and_notifications
-- System-generated alerts
-- ============================================================
CREATE TABLE alerts_and_notifications (
    alert_id                  INT AUTO_INCREMENT PRIMARY KEY,
    disaster_id               INT             NOT NULL,
    camp_id                   INT             NULL,
    alert_type                ENUM('Camp Full','Low Resource','Critical Victim',
                                   'New Disaster','Team Deployed','Resource Expired',
                                   'Custom') NOT NULL,
    severity                  ENUM('Info','Warning','Critical') NOT NULL,
    message                   TEXT            NOT NULL,
    is_resolved               BOOLEAN         NOT NULL DEFAULT FALSE,
    generated_at              DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at               DATETIME        NULL,

    CONSTRAINT fk_alert_disaster
        FOREIGN KEY (disaster_id) REFERENCES disasters(disaster_id)
        ON DELETE CASCADE ON UPDATE CASCADE,

    CONSTRAINT fk_alert_camp
        FOREIGN KEY (camp_id) REFERENCES relief_camps(camp_id)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- TABLE 12: activity_log
-- Audit log for all major actions in the system
-- ============================================================
CREATE TABLE activity_log (
    log_id                    BIGINT AUTO_INCREMENT PRIMARY KEY,
    action_type               VARCHAR(100)    NOT NULL
                              COMMENT 'e.g. VICTIM_ADMITTED, RESOURCE_DISTRIBUTED, CAMP_FULL',
    table_name                VARCHAR(100)    NULL,
    record_id                 INT             NULL,
    action_description        TEXT            NULL,
    performed_by              VARCHAR(200)    NULL,
    action_timestamp          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;


-- ============================================================
-- INDEXES — performance optimisation (Part 2)
-- ============================================================

-- disasters
CREATE INDEX idx_disaster_type        ON disasters(disaster_type);
CREATE INDEX idx_disaster_status      ON disasters(status);
CREATE INDEX idx_disaster_severity    ON disasters(severity_level);
CREATE INDEX idx_disaster_state       ON disasters(location_state);
CREATE INDEX idx_disaster_dates       ON disasters(start_date, end_date);

-- relief_camps — composite: (disaster_id, camp_status)
CREATE INDEX idx_camp_disaster_status ON relief_camps(disaster_id, camp_status);
CREATE INDEX idx_camp_type            ON relief_camps(camp_type);
CREATE INDEX idx_camp_district        ON relief_camps(location_district);

-- victims — composite: (disaster_id, priority_level, status) + (camp_id)
CREATE INDEX idx_victim_disaster_pri_status ON victims(disaster_id, priority_level, status);
CREATE INDEX idx_victim_camp          ON victims(camp_id);
CREATE INDEX idx_victim_rescue_date   ON victims(rescue_date);

-- rescue_teams — composite: (disaster_id, deployment_status)
CREATE INDEX idx_team_disaster_status ON rescue_teams(disaster_id, deployment_status);
CREATE INDEX idx_team_type            ON rescue_teams(team_type);
CREATE INDEX idx_team_org             ON rescue_teams(organization);

-- volunteers
CREATE INDEX idx_volunteer_status     ON volunteers(availability_status);
CREATE INDEX idx_volunteer_phone      ON volunteers(contact_phone);

-- volunteer_assignments — composite: (volunteer_id, assignment_status)
CREATE INDEX idx_va_vol_status        ON volunteer_assignments(volunteer_id, assignment_status);
CREATE INDEX idx_va_disaster          ON volunteer_assignments(disaster_id);
CREATE INDEX idx_va_shift             ON volunteer_assignments(shift_start, shift_end);

-- camp_resources — composite: (camp_id, resource_id)
CREATE INDEX idx_cr_camp_resource     ON camp_resources(camp_id, resource_id);

-- resource_distributions — index on (distribution_date)
CREATE INDEX idx_rd_camp_resource     ON resource_distributions(camp_resource_id);
CREATE INDEX idx_rd_victim            ON resource_distributions(victim_id);
CREATE INDEX idx_rd_date              ON resource_distributions(distribution_date);

-- donations — composite: (disaster_id, donation_date)
CREATE INDEX idx_donation_disaster_date ON donations(disaster_id, donation_date);
CREATE INDEX idx_donation_type        ON donations(donation_type);

-- alerts — composite: (disaster_id, is_resolved)
CREATE INDEX idx_alert_disaster_resolved ON alerts_and_notifications(disaster_id, is_resolved);
CREATE INDEX idx_alert_camp           ON alerts_and_notifications(camp_id);
CREATE INDEX idx_alert_type           ON alerts_and_notifications(alert_type);

-- activity_log
CREATE INDEX idx_log_action           ON activity_log(action_type);
CREATE INDEX idx_log_table            ON activity_log(table_name);
CREATE INDEX idx_log_timestamp        ON activity_log(action_timestamp);
