const pool = require('../config/db');

exports.getResources = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM resources ORDER BY resource_name');
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getCampResources = async (req, res) => {
  try {
    const { camp_id } = req.query;
    let where = '1=1';
    const params = [];
    if (camp_id) { where += ' AND cr.camp_id = ?'; params.push(camp_id); }
    
    const [rows] = await pool.query(`
      SELECT cr.*, r.resource_name, r.resource_category, r.unit_of_measurement
      FROM camp_resources cr
      JOIN resources r ON r.resource_id = cr.resource_id
      WHERE ${where}
    `, params);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.allocateResourcesByPriority = async (req, res) => {
  try {
    const { camp_id, resource_id, total_quantity_to_distribute } = req.body;
    
    // Call the stored procedure if it exists, otherwise do manual allocation
    try {
      await pool.query('CALL sp_allocate_resources_by_priority(?, ?, ?)', [camp_id, resource_id, total_quantity_to_distribute]);
      res.json({ success: true, data: { message: 'Resources allocated by priority' } });
    } catch (spError) {
      // If stored procedure doesn't exist, do a simple deduction
      await pool.query(
        'UPDATE camp_resources SET quantity_available = quantity_available - ? WHERE camp_id = ? AND resource_id = ? AND quantity_available >= ?',
        [total_quantity_to_distribute, camp_id, resource_id, total_quantity_to_distribute]
      );
      res.json({ success: true, data: { message: 'Resources allocated' } });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.restockResource = async (req, res) => {
  try {
    const { campId, resourceId } = req.params;
    const { quantity } = req.body;
    await pool.query(
      'UPDATE camp_resources SET quantity_available = quantity_available + ?, last_restocked_at = NOW() WHERE camp_id = ? AND resource_id = ?',
      [quantity, campId, resourceId]
    );
    const [rows] = await pool.query(`
      SELECT cr.*, r.resource_name FROM camp_resources cr
      JOIN resources r ON r.resource_id = cr.resource_id
      WHERE cr.camp_id = ? AND cr.resource_id = ?
    `, [campId, resourceId]);
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getDistributions = async (req, res) => {
  try {
    const { camp_id, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    
    let where = 'WHERE 1=1';
    const params = [];
    if (camp_id) { where += ' AND cr.camp_id = ?'; params.push(camp_id); }
    
    const [countRows] = await pool.query(`
      SELECT COUNT(*) as total FROM resource_distributions rd
      JOIN camp_resources cr ON cr.camp_resource_id = rd.camp_resource_id
      ${where}
    `, params);
    const total = countRows[0].total;
    
    const [rows] = await pool.query(`
      SELECT rd.*, r.resource_name, v.full_name as victim_name
      FROM resource_distributions rd
      JOIN camp_resources cr ON cr.camp_resource_id = rd.camp_resource_id
      JOIN resources r ON r.resource_id = cr.resource_id
      LEFT JOIN victims v ON v.victim_id = rd.victim_id
      ${where}
      ORDER BY rd.distribution_date DESC LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), parseInt(offset)]);
    
    res.json({
      data: rows,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), total_pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.distributeToVictim = async (req, res) => {
  try {
    const { camp_resource_id, victim_id, quantity_distributed, distributed_by_volunteer_id } = req.body;
    
    // Get victim priority
    const [victimRows] = await pool.query('SELECT priority_level FROM victims WHERE victim_id = ?', [victim_id]);
    const priority = victimRows.length > 0 ? victimRows[0].priority_level : null;
    
    const [result] = await pool.query(
      'INSERT INTO resource_distributions (camp_resource_id, victim_id, distributed_by_volunteer_id, quantity_distributed, priority_at_distribution) VALUES (?, ?, ?, ?, ?)',
      [camp_resource_id, victim_id, distributed_by_volunteer_id, quantity_distributed, priority]
    );
    
    // Deduct from camp_resources
    await pool.query(
      'UPDATE camp_resources SET quantity_available = quantity_available - ? WHERE camp_resource_id = ?',
      [quantity_distributed, camp_resource_id]
    );
    
    const [rows] = await pool.query('SELECT * FROM resource_distributions WHERE distribution_id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getShortages = async (req, res) => {
  try {
    const { disaster_id } = req.query;
    const [rows] = await pool.query(`
      SELECT cr.*, r.resource_name, r.resource_category, rc.camp_name
      FROM camp_resources cr
      JOIN resources r ON r.resource_id = cr.resource_id
      JOIN relief_camps rc ON rc.camp_id = cr.camp_id
      WHERE cr.quantity_available < cr.minimum_required
      AND rc.disaster_id = ?
      ORDER BY (cr.minimum_required - cr.quantity_available) DESC
    `, [disaster_id]);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
