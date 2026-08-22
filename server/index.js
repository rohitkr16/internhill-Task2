const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDB } = require('./db');
const taskRoutes = require('./routes/tasks');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ───────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Static Files ────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, '..', 'public')));

// ─── API Routes ──────────────────────────────────────────────────────
app.use('/api/tasks', taskRoutes);

// ─── Catch-all: serve index.html for SPA ─────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// ─── Initialize DB then Start Server ─────────────────────────────────
async function start() {
  try {
    await initDB();
    console.log('  ✅ Database initialized');

    app.listen(PORT, () => {
      console.log(`\n  🚀 TaskFlow running at http://localhost:${PORT}\n`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
