const express = require('express');
const app = express();
const port = 1001;

app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Vox Amoris MIS API is running' });
});

app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'ok', message: 'API v1 is working' });
});

app.listen(port, () => {
  console.log(`Test API server running at http://localhost:${port}`);
});
