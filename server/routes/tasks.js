const express = require('express');
const router = express.Router();
const { getDB, saveDB } = require('../db');

// ─── Helper: Convert sql.js result to array of objects ──────────────
function queryAll(sql, params = []) {
  const db = getDB();
  const stmt = db.prepare(sql);
  if (params.length) stmt.bind(params);

  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

function queryOne(sql, params = []) {
  const results = queryAll(sql, params);
  return results.length > 0 ? results[0] : null;
}

function runSQL(sql, params = []) {
  const db = getDB();
  db.run(sql, params);
  saveDB();
}

// ─── GET /api/tasks — List all tasks (with optional filters) ──────────
router.get('/', (req, res) => {
  try {
    const { status, priority, search } = req.query;
    const conditions = [];
    const params = [];

    if (status && ['pending', 'in-progress', 'completed'].includes(status)) {
      conditions.push('status = ?');
      params.push(status);
    }
    if (priority && ['low', 'medium', 'high'].includes(priority)) {
      conditions.push('priority = ?');
      params.push(priority);
    }
    if (search) {
      conditions.push('(title LIKE ? OR description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `SELECT * FROM tasks ${where} ORDER BY
      CASE status WHEN 'in-progress' THEN 0 WHEN 'pending' THEN 1 WHEN 'completed' THEN 2 END,
      CASE priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 WHEN 'low' THEN 2 END,
      created_at DESC`;

    const tasks = queryAll(sql, params);
    res.json({ success: true, data: tasks });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/tasks/stats — Get task statistics ───────────────────────
router.get('/stats', (req, res) => {
  try {
    const stats = queryOne(`SELECT
      COUNT(*) as total,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
      SUM(CASE WHEN status = 'in-progress' THEN 1 ELSE 0 END) as in_progress,
      SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed
      FROM tasks`);
    res.json({ success: true, data: stats });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── GET /api/tasks/:id — Get a single task ──────────────────────────
router.get('/:id', (req, res) => {
  try {
    const task = queryOne('SELECT * FROM tasks WHERE id = ?', [Number(req.params.id)]);
    if (!task) {
      return res.status(404).json({ success: false, error: 'Task not found' });
    }
    res.json({ success: true, data: task });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── POST /api/tasks — Create a new task ─────────────────────────────
router.post('/', (req, res) => {
  try {
    const { title, description, priority, due_date, status } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, error: 'Title is required' });
    }

    const taskTitle = title.trim();
    const taskDesc = (description || '').trim();
    const taskPriority = ['low', 'medium', 'high'].includes(priority) ? priority : 'medium';
    const taskDueDate = due_date || null;
    const taskStatus = ['pending', 'in-progress', 'completed'].includes(status) ? status : 'pending';

    const db = getDB();
    db.run(
      `INSERT INTO tasks (title, description, priority, due_date, status)
       VALUES (?, ?, ?, ?, ?)`,
      [taskTitle, taskDesc, taskPriority, taskDueDate, taskStatus]
    );
    saveDB();

    // Get the newly created task
    const result = db.exec('SELECT * FROM tasks ORDER BY id DESC LIMIT 1');
    let newTask = null;
    if (result.length > 0 && result[0].values.length > 0) {
      const columns = result[0].columns;
      const values = result[0].values[0];
      newTask = {};
      columns.forEach((col, i) => { newTask[col] = values[i]; });
    }

    res.status(201).json({ success: true, data: newTask });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── PUT /api/tasks/:id — Update a task ──────────────────────────────
router.put('/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = queryOne('SELECT * FROM tasks WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Task not found' });
    }

    const allowedFields = ['title', 'description', 'priority', 'due_date', 'status'];
    const sets = [];
    const params = [];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        sets.push(`${field} = ?`);
        params.push(req.body[field]);
      }
    }

    if (sets.length === 0) {
      return res.status(400).json({ success: false, error: 'No valid fields to update' });
    }

    // Validate specific fields
    if (req.body.title !== undefined && !req.body.title.trim()) {
      return res.status(400).json({ success: false, error: 'Title cannot be empty' });
    }
    if (req.body.priority && !['low', 'medium', 'high'].includes(req.body.priority)) {
      return res.status(400).json({ success: false, error: 'Invalid priority' });
    }
    if (req.body.status && !['pending', 'in-progress', 'completed'].includes(req.body.status)) {
      return res.status(400).json({ success: false, error: 'Invalid status' });
    }

    sets.push("updated_at = datetime('now')");
    params.push(id);

    runSQL(`UPDATE tasks SET ${sets.join(', ')} WHERE id = ?`, params);

    const updated = queryOne('SELECT * FROM tasks WHERE id = ?', [id]);
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── PATCH /api/tasks/:id/complete — Mark as completed ───────────────
router.patch('/:id/complete', (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = queryOne('SELECT * FROM tasks WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Task not found' });
    }

    runSQL(`UPDATE tasks SET status = 'completed', updated_at = datetime('now') WHERE id = ?`, [id]);

    const updated = queryOne('SELECT * FROM tasks WHERE id = ?', [id]);
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── DELETE /api/tasks/:id — Delete a task ───────────────────────────
router.delete('/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = queryOne('SELECT * FROM tasks WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Task not found' });
    }

    runSQL('DELETE FROM tasks WHERE id = ?', [id]);
    res.json({ success: true, message: 'Task deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
