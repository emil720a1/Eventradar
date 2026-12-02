package handlers

import (
	"database/sql"
	"net/http"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"eventradar/backend/internal/models"
	"eventradar/backend/internal/platform/audit"
	"eventradar/backend/internal/platform/auth"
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
		writeError(w, http.StatusInternalServerError, "could not load events")
		return
	}
	defer rows.Close()
	events := make([]models.Event, 0)
	for rows.Next() {
		var e models.Event
		var startsAt, createdAt string
		if err := rows.Scan(&e.ID, &e.Title, &e.Description, &e.Category, &e.Location, &startsAt, &e.Organizer, &createdAt); err != nil {
			writeError(w, http.StatusInternalServerError, "could not read events")
			return
		}
		if e.StartsAt, err = time.Parse(time.RFC3339, startsAt); err != nil {
			writeError(w, http.StatusInternalServerError, "invalid event date in database")
			return
		}
		if e.CreatedAt, err = time.Parse(time.RFC3339, createdAt); err != nil {
			writeError(w, http.StatusInternalServerError, "invalid event timestamp in database")
			return
		}
		events = append(events, e)
	}
	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "could not read events")
		return
	}
	writeJSON(w, http.StatusOK, events)
}

func (h EventHandler) Get(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil || id < 1 {
		writeError(w, http.StatusBadRequest, "invalid event id")
		return
	}
	e, err := scanEvent(h.DB.QueryRowContext(r.Context(), `SELECT id,title,description,category,location,starts_at,organizer,created_at FROM events WHERE id=?`, id))
	if err == sql.ErrNoRows {
		writeError(w, http.StatusNotFound, "event not found")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not load event")
		return
	}
	writeJSON(w, http.StatusOK, e)
}

func scanEvent(row interface{ Scan(...any) error }) (models.Event, error) {
	var e models.Event
	var startsAt, createdAt string
	err := row.Scan(&e.ID, &e.Title, &e.Description, &e.Category, &e.Location, &startsAt, &e.Organizer, &createdAt)
	if err != nil {
		return e, err
	}
	if e.StartsAt, err = time.Parse(time.RFC3339, startsAt); err != nil {
		return e, err
	}
	e.CreatedAt, err = time.Parse(time.RFC3339, createdAt)
	return e, err
}

func (h EventHandler) Create(w http.ResponseWriter, r *http.Request) {
	var e models.Event
	if err := decodeJSON(w, r, &e); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON body")
		return
	}
	e.Title, e.Category, e.Location, e.Organizer = strings.TrimSpace(e.Title), strings.TrimSpace(e.Category), strings.TrimSpace(e.Location), strings.TrimSpace(e.Organizer)
	e.Description = strings.TrimSpace(e.Description)
	if e.Title == "" || e.Category == "" || e.Location == "" || e.Organizer == "" || e.StartsAt.IsZero() {
		writeError(w, http.StatusBadRequest, "title, category, location, startsAt and organizer are required")
		return
	}
	if utf8.RuneCountInString(e.Title) > 160 || utf8.RuneCountInString(e.Description) > 5000 || utf8.RuneCountInString(e.Category) > 80 || utf8.RuneCountInString(e.Location) > 160 || utf8.RuneCountInString(e.Organizer) > 160 {
		writeError(w, http.StatusBadRequest, "one or more fields exceed the maximum allowed length")
		return
	}
	e.CreatedAt = time.Now().UTC()
	res, err := h.DB.ExecContext(r.Context(), `INSERT INTO events(title,description,category,location,starts_at,organizer,created_at) VALUES(?,?,?,?,?,?,?)`, e.Title, e.Description, e.Category, e.Location, e.StartsAt.UTC().Format(time.RFC3339), e.Organizer, e.CreatedAt.Format(time.RFC3339))
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not create event")
		return
	}
	e.ID, err = res.LastInsertId()
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not read created event")
		return
	}
	actorID := int64(0)
	if claims, ok := auth.ClaimsFrom(r.Context()); ok {
		actorID = claims.UserID
	}
	_ = audit.Record(r.Context(), h.DB, actorID, "event.created", "event", e.ID, map[string]any{"title": e.Title, "category": e.Category})
	writeJSON(w, http.StatusCreated, e)
}
