package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"eventradar/backend/internal/handlers"
	"eventradar/backend/internal/modules/accounts"
	"eventradar/backend/internal/modules/community"
	eventmodule "eventradar/backend/internal/modules/events"
	"eventradar/backend/internal/modules/notifications"
	"eventradar/backend/internal/platform/auth"
	"eventradar/backend/internal/storage"
)

func main() {
	addr := env("API_ADDR", ":8080")
	dsn := env("DATABASE_DSN", "file:eventradar.db?_pragma=journal_mode(WAL)&_pragma=foreign_keys(1)")
	startupCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	db, err := storage.Open(startupCtx, dsn)
	if err != nil {
		log.Fatalf("open database: %v", err)
	}
	defer db.Close()
	if err := storage.Migrate(startupCtx, db); err != nil {
		log.Fatalf("initialize database: %v", err)
	}
	if email := strings.TrimSpace(os.Getenv("BOOTSTRAP_ADMIN_EMAIL")); email != "" {
		if err := accounts.BootstrapAdmin(startupCtx, db, env("BOOTSTRAP_ADMIN_NAME", "EventRadar administrator"), email, os.Getenv("BOOTSTRAP_ADMIN_PASSWORD")); err != nil {
			log.Fatalf("bootstrap administrator: %v", err)
		}
		if len(os.Getenv("BOOTSTRAP_ADMIN_PASSWORD")) < 16 {
			log.Fatal("BOOTSTRAP_ADMIN_PASSWORD must contain at least 16 characters")
		}
	}
	mux := http.NewServeMux()
	secret := []byte(env("JWT_SECRET", "eventradar-local-development-secret-change-before-deploy"))
	if len(secret) < 32 {
		log.Fatal("JWT_SECRET must contain at least 32 bytes")
	}
	if strings.EqualFold(env("APP_ENV", "development"), "production") && os.Getenv("JWT_SECRET") == "" {
		log.Fatal("JWT_SECRET must be explicitly configured in production")
	}
	registerRoutes(mux, db, secret)
	origins := env("CORS_ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
	server := &http.Server{Addr: addr, Handler: cors(auth.Middleware(secret, requestLog(recoverPanic(mux))), origins), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 10 * time.Second, WriteTimeout: 15 * time.Second, IdleTimeout: 60 * time.Second}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	serveErr := make(chan error, 1)
	go func() {
		log.Printf("EventRadar API listening on %s", addr)
		if err := server.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			serveErr <- err
		}
	}()
	select {
	case <-ctx.Done():
	case err := <-serveErr:
		log.Printf("serve: %v", err)
	}
	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer shutdownCancel()
	if err := server.Shutdown(shutdownCtx); err != nil {
		log.Printf("graceful shutdown failed: %v", err)
	}
}

