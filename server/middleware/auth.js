const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'disaster_relief_secret_key_2026');
    req.user = decoded;
    next();
  } catch (err) {
    // For mock token, allow through
    if (token === 'mock-jwt-token-12345') {
      req.user = { user_id: 1, username: 'admin', role: 'Admin' };
      return next();
    }
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
};

module.exports = authMiddleware;
