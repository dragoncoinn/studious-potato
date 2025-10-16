const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const db = new Database('data.sqlite');
const app = express();

app.use(cors());
app.use(express.json());

db.prepare(`CREATE TABLE IF NOT EXISTS items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  value REAL NOT NULL,
  due_date TEXT NOT NULL,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT
)`).run();

function validate(data) {
  const errors = [];
  if (!data.name) errors.push('name required');
  if (isNaN(data.value)) errors.push('value must be number');
  if (isNaN(Date.parse(data.due_date))) errors.push('invalid date');
  return errors;
}

app.get('/entities', (_, res) => {
  const rows = db.prepare('SELECT * FROM items ORDER BY id DESC').all();
  res.json(rows);
});

app.get('/entities/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM items WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(row);
});

app.post('/entities', (req, res) => {
  const errors = validate(req.body);
  if (errors.length) return res.status(400).json({ errors });
  const { name, value, due_date, notes } = req.body;
  const info = db.prepare('INSERT INTO items (name, value, due_date, notes) VALUES (?, ?, ?, ?)').run(name, value, due_date, notes);
  res.status(201).json({ id: info.lastInsertRowid });
});

app.put('/entities/:id', (req, res) => {
  const errors = validate(req.body);
  if (errors.length) return res.status(400).json({ errors });
  const { name, value, due_date, notes } = req.body;
  const info = db.prepare('UPDATE items SET name=?, value=?, due_date=?, notes=?, updated_at=datetime("now") WHERE id=?')
    .run(name, value, due_date, notes, req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Not found' });
  res.json({ updated: true });
});

app.delete('/entities/:id', (req, res) => {
  const info = db.prepare('DELETE FROM items WHERE id=?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Not found' });
  res.status(204).send();
});

app.listen(3000, () => console.log('Server running on http://localhost:3000'));
