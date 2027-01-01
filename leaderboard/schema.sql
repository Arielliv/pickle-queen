CREATE TABLE IF NOT EXISTS endless_scores (
  player TEXT PRIMARY KEY NOT NULL,
  nickname TEXT NOT NULL,
  points INTEGER NOT NULL CHECK (points >= 0),
  achieved INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS endless_ranking ON endless_scores (points DESC, achieved, player);

-- Fixed-size encrypted events only. The Worker has no decryption key.
CREATE TABLE IF NOT EXISTS sealed_events (
  id INTEGER PRIMARY KEY,
  payload TEXT UNIQUE NOT NULL CHECK (length(payload)=512)
);
