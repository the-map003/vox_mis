const express = require('express');
const app = express();
const port = 1005;

app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Vox Amoris API is running' });
});

// API v1 endpoints
app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/v1/members', (req, res) => {
  res.json({ message: 'Members endpoint - API is working' });
});

// Catch all
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

app.listen(port, '0.0.0.0', () => {
  console.log(`✅ Vox Amoris API running on port ${port}`);
});

process.on('SIGINT', () => {
  console.log('Shutting down...');
  process.exit();
});
