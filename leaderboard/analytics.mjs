import {score} from '../docs/scoring.js';

const calendar = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Jerusalem'});

// The column names here come only from this allowlist. Clients cannot choose a
// day or submit arbitrary counters. Each event increments one row atomically.
function increments(data) {
  if (!data || typeof data !== 'object') return;
  const {event, frequency} = data;
  if (event === 'visit' || event === 'start') {
    if (!['new','returning','repeat','unknown'].includes(frequency)) return;
    const daily = Number(frequency === 'new' || frequency === 'returning');
    const first = Number(frequency === 'new');
    if (event === 'visit') return {visits:1, visitors:daily, new_visitors:first};
    if (typeof data.replay !== 'boolean') return;
    return {rounds:1, playing_visits:Number(!data.replay), players:daily, new_players:first};
  }
  if (event === 'finish') {
    const {served,bonus,seconds} = data;
    const points = score({served, bonus, lives:0});
    if (points === null || !Number.isInteger(seconds) || seconds < 0 ||
        seconds > 86400 || served > seconds) return;
    return {finished:1,orders:served,points,seconds};
  }
  if (event === 'board') return {board_views:1};
  if (event === 'save') return {saves:1};
}

export async function countEvent(db, data) {
  const delta = increments(data);
  if (!delta) return false;
  const keys = Object.keys(delta);
  const updates = keys.map(key => key+'='+key+'+excluded.'+key);
  await db.prepare('INSERT INTO daily_stats(day,'+keys.join(',')+') VALUES(?,'+
    keys.map(()=>'?').join(',')+') ON CONFLICT(day) DO UPDATE SET '+updates.join(','))
    .bind(calendar.format(new Date()),...Object.values(delta)).run();
  return true;
}
