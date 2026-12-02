package notifications

import (
	"database/sql"
	"net/http"
	"strconv"
	"time"

	"eventradar/backend/internal/platform/auth"
	"eventradar/backend/internal/platform/httpx"
)

type Handler struct{ DB *sql.DB }
type item struct {
	ID        int64      `json:"id"`
	Kind      string     `json:"kind"`
	Title     string     `json:"title"`
	Body      string     `json:"body"`
	Link      string     `json:"link"`
	ReadAt    *time.Time `json:"readAt"`
	CreatedAt time.Time  `json:"createdAt"`
}

func (h Handler) List(w http.ResponseWriter, r *http.Request) {
	c, _ := auth.ClaimsFrom(r.Context())
	rows, err := h.DB.QueryContext(r.Context(), `SELECT id,kind,title,body,link,read_at,created_at FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 100`, c.UserID)
	if err != nil {
		httpx.Error(w, 500, "could not load notifications")
		return
	}
	defer rows.Close()
	out := make([]item, 0)
	unread := 0
	for rows.Next() {
		var n item
		var read *string
		var created string
		if err = rows.Scan(&n.ID, &n.Kind, &n.Title, &n.Body, &n.Link, &read, &created); err != nil {
			httpx.Error(w, 500, "could not read notifications")
			return
		}
		n.CreatedAt, _ = time.Parse(time.RFC3339Nano, created)
		if read != nil {
			t, e := time.Parse(time.RFC3339Nano, *read)
			if e == nil {
				n.ReadAt = &t
			}
		} else {
			unread++
		}
		out = append(out, n)
	}
	if rows.Err() != nil {
		httpx.Error(w, 500, "could not read notifications")
		return
	}
	httpx.JSON(w, 200, map[string]any{"items": out, "unreadCount": unread})
}

func (h Handler) MarkRead(w http.ResponseWriter, r *http.Request) {
	c, _ := auth.ClaimsFrom(r.Context())
	id, err := strconv.ParseInt(r.PathValue("notificationID"), 10, 64)
	if err != nil || id < 1 {
		httpx.Error(w, 400, "invalid notification id")
		return
	}
	now := time.Now().UTC().Format(time.RFC3339Nano)
	res, err := h.DB.ExecContext(r.Context(), `UPDATE notifications SET read_at=COALESCE(read_at,?) WHERE id=? AND user_id=?`, now, id, c.UserID)
	if err != nil {
		httpx.Error(w, 500, "could not update notification")
		return
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		httpx.Error(w, 404, "notification not found")
		return
	}
	httpx.JSON(w, 200, map[string]any{"id": id, "read": true})
}
