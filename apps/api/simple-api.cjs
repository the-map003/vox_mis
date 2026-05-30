const express = require('express');
const app = express();
const PORT = 1005;

// REMOVED CORS - Nginx will handle it
app.use(express.json());

console.log(`Starting API on port ${PORT}...`);

// Health endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'API is running' });
});

app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Login endpoint
app.post('/api/v1/auth/login', (req, res) => {
  const { email, password } = req.body;
  console.log(`Login attempt: ${email}`);
  
  const users = {
    'admin@voxamoris.rw': { password: 'Admin@123!', role: 'SUPER_ADMIN', name: 'Admin User', id: 1 },
    'president@voxamoris.rw': { password: 'President@123!', role: 'CHOIR_PRESIDENT', name: 'President', id: 2 },
    'treasurer@voxamoris.rw': { password: 'Treasurer@123!', role: 'TREASURER', name: 'Treasurer', id: 3 },
    'secretary@voxamoris.rw': { password: 'Secretary@123!', role: 'SECRETARY', name: 'Secretary', id: 4 },
    'trainer@voxamoris.rw': { password: 'Trainer@123!', role: 'CHOIR_TRAINER', name: 'Trainer', id: 5 }
  };
  
  const user = users[email];
  
  if (!user || user.password !== password) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }
  
  const token = Buffer.from(JSON.stringify({
    id: user.id,
    email: email,
    role: user.role,
    exp: Date.now() + 86400000
  })).toString('base64');
  
  res.json({
    success: true,
    accessToken: token,
    refreshToken: 'refresh-' + Date.now(),
    user: {
      id: user.id,
      email: email,
      role: user.role,
      name: user.name,
      firstName: user.name.split(' ')[0],
      lastName: user.name.split(' ')[1] || '',
      permissions: ['view_dashboard', 'manage_members']
    }
  });
});

app.get('/api/v1/members', (req, res) => {
  res.json({ success: true, data: [] });
});

app.get('/api/v1/dashboard/stats', (req, res) => {
  res.json({ success: true, data: { totalMembers: 45, activeMembers: 38 } });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ API Server running on port ${PORT}`);
});
