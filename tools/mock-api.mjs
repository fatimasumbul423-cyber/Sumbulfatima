// Dependency-free mock of the Sumbul API (see ../../CONTRACT.md). In-memory, seeded from seed.json.
// Usage: node tools/mock-api.mjs [port]   (default 5000). Login: admin / admin.
import http from 'node:http';
import { readFileSync } from 'node:fs';
const seed = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url), 'utf8'));
const db = structuredClone(seed);
db.messages = [];
let nid = 1000;
const sessions = new Set();
const by = (a) => [...a].sort((x, y) => x.sort_order - y.sort_order || x.id - y.id);
const send = (res, code, body, headers = {}) => {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', ...headers });
  res.end(body === undefined ? '' : JSON.stringify(body));
};
const settings = () => Object.fromEntries(db.settings.map((s) => [s.setting_key, s.setting_value]));
const card = (c) => ({ id: c.id, section: c.section, title: c.title, body: c.body, sortOrder: c.sort_order });
const proj = (p) => ({ id: p.id, title: p.title, tech: p.tech, description: p.description, meta: p.meta, url: p.url, isVisible: !!p.is_visible, sortOrder: p.sort_order });
const msg = (m) => ({ id: m.id, name: m.name, email: m.email, message: m.message, ipAddress: m.ip, userAgent: m.ua, isRead: !!m.is_read, createdAt: m.created_at });
const link = (l) => ({ id: l.id, label: l.label, value: l.value, sortOrder: l.sort_order, isVisible: !!l.is_visible });

