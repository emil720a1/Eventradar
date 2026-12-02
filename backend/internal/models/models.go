package models

import "time"

type Event struct {
	ID          int64     `json:"id"`
	Title       string    `json:"title"`
	Description string    `json:"description"`
	Category    string    `json:"category"`
	Location    string    `json:"location"`
	StartsAt    time.Time `json:"startsAt"`
	Organizer   string    `json:"organizer"`
	CreatedAt   time.Time `json:"createdAt"`
}

type CompanionRequest struct {
	ID        int64     `json:"id"`
	EventID   int64     `json:"eventId"`
	Name      string    `json:"name"`
	Telegram  string    `json:"telegram"`
	Role      string    `json:"role"`
	Comment   string    `json:"comment"`
	CreatedAt time.Time `json:"createdAt"`
}
