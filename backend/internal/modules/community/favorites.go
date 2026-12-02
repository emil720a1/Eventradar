package community

import (
	"database/sql"
	"net/http"
	"strconv"
	"time"

	"eventradar/backend/internal/models"
	"eventradar/backend/internal/platform/audit"
	"eventradar/backend/internal/platform/auth"
	"eventradar/backend/internal/platform/httpx"
)

type Handler struct{ DB *sql.DB }

func (h Handler) Favorites(w http.ResponseWriter, r *http.Request) {
	c, _ := auth.ClaimsFrom(r.Context())
	rows, err := h.DB.QueryContext(r.Context(), `SELECT e.id,e.title,e.description,e.category,e.location,e.starts_at,e.organizer,e.created_at FROM event_favorites f JOIN events e ON e.id=f.event_id WHERE f.user_id=? ORDER BY f.created_at DESC`, c.UserID)
	if err != nil {
		httpx.Error(w, 500, "could not load favorites")
		return
	}
	defer rows.Close()
	items := make([]models.Event, 0)
	for rows.Next() {
		var e models.Event
		var s, created string
		if err = rows.Scan(&e.ID, &e.Title, &e.Description, &e.Category, &e.Location, &s, &e.Organizer, &created); err != nil {
			httpx.Error(w, 500, "could not read favorites")
			return
		}
		e.StartsAt, _ = time.Parse(time.RFC3339, s)
		e.CreatedAt, _ = time.Parse(time.RFC3339, created)
		items = append(items, e)
	}
	if rows.Err() != nil {
		httpx.Error(w, 500, "could not read favorites")
		return
	}
	httpx.JSON(w, 200, items)
}

func (h Handler) SetFavorite(w http.ResponseWriter, r *http.Request) {
	c, _ := auth.ClaimsFrom(r.Context())
	id, err := strconv.ParseInt(r.PathValue("eventID"), 10, 64)
	if err != nil || id < 1 {
		httpx.Error(w, 400, "invalid event id")
		return
	}
	if r.Method == http.MethodDelete {
		res, err := h.DB.ExecContext(r.Context(), `DELETE FROM event_favorites WHERE user_id=? AND event_id=?`, c.UserID, id)
		if err != nil {
			httpx.Error(w, 500, "could not remove favorite")
			return
		}
		n, _ := res.RowsAffected()
		if n == 0 {
			httpx.Error(w, 404, "favorite not found")
			return
		}
		_ = audit.Record(r.Context(), h.DB, c.UserID, "favorite.removed", "event", id, nil)
		w.WriteHeader(http.StatusNoContent)
		return
	}
	now := time.Now().UTC().Format(time.RFC3339Nano)
	_, err = h.DB.ExecContext(r.Context(), `INSERT INTO event_favorites(user_id,event_id,created_at) SELECT ?,id,? FROM events WHERE id=? ON CONFLICT(user_id,event_id) DO NOTHING`, c.UserID, now, id)
	if err != nil {
		httpx.Error(w, 500, "could not save favorite")
		return
	}
	var found bool
	if err = h.DB.QueryRowContext(r.Context(), `SELECT EXISTS(SELECT 1 FROM events WHERE id=?)`, id).Scan(&found); err != nil || !found {
		httpx.Error(w, 404, "event not found")
		return
	}
	_ = audit.Record(r.Context(), h.DB, c.UserID, "favorite.added", "event", id, nil)
	httpx.JSON(w, 200, map[string]any{"eventId": id, "favorite": true})
}
