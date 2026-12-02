package audit

import (
	"context"
	"database/sql"
	"encoding/json"
	"strconv"
	"time"
)

func Record(ctx context.Context, db *sql.DB, actorID int64, action, entityType string, entityID int64, metadata map[string]any) error {
	meta, err := json.Marshal(metadata)
	if err != nil {
		return err
	}
	var actor any
	if actorID > 0 {
		actor = actorID
	}
	_, err = db.ExecContext(ctx, `INSERT INTO audit_log(actor_id,action,entity_type,entity_id,metadata_json,created_at) VALUES(?,?,?,?,?,?)`, actor, action, entityType, strconv.FormatInt(entityID, 10), string(meta), time.Now().UTC().Format(time.RFC3339Nano))
	return err
}
