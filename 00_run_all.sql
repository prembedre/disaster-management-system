-- ============================================================
-- DISASTER RELIEF COORDINATION SYSTEM
-- Master Runner — Execute all SQL files in order
-- ============================================================
-- Usage:
--   mysql -u root -p < 00_run_all.sql
--
-- Or execute each file individually in order:
--   1. 01_schema.sql          — Database + 12 tables + indexes
--   2. 02_seed_data.sql       — Realistic seed data
--   3. 03_triggers.sql        — 7 triggers for automation
--   4. 04_views.sql           — 8 views for reporting
--   5. 05_procedures_functions.sql — 5 procedures + 6 functions
--   6. 06_events_queries.sql  — 4 events + 17 queries
-- ============================================================

SOURCE 01_schema.sql;
SOURCE 02_seed_data.sql;
SOURCE 03_triggers.sql;
SOURCE 04_views.sql;
SOURCE 05_procedures_functions.sql;
SOURCE 06_events_queries.sql;

-- ============================================================
-- Quick verification
-- ============================================================
USE disaster_relief_db;

SELECT '✅ Schema loaded — table count:' AS status,
       (SELECT COUNT(*) FROM information_schema.TABLES
         WHERE TABLE_SCHEMA = 'disaster_relief_db') AS tables_created;

SELECT '✅ Triggers:' AS status,
       (SELECT COUNT(*) FROM information_schema.TRIGGERS
         WHERE TRIGGER_SCHEMA = 'disaster_relief_db') AS trigger_count;

SELECT '✅ Routines (procedures + functions):' AS status,
       (SELECT COUNT(*) FROM information_schema.ROUTINES
         WHERE ROUTINE_SCHEMA = 'disaster_relief_db') AS routine_count;

SELECT '✅ Views:' AS status,
       (SELECT COUNT(*) FROM information_schema.VIEWS
         WHERE TABLE_SCHEMA = 'disaster_relief_db') AS view_count;

SELECT '✅ Events:' AS status,
       (SELECT COUNT(*) FROM information_schema.EVENTS
         WHERE EVENT_SCHEMA = 'disaster_relief_db') AS event_count;
