package accounts

import (
	"context"
	"database/sql"
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"eventradar/backend/internal/platform/audit"
	"eventradar/backend/internal/platform/auth"
	"eventradar/backend/internal/platform/httpx"
)

type Handler struct {
	DB     *sql.DB
	Secret []byte
}
type account struct {
	ID        int64     `json:"id"`
	Name      string    `json:"name"`
	Email     string    `json:"email"`
	Role      string    `json:"role"`
	CreatedAt time.Time `json:"createdAt"`
}
type credentials struct {
	Name     string `json:"name"`
	Email    string `json:"email"`
	Password string `json:"password"`
}

func BootstrapAdmin(ctx context.Context, db *sql.DB, name, email, password string) error {
	name = strings.TrimSpace(name)
	email = strings.ToLower(strings.TrimSpace(email))
	if name == "" || !strings.Contains(email, "@") || len(password) < 16 {
		return errors.New("admin name, valid email, and password of at least 16 characters are required")
	}
	hash, err := auth.HashPassword(password)
	if err != nil {
		return err
	}
	_, err = db.ExecContext(ctx, `INSERT INTO users(name,email,password_hash,role,created_at) VALUES(?,?,?,'admin',?) ON CONFLICT(email) DO UPDATE SET role='admin'`, name, email, hash, time.Now().UTC().Format(time.RFC3339Nano))
	return err
}

func (h Handler) Register(w http.ResponseWriter, r *http.Request) {
	var in credentials
	if httpx.Decode(w, r, &in) != nil {
		httpx.Error(w, 400, "invalid JSON body")
		return
	}
	in.Name = strings.TrimSpace(in.Name)
	in.Email = strings.ToLower(strings.TrimSpace(in.Email))
	if utf8.RuneCountInString(in.Name) < 2 || utf8.RuneCountInString(in.Name) > 80 || len(in.Email) < 5 || len(in.Email) > 254 || !strings.Contains(in.Email, "@") || len(in.Password) < 10 || len(in.Password) > 128 {
		httpx.Error(w, 400, "name, valid email and password (10-128 characters) are required")
		return
	}
	hash, err := auth.HashPassword(in.Password)
	if err != nil {
		httpx.Error(w, 500, "could not secure account")
		return
	}
	now := time.Now().UTC().Format(time.RFC3339Nano)
	res, err := h.DB.ExecContext(r.Context(), `INSERT INTO users(name,email,password_hash,role,created_at) VALUES(?,?,?,'student',?)`, in.Name, in.Email, hash, now)
	if err != nil {
		if strings.Contains(strings.ToLower(err.Error()), "unique") {
			httpx.Error(w, 409, "email is already registered")
		} else {
			httpx.Error(w, 500, "could not create account")
		}
		return
	}
	id, _ := res.LastInsertId()
	h.respondToken(w, account{id, in.Name, in.Email, "student", time.Now().UTC()}, http.StatusCreated)
}

func (h Handler) Login(w http.ResponseWriter, r *http.Request) {
	var in credentials
	if httpx.Decode(w, r, &in) != nil {
		httpx.Error(w, 400, "invalid JSON body")
		return
	}
	in.Email = strings.ToLower(strings.TrimSpace(in.Email))
	var a account
	var hash, created string
	err := h.DB.QueryRowContext(r.Context(), `SELECT id,name,email,password_hash,role,created_at FROM users WHERE email=?`, in.Email).Scan(&a.ID, &a.Name, &a.Email, &hash, &a.Role, &created)
	if err != nil || !auth.VerifyPassword(hash, in.Password) {
		httpx.Error(w, 401, "email or password is incorrect")
		return
	}
	a.CreatedAt, _ = time.Parse(time.RFC3339Nano, created)
	h.respondToken(w, a, http.StatusOK)
}

func (h Handler) Me(w http.ResponseWriter, r *http.Request) {
	c, _ := auth.ClaimsFrom(r.Context())
	var a account
	var created string
	err := h.DB.QueryRowContext(r.Context(), `SELECT id,name,email,role,created_at FROM users WHERE id=?`, c.UserID).Scan(&a.ID, &a.Name, &a.Email, &a.Role, &created)
	if err != nil {
		httpx.Error(w, 404, "account not found")
		return
	}
	a.CreatedAt, _ = time.Parse(time.RFC3339Nano, created)
	httpx.JSON(w, 200, a)
}

func (h Handler) ListUsers(w http.ResponseWriter, r *http.Request) {
	rows, err := h.DB.QueryContext(r.Context(), `SELECT id,name,email,role,created_at FROM users ORDER BY created_at DESC LIMIT 500`)
	if err != nil {
		httpx.Error(w, 500, "could not load users")
		return
	}
	defer rows.Close()
	users := make([]account, 0)
	for rows.Next() {
		var a account
		var created string
		if err = rows.Scan(&a.ID, &a.Name, &a.Email, &a.Role, &created); err != nil {
			httpx.Error(w, 500, "could not read users")
			return
		}
		a.CreatedAt, _ = time.Parse(time.RFC3339Nano, created)
		users = append(users, a)
	}
	if rows.Err() != nil {
		httpx.Error(w, 500, "could not read users")
		return
	}
	httpx.JSON(w, 200, users)
}

func (h Handler) SetUserRole(w http.ResponseWriter, r *http.Request) {
	actor, _ := auth.ClaimsFrom(r.Context())
	userID, err := strconv.ParseInt(r.PathValue("userID"), 10, 64)
	if err != nil || userID < 1 {
		httpx.Error(w, 400, "invalid user id")
		return
	}
	var input struct {
		Role string `json:"role"`
	}
	if httpx.Decode(w, r, &input) != nil {
		httpx.Error(w, 400, "invalid JSON body")
		return
	}
	if input.Role != "student" && input.Role != "organizer" {
		httpx.Error(w, 400, "role must be student or organizer")
		return
	}
	res, err := h.DB.ExecContext(r.Context(), `UPDATE users SET role=? WHERE id=?`, input.Role, userID)
	if err != nil {
		httpx.Error(w, 500, "could not update user role")
		return
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		httpx.Error(w, 404, "user not found")
		return
	}
	_ = audit.Record(r.Context(), h.DB, actor.UserID, "account.role.changed", "user", userID, map[string]any{"role": input.Role})
	httpx.JSON(w, 200, map[string]any{"userId": userID, "role": input.Role})
}

func (h Handler) respondToken(w http.ResponseWriter, a account, status int) {
	token, err := auth.Issue(auth.Claims{UserID: a.ID, Email: a.Email, Role: a.Role}, h.Secret, 24*time.Hour)
	if err != nil {
		httpx.Error(w, 500, "could not issue access token")
		return
	}
	httpx.JSON(w, status, map[string]any{"accessToken": token, "tokenType": "Bearer", "expiresIn": 86400, "user": a})
}
