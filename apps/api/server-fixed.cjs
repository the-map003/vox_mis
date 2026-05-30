const express = require('express');
const cors = require('cors');
const app = express();
const port = 1005;

// Configure CORS properly
const corsOptions = {
  origin: 'https://mis-voxamoris.wjpgrouptechnology.com',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Add response headers for all routes
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', 'https://mis-voxamoris.wjpgrouptechnology.com');
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

console.log('Starting Vox Amoris API server...');

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Vox Amoris API is running' });
});

app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Auth endpoints
app.post('/api/v1/auth/login', (req, res) => {
  const { email, password } = req.body;
  console.log(`Login attempt: ${email}`);
  console.log(`Request body:`, req.body);
  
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
  
  if (!user) {
    console.log(`User not found: ${email}`);
    return res.status(401).json({ 
      success: false, 
      message: 'Invalid email or password' 
    });
  }
  
  if (user.password !== password) {
    console.log(`Invalid password for: ${email}`);
    return res.status(401).json({ 
      success: false, 
      message: 'Invalid email or password' 
    });
  }
  
  // Generate token
  const payload = {
    id: user.id,
    email: email,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60)
  };
  
  const token = Buffer.from(JSON.stringify(payload)).toString('base64');
  const refreshToken = 'refresh-' + Date.now() + '-' + user.id;
  
  const response = {
    success: true,
    accessToken: token,
    refreshToken: refreshToken,
    user: {
      id: user.id,
      email: email,
      role: user.role,
      name: user.name,
      firstName: user.name.split(' ')[0],
      lastName: user.name.split(' ')[1] || '',
      permissions: ['view_dashboard', 'manage_members', 'view_reports']
    }
  };
  
  console.log(`Login successful for: ${email}`);
  console.log(`Response:`, JSON.stringify(response, null, 2));
  
  res.json(response);
});

app.post('/api/v1/auth/logout', (req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
});

app.get('/api/v1/auth/me', (req, res) => {
  const authHeader = req.headers.authorization;
  let user = null;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    try {
      const payload = JSON.parse(Buffer.from(token, 'base64').toString());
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

// Members endpoints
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

// Error handler
app.use((err, req, res, next) => {
  console.error('API Error:', err);
  res.status(500).json({ 
    success: false, 
    message: 'Internal server error',
    error: err.message 
  });
});

// 404 handler
app.use('*', (req, res) => {
  console.log(`404: ${req.method} ${req.url}`);
  res.status(404).json({ 
    success: false, 
    message: `Cannot ${req.method} ${req.url}` 
  });
});

app.listen(port, '0.0.0.0', () => {
  console.log(`✅ Vox Amoris API running on port ${port}`);
  console.log(`📍 Health: http://localhost:${port}/health`);
  console.log(`📍 Login: POST http://localhost:${port}/api/v1/auth/login`);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});
