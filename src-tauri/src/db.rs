use once_cell::sync::Lazy;
use rusqlite::{params, Connection, Result};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::sync::Mutex;

static DB: Lazy<Mutex<Option<Connection>>> = Lazy::new(|| Mutex::new(None));

pub fn init(path: PathBuf) -> Result<()> {
    let conn = Connection::open(path)?;
    conn.execute_batch("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;")?;
    conn.execute_batch("
        CREATE TABLE IF NOT EXISTS clips (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            content TEXT NOT NULL,
            content_type TEXT NOT NULL DEFAULT 'text',
            category TEXT,
            summary TEXT,
            source_app TEXT,
            is_pinned INTEGER DEFAULT 0,
            is_sensitive INTEGER DEFAULT 0,
            ai_tags TEXT,
            copied_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS collections (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            color TEXT DEFAULT '#6366f1',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS clip_collections (
            clip_id INTEGER REFERENCES clips(id) ON DELETE CASCADE,
            collection_id INTEGER REFERENCES collections(id) ON DELETE CASCADE,
            PRIMARY KEY (clip_id, collection_id)
        );
        CREATE INDEX IF NOT EXISTS idx_clips_copied_at ON clips(copied_at DESC);
        CREATE INDEX IF NOT EXISTS idx_clips_category ON clips(category);
        CREATE INDEX IF NOT EXISTS idx_clips_is_pinned ON clips(is_pinned);
    ")?;
    *DB.lock().unwrap() = Some(conn);
    Ok(())
}

fn with_db<F, T>(f: F) -> Result<T, String>
where
    F: FnOnce(&Connection) -> Result<T>,
{
    let guard = DB.lock().unwrap();
    let conn = guard.as_ref().ok_or("DB not initialized")?;
    f(conn).map_err(|e| e.to_string())
}

// ─── Types ───────────────────────────────────────────────────────────────────

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Clip {
    pub id: i64,
    pub content: String,
    pub content_type: String,
    pub category: Option<String>,
    pub summary: Option<String>,
    pub source_app: Option<String>,
    pub is_pinned: i64,
    pub is_sensitive: i64,
    pub ai_tags: Option<String>,
    pub copied_at: String,
}

#[derive(Debug, Deserialize)]
pub struct InsertClipInput {
    pub content: String,
    pub content_type: String,
    pub category: Option<String>,
    pub is_sensitive: i64,
    pub source_app: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct InsertClipResult {
    pub id: i64,
    pub is_duplicate: bool,
}

#[derive(Debug, Serialize)]
pub struct StatsResult {
    pub total: i64,
    pub by_category: Vec<CategoryCount>,
    pub recent_by_day: Vec<DayCount>,
}

#[derive(Debug, Serialize)]
pub struct CategoryCount {
    pub category: Option<String>,
    pub count: i64,
}

#[derive(Debug, Serialize)]
pub struct DayCount {
    pub day: String,
    pub count: i64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Collection {
    pub id: i64,
    pub name: String,
    pub color: String,
    pub created_at: String,
}

#[derive(Debug, Deserialize)]
pub struct InsertCollectionInput {
    pub name: String,
    pub color: Option<String>,
}

// ─── Clips ───────────────────────────────────────────────────────────────────

pub fn insert_clip(input: InsertClipInput) -> Result<InsertClipResult, String> {
    with_db(|conn| {
        let existing: Option<i64> = conn
            .query_row(
                "SELECT id FROM clips WHERE content = ? LIMIT 1",
                params![input.content],
                |r| r.get(0),
            )
            .ok();

        if let Some(id) = existing {
            conn.execute(
                "UPDATE clips SET copied_at = CURRENT_TIMESTAMP WHERE id = ?",
                params![id],
            )?;
            return Ok(InsertClipResult { id, is_duplicate: true });
        }

        conn.execute(
            "INSERT INTO clips (content, content_type, category, source_app, is_sensitive)
             VALUES (?, ?, ?, ?, ?)",
            params![
                input.content,
                input.content_type,
                input.category,
                input.source_app,
                input.is_sensitive
            ],
        )?;
        Ok(InsertClipResult {
            id: conn.last_insert_rowid(),
            is_duplicate: false,
        })
    })
}

pub fn get_all_clips() -> Result<Vec<Clip>, String> {
    with_db(|conn| {
        let mut stmt = conn.prepare(
            "SELECT id, content, content_type, category, summary, source_app,
                    is_pinned, is_sensitive, ai_tags, copied_at
             FROM clips ORDER BY is_pinned DESC, copied_at DESC LIMIT 500",
        )?;
        let clips = stmt
            .query_map([], |r| {
                Ok(Clip {
                    id: r.get(0)?,
                    content: r.get(1)?,
                    content_type: r.get(2)?,
                    category: r.get(3)?,
                    summary: r.get(4)?,
                    source_app: r.get(5)?,
                    is_pinned: r.get(6)?,
                    is_sensitive: r.get(7)?,
                    ai_tags: r.get(8)?,
                    copied_at: r.get(9)?,
                })
            })?
            .filter_map(|r| r.ok())
            .collect();
        Ok(clips)
    })
}

pub fn search_clips(query: String) -> Result<Vec<Clip>, String> {
    with_db(|conn| {
        let like = format!("%{}%", query);
        let mut stmt = conn.prepare(
            "SELECT id, content, content_type, category, summary, source_app,
                    is_pinned, is_sensitive, ai_tags, copied_at
             FROM clips WHERE content LIKE ?1 OR summary LIKE ?1 OR ai_tags LIKE ?1
             ORDER BY is_pinned DESC, copied_at DESC LIMIT 200",
        )?;
        let clips = stmt
            .query_map(params![like], |r| {
                Ok(Clip {
                    id: r.get(0)?,
                    content: r.get(1)?,
                    content_type: r.get(2)?,
                    category: r.get(3)?,
                    summary: r.get(4)?,
                    source_app: r.get(5)?,
                    is_pinned: r.get(6)?,
                    is_sensitive: r.get(7)?,
                    ai_tags: r.get(8)?,
                    copied_at: r.get(9)?,
                })
            })?
            .filter_map(|r| r.ok())
            .collect();
        Ok(clips)
    })
}

pub fn toggle_pin(id: i64) -> Result<(), String> {
    with_db(|conn| {
        conn.execute("UPDATE clips SET is_pinned = NOT is_pinned WHERE id = ?", params![id])?;
        Ok(())
    })
}

pub fn delete_clip(id: i64) -> Result<(), String> {
    with_db(|conn| {
        conn.execute("DELETE FROM clips WHERE id = ?", params![id])?;
        Ok(())
    })
}

pub fn clear_all() -> Result<(), String> {
    with_db(|conn| {
        conn.execute("DELETE FROM clips WHERE is_pinned = 0", [])?;
        Ok(())
    })
}

pub fn update_clip_ai(id: i64, summary: Option<String>, ai_tags: Option<String>) -> Result<(), String> {
    with_db(|conn| {
        conn.execute(
            "UPDATE clips SET summary = ?, ai_tags = ? WHERE id = ?",
            params![summary, ai_tags, id],
        )?;
        Ok(())
    })
}

pub fn get_stats() -> Result<StatsResult, String> {
    with_db(|conn| {
        let total: i64 =
            conn.query_row("SELECT COUNT(*) FROM clips", [], |r| r.get(0))?;
        let mut stmt =
            conn.prepare("SELECT category, COUNT(*) FROM clips GROUP BY category")?;
        let by_category = stmt
            .query_map([], |r| Ok(CategoryCount { category: r.get(0)?, count: r.get(1)? }))?
            .filter_map(|r| r.ok())
            .collect();
        let mut stmt2 = conn.prepare(
            "SELECT date(copied_at) as day, COUNT(*) as count
             FROM clips WHERE copied_at >= datetime('now','-7 days')
             GROUP BY day ORDER BY day",
        )?;
        let recent_by_day = stmt2
            .query_map([], |r| Ok(DayCount { day: r.get(0)?, count: r.get(1)? }))?
            .filter_map(|r| r.ok())
            .collect();
        Ok(StatsResult { total, by_category, recent_by_day })
    })
}

// ─── Collections ─────────────────────────────────────────────────────────────

pub fn get_all_collections() -> Result<Vec<Collection>, String> {
    with_db(|conn| {
        let mut stmt = conn.prepare(
            "SELECT id, name, color, created_at FROM collections ORDER BY created_at DESC",
        )?;
        let cols = stmt
            .query_map([], |r| {
                Ok(Collection { id: r.get(0)?, name: r.get(1)?, color: r.get(2)?, created_at: r.get(3)? })
            })?
            .filter_map(|r| r.ok())
            .collect();
        Ok(cols)
    })
}

pub fn insert_collection(input: InsertCollectionInput) -> Result<i64, String> {
    with_db(|conn| {
        let color = input.color.unwrap_or_else(|| "#6366f1".to_string());
        conn.execute(
            "INSERT INTO collections (name, color) VALUES (?, ?)",
            params![input.name, color],
        )?;
        Ok(conn.last_insert_rowid())
    })
}

pub fn delete_collection(id: i64) -> Result<(), String> {
    with_db(|conn| {
        conn.execute("DELETE FROM collections WHERE id = ?", params![id])?;
        Ok(())
    })
}

pub fn add_clip_to_collection(clip_id: i64, collection_id: i64) -> Result<(), String> {
    with_db(|conn| {
        conn.execute(
            "INSERT OR IGNORE INTO clip_collections (clip_id, collection_id) VALUES (?, ?)",
            params![clip_id, collection_id],
        )?;
        Ok(())
    })
}

pub fn remove_clip_from_collection(clip_id: i64, collection_id: i64) -> Result<(), String> {
    with_db(|conn| {
        conn.execute(
            "DELETE FROM clip_collections WHERE clip_id = ? AND collection_id = ?",
            params![clip_id, collection_id],
        )?;
        Ok(())
    })
}

pub fn get_clips_in_collection(collection_id: i64) -> Result<Vec<Clip>, String> {
    with_db(|conn| {
        let mut stmt = conn.prepare(
            "SELECT c.id, c.content, c.content_type, c.category, c.summary, c.source_app,
                    c.is_pinned, c.is_sensitive, c.ai_tags, c.copied_at
             FROM clips c JOIN clip_collections cc ON cc.clip_id = c.id
             WHERE cc.collection_id = ? ORDER BY c.copied_at DESC",
        )?;
        let clips = stmt
            .query_map(params![collection_id], |r| {
                Ok(Clip {
                    id: r.get(0)?, content: r.get(1)?, content_type: r.get(2)?,
                    category: r.get(3)?, summary: r.get(4)?, source_app: r.get(5)?,
                    is_pinned: r.get(6)?, is_sensitive: r.get(7)?,
                    ai_tags: r.get(8)?, copied_at: r.get(9)?,
                })
            })?
            .filter_map(|r| r.ok())
            .collect();
        Ok(clips)
    })
}
pub fn get_clips_by_category(category: String) -> Result<Vec<Clip>, String> {
    with_db(|conn| {
        let mut stmt = conn.prepare(
            "SELECT id, content, content_type, category, summary, source_app,
                    is_pinned, is_sensitive, ai_tags, copied_at
             FROM clips WHERE category = ? ORDER BY is_pinned DESC, copied_at DESC",
        )?;
        let clips = stmt
            .query_map(params![category], |r| {
                Ok(Clip {
                    id: r.get(0)?,
                    content: r.get(1)?,
                    content_type: r.get(2)?,
                    category: r.get(3)?,
                    summary: r.get(4)?,
                    source_app: r.get(5)?,
                    is_pinned: r.get(6)?,
                    is_sensitive: r.get(7)?,
                    ai_tags: r.get(8)?,
                    copied_at: r.get(9)?,
                })
            })?
            .filter_map(|r| r.ok())
            .collect();
        Ok(clips)
    })
}
