const express = require('express');
const app = express();
const port = 1005;

app.use(express.json());

console.log('Starting Vox Amoris API server...');

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Vox Amoris API is running' });
});

app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Generate a realistic JWT token
function generateToken(email, role, userId) {
  const payload = {
    id: userId,
    email: email,
    role: role,
    exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60) // 24 hours
  };
  // Simple base64 encoded token (in production use proper JWT)
  return 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' + 
         Buffer.from(JSON.stringify(payload)).toString('base64') + 
         '.signature';
}

// Auth endpoints
app.post('/api/v1/auth/login', (req, res) => {
  const { email, password } = req.body;
  console.log(`Login attempt: ${email}`);
  
  const validCredentials = {
    'admin@voxamoris.rw': { 
      password: 'Admin@123!', 
      role: 'SUPER_ADMIN', 
      name: 'Admin User',
      id: 1
    },
    'president@voxamoris.rw': { 
      password: 'President@123!', 
      role: 'CHOIR_PRESIDENT', 
      name: 'Choir President',
      id: 2
    },
    'treasurer@voxamoris.rw': { 
      password: 'Treasurer@123!', 
      role: 'TREASURER', 
      name: 'Treasurer',
      id: 3
    },
    'secretary@voxamoris.rw': { 
      password: 'Secretary@123!', 
      role: 'SECRETARY', 
      name: 'Secretary',
      id: 4
    },
    'trainer@voxamoris.rw': { 
      password: 'Trainer@123!', 
      role: 'CHOIR_TRAINER', 
      name: 'Choir Trainer',
      id: 5
    }
  };
  
  const user = validCredentials[email];
  if (user && user.password === password) {
    const token = generateToken(email, user.role, user.id);
    
    // Return format that frontend expects
    res.json({
      success: true,
      accessToken: token,
      refreshToken: 'refresh-token-' + Date.now(),
      user: {
        id: user.id,
        email: email,
        role: user.role,
        name: user.name,
        firstName: user.name.split(' ')[0],
        lastName: user.name.split(' ')[1] || '',
        permissions: ['view_dashboard', 'manage_members', 'view_reports']
      }
    });
  } else {
    res.status(401).json({
      success: false,
      message: 'Invalid email or password'
    });
  }
});

app.post('/api/v1/auth/logout', (req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
});

app.get('/api/v1/auth/me', (req, res) => {
  // Get token from Authorization header
  const authHeader = req.headers.authorization;
  let user = null;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    try {
      // Decode token to get user info
      const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
      user = {
        id: payload.id,
        email: payload.email,
        role: payload.role,
        name: payload.email === 'admin@voxamoris.rw' ? 'Admin User' : 'User'
      };
    } catch(e) {
      console.error('Token decode error:', e);
    }
  }
  
  res.json({
    success: true,
    user: user || {
      id: 1,
      email: 'admin@voxamoris.rw',
      role: 'SUPER_ADMIN',
      name: 'Admin User'
    }
  });
});

app.get('/api/v1/members', (req, res) => {
  res.json({
    success: true,
    data: [
      { id: 1, name: 'John Doe', email: 'john@voxamoris.rw', status: 'ACTIVE', voicePart: 'TENOR' },
      { id: 2, name: 'Jane Smith', email: 'jane@voxamoris.rw', status: 'ACTIVE', voicePart: 'SOPRANO' },
      { id: 3, name: 'Peter Jones', email: 'peter@voxamoris.rw', status: 'ACTIVE', voicePart: 'BASS' }
    ],
    total: 3
  });
});

app.get('/api/v1/dashboard/stats', (req, res) => {
  res.json({
    success: true,
    data: {
      totalMembers: 45,
      activeMembers: 38,
      upcomingEvents: 3,
      recentContributions: 12500,
      monthlyRevenue: 3450,
      pendingTasks: 5
    }
  });
});

// Start server
app.listen(port, '0.0.0.0', () => {
  console.log(`✅ Vox Amoris API running on port ${port}`);
  console.log(`📍 Health: http://localhost:${port}/health`);
  console.log(`📍 Login: POST http://localhost:${port}/api/v1/auth/login`);
});
