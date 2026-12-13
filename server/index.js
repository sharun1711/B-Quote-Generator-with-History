const express = require("express");
const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");
const { randomQuote, quoteOfTheDay } = require("./quotes");

const app = express();
const PORT = process.env.PORT || 3000;

// --- SQLite database with a "favorites" table ---
const DATA_DIR = path.join(__dirname, "..", "data");
fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new Database(path.join(DATA_DIR, "quotes.db"));
db.exec(`
  CREATE TABLE IF NOT EXISTS favorites (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    text       TEXT NOT NULL,
    author     TEXT NOT NULL DEFAULT 'Unknown',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (text, author)
  )
`);
const listStmt = db.prepare("SELECT id, text, author, created_at FROM favorites ORDER BY id DESC");
const findStmt = db.prepare("SELECT id, text, author, created_at FROM favorites WHERE text = ? AND author = ?");
const insertStmt = db.prepare("INSERT INTO favorites (text, author) VALUES (?, ?)");
const deleteStmt = db.prepare("DELETE FROM favorites WHERE id = ?");

app.use(express.json({ limit: "10kb" }));
app.use(express.static(path.join(__dirname, "..", "public")));

// GET /api/quotes/random - fetch a random quote from the external API
app.get("/api/quotes/random", async (req, res) => res.json(await randomQuote()));

// GET /api/quotes/today - quote of the day
app.get("/api/quotes/today", async (req, res) => res.json(await quoteOfTheDay()));

// GET /api/favorites - saved quotes, newest first
app.get("/api/favorites", (req, res) => res.json(listStmt.all()));

// POST /api/favorites - body: { "text": "...", "author": "..." }
app.post("/api/favorites", (req, res) => {
  const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
  const author = (typeof req.body.author === "string" ? req.body.author.trim() : "") || "Unknown";
  if (!text) return res.status(400).json({ error: "text is required" });
  if (text.length > 1000 || author.length > 100) return res.status(400).json({ error: "quote or author too long" });
  const existing = findStmt.get(text, author);
  if (existing) return res.status(409).json({ error: "already in favorites", favorite: existing });
  const info = insertStmt.run(text, author);
  res.status(201).json(findStmt.get(text, author) || { id: info.lastInsertRowid, text, author });
});

// DELETE /api/favorites/:id
app.delete("/api/favorites/:id", (req, res) => {
  const info = deleteStmt.run(Number(req.params.id));
  if (info.changes === 0) return res.status(404).json({ error: "favorite not found" });
  res.json({ deleted: Number(req.params.id) });
});

app.listen(PORT, () => console.log(`Quote Generator running on http://localhost:${PORT}`));
