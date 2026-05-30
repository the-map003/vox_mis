import express from 'express';
import cors from 'cors';
import { createServer } from 'http';

const app = express();
const port = 1005;

// Enable CORS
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
  
  // Mock credentials for testing
  const validCredentials = {
    'admin@voxamoris.rw': { password: 'Admin@123!', role: 'SUPER_ADMIN', id: 1 },
    'president@voxamoris.rw': { password: 'President@123!', role: 'CHOIR_PRESIDENT', id: 2 },
    'treasurer@voxamoris.rw': { password: 'Treasurer@123!', role: 'TREASURER', id: 3 },
    'secretary@voxamoris.rw': { password: 'Secretary@123!', role: 'SECRETARY', id: 4 },
    'trainer@voxamoris.rw': { password: 'Trainer@123!', role: 'CHOIR_TRAINER', id: 5 }
  };
  
  const user = validCredentials[email];
  if (user && user.password === password) {
    res.json({
      success: true,
      token: 'mock-jwt-token-' + Date.now(),
      user: {
        id: user.id,
        email: email,
        role: user.role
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
      email: 'admin@voxamoris.rw',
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

// Catch all
app.use('*', (req, res) => {
  res.status(404).json({ 
    success: false, 
    error: 'Endpoint not found',
    path: req.originalUrl 
  });
});

app.listen(port, '0.0.0.0', () => {
  console.log(`✅ Vox Amoris API running on port ${port}`);
});

process.on('SIGINT', () => {
  console.log('Shutting down...');
  process.exit();
});
