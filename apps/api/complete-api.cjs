const express = require('express');
const app = express();
const PORT = process.env.PORT || 1005;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS headers
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', 'https://mis-voxamoris.wjpgrouptechnology.com');
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

console.log(`Starting API on port ${PORT}...`);

// Health
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'API is running' });
});

app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Auth endpoints
app.post('/api/v1/auth/login', (req, res) => {
  const { email, password } = req.body;
  console.log(`Login attempt: ${email}`);
  
  const users = {
    'admin@voxamoris.rw': { password: 'Admin@123!', role: 'SUPER_ADMIN', name: 'Admin User', id: '1', memberId: 'M001' },
    'president@voxamoris.rw': { password: 'President@123!', role: 'CHOIR_PRESIDENT', name: 'President', id: '2', memberId: 'M002' },
    'treasurer@voxamoris.rw': { password: 'Treasurer@123!', role: 'TREASURER', name: 'Treasurer', id: '3', memberId: 'M003' },
    'secretary@voxamoris.rw': { password: 'Secretary@123!', role: 'SECRETARY', name: 'Secretary', id: '4', memberId: 'M004' },
    'trainer@voxamoris.rw': { password: 'Trainer@123!', role: 'CHOIR_TRAINER', name: 'Trainer', id: '5', memberId: 'M005' }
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
    },
    message: 'Logged in successfully'
  });
});

app.get('/api/v1/auth/me', (req, res) => {
  res.json({
    success: true,
    data: {
      id: '1',
      email: 'admin@voxamoris.rw',
      role: 'SUPER_ADMIN',
      name: 'Admin User',
      memberId: 'M001'
    }
  });
});

app.patch('/api/v1/auth/profile', (req, res) => {
  res.json({ success: true, data: req.body });
});

app.patch('/api/v1/auth/change-password', (req, res) => {
  res.json({ success: true, message: 'Password changed successfully' });
});

// Members endpoints
app.get('/api/v1/members', (req, res) => {
  res.json({
    success: true,
    data: [
      { id: '1', firstName: 'John', lastName: 'Doe', email: 'john@voxamoris.rw', status: 'ACTIVE', voicePart: 'TENOR' },
      { id: '2', firstName: 'Jane', lastName: 'Smith', email: 'jane@voxamoris.rw', status: 'ACTIVE', voicePart: 'SOPRANO' }
    ]
  });
});

app.get('/api/v1/members/stats', (req, res) => {
  res.json({
    success: true,
    data: {
      total: 45,
      active: 38,
      inactive: 5,
      pending: 2,
      byVoicePart: {
        SOPRANO: 12,
        ALTO: 10,
        TENOR: 8,
        BASS: 8
      }
    }
  });
});

app.get('/api/v1/members/:id', (req, res) => {
  res.json({
    success: true,
    data: { id: req.params.id, firstName: 'Member', lastName: req.params.id }
  });
});

// Contributions endpoints
app.get('/api/v1/contributions/summary', (req, res) => {
  const { periodMonth, periodYear } = req.query;
  res.json({
    success: true,
    data: {
      totalAmount: 12500,
      expectedAmount: 15000,
      collectedCount: 85,
      totalMembers: 45,
      period: { month: periodMonth, year: periodYear }
    }
  });
});

app.get('/api/v1/contributions', (req, res) => {
  res.json({
    success: true,
    data: [
      { id: '1', memberName: 'John Doe', amount: 500, date: new Date().toISOString(), status: 'PAID' }
    ]
  });
});

// Transactions endpoints
app.get('/api/v1/transactions/summary', (req, res) => {
  res.json({
    success: true,
    data: {
      totalIncome: 25000,
      totalExpense: 15000,
      balance: 10000,
      recentTransactions: 12
    }
  });
});

app.get('/api/v1/transactions', (req, res) => {
  const { page, pageSize } = req.query;
  res.json({
    success: true,
    data: [
      { id: '1', type: 'INCOME', amount: 5000, description: 'Monthly contribution', date: new Date().toISOString() },
      { id: '2', type: 'EXPENSE', amount: 2000, description: 'Equipment purchase', date: new Date().toISOString() }
    ],
    pagination: { page: parseInt(page) || 1, pageSize: parseInt(pageSize) || 10, total: 25 }
  });
});

// Events endpoints
app.get('/api/v1/events', (req, res) => {
  const { upcoming, page, pageSize } = req.query;
  res.json({
    success: true,
    data: [
      { id: '1', title: 'Sunday Service', date: new Date().toISOString(), location: 'Church', type: 'SERVICE' },
      { id: '2', title: 'Choir Practice', date: new Date().toISOString(), location: 'Hall', type: 'PRACTICE' }
    ],
    pagination: { page: parseInt(page) || 1, pageSize: parseInt(pageSize) || 10, total: 8 }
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
  console.log(`📍 Available endpoints: /members/stats, /contributions/summary, /transactions/summary, /transactions, /events`);
});
