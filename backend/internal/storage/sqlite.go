package storage

import (
	"context"
	"database/sql"
	"time"

	_ "modernc.org/sqlite"
)

func Open(ctx context.Context, dsn string) (*sql.DB, error) {
	db, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	db.SetConnMaxLifetime(0)
	if err = db.PingContext(ctx); err != nil {
		db.Close()
		return nil, err
	}
	if _, err = db.ExecContext(ctx, `PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;`); err != nil {
		db.Close()
		return nil, err
	}
	return db, nil
}

func Migrate(ctx context.Context, db *sql.DB) error {
	_, err := db.ExecContext(ctx, `
CREATE TABLE IF NOT EXISTS events (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 title TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '',
 category TEXT NOT NULL,
 location TEXT NOT NULL,
 starts_at TEXT NOT NULL,
 organizer TEXT NOT NULL,
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_category ON events(category);
CREATE INDEX IF NOT EXISTS idx_events_starts_at ON events(starts_at);
CREATE TABLE IF NOT EXISTS companion_requests (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
 name TEXT NOT NULL,
 telegram TEXT NOT NULL,
 role TEXT NOT NULL,
 comment TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_companions_event_id ON companion_requests(event_id);
`)
	if err != nil {
		return err
	}
	return seed(ctx, db)
}

func seed(ctx context.Context, db *sql.DB) error {
	var count int
	if err := db.QueryRowContext(ctx, `SELECT COUNT(*) FROM events`).Scan(&count); err != nil {
		return err
	}
	if count > 0 {
		return nil
	}
	now := time.Now().UTC()
	events := []struct {
		title, description, category, location, organizer string
		start                                             time.Time
	}{
		{"Kyiv Student Hackathon", "Дводенний хакатон для студентських команд. Приходь із власною ідеєю або знайди команду на місці.", "Хакатон", "ДУІКТ, корпус 1", "Student Tech Hub", now.AddDate(0, 0, 5)},
		{"Як запустити свій перший стартап", "Практична зустріч із засновниками українських технологічних компаній.", "Лекція", "Актова зала ДУІКТ", "Інноваційний центр", now.AddDate(0, 0, 8)},
		{"Настільні ігри після пар", "Вечір настільних ігор для знайомства студентів різних курсів.", "Дозвілля", "Студентський простір", "Студентська рада", now.AddDate(0, 0, 2)},
	}
	for _, e := range events {
		res, err := db.ExecContext(ctx, `INSERT INTO events(title,description,category,location,starts_at,organizer,created_at) VALUES(?,?,?,?,?,?,?)`, e.title, e.description, e.category, e.location, e.start.Format(time.RFC3339), e.organizer, now.Format(time.RFC3339))
		if err != nil {
			return err
		}
		id, err := res.LastInsertId()
		if err != nil {
			return err
		}
		if e.title == "Kyiv Student Hackathon" {
			_, err = db.ExecContext(ctx, `INSERT INTO companion_requests(event_id,name,telegram,role,comment,created_at) VALUES(?,?,?,?,?,?)`, id, "Олена", "@olena_dev", "Шукаю команду", "Працюю з дизайном і фронтендом", now.Format(time.RFC3339))
			if err != nil {
				return err
			}
		}
	}
	return nil
}
