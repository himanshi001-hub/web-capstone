const express = require('express');
const path = require('path');
const fs = require('fs');
const routes = require('./routes');
const errorHandler = require('./middleware/error');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '50kb' }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});

app.use('/api', routes);
app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found' }));

// In production the API can also serve the built React app (frontend/dist).
const dist = path.join(__dirname, '../../frontend/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use(errorHandler);

module.exports = app;
