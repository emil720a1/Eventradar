package events

import (
	"database/sql"
	"net/http"
	"strconv"
	"strings"
	"time"

	"eventradar/backend/internal/models"
	"eventradar/backend/internal/platform/httpx"
)

type Handler struct{ DB *sql.DB }
type Page struct {
	Items      []models.Event `json:"items"`
	Page       int            `json:"page"`
	PageSize   int            `json:"pageSize"`
	Total      int            `json:"total"`
	TotalPages int            `json:"totalPages"`
}

// Search is the versioned catalog endpoint. The legacy /api/events array contract remains unchanged.
func (h Handler) Search(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	page := positive(q.Get("page"), 1)
	size := positive(q.Get("pageSize"), 12)
	if size > 50 {
		size = 50
	}
	where := []string{"1=1"}
	args := []any{}
	for key, col := range map[string]string{"category": "category", "location": "location"} {
		if v := strings.TrimSpace(q.Get(key)); v != "" {
			where = append(where, "lower("+col+") LIKE lower(?)")
			args = append(args, "%"+v+"%")
		}
	}
	if v := strings.TrimSpace(q.Get("q")); v != "" {
		where = append(where, "(lower(title) LIKE lower(?) OR lower(description) LIKE lower(?) OR lower(organizer) LIKE lower(?))")
		like := "%" + v + "%"
		args = append(args, like, like, like)
	}
	for key, op := range map[string]string{"from": ">=", "to": "<="} {
		if v := q.Get(key); v != "" {
			if _, err := time.Parse(time.RFC3339, v); err != nil {
				httpx.Error(w, 400, key+" must be RFC3339")
				return
			}
			where = append(where, "starts_at "+op+" ?")
			args = append(args, v)
		}
	}
	clause := strings.Join(where, " AND ")
	var total int
	if err := h.DB.QueryRowContext(r.Context(), "SELECT COUNT(*) FROM events WHERE "+clause, args...).Scan(&total); err != nil {
		httpx.Error(w, 500, "could not count events")
		return
	}
	queryArgs := append(append([]any{}, args...), size, (page-1)*size)
	rows, err := h.DB.QueryContext(r.Context(), `SELECT id,title,description,category,location,starts_at,organizer,created_at FROM events WHERE `+clause+` ORDER BY starts_at ASC LIMIT ? OFFSET ?`, queryArgs...)
	if err != nil {
		httpx.Error(w, 500, "could not load events")
		return
	}
	defer rows.Close()
	items := make([]models.Event, 0)
	for rows.Next() {
		var e models.Event
		var start, created string
		if err = rows.Scan(&e.ID, &e.Title, &e.Description, &e.Category, &e.Location, &start, &e.Organizer, &created); err != nil {
			httpx.Error(w, 500, "could not read events")
			return
		}
		e.StartsAt, _ = time.Parse(time.RFC3339, start)
		e.CreatedAt, _ = time.Parse(time.RFC3339, created)
		items = append(items, e)
	}
	if rows.Err() != nil {
		httpx.Error(w, 500, "could not read events")
		return
	}
	pages := (total + size - 1) / size
	httpx.JSON(w, 200, Page{items, page, size, total, pages})
}

func positive(v string, fallback int) int {
	n, err := strconv.Atoi(v)
	if err != nil || n < 1 {
		return fallback
	}
	return n
}