function site() {
  const skillsOf = (g) => by(db.skills.filter((s) => s.group_id === g.id));
  return {
    settings: settings(),
    cards: Object.fromEntries(['about', 'projects', 'experience'].map((k) => [k, by(db.cards.filter((c) => c.section === k)).map(({ id, title, body }) => ({ id, title, body }))])),
    skillGroups: by(db.skill_groups).map((g) => ({ id: g.id, title: g.title, description: g.description, skills: skillsOf(g).map((s) => s.name) })),
    marquee: { line1: by(db.marquee_words.filter((w) => w.line_no === 1)).map((w) => w.word), line2: by(db.marquee_words.filter((w) => w.line_no === 2)).map((w) => w.word) },
    projects: by(db.projects.filter((p) => p.is_visible)).map(({ id, title, tech, description, meta, url }) => ({ id, title, tech, description, meta, url })),
    experiences: by(db.experiences).map((x) => ({ id: x.id, title: x.title, period: x.period, points: by(db.experience_points.filter((p) => p.experience_id === x.id)).map((p) => p.point) })),
    contactLinks: by(db.contact_links.filter((l) => l.is_visible)).map(({ id, label, value }) => ({ id, label, value })),
    stats: { projects: db.projects.filter((p) => p.is_visible).length, skills: db.skills.length, experiences: db.experiences.length },
  };
}
const crud = (res, list, id, body, apply, out) => {
  const row = list.find((r) => r.id === id);
  if (!row) return send(res, 404, { error: 'Not found.' });
  apply(row, body);
  return send(res, 200, out(row));
};
const rm = (list, id) => { const i = list.findIndex((r) => r.id === id); if (i >= 0) list.splice(i, 1); };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  let body = {};
  if (req.method !== 'GET' && req.method !== 'DELETE') {
    const chunks = []; for await (const c of req) chunks.push(c);
    try { body = JSON.parse(Buffer.concat(chunks).toString() || '{}'); } catch { return send(res, 400, { error: 'Bad JSON' }); }
  }
  const m = (re) => re.exec(p);
  const idOf = (x) => Number(x[1]);
  if (p === '/api/site' && req.method === 'GET') return send(res, 200, site());
  if (p === '/api/contact' && req.method === 'POST') {
    if (body.hpSite) return send(res, 200, { ok: true, message: 'Thanks! Your message has been sent.' });
    const errors = {};
    if (!String(body.name ?? '').trim()) errors.name = 'Please enter your name.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(body.email ?? ''))) errors.email = 'Please enter a valid email address.';
    if (String(body.message ?? '').trim().length < 10) errors.message = 'Please write a few more words (at least 10 characters).';
    if (Object.keys(errors).length) return send(res, 400, { errors });
    db.messages.unshift({ id: ++nid, name: body.name.trim(), email: body.email.trim(), message: body.message.trim(), ip: '127.0.0.1', ua: req.headers['user-agent'] ?? '', is_read: 0, created_at: new Date().toISOString() });
    return send(res, 200, { ok: true, message: 'Thanks! Your message has been sent. I will reply soon.' });
  }
  if (p === '/api/admin/login' && req.method === 'POST') {
    if (body.username === 'admin' && body.password === 'admin') {
      const t = Math.random().toString(36).slice(2); sessions.add(t);
      return send(res, 200, { username: 'admin' }, { 'set-cookie': `sf_admin=${t}; Path=/; HttpOnly; SameSite=Lax` });
    }
    return send(res, 401, { error: 'Wrong username or password.' });
  }
  if (p.startsWith('/api/admin/')) {
    const t = /sf_admin=([^;]+)/.exec(req.headers.cookie ?? '')?.[1];
    if (!t || !sessions.has(t)) return send(res, 401, { error: 'Unauthorized' });
    if (p === '/api/admin/logout') { sessions.delete(t); return send(res, 204, undefined, { 'set-cookie': 'sf_admin=; Path=/; Max-Age=0' }); }
    if (p === '/api/admin/me') return send(res, 200, { username: 'admin' });
    if (p === '/api/admin/password') {
      const e = {};
      if (body.current !== 'admin') e.current = 'The current password is not right.';
      if (String(body.new ?? '').length < 8) e.new = 'Use at least 8 characters.';
      if (body.new !== body.confirm) e.confirm = 'The two passwords do not match.';
      return Object.keys(e).length ? send(res, 400, { errors: e }) : send(res, 204);
    }
    if (p === '/api/admin/dashboard') return send(res, 200, { projects: db.projects.length, skills: db.skills.length, experiences: db.experiences.length, messages: db.messages.length, unread: db.messages.filter((x) => !x.is_read).length, latestMessages: db.messages.slice(0, 5).map(msg) });
    if (p === '/api/admin/settings') {
      if (req.method === 'GET') return send(res, 200, { settings: settings() });
      for (const [k, v] of Object.entries(body.settings ?? {})) { const r = db.settings.find((s) => s.setting_key === k); if (r) r.setting_value = String(v); else db.settings.push({ setting_key: k, setting_value: String(v) }); }
      return send(res, 204);
    }
    let x;
    if (p === '/api/admin/cards') {
      if (req.method === 'GET') return send(res, 200, by(db.cards.filter((c) => c.section === url.searchParams.get('section'))).map(card));
      const c = { id: ++nid, section: body.section, title: body.title, body: body.body, sort_order: body.sortOrder ?? 0 }; db.cards.push(c); return send(res, 201, card(c));
    }
    if ((x = m(/^\/api\/admin\/cards\/(\d+)$/))) {
      if (req.method === 'DELETE') { rm(db.cards, idOf(x)); return send(res, 204); }
      return crud(res, db.cards, idOf(x), body, (r, b) => { r.title = b.title; r.body = b.body; r.sort_order = b.sortOrder; }, card);
    }
    if (p === '/api/admin/skill-groups') {
      if (req.method === 'GET') return send(res, 200, by(db.skill_groups).map((g) => ({ id: g.id, title: g.title, description: g.description, sortOrder: g.sort_order, skills: by(db.skills.filter((s) => s.group_id === g.id)).map((s) => ({ id: s.id, name: s.name, sortOrder: s.sort_order })) })));
      const g = { id: ++nid, title: body.title, description: body.description, sort_order: body.sortOrder ?? 0 }; db.skill_groups.push(g); return send(res, 201, { id: g.id, title: g.title, description: g.description, sortOrder: g.sort_order, skills: [] });
    }
    if ((x = m(/^\/api\/admin\/skill-groups\/(\d+)$/))) {
      if (req.method === 'DELETE') { rm(db.skill_groups, idOf(x)); db.skills = db.skills.filter((s) => s.group_id !== idOf(x)); return send(res, 204); }
      return crud(res, db.skill_groups, idOf(x), body, (r, b) => { r.title = b.title; r.description = b.description; r.sort_order = b.sortOrder; }, (g) => ({ id: g.id, title: g.title, description: g.description, sortOrder: g.sort_order, skills: [] }));
    }
    if ((x = m(/^\/api\/admin\/skill-groups\/(\d+)\/skills$/))) { const s = { id: ++nid, group_id: idOf(x), name: body.name, sort_order: body.sortOrder ?? 0 }; db.skills.push(s); return send(res, 201, { id: s.id, name: s.name, sortOrder: s.sort_order }); }
    if ((x = m(/^\/api\/admin\/skills\/(\d+)$/))) {
      if (req.method === 'DELETE') { rm(db.skills, idOf(x)); return send(res, 204); }
      return crud(res, db.skills, idOf(x), body, (r, b) => { r.name = b.name; r.sort_order = b.sortOrder; }, (s) => ({ id: s.id, name: s.name, sortOrder: s.sort_order }));
    }
    const w = (r) => ({ id: r.id, word: r.word, sortOrder: r.sort_order });
    if (p === '/api/admin/marquee') {
      if (req.method === 'GET') return send(res, 200, { line1: by(db.marquee_words.filter((r) => r.line_no === 1)).map(w), line2: by(db.marquee_words.filter((r) => r.line_no === 2)).map(w) });
      const r = { id: ++nid, line_no: body.lineNo, word: body.word, sort_order: body.sortOrder ?? 0 }; db.marquee_words.push(r); return send(res, 201, w(r));
    }
    if ((x = m(/^\/api\/admin\/marquee\/(\d+)$/))) {
      if (req.method === 'DELETE') { rm(db.marquee_words, idOf(x)); return send(res, 204); }
      return crud(res, db.marquee_words, idOf(x), body, (r, b) => { r.word = b.word; r.sort_order = b.sortOrder; }, w);
    }
    if (p === '/api/admin/projects') {
      if (req.method === 'GET') return send(res, 200, by(db.projects).map(proj));
      const r = { id: ++nid, title: body.title, tech: body.tech, description: body.description, meta: body.meta ?? '', url: body.url ?? '', is_visible: body.isVisible ? 1 : 0, sort_order: body.sortOrder ?? 0 }; db.projects.push(r); return send(res, 201, proj(r));
    }
    if ((x = m(/^\/api\/admin\/projects\/(\d+)$/))) {
      if (req.method === 'DELETE') { rm(db.projects, idOf(x)); return send(res, 204); }
      return crud(res, db.projects, idOf(x), body, (r, b) => { Object.assign(r, { title: b.title, tech: b.tech, description: b.description, meta: b.meta ?? '', url: b.url ?? '', is_visible: b.isVisible ? 1 : 0, sort_order: b.sortOrder }); }, proj);
    }
    const ex = (e) => ({ id: e.id, title: e.title, period: e.period, sortOrder: e.sort_order, points: by(db.experience_points.filter((q) => q.experience_id === e.id)).map((q) => ({ id: q.id, point: q.point, sortOrder: q.sort_order })) });
    if (p === '/api/admin/experiences') {
      if (req.method === 'GET') return send(res, 200, by(db.experiences).map(ex));
      const e = { id: ++nid, title: body.title, period: body.period, sort_order: body.sortOrder ?? 0 }; db.experiences.push(e); return send(res, 201, ex(e));
    }
    if ((x = m(/^\/api\/admin\/experiences\/(\d+)$/))) {
      if (req.method === 'DELETE') { rm(db.experiences, idOf(x)); db.experience_points = db.experience_points.filter((q) => q.experience_id !== idOf(x)); return send(res, 204); }
      return crud(res, db.experiences, idOf(x), body, (r, b) => { r.title = b.title; r.period = b.period; r.sort_order = b.sortOrder; }, ex);
    }
    if ((x = m(/^\/api\/admin\/experiences\/(\d+)\/points$/))) { const q = { id: ++nid, experience_id: idOf(x), point: body.point, sort_order: body.sortOrder ?? 0 }; db.experience_points.push(q); return send(res, 201, { id: q.id, point: q.point, sortOrder: q.sort_order }); }
    if ((x = m(/^\/api\/admin\/points\/(\d+)$/))) {
      if (req.method === 'DELETE') { rm(db.experience_points, idOf(x)); return send(res, 204); }
      return crud(res, db.experience_points, idOf(x), body, (r, b) => { r.point = b.point; r.sort_order = b.sortOrder; }, (q) => ({ id: q.id, point: q.point, sortOrder: q.sort_order }));
    }
    if (p === '/api/admin/contact-links') {
      if (req.method === 'GET') return send(res, 200, by(db.contact_links).map(link));
      const l = { id: ++nid, label: body.label, value: body.value, sort_order: body.sortOrder ?? 0, is_visible: body.isVisible ? 1 : 0 }; db.contact_links.push(l); return send(res, 201, link(l));
    }
    if ((x = m(/^\/api\/admin\/contact-links\/(\d+)$/))) {
      if (req.method === 'DELETE') { rm(db.contact_links, idOf(x)); return send(res, 204); }
      return crud(res, db.contact_links, idOf(x), body, (r, b) => { Object.assign(r, { label: b.label, value: b.value, sort_order: b.sortOrder, is_visible: b.isVisible ? 1 : 0 }); }, link);
    }
    if (p === '/api/admin/messages' && req.method === 'GET') return send(res, 200, db.messages.map(msg));
    if (p === '/api/admin/messages/read-all') { db.messages.forEach((q) => (q.is_read = 1)); return send(res, 204); }
    if (p === '/api/admin/messages/unread-count') return send(res, 200, { count: db.messages.filter((q) => !q.is_read).length });
    if ((x = m(/^\/api\/admin\/messages\/(\d+)$/))) {
      if (req.method === 'DELETE') { rm(db.messages, idOf(x)); return send(res, 204); }
      return crud(res, db.messages, idOf(x), body, (r, b) => { r.name = b.name; r.email = b.email; r.message = b.message; r.is_read = b.isRead ? 1 : 0; }, msg);
    }
  }
  return send(res, 404, { error: 'Not found.' });
}).listen(Number(process.argv[2] ?? 5000), () => console.log('mock api on', process.argv[2] ?? 5000));
