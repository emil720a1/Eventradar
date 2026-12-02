package handlers

import (
	"database/sql"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strings"
	"time"

	"eventradar/backend/internal/models"
)

type EventHandler struct{ DB *sql.DB }

func (h EventHandler) List(w http.ResponseWriter, r *http.Request) {
	category := strings.TrimSpace(r.URL.Query().Get("category"))
	query := `SELECT id,title,description,category,location,starts_at,organizer,created_at FROM events`
	args := []any{}
	if category != "" {
		query += ` WHERE lower(category)=lower(?)`
		args = append(args, category)
	}
	query += ` ORDER BY starts_at ASC`
	rows, err := h.DB.QueryContext(r.Context(), query, args...)
	if err != nil {
		http.Error(w, "could not load events", http.StatusInternalServerError)
		return
	}
	defer rows.Close()
	events := make([]models.Event, 0)
	for rows.Next() {
		var e models.Event
		var startsAt, createdAt string
		if err := rows.Scan(&e.ID, &e.Title, &e.Description, &e.Category, &e.Location, &startsAt, &e.Organizer, &createdAt); err != nil {
			http.Error(w, "could not read events", http.StatusInternalServerError)
			return
		}
		e.StartsAt, _ = time.Parse(time.RFC3339, startsAt)
		e.CreatedAt, _ = time.Parse(time.RFC3339, createdAt)
		events = append(events, e)
	}
	if err := rows.Err(); err != nil {
		http.Error(w, "could not read events", http.StatusInternalServerError)
		return
	}
	writeJSON(w, http.StatusOK, events)
}

func (h EventHandler) Create(w http.ResponseWriter, r *http.Request) {
	var e models.Event
	if err := decodeJSON(r, &e); err != nil {
		http.Error(w, "invalid JSON body", http.StatusBadRequest)
		return
	}
	e.Title, e.Category, e.Location, e.Organizer = strings.TrimSpace(e.Title), strings.TrimSpace(e.Category), strings.TrimSpace(e.Location), strings.TrimSpace(e.Organizer)
	if e.Title == "" || e.Category == "" || e.Location == "" || e.Organizer == "" || e.StartsAt.IsZero() {
		http.Error(w, "title, category, location, startsAt and organizer are required", http.StatusBadRequest)
		return
	}
	e.CreatedAt = time.Now().UTC()
	res, err := h.DB.ExecContext(r.Context(), `INSERT INTO events(title,description,category,location,starts_at,organizer,created_at) VALUES(?,?,?,?,?,?,?)`, e.Title, e.Description, e.Category, e.Location, e.StartsAt.UTC().Format(time.RFC3339), e.Organizer, e.CreatedAt.Format(time.RFC3339))
	if err != nil {
		http.Error(w, "could not create event", http.StatusInternalServerError)
		return
	}
	e.ID, err = res.LastInsertId()
	if err != nil {
		http.Error(w, "could not read created event", http.StatusInternalServerError)
		return
	}
	writeJSON(w, http.StatusCreated, e)
}

func decodeJSON(r *http.Request, dst any) error {
	dec := json.NewDecoder(http.MaxBytesReader(nil, r.Body, 1<<20))
	dec.DisallowUnknownFields()
	if err := dec.Decode(dst); err != nil {
		return err
	}
	var extra any
	if err := dec.Decode(&extra); err != io.EOF {
		if err == nil {
			return errors.New("multiple JSON values")
		}
		return err
	}
	return nil
}
