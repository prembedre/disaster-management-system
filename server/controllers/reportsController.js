const pool = require('../config/db');

exports.getDashboardAnalytics = async (req, res) => {
  try {
    const [[disasters]] = await pool.query('SELECT COUNT(*) as total_disasters FROM disasters');
    const [[victims]] = await pool.query('SELECT COUNT(*) as total_victims FROM victims');
    const [[distributions]] = await pool.query('SELECT COALESCE(SUM(quantity_distributed), 0) as total_resources_distributed FROM resource_distributions');
    const [[donations]] = await pool.query('SELECT COALESCE(SUM(monetary_amount), 0) as total_donations FROM donations');
    
    const [disasterByType] = await pool.query('SELECT disaster_type as type, COUNT(*) as count FROM disasters GROUP BY disaster_type');
    const [victimsByPriority] = await pool.query('SELECT priority_level as priority, COUNT(*) as count FROM victims GROUP BY priority_level ORDER BY FIELD(priority_level, "Critical", "High", "Medium", "Low")');
    const [dailyDistributions] = await pool.query(`
      SELECT DATE_FORMAT(day, '%d %b') as date,
             quantity
      FROM (
        SELECT DATE(distribution_date) as day,
               SUM(quantity_distributed) as quantity
        FROM resource_distributions
        WHERE distribution_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
        GROUP BY DATE(distribution_date)
        ORDER BY day
      ) t
    `);
    
    res.json({
      success: true,
      data: {
        total_disasters: disasters.total_disasters,
        total_victims: victims.total_victims,
        total_resources_distributed: distributions.total_resources_distributed,
        total_donations: donations.total_donations,
        disaster_by_type: disasterByType,
        victims_by_priority: victimsByPriority,
        daily_distributions: dailyDistributions,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getDisasterReport = async (req, res) => {
  try {
    const id = req.params.disasterId;
    const [[disaster]] = await pool.query('SELECT * FROM disasters WHERE disaster_id = ?', [id]);
    const [camps] = await pool.query('SELECT * FROM relief_camps WHERE disaster_id = ?', [id]);
    const [[victimStats]] = await pool.query(`
      SELECT COUNT(*) as total, 
        SUM(CASE WHEN priority_level = 'Critical' THEN 1 ELSE 0 END) as critical_count,
        SUM(CASE WHEN status = 'In Camp' THEN 1 ELSE 0 END) as in_camp
      FROM victims WHERE disaster_id = ?
    `, [id]);
    const [[donationStats]] = await pool.query('SELECT COUNT(*) as count, COALESCE(SUM(monetary_amount), 0) as total FROM donations WHERE disaster_id = ?', [id]);
    
    res.json({
      success: true,
      data: { disaster, camps, victim_stats: victimStats, donation_stats: donationStats },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getCampReport = async (req, res) => {
  try {
    const id = req.params.campId;
    const [[camp]] = await pool.query('SELECT * FROM relief_camps WHERE camp_id = ?', [id]);
    const [victims] = await pool.query('SELECT * FROM victims WHERE camp_id = ? ORDER BY priority_level', [id]);
    const [resources] = await pool.query(`
      SELECT cr.*, r.resource_name, r.resource_category 
      FROM camp_resources cr JOIN resources r ON r.resource_id = cr.resource_id 
      WHERE cr.camp_id = ?
    `, [id]);
    
    res.json({ success: true, data: { camp, victims, resources } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getResourceReport = async (req, res) => {
  try {
    const id = req.params.disasterId;
    const [rows] = await pool.query(`
      SELECT r.resource_name, r.resource_category,
        SUM(cr.quantity_available) as total_available,
        SUM(cr.minimum_required) as total_required,
        SUM(cr.quantity_reserved) as total_reserved
      FROM camp_resources cr
      JOIN resources r ON r.resource_id = cr.resource_id
      JOIN relief_camps rc ON rc.camp_id = cr.camp_id
      WHERE rc.disaster_id = ?
      GROUP BY r.resource_id
    `, [id]);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
