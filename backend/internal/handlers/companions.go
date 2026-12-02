package handlers

import (
	"database/sql"
	"net/http"
	"strconv"
	"strings"
	"time"

	"eventradar/backend/internal/models"
)

type CompanionHandler struct{ DB *sql.DB }

func (h CompanionHandler) List(w http.ResponseWriter, r *http.Request) {
	eventID, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil || eventID < 1 {
		http.Error(w, "invalid event id", http.StatusBadRequest)
		return
	}
	var exists bool
	if err := h.DB.QueryRowContext(r.Context(), `SELECT EXISTS(SELECT 1 FROM events WHERE id=?)`, eventID).Scan(&exists); err != nil {
		http.Error(w, "database error", http.StatusInternalServerError)
		return
	}
	if !exists {
		http.Error(w, "event not found", http.StatusNotFound)
		return
	}
	rows, err := h.DB.QueryContext(r.Context(), `SELECT id,event_id,name,telegram,role,comment,created_at FROM companion_requests WHERE event_id=? ORDER BY created_at DESC`, eventID)
	if err != nil {
		http.Error(w, "could not load companion requests", http.StatusInternalServerError)
		return
	}
	defer rows.Close()
	items := make([]models.CompanionRequest, 0)
	for rows.Next() {
		var item models.CompanionRequest
		var created string
		if err := rows.Scan(&item.ID, &item.EventID, &item.Name, &item.Telegram, &item.Role, &item.Comment, &created); err != nil {
			http.Error(w, "could not read requests", http.StatusInternalServerError)
			return
		}
		item.CreatedAt, _ = time.Parse(time.RFC3339, created)
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		http.Error(w, "could not read requests", http.StatusInternalServerError)
		return
	}
	writeJSON(w, http.StatusOK, items)
}

func (h CompanionHandler) Create(w http.ResponseWriter, r *http.Request) {
	eventID, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil || eventID < 1 {
		http.Error(w, "invalid event id", http.StatusBadRequest)
		return
	}
	var exists bool
	if err := h.DB.QueryRowContext(r.Context(), `SELECT EXISTS(SELECT 1 FROM events WHERE id=?)`, eventID).Scan(&exists); err != nil {
		http.Error(w, "database error", http.StatusInternalServerError)
		return
	}
	if !exists {
		http.Error(w, "event not found", http.StatusNotFound)
		return
	}
	var item models.CompanionRequest
	if err := decodeJSON(r, &item); err != nil {
		http.Error(w, "invalid JSON body", http.StatusBadRequest)
		return
	}
	item.Name, item.Telegram, item.Role = strings.TrimSpace(item.Name), strings.TrimSpace(item.Telegram), strings.TrimSpace(item.Role)
	if item.Name == "" || item.Telegram == "" || item.Role == "" {
		http.Error(w, "name, telegram and role are required", http.StatusBadRequest)
		return
	}
	item.EventID, item.CreatedAt = eventID, time.Now().UTC()
	res, err := h.DB.ExecContext(r.Context(), `INSERT INTO companion_requests(event_id,name,telegram,role,comment,created_at) VALUES(?,?,?,?,?,?)`, item.EventID, item.Name, item.Telegram, item.Role, item.Comment, item.CreatedAt.Format(time.RFC3339))
	if err != nil {
		http.Error(w, "could not create companion request", http.StatusInternalServerError)
		return
	}
	item.ID, err = res.LastInsertId()
	if err != nil {
		http.Error(w, "could not read created request", http.StatusInternalServerError)
		return
	}
	writeJSON(w, http.StatusCreated, item)
}
