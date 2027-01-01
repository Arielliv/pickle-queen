import {nickname, isGuest, score} from '../docs/scoring.js';

const top = 'SELECT nickname, points FROM endless_scores ORDER BY points DESC, achieved, player LIMIT 10';
const site = 'https://arielliv.github.io';

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const local = ['127.0.0.1','localhost'].includes(new URL(request.url).hostname);
    const allowed = local ? (origin === 'http://localhost:8143' ? origin : 'http://127.0.0.1:8143') : site;
    if (origin && origin !== allowed) return new Response(null, {status:403});
    const headers = {
      'Access-Control-Allow-Origin': allowed,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '3600',
      'Cache-Control': 'no-store'
    };
    const reply = (data, status=200) => Response.json(data, {headers, status});
    const path = new URL(request.url).pathname;
    if (!['/scores','/events'].includes(path)) return reply({},404);
    if (request.method === 'OPTIONS') return new Response(null, {status:204, headers});
    if (path === '/scores' && request.method === 'GET') {
      return reply({scores:(await env.DB.prepare(top).all()).results});
    }
    if (request.method !== 'POST') return reply({},405);
    const event = path === '/events';
    const type = request.headers.get('Content-Type')?.split(';')[0];
    if (origin !== allowed || type !== (event ? 'text/plain' : 'application/json')) return reply({},403);
    if (!Number(request.headers.get('Content-Length')) || Number(request.headers.get('Content-Length')) > 512)
      return reply({},413);
    if (!local) {
      const limiter = event ? env.EVENTS : env.SUBMISSIONS;
      const limit = await limiter.limit({key:request.headers.get('CF-Connecting-IP') || 'unknown'});
      if (!limit.success) return reply({},429);
    }
    if (event) {
      const sealed = await request.text();
      if (!/^[A-Za-z0-9+/]{512}$/.test(sealed)) return reply({},400);
      await env.DB.prepare('INSERT INTO sealed_events(payload) VALUES (?) ON CONFLICT(payload) DO NOTHING')
        .bind(sealed).run();
      return new Response(null,{status:204,headers});
    }
    const data = await request.json().catch(()=>null);
    const name = nickname(data?.name);
    const points = score(data || {});
    if (!name || points === null || await isGuest(name)) return reply({},400);
    const key = name.toLowerCase();
    const [save, best, leaders] = await env.DB.batch([
      env.DB.prepare('INSERT INTO endless_scores(player,nickname,points,achieved) VALUES(?,?,?,?) ' +
        'ON CONFLICT(player) DO UPDATE SET points=excluded.points, nickname=excluded.nickname, ' +
        'achieved=excluded.achieved WHERE excluded.points > endless_scores.points').bind(key,name,points,Date.now()),
      env.DB.prepare('SELECT points FROM endless_scores WHERE player=?').bind(key),
      env.DB.prepare(top)
    ]);
    return reply({scores:leaders.results, best:best.results[0].points, improved:save.meta.changes > 0});
  }
};
