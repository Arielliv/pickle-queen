CREATE TABLE IF NOT EXISTS endless_scores (
  player TEXT PRIMARY KEY NOT NULL,
  nickname TEXT NOT NULL,
  points INTEGER NOT NULL CHECK (points >= 0),
  achieved INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS endless_ranking ON endless_scores (points DESC, achieved, player);

-- One row per Jerusalem calendar day. No individual visit or player records.
CREATE TABLE IF NOT EXISTS daily_stats (
  day TEXT PRIMARY KEY NOT NULL,
  visits INTEGER NOT NULL DEFAULT 0,
  visitors INTEGER NOT NULL DEFAULT 0,
  new_visitors INTEGER NOT NULL DEFAULT 0,
  playing_visits INTEGER NOT NULL DEFAULT 0,
  players INTEGER NOT NULL DEFAULT 0,
  new_players INTEGER NOT NULL DEFAULT 0,
  rounds INTEGER NOT NULL DEFAULT 0,
  finished INTEGER NOT NULL DEFAULT 0,
  orders INTEGER NOT NULL DEFAULT 0,
  points INTEGER NOT NULL DEFAULT 0,
  seconds INTEGER NOT NULL DEFAULT 0,
  board_views INTEGER NOT NULL DEFAULT 0,
  saves INTEGER NOT NULL DEFAULT 0
);
