const express = require('express');
const app = express();
const PORT = 1005;

app.use(express.json());

console.log(`Starting API on port ${PORT}...`);

// Health endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'API is running' });
});

app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Login endpoint - matches frontend's expected format
app.post('/api/v1/auth/login', (req, res) => {
  const { email, password } = req.body;
  console.log(`Login attempt: ${email}`);
  
  const users = {
    'admin@voxamoris.rw': { password: 'Admin@123!', role: 'SUPER_ADMIN', name: 'Admin User', id: 1, memberId: 'M001' },
    'president@voxamoris.rw': { password: 'President@123!', role: 'CHOIR_PRESIDENT', name: 'President', id: 2, memberId: 'M002' },
    'treasurer@voxamoris.rw': { password: 'Treasurer@123!', role: 'TREASURER', name: 'Treasurer', id: 3, memberId: 'M003' },
    'secretary@voxamoris.rw': { password: 'Secretary@123!', role: 'SECRETARY', name: 'Secretary', id: 4, memberId: 'M004' },
    'trainer@voxamoris.rw': { password: 'Trainer@123!', role: 'CHOIR_TRAINER', name: 'Trainer', id: 5, memberId: 'M005' }
  };
  
  const user = users[email];
  
  if (!user || user.password !== password) {
    return res.status(401).json({ 
      success: false, 
      message: 'Invalid credentials' 
    });
  }
  
  const token = Buffer.from(JSON.stringify({
    id: user.id,
    email: email,
    role: user.role,
    exp: Date.now() + 86400000
  })).toString('base64');
  
  // Response format that matches ApiResponse<LoginResult>
  const response = {
    success: true,
    data: {
      accessToken: token,
      user: {
        id: user.id,
        email: email,
        role: user.role,
        name: user.name,
        memberId: user.memberId,
        permissions: ['view_dashboard', 'manage_members', 'view_reports']
      }
    }
  };
  
  console.log('Sending response:', JSON.stringify(response, null, 2));
  res.json(response);
});

// Auth endpoints
app.get('/api/v1/auth/me', (req, res) => {
  res.json({
    success: true,
    data: {
      id: 1,
      email: 'admin@voxamoris.rw',
      role: 'SUPER_ADMIN',
      name: 'Admin User',
      memberId: 'M001',
      permissions: ['view_dashboard', 'manage_members']
    }
  });
});

app.patch('/api/v1/auth/profile', (req, res) => {
  res.json({
    success: true,
    data: req.body
  });
});

app.patch('/api/v1/auth/change-password', (req, res) => {
  res.json({
    success: true,
    message: 'Password changed successfully'
  });
});

// Members endpoints
app.get('/api/v1/members', (req, res) => {
  res.json({
    success: true,
    data: [
      { id: 1, firstName: 'John', lastName: 'Doe', email: 'john@voxamoris.rw', status: 'ACTIVE', voicePart: 'TENOR' },
      { id: 2, firstName: 'Jane', lastName: 'Smith', email: 'jane@voxamoris.rw', status: 'ACTIVE', voicePart: 'SOPRANO' }
    ]
  });
});

app.get('/api/v1/members/:id', (req, res) => {
  res.json({
    success: true,
    data: { id: req.params.id, firstName: 'Member', lastName: req.params.id }
  });
});

// Dashboard stats
app.get('/api/v1/dashboard/stats', (req, res) => {
  res.json({
    success: true,
    data: {
      totalMembers: 45,
      activeMembers: 38,
      upcomingEvents: 3,
      recentContributions: 12500,
      monthlyRevenue: 3450
    }
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ API Server running on port ${PORT}`);
  console.log(`📍 Health: http://localhost:${PORT}/health`);
});