func registerRoutes(mux *http.ServeMux, db *sql.DB, secret []byte) {
	events := handlers.EventHandler{DB: db}
	companions := handlers.CompanionHandler{DB: db}
	accountsAPI := accounts.Handler{DB: db, Secret: secret}
	eventCatalog := eventmodule.Handler{DB: db}
	communityAPI := community.Handler{DB: db}
	notificationsAPI := notifications.Handler{DB: db}
	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		if err := db.PingContext(r.Context()); err != nil {
			writeError(w, http.StatusServiceUnavailable, "database unavailable")
			return
		}
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_ = json.NewEncoder(w).Encode(map[string]string{"status": "ok"})
	})
	mux.HandleFunc("GET /api/events", events.List)
	mux.HandleFunc("GET /api/events/{id}", events.Get)
	mux.Handle("POST /api/events", auth.Require(http.HandlerFunc(events.Create), "organizer", "admin"))
	mux.HandleFunc("GET /api/events/{id}/companions", companions.List)
	mux.HandleFunc("POST /api/events/{id}/companions", companions.Create)
	mux.HandleFunc("GET /api/v1/events", eventCatalog.Search)
	mux.HandleFunc("POST /api/auth/register", accountsAPI.Register)
	mux.HandleFunc("POST /api/auth/login", accountsAPI.Login)
	mux.Handle("GET /api/me", auth.Require(http.HandlerFunc(accountsAPI.Me)))
	mux.Handle("GET /api/me/favorites", auth.Require(http.HandlerFunc(communityAPI.Favorites)))
	mux.Handle("PUT /api/me/favorites/{eventID}", auth.Require(http.HandlerFunc(communityAPI.SetFavorite)))
	mux.Handle("DELETE /api/me/favorites/{eventID}", auth.Require(http.HandlerFunc(communityAPI.SetFavorite)))
	mux.Handle("PUT /api/me/events/{eventID}/registration", auth.Require(http.HandlerFunc(communityAPI.RegisterForEvent)))
	mux.Handle("DELETE /api/me/events/{eventID}/registration", auth.Require(http.HandlerFunc(communityAPI.CancelRegistration)))
	mux.Handle("GET /api/me/events", auth.Require(http.HandlerFunc(communityAPI.MyRegistrations)))
	mux.HandleFunc("GET /api/events/{id}/stats", communityAPI.EventStats)
	mux.Handle("GET /api/me/notifications", auth.Require(http.HandlerFunc(notificationsAPI.List)))
	mux.Handle("PUT /api/me/notifications/{notificationID}/read", auth.Require(http.HandlerFunc(notificationsAPI.MarkRead)))
	mux.Handle("GET /api/admin/audit", auth.Require(http.HandlerFunc(auditList(db)), "admin"))
	mux.Handle("GET /api/admin/users", auth.Require(http.HandlerFunc(accountsAPI.ListUsers), "admin"))
	mux.Handle("PUT /api/admin/users/{userID}/role", auth.Require(http.HandlerFunc(accountsAPI.SetUserRole), "admin"))
}

func auditList(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		rows, err := db.QueryContext(r.Context(), `SELECT id,actor_id,action,entity_type,entity_id,metadata_json,created_at FROM audit_log ORDER BY created_at DESC LIMIT 200`)
		if err != nil {
			writeError(w, http.StatusInternalServerError, "could not load audit log")
			return
		}
		defer rows.Close()
		type entry struct {
			ID         int64           `json:"id"`
			ActorID    *int64          `json:"actorId"`
			Action     string          `json:"action"`
			EntityType string          `json:"entityType"`
			EntityID   string          `json:"entityId"`
			Metadata   json.RawMessage `json:"metadata"`
			CreatedAt  string          `json:"createdAt"`
		}
		items := make([]entry, 0)
		for rows.Next() {
			var e entry
			if err = rows.Scan(&e.ID, &e.ActorID, &e.Action, &e.EntityType, &e.EntityID, &e.Metadata, &e.CreatedAt); err != nil {
				writeError(w, 500, "could not read audit log")
				return
			}
			items = append(items, e)
		}
		if rows.Err() != nil {
			writeError(w, 500, "could not read audit log")
			return
		}
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_ = json.NewEncoder(w).Encode(items)
	}
}

func requestLog(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		next.ServeHTTP(w, r)
		log.Printf("method=%s path=%s duration=%s", r.Method, r.URL.Path, time.Since(start).Round(time.Millisecond))
	})
}
func recoverPanic(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if v := recover(); v != nil {
				log.Printf("panic serving %s: %v", r.URL.Path, v)
				writeError(w, http.StatusInternalServerError, "internal server error")
			}
		}()
		next.ServeHTTP(w, r)
	})
}

func cors(next http.Handler, configuredOrigins string) http.Handler {
	allowed := make(map[string]bool)
	for _, origin := range strings.Split(configuredOrigins, ",") {
		if origin = strings.TrimSpace(origin); origin != "" {
			allowed[origin] = true
		}
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if allowed[origin] {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Add("Vary", "Origin")
		}
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func writeError(w http.ResponseWriter, status int, message string) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(map[string]string{"error": message})
}

func env(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}
