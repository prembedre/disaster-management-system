const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

// Mock user for demo (since there's no users table in the schema)
const MOCK_USERS = [
  {
    user_id: 1,
    username: 'admin',
    password_hash: bcrypt.hashSync('password', 10),
    email: 'admin@relief.org',
    role: 'Admin',
    full_name: 'System Administrator',
    is_active: true,
  },
  {
    user_id: 2,
    username: 'manager',
    password_hash: bcrypt.hashSync('password', 10),
    email: 'manager@relief.org',
    role: 'Camp Manager',
    full_name: 'Camp Manager',
    is_active: true,
  },
];

exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Username and password are required' });
    }

    const user = MOCK_USERS.find(u => u.username === username.trim().toLowerCase());
    
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password.trim(), user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { user_id: user.user_id, username: user.username, role: user.role },
      process.env.JWT_SECRET || 'disaster_relief_secret_key_2026',
      { expiresIn: '24h' }
    );

    const { password_hash, ...userData } = user;

    res.json({
      token,
      expires_in: 86400,
      user: userData,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
