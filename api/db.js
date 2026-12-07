// One Vercel function that stores bouquets and support messages in Upstash Redis.
const { Redis } = require('@upstash/redis');

const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;

const COLS = ['notes', 'support'];
const idOk = (s) => /^[\w-]{1,60}$/.test(s || '');
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');

function clean(col, d) {
  if (col === 'support') {
    return { name: str(d.name, 40), msg: str(d.msg, 1000), t: Date.now() };
  }
  const photos = (Array.isArray(d.photos) ? d.photos : [])
    .filter((p) => typeof p === 'string' && p.length < 150000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p))
    .slice(0, 3);
  const flowers = (Array.isArray(d.flowers) ? d.flowers : [])
    .filter((f) => typeof f === 'string' && /^[a-z]{1,20}$/.test(f))
    .slice(0, 12);
  const rb = d.rb || {};
  return {
    from: str(d.from, 40),
    to: str(d.to, 40),
    text: str(d.text, 1200),
    flowers,
    seed: Number.isFinite(d.seed) ? Math.floor(d.seed) : 1,
    rb: { c: /^#[0-9a-f]{6}$/i.test(rb.c) ? rb.c : '#e8527a', d: str(rb.d, 12) },
    photos,
    pub: d.pub !== false,
    t: Date.now(),
  };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!redis) return res.status(503).json({ error: 'Database not connected yet' });

  const { col, id } = req.query;
  if (!COLS.includes(col)) return res.status(400).json({ error: 'bad collection' });

  try {
    if (req.method === 'GET') {
      if (id) {
        if (!idOk(id)) return res.status(400).json({ error: 'bad id' });
        const d = await redis.get(`${col}:${id}`);
        return d ? res.status(200).json(d) : res.status(404).json({ error: 'not found' });
      }
      const limit = Math.min(parseInt(req.query.limit, 10) || 60, 100);
      const ids = await redis.zrange(`${col}:idx`, 0, limit * 2 - 1, { rev: true });
      const docs = ids.length ? await redis.mget(...ids.map((i) => `${col}:${i}`)) : [];
      let rows = ids.map((i, k) => docs[k] && { ...docs[k], __id: i }).filter(Boolean);
      if (col === 'notes') {
        // public list only: skip private bouquets and leave photos out to keep it light
        rows = rows.filter((r) => r.pub !== false).map((r) => ({ ...r, photos: [] }));
      }
      return res.status(200).json(rows.slice(0, limit));
    }

    if (req.method === 'PUT') {
      if (!idOk(id)) return res.status(400).json({ error: 'bad id' });
      const body = req.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) return res.status(400).json({ error: 'bad body' });
      if (JSON.stringify(body).length > 600000) return res.status(413).json({ error: 'too big' });

      // simple per-visitor rate limit: 30 posts per 10 minutes
      const ip = String(req.headers['x-forwarded-for'] || 'x').split(',')[0].trim();
      const rk = `rl:${ip}`;
      const n = await redis.incr(rk);
      if (n === 1) await redis.expire(rk, 600);
      if (n > 30) return res.status(429).json({ error: 'slow down a little' });

      const doc = clean(col, body);
      if (col === 'notes' && !doc.text) return res.status(400).json({ error: 'empty note' });
      if (col === 'support' && !doc.msg) return res.status(400).json({ error: 'empty message' });

      const ok = await redis.set(`${col}:${id}`, doc, { nx: true }); // never overwrite
      if (!ok) return res.status(409).json({ error: 'already exists' });
      await redis.zadd(`${col}:idx`, { score: doc.t, member: id });
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'method not allowed' });
  } catch (e) {
    return res.status(500).json({ error: 'server error' });
  }
};
