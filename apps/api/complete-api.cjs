const express = require('express');
const cors = require('cors');
const app = express();
const port = 1005;

// Enable CORS for your frontend domain
app.use(cors({
  origin: 'https://mis-voxamoris.wjpgrouptechnology.com',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Vox Amoris API is running' });
});

// API v1 health
app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Auth endpoints
app.post('/api/v1/auth/login', (req, res) => {
  const { email, password } = req.body;
  
  // Temporary mock response - replace with actual DB check
  if (email === 'admin@voxamoris.com' && password === 'admin123') {
    res.json({
      success: true,
      token: 'mock-jwt-token-' + Date.now(),
      user: {
        id: 1,
        email: email,
        role: 'SUPER_ADMIN'
      }
    });
  } else {
    res.status(401).json({
      success: false,
      message: 'Invalid credentials'
    });
  }
});

app.post('/api/v1/auth/logout', (req, res) => {
  res.json({ success: true, message: 'Logged out' });
});

app.get('/api/v1/auth/me', (req, res) => {
  res.json({
    success: true,
    user: {
      id: 1,
      email: 'admin@voxamoris.com',
      role: 'SUPER_ADMIN'
    }
  });
});

// Members endpoints
app.get('/api/v1/members', (req, res) => {
  res.json({
    success: true,
    data: [
      { id: 1, name: 'John Doe', email: 'john@example.com', status: 'ACTIVE' },
      { id: 2, name: 'Jane Smith', email: 'jane@example.com', status: 'ACTIVE' }
    ]
  });
});

app.get('/api/v1/members/:id', (req, res) => {
  res.json({
    success: true,
    data: { id: req.params.id, name: 'Member ' + req.params.id }
  });
});

// Catch all other routes
app.use('*', (req, res) => {
  res.status(404).json({ 
    success: false, 
    error: 'Endpoint not found',
    path: req.originalUrl 
  });
});

app.listen(port, '0.0.0.0', () => {
  console.log(`✅ Vox Amoris API running on port ${port}`);
  console.log(`📍 Health check: http://localhost:${port}/health`);
  console.log(`📍 API base: http://localhost:${port}/api/v1`);
});

process.on('SIGINT', () => {
  console.log('Shutting down...');
  process.exit();
});
