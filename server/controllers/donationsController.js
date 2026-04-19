const pool = require('../config/db');

exports.getDonations = async (req, res) => {
  try {
    const { disaster_id, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    
    let where = 'WHERE 1=1';
    const params = [];
    if (disaster_id) { where += ' AND disaster_id = ?'; params.push(disaster_id); }
    
    const [countRows] = await pool.query(`SELECT COUNT(*) as total FROM donations ${where}`, params);
    const total = countRows[0].total;
    
    const [rows] = await pool.query(
      `SELECT * FROM donations ${where} ORDER BY donation_date DESC LIMIT ? OFFSET ?`,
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

exports.getDonation = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM donations WHERE donation_id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Donation not found' });
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createDonation = async (req, res) => {
  try {
    const { disaster_id, donor_name, donor_type, donation_type, monetary_amount, currency, material_description, donation_date } = req.body;
    const [result] = await pool.query(
      'INSERT INTO donations (disaster_id, donor_name, donor_type, donation_type, monetary_amount, currency, material_description, donation_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [disaster_id, donor_name, donor_type, donation_type, monetary_amount || 0, currency || 'INR', material_description, donation_date]
    );
    const [rows] = await pool.query('SELECT * FROM donations WHERE donation_id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.acknowledgeDonation = async (req, res) => {
  try {
    await pool.query('UPDATE donations SET acknowledgment_sent = TRUE WHERE donation_id = ?', [req.params.id]);
    const [rows] = await pool.query('SELECT * FROM donations WHERE donation_id = ?', [req.params.id]);
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getDonationSummary = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        COUNT(*) as total_donations,
        SUM(monetary_amount) as total_monetary,
        COUNT(CASE WHEN donation_type = 'Material' THEN 1 END) as material_count,
        COUNT(CASE WHEN donation_type = 'Monetary' THEN 1 END) as monetary_count,
        COUNT(CASE WHEN acknowledgment_sent = TRUE THEN 1 END) as acknowledged_count
      FROM donations WHERE disaster_id = ?
    `, [req.params.disasterId]);
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
