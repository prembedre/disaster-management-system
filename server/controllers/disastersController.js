const pool = require('../config/db');

exports.getDisasters = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, disaster_type, severity_level, search } = req.query;
    const offset = (page - 1) * limit;
    
    let where = 'WHERE 1=1';
    const params = [];
    
    if (status) { where += ' AND status = ?'; params.push(status); }
    if (disaster_type) { where += ' AND disaster_type = ?'; params.push(disaster_type); }
    if (severity_level) { where += ' AND severity_level = ?'; params.push(severity_level); }
    if (search) { where += ' AND disaster_name LIKE ?'; params.push(`%${search}%`); }
    
    const [countRows] = await pool.query(`SELECT COUNT(*) as total FROM disasters ${where}`, params);
    const total = countRows[0].total;
    
    const [rows] = await pool.query(
      `SELECT * FROM disasters ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );
    
    res.json({
      data: rows,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        total_pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('getDisasters error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getDisaster = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM disasters WHERE disaster_id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Disaster not found' });
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getDisasterStats = async (req, res) => {
  try {
    const id = req.params.id;
    const [[victims]] = await pool.query('SELECT COUNT(*) as total_victims, SUM(CASE WHEN priority_level = "Critical" THEN 1 ELSE 0 END) as critical_victims FROM victims WHERE disaster_id = ?', [id]);
    const [[camps]] = await pool.query('SELECT COUNT(*) as total_camps FROM relief_camps WHERE disaster_id = ?', [id]);
    const [[teams]] = await pool.query('SELECT COUNT(*) as total_rescue_teams FROM rescue_teams WHERE disaster_id = ?', [id]);
    const [[volunteers]] = await pool.query('SELECT COUNT(DISTINCT va.volunteer_id) as total_volunteers FROM volunteer_assignments va WHERE va.disaster_id = ?', [id]);
    const [[donations]] = await pool.query('SELECT COALESCE(SUM(monetary_amount), 0) as total_donations FROM donations WHERE disaster_id = ?', [id]);
    
    res.json({
      success: true,
      data: {
        total_victims: victims.total_victims,
        total_camps: camps.total_camps,
        total_rescue_teams: teams.total_rescue_teams,
        total_volunteers: volunteers.total_volunteers,
        total_donations: donations.total_donations,
        critical_victims: victims.critical_victims || 0,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createDisaster = async (req, res) => {
  try {
    const { disaster_name, disaster_type, severity_level, location_state, location_district, start_date, estimated_affected_population, description } = req.body;
    const [result] = await pool.query(
      'INSERT INTO disasters (disaster_name, disaster_type, severity_level, location_state, location_district, start_date, estimated_affected_population, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [disaster_name, disaster_type, severity_level, location_state, location_district, start_date, estimated_affected_population, description]
    );
    const [rows] = await pool.query('SELECT * FROM disasters WHERE disaster_id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateDisaster = async (req, res) => {
  try {
    const fields = req.body;
    const sets = Object.keys(fields).map(k => `${k} = ?`).join(', ');
    const values = Object.values(fields);
    await pool.query(`UPDATE disasters SET ${sets} WHERE disaster_id = ?`, [...values, req.params.id]);
    const [rows] = await pool.query('SELECT * FROM disasters WHERE disaster_id = ?', [req.params.id]);
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.closeDisaster = async (req, res) => {
  try {
    await pool.query('UPDATE disasters SET status = "Resolved", end_date = CURDATE() WHERE disaster_id = ?', [req.params.id]);
    res.json({ success: true, message: 'Disaster resolved' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
