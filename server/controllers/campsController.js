const pool = require('../config/db');

exports.getCamps = async (req, res) => {
  try {
    const { disaster_id, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    
    let where = 'WHERE 1=1';
    const params = [];
    if (disaster_id) { where += ' AND rc.disaster_id = ?'; params.push(disaster_id); }
    
    const [countRows] = await pool.query(`SELECT COUNT(*) as total FROM relief_camps rc ${where}`, params);
    const total = countRows[0].total;
    
    const [rows] = await pool.query(`
      SELECT rc.*,
        (rc.total_capacity - rc.current_occupancy) AS availability_count,
        ROUND((rc.current_occupancy / rc.total_capacity) * 100, 1) AS utilization_rate,
        COALESCE(cv.critical_count, 0) AS critical_victims_count,
        COALESCE(lr.low_count, 0) AS low_resource_count
      FROM relief_camps rc
      LEFT JOIN (
        SELECT camp_id, COUNT(*) as critical_count FROM victims WHERE priority_level = 'Critical' GROUP BY camp_id
      ) cv ON cv.camp_id = rc.camp_id
      LEFT JOIN (
        SELECT camp_id, COUNT(*) as low_count FROM camp_resources WHERE quantity_available < minimum_required GROUP BY camp_id
      ) lr ON lr.camp_id = rc.camp_id
      ${where}
      ORDER BY rc.created_at DESC LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), parseInt(offset)]);
    
    res.json({
      data: rows,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), total_pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getCamp = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT rc.*,
        (rc.total_capacity - rc.current_occupancy) AS availability_count,
        ROUND((rc.current_occupancy / rc.total_capacity) * 100, 1) AS utilization_rate
      FROM relief_camps rc WHERE rc.camp_id = ?
    `, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Camp not found' });
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createCamp = async (req, res) => {
  try {
    const { disaster_id, camp_name, camp_type, location_address, location_district, total_capacity, camp_manager_name, camp_contact_phone, opened_date } = req.body;
    const [result] = await pool.query(
      'INSERT INTO relief_camps (disaster_id, camp_name, camp_type, location_address, location_district, total_capacity, camp_manager_name, camp_contact_phone, opened_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [disaster_id, camp_name, camp_type, location_address, location_district, total_capacity, camp_manager_name, camp_contact_phone, opened_date]
    );
    const [rows] = await pool.query('SELECT * FROM relief_camps WHERE camp_id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateCamp = async (req, res) => {
  try {
    const fields = req.body;
    const sets = Object.keys(fields).map(k => `${k} = ?`).join(', ');
    const values = Object.values(fields);
    await pool.query(`UPDATE relief_camps SET ${sets} WHERE camp_id = ?`, [...values, req.params.id]);
    const [rows] = await pool.query('SELECT * FROM relief_camps WHERE camp_id = ?', [req.params.id]);
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.closeCamp = async (req, res) => {
  try {
    await pool.query('UPDATE relief_camps SET camp_status = "Closed", closed_date = CURDATE() WHERE camp_id = ?', [req.params.id]);
    const [rows] = await pool.query('SELECT * FROM relief_camps WHERE camp_id = ?', [req.params.id]);
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getCampResources = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT cr.*, r.resource_name, r.resource_category, r.unit_of_measurement
      FROM camp_resources cr
      JOIN resources r ON r.resource_id = cr.resource_id
      WHERE cr.camp_id = ?
    `, [req.params.id]);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getCampVictims = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    const [countRows] = await pool.query('SELECT COUNT(*) as total FROM victims WHERE camp_id = ?', [req.params.id]);
    const total = countRows[0].total;
    const [rows] = await pool.query('SELECT * FROM victims WHERE camp_id = ? ORDER BY priority_level DESC LIMIT ? OFFSET ?', [req.params.id, parseInt(limit), parseInt(offset)]);
    res.json({
      data: rows,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), total_pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
