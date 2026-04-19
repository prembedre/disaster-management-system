const pool = require('../config/db');

exports.getAlerts = async (req, res) => {
  try {
    const { page = 1, limit = 10, is_resolved = 'false' } = req.query;
    const offset = (page - 1) * limit;
    const resolved = is_resolved === 'true' ? 1 : 0;
    
    const [countRows] = await pool.query('SELECT COUNT(*) as total FROM alerts_and_notifications WHERE is_resolved = ?', [resolved]);
    const total = countRows[0].total;
    
    const [rows] = await pool.query(
      'SELECT * FROM alerts_and_notifications WHERE is_resolved = ? ORDER BY generated_at DESC LIMIT ? OFFSET ?',
      [resolved, parseInt(limit), parseInt(offset)]
    );
    
    res.json({
      data: rows,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), total_pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.resolveAlert = async (req, res) => {
  try {
    await pool.query('UPDATE alerts_and_notifications SET is_resolved = TRUE, resolved_at = NOW() WHERE alert_id = ?', [req.params.id]);
    const [rows] = await pool.query('SELECT * FROM alerts_and_notifications WHERE alert_id = ?', [req.params.id]);
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
