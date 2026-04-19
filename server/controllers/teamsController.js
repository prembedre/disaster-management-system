const pool = require('../config/db');

exports.getTeams = async (req, res) => {
  try {
    const { disaster_id, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    
    let where = 'WHERE 1=1';
    const params = [];
    if (disaster_id) { where += ' AND disaster_id = ?'; params.push(disaster_id); }
    
    const [countRows] = await pool.query(`SELECT COUNT(*) as total FROM rescue_teams ${where}`, params);
    const total = countRows[0].total;
    
    const [rows] = await pool.query(
      `SELECT * FROM rescue_teams ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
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

exports.getTeam = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM rescue_teams WHERE team_id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Team not found' });
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createTeam = async (req, res) => {
  try {
    const { disaster_id, team_name, team_type, organization, team_leader_name, team_leader_contact, member_count } = req.body;
    const [result] = await pool.query(
      'INSERT INTO rescue_teams (disaster_id, team_name, team_type, organization, team_leader_name, team_leader_contact, member_count) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [disaster_id, team_name, team_type, organization, team_leader_name, team_leader_contact, member_count]
    );
    const [rows] = await pool.query('SELECT * FROM rescue_teams WHERE team_id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateTeam = async (req, res) => {
  try {
    const fields = req.body;
    const sets = Object.keys(fields).map(k => `${k} = ?`).join(', ');
    const values = Object.values(fields);
    await pool.query(`UPDATE rescue_teams SET ${sets} WHERE team_id = ?`, [...values, req.params.id]);
    const [rows] = await pool.query('SELECT * FROM rescue_teams WHERE team_id = ?', [req.params.id]);
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deployTeam = async (req, res) => {
  try {
    const { area_assigned } = req.body;
    await pool.query(
      'UPDATE rescue_teams SET deployment_status = "Deployed", deployment_date = NOW(), area_assigned = ? WHERE team_id = ?',
      [area_assigned, req.params.id]
    );
    const [rows] = await pool.query('SELECT * FROM rescue_teams WHERE team_id = ?', [req.params.id]);
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.returnTeam = async (req, res) => {
  try {
    await pool.query(
      'UPDATE rescue_teams SET deployment_status = "Returned" WHERE team_id = ?',
      [req.params.id]
    );
    const [rows] = await pool.query('SELECT * FROM rescue_teams WHERE team_id = ?', [req.params.id]);
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
