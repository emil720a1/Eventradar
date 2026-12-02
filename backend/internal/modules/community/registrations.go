package community

import (
	"net/http"
	"strconv"
	"strings"
	"time"

	"eventradar/backend/internal/platform/audit"
	"eventradar/backend/internal/platform/auth"
	"eventradar/backend/internal/platform/httpx"
)

func (h Handler) MyRegistrations(w http.ResponseWriter, r *http.Request) {
	c, _ := auth.ClaimsFrom(r.Context())
	rows, err := h.DB.QueryContext(r.Context(), `SELECT e.id,e.title,e.category,e.location,e.starts_at,r.status,r.updated_at FROM event_registrations r JOIN events e ON e.id=r.event_id WHERE r.user_id=? ORDER BY e.starts_at`, c.UserID)
	if err != nil {
		httpx.Error(w, 500, "could not load registrations")
		return
	}
	defer rows.Close()
	type registration struct {
		EventID   int64     `json:"eventId"`
		Title     string    `json:"title"`
		Category  string    `json:"category"`
		Location  string    `json:"location"`
		StartsAt  time.Time `json:"startsAt"`
		Status    string    `json:"status"`
		UpdatedAt time.Time `json:"updatedAt"`
	}
	out := make([]registration, 0)
	for rows.Next() {
		var item registration
		var starts, updated string
		if err = rows.Scan(&item.EventID, &item.Title, &item.Category, &item.Location, &starts, &item.Status, &updated); err != nil {
			httpx.Error(w, 500, "could not read registrations")
			return
		}
		item.StartsAt, _ = time.Parse(time.RFC3339, starts)
		item.UpdatedAt, _ = time.Parse(time.RFC3339Nano, updated)
		out = append(out, item)
	}
	if rows.Err() != nil {
		httpx.Error(w, 500, "could not read registrations")
		return
	}
	httpx.JSON(w, 200, out)
}

func (h Handler) RegisterForEvent(w http.ResponseWriter, r *http.Request) {
	c, _ := auth.ClaimsFrom(r.Context())
	eventID, err := strconv.ParseInt(r.PathValue("eventID"), 10, 64)
	if err != nil || eventID < 1 {
		httpx.Error(w, 400, "invalid event id")
		return
	}
	var input struct {
		Status string `json:"status"`
	}
	if httpx.Decode(w, r, &input) != nil {
		httpx.Error(w, 400, "invalid JSON body")
		return
	}
	input.Status = strings.TrimSpace(input.Status)
	if input.Status != "going" && input.Status != "interested" {
		httpx.Error(w, 400, "status must be going or interested")
		return
	}
	now := time.Now().UTC().Format(time.RFC3339Nano)
	res, err := h.DB.ExecContext(r.Context(), `INSERT INTO event_registrations(user_id,event_id,status,created_at,updated_at) SELECT ?,id,?,?,? FROM events WHERE id=? ON CONFLICT(user_id,event_id) DO UPDATE SET status=excluded.status,updated_at=excluded.updated_at`, c.UserID, input.Status, now, now, eventID)
	if err != nil {
		httpx.Error(w, 500, "could not register for event")
		return
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		httpx.Error(w, 404, "event not found")
		return
	}
	_ = audit.Record(r.Context(), h.DB, c.UserID, "event.registration.updated", "event", eventID, map[string]any{"status": input.Status})
	_, _ = h.DB.ExecContext(r.Context(), `INSERT INTO notifications(user_id,kind,title,body,link,created_at) VALUES(?,?,?,?,?,?)`, c.UserID, "registration", "Registration updated", "Your attendance status has been saved.", "/events/"+strconv.FormatInt(eventID, 10), now)
	httpx.JSON(w, 200, map[string]any{"eventId": eventID, "status": input.Status})
}

func (h Handler) CancelRegistration(w http.ResponseWriter, r *http.Request) {
	c, _ := auth.ClaimsFrom(r.Context())
	eventID, err := strconv.ParseInt(r.PathValue("eventID"), 10, 64)
	if err != nil || eventID < 1 {
		httpx.Error(w, 400, "invalid event id")
		return
	}
	res, err := h.DB.ExecContext(r.Context(), `DELETE FROM event_registrations WHERE user_id=? AND event_id=?`, c.UserID, eventID)
	if err != nil {
		httpx.Error(w, 500, "could not cancel registration")
		return
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		httpx.Error(w, 404, "registration not found")
		return
	}
	_ = audit.Record(r.Context(), h.DB, c.UserID, "event.registration.cancelled", "event", eventID, nil)
	w.WriteHeader(http.StatusNoContent)
}

func (h Handler) EventStats(w http.ResponseWriter, r *http.Request) {
	eventID, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil || eventID < 1 {
		httpx.Error(w, 400, "invalid event id")
		return
	}
	var total, going, interested int
	err = h.DB.QueryRowContext(r.Context(), `SELECT COUNT(*),COALESCE(SUM(status='going'),0),COALESCE(SUM(status='interested'),0) FROM event_registrations WHERE event_id=?`, eventID).Scan(&total, &going, &interested)
	if err != nil {
		httpx.Error(w, 500, "could not load event statistics")
		return
	}
	var found bool
	if err = h.DB.QueryRowContext(r.Context(), `SELECT EXISTS(SELECT 1 FROM events WHERE id=?)`, eventID).Scan(&found); err != nil || !found {
		httpx.Error(w, 404, "event not found")
		return
	}
	httpx.JSON(w, 200, map[string]int{"registered": total, "going": going, "interested": interested})
}
