const pool = require('../config/db');

exports.getVolunteers = async (req, res) => {
  try {
    const { page = 1, limit = 10, availability_status, search } = req.query;
    const offset = (page - 1) * limit;
    
    let where = 'WHERE 1=1';
    const params = [];
    if (availability_status) { where += ' AND availability_status = ?'; params.push(availability_status); }
    if (search) { where += ' AND full_name LIKE ?'; params.push(`%${search}%`); }
    
    const [countRows] = await pool.query(`SELECT COUNT(*) as total FROM volunteers ${where}`, params);
    const total = countRows[0].total;
    
    const [rows] = await pool.query(
      `SELECT * FROM volunteers ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );
    
    // Parse skills SET field into array
    const mapped = rows.map(r => ({ ...r, skills: r.skills ? r.skills.split(',') : [] }));
    
    res.json({
      data: mapped,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), total_pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getVolunteer = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM volunteers WHERE volunteer_id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Volunteer not found' });
    const v = rows[0];
    v.skills = v.skills ? v.skills.split(',') : [];
    res.json({ success: true, data: v });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createVolunteer = async (req, res) => {
  try {
    const { full_name, age, gender, contact_phone, contact_email, skills, blood_group, id_proof_type, id_proof_number } = req.body;
    const skillsStr = Array.isArray(skills) ? skills.join(',') : skills;
    const [result] = await pool.query(
      'INSERT INTO volunteers (full_name, age, gender, contact_phone, contact_email, skills, blood_group, id_proof_type, id_proof_number) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [full_name, age, gender, contact_phone, contact_email, skillsStr, blood_group, id_proof_type, id_proof_number]
    );
    const [rows] = await pool.query('SELECT * FROM volunteers WHERE volunteer_id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateVolunteer = async (req, res) => {
  try {
    const fields = { ...req.body };
    if (Array.isArray(fields.skills)) fields.skills = fields.skills.join(',');
    const sets = Object.keys(fields).map(k => `${k} = ?`).join(', ');
    const values = Object.values(fields);
    await pool.query(`UPDATE volunteers SET ${sets} WHERE volunteer_id = ?`, [...values, req.params.id]);
    const [rows] = await pool.query('SELECT * FROM volunteers WHERE volunteer_id = ?', [req.params.id]);
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getAssignments = async (req, res) => {
  try {
    const { volunteer_id, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    
    let where = 'WHERE 1=1';
    const params = [];
    if (volunteer_id) { where += ' AND volunteer_id = ?'; params.push(volunteer_id); }
    
    const [countRows] = await pool.query(`SELECT COUNT(*) as total FROM volunteer_assignments ${where}`, params);
    const total = countRows[0].total;
    const [rows] = await pool.query(
      `SELECT * FROM volunteer_assignments ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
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

exports.assignVolunteer = async (req, res) => {
  try {
    const { volunteer_id, disaster_id, camp_id, team_id, role_assigned, shift_start, shift_end } = req.body;
    const [result] = await pool.query(
      'INSERT INTO volunteer_assignments (volunteer_id, disaster_id, camp_id, team_id, role_assigned, shift_start, shift_end) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [volunteer_id, disaster_id, camp_id, team_id, role_assigned, shift_start, shift_end]
    );
    // Update volunteer status
    await pool.query('UPDATE volunteers SET availability_status = "Assigned" WHERE volunteer_id = ?', [volunteer_id]);
    const [rows] = await pool.query('SELECT * FROM volunteer_assignments WHERE assignment_id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.completeAssignment = async (req, res) => {
  try {
    await pool.query('UPDATE volunteer_assignments SET assignment_status = "Completed", shift_end = NOW() WHERE assignment_id = ?', [req.params.id]);
    const [rows] = await pool.query('SELECT * FROM volunteer_assignments WHERE assignment_id = ?', [req.params.id]);
    if (rows.length > 0) {
      // Check if volunteer has other active assignments
      const [active] = await pool.query('SELECT COUNT(*) as cnt FROM volunteer_assignments WHERE volunteer_id = ? AND assignment_status = "Active"', [rows[0].volunteer_id]);
      if (active[0].cnt === 0) {
        await pool.query('UPDATE volunteers SET availability_status = "Available" WHERE volunteer_id = ?', [rows[0].volunteer_id]);
      }
    }
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getWorkload = async (req, res) => {
  try {
    const [active] = await pool.query('SELECT COUNT(*) as active_assignments FROM volunteer_assignments WHERE volunteer_id = ? AND assignment_status = "Active"', [req.params.id]);
    const [completed] = await pool.query('SELECT COUNT(*) as completed_assignments FROM volunteer_assignments WHERE volunteer_id = ? AND assignment_status = "Completed"', [req.params.id]);
    res.json({
      success: true,
      data: {
        active_assignments: active[0].active_assignments,
        completed_assignments: completed[0].completed_assignments,
        total_assignments: active[0].active_assignments + completed[0].completed_assignments,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
