const express = require('express');
const cors = require('cors');
const path = require('path');

const todosRouter = require('./routes/todos');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend
app.use(express.static(path.join(__dirname, '../frontend/public')));

// API Routes
app.use('/api/todos', todosRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Stats endpoint
app.get('/api/stats', async (req, res) => {
  try {
    const { getDb } = require('./db');
    const db = await getDb();

    const total = db.exec('SELECT COUNT(*) as count FROM todos')[0]?.values[0][0] || 0;
    const completed = db.exec('SELECT COUNT(*) as count FROM todos WHERE completed = 1')[0]?.values[0][0] || 0;
    const active = db.exec('SELECT COUNT(*) as count FROM todos WHERE completed = 0')[0]?.values[0][0] || 0;
    const high = db.exec("SELECT COUNT(*) as count FROM todos WHERE priority = 'high' AND completed = 0")[0]?.values[0][0] || 0;

    res.json({ success: true, data: { total, completed, active, highPriority: high } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Serve frontend for all other routes (SPA fallback)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/public/index.html'));
});

app.listen(PORT, () => {
  console.log(`\n🚀 Todo App running at http://localhost:${PORT}`);
  console.log(`📦 API available at http://localhost:${PORT}/api/todos`);
  console.log(`💡 Press Ctrl+C to stop\n`);
});

module.exports = app;
