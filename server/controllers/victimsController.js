const pool = require('../config/db');

exports.getVictims = async (req, res) => {
  try {
    const { disaster_id, camp_id, page = 1, limit = 10, priority_level, status, search } = req.query;
    const offset = (page - 1) * limit;
    
    let where = 'WHERE 1=1';
    const params = [];
    if (disaster_id) { where += ' AND disaster_id = ?'; params.push(disaster_id); }
    if (camp_id) { where += ' AND camp_id = ?'; params.push(camp_id); }
    if (priority_level) { where += ' AND priority_level = ?'; params.push(priority_level); }
    if (status) { where += ' AND status = ?'; params.push(status); }
    if (search) { where += ' AND full_name LIKE ?'; params.push(`%${search}%`); }
    
    const [countRows] = await pool.query(`SELECT COUNT(*) as total FROM victims ${where}`, params);
    const total = countRows[0].total;
    
    const [rows] = await pool.query(
      `SELECT * FROM victims ${where} ORDER BY FIELD(priority_level, 'Critical', 'High', 'Medium', 'Low'), created_at DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );
    
    res.json({
      data: rows,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), total_pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getVictim = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM victims WHERE victim_id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Victim not found' });
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createVictim = async (req, res) => {
  try {
    const { disaster_id, full_name, age, gender, contact_phone, family_size, medical_condition, priority_level, special_needs } = req.body;
    const [result] = await pool.query(
      'INSERT INTO victims (disaster_id, full_name, age, gender, contact_phone, family_size, medical_condition, priority_level, special_needs, rescue_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())',
      [disaster_id, full_name, age, gender, contact_phone, family_size || 1, medical_condition, priority_level || 'Medium', special_needs]
    );
    const [rows] = await pool.query('SELECT * FROM victims WHERE victim_id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateVictim = async (req, res) => {
  try {
    const fields = req.body;
    const sets = Object.keys(fields).map(k => `${k} = ?`).join(', ');
    const values = Object.values(fields);
    await pool.query(`UPDATE victims SET ${sets} WHERE victim_id = ?`, [...values, req.params.id]);
    const [rows] = await pool.query('SELECT * FROM victims WHERE victim_id = ?', [req.params.id]);
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteVictim = async (req, res) => {
  try {
    await pool.query('DELETE FROM victims WHERE victim_id = ?', [req.params.id]);
    res.json({ success: true, message: 'Victim deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.transferVictim = async (req, res) => {
  try {
    const { camp_id } = req.body;
    await pool.query('UPDATE victims SET camp_id = ?, status = "In Camp" WHERE victim_id = ?', [camp_id, req.params.id]);
    const [rows] = await pool.query('SELECT * FROM victims WHERE victim_id = ?', [req.params.id]);
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getCriticalVictims = async (req, res) => {
  try {
    const { disaster_id } = req.query;
    let where = 'WHERE priority_level = "Critical"';
    const params = [];
    if (disaster_id) { where += ' AND disaster_id = ?'; params.push(disaster_id); }
    const [rows] = await pool.query(`SELECT * FROM victims ${where} ORDER BY created_at DESC`, params);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
