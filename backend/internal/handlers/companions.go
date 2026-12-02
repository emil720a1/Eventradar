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

type CompanionHandler struct{ DB *sql.DB }

func (h CompanionHandler) List(w http.ResponseWriter, r *http.Request) {
	eventID, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil || eventID < 1 {
		writeError(w, http.StatusBadRequest, "invalid event id")
		return
	}
	var exists bool
	if err := h.DB.QueryRowContext(r.Context(), `SELECT EXISTS(SELECT 1 FROM events WHERE id=?)`, eventID).Scan(&exists); err != nil {
		writeError(w, http.StatusInternalServerError, "could not check event")
		return
	}
	if !exists {
		writeError(w, http.StatusNotFound, "event not found")
		return
	}
	rows, err := h.DB.QueryContext(r.Context(), `SELECT id,event_id,name,telegram,role,comment,created_at FROM companion_requests WHERE event_id=? ORDER BY created_at DESC`, eventID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not load companion requests")
		return
	}
	defer rows.Close()
	items := make([]models.CompanionRequest, 0)
	for rows.Next() {
		var item models.CompanionRequest
		var created string
		if err := rows.Scan(&item.ID, &item.EventID, &item.Name, &item.Telegram, &item.Role, &item.Comment, &created); err != nil {
			writeError(w, http.StatusInternalServerError, "could not read companion requests")
			return
		}
		if item.CreatedAt, err = time.Parse(time.RFC3339, created); err != nil {
			writeError(w, http.StatusInternalServerError, "invalid companion request timestamp in database")
			return
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "could not read companion requests")
		return
	}
	writeJSON(w, http.StatusOK, items)
}

func (h CompanionHandler) Create(w http.ResponseWriter, r *http.Request) {
	eventID, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil || eventID < 1 {
		writeError(w, http.StatusBadRequest, "invalid event id")
		return
	}
	var exists bool
	if err := h.DB.QueryRowContext(r.Context(), `SELECT EXISTS(SELECT 1 FROM events WHERE id=?)`, eventID).Scan(&exists); err != nil {
		writeError(w, http.StatusInternalServerError, "could not check event")
		return
	}
	if !exists {
		writeError(w, http.StatusNotFound, "event not found")
		return
	}
	var item models.CompanionRequest
	if err := decodeJSON(w, r, &item); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON body")
		return
	}
	item.Name, item.Telegram, item.Role = strings.TrimSpace(item.Name), strings.TrimSpace(item.Telegram), strings.TrimSpace(item.Role)
	if item.Name == "" || item.Telegram == "" || item.Role == "" {
		writeError(w, http.StatusBadRequest, "name, telegram and role are required")
		return
	}
	item.Comment = strings.TrimSpace(item.Comment)
	if utf8.RuneCountInString(item.Name) > 80 || utf8.RuneCountInString(item.Telegram) > 64 || utf8.RuneCountInString(item.Role) > 120 || utf8.RuneCountInString(item.Comment) > 1000 {
		writeError(w, http.StatusBadRequest, "one or more fields exceed the maximum allowed length")
		return
	}
	item.EventID, item.CreatedAt = eventID, time.Now().UTC()
	res, err := h.DB.ExecContext(r.Context(), `INSERT INTO companion_requests(event_id,name,telegram,role,comment,created_at) VALUES(?,?,?,?,?,?)`, item.EventID, item.Name, item.Telegram, item.Role, item.Comment, item.CreatedAt.Format(time.RFC3339))
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not create companion request")
		return
	}
	item.ID, err = res.LastInsertId()
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not read created request")
		return
	}
	actorID := int64(0)
	if claims, ok := auth.ClaimsFrom(r.Context()); ok {
		actorID = claims.UserID
	}
	_ = audit.Record(r.Context(), h.DB, actorID, "companion.created", "companion_request", item.ID, map[string]any{"eventId": item.EventID})
	writeJSON(w, http.StatusCreated, item)
}
