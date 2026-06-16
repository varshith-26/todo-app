const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDb, saveDb } = require('../db');

const router = express.Router();

// GET all todos
router.get('/', async (req, res) => {
  try {
    const db = await getDb();
    const { filter, priority, search } = req.query;

    let query = 'SELECT * FROM todos';
    const conditions = [];
    const params = [];

    if (filter === 'active') conditions.push('completed = 0');
    if (filter === 'completed') conditions.push('completed = 1');
    if (priority && priority !== 'all') {
      conditions.push('priority = ?');
      params.push(priority);
    }
    if (search) {
      conditions.push('(title LIKE ? OR description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
    query += ' ORDER BY created_at DESC';

    const stmt = db.prepare(query);
    const rows = [];
    stmt.bind(params);
    while (stmt.step()) {
      const row = stmt.getAsObject();
      row.completed = row.completed === 1;
      rows.push(row);
    }
    stmt.free();

    res.json({ success: true, data: rows, total: rows.length });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET single todo
router.get('/:id', async (req, res) => {
  try {
    const db = await getDb();
    const stmt = db.prepare('SELECT * FROM todos WHERE id = ?');
    stmt.bind([req.params.id]);
    if (stmt.step()) {
      const row = stmt.getAsObject();
      row.completed = row.completed === 1;
      stmt.free();
      res.json({ success: true, data: row });
    } else {
      stmt.free();
      res.status(404).json({ success: false, error: 'Todo not found' });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST create todo
router.post('/', async (req, res) => {
  try {
    const db = await getDb();
    const { title, description = '', priority = 'medium' } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, error: 'Title is required' });
    }

    if (!['low', 'medium', 'high'].includes(priority)) {
      return res.status(400).json({ success: false, error: 'Priority must be low, medium, or high' });
    }

    const id = uuidv4();
    const now = new Date().toISOString();

    db.run(
      'INSERT INTO todos (id, title, description, completed, priority, created_at, updated_at) VALUES (?, ?, ?, 0, ?, ?, ?)',
      [id, title.trim(), description.trim(), priority, now, now]
    );
    saveDb();

    const stmt = db.prepare('SELECT * FROM todos WHERE id = ?');
    stmt.bind([id]);
    stmt.step();
    const row = stmt.getAsObject();
    row.completed = false;
    stmt.free();

    res.status(201).json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT update todo
router.put('/:id', async (req, res) => {
  try {
    const db = await getDb();
    const { title, description, completed, priority } = req.body;
    const now = new Date().toISOString();

    // Check exists
    const check = db.prepare('SELECT id FROM todos WHERE id = ?');
    check.bind([req.params.id]);
    if (!check.step()) {
      check.free();
      return res.status(404).json({ success: false, error: 'Todo not found' });
    }
    check.free();

    const fields = [];
    const params = [];

    if (title !== undefined) { fields.push('title = ?'); params.push(title.trim()); }
    if (description !== undefined) { fields.push('description = ?'); params.push(description.trim()); }
    if (completed !== undefined) { fields.push('completed = ?'); params.push(completed ? 1 : 0); }
    if (priority !== undefined) {
      if (!['low', 'medium', 'high'].includes(priority)) {
        return res.status(400).json({ success: false, error: 'Invalid priority' });
      }
      fields.push('priority = ?');
      params.push(priority);
    }

    if (!fields.length) {
      return res.status(400).json({ success: false, error: 'No fields to update' });
    }

    fields.push('updated_at = ?');
    params.push(now);
    params.push(req.params.id);

    db.run(`UPDATE todos SET ${fields.join(', ')} WHERE id = ?`, params);
    saveDb();

    const stmt = db.prepare('SELECT * FROM todos WHERE id = ?');
    stmt.bind([req.params.id]);
    stmt.step();
    const row = stmt.getAsObject();
    row.completed = row.completed === 1;
    stmt.free();

    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE todo
router.delete('/:id', async (req, res) => {
  try {
    const db = await getDb();

    const check = db.prepare('SELECT id FROM todos WHERE id = ?');
    check.bind([req.params.id]);
    if (!check.step()) {
      check.free();
      return res.status(404).json({ success: false, error: 'Todo not found' });
    }
    check.free();

    db.run('DELETE FROM todos WHERE id = ?', [req.params.id]);
    saveDb();

    res.json({ success: true, message: 'Todo deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH toggle complete
router.patch('/:id/toggle', async (req, res) => {
  try {
    const db = await getDb();

    const stmt = db.prepare('SELECT * FROM todos WHERE id = ?');
    stmt.bind([req.params.id]);
    if (!stmt.step()) {
      stmt.free();
      return res.status(404).json({ success: false, error: 'Todo not found' });
    }
    const current = stmt.getAsObject();
    stmt.free();

    const newCompleted = current.completed === 1 ? 0 : 1;
    db.run('UPDATE todos SET completed = ?, updated_at = ? WHERE id = ?', [
      newCompleted, new Date().toISOString(), req.params.id
    ]);
    saveDb();

    const updated = db.prepare('SELECT * FROM todos WHERE id = ?');
    updated.bind([req.params.id]);
    updated.step();
    const row = updated.getAsObject();
    row.completed = row.completed === 1;
    updated.free();

    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE all completed
router.delete('/', async (req, res) => {
  try {
    const db = await getDb();
    db.run('DELETE FROM todos WHERE completed = 1');
    saveDb();
    res.json({ success: true, message: 'Completed todos cleared' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
