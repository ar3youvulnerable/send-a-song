// Stands in for claude.use('db') so the page can share bouquets through /api/db.
window.claude = {
  use: async () => {
    const api = (col, id, opt) =>
      fetch('/api/db?col=' + col + (id ? '&id=' + encodeURIComponent(id) : '') + (opt && opt.limit ? '&limit=' + opt.limit : ''), opt && opt.init);
    const coll = (col) => {
      let ord = null, lim = 60;
      const q = {
        orderBy(f, d) { ord = [f, d]; return q; },
        limit(n) { lim = n; return q; },
        onSnapshot(cb, err) {
          const tick = async () => {
            if (document.hidden) return;
            try {
              const r = await api(col, null, { limit: lim });
              if (!r.ok) throw new Error('load failed');
              let rows = await r.json();
              if (ord) rows.sort((a, b) => ord[1] === 'desc' ? (b[ord[0]] || 0) - (a[ord[0]] || 0) : (a[ord[0]] || 0) - (b[ord[0]] || 0));
              cb({ docs: rows.map((x) => ({ id: x.__id, exists: true, data: () => { const c = { ...x }; delete c.__id; return c; } })) });
            } catch (e) { err && err(e); }
          };
          tick();
          const iv = setInterval(tick, 5000);
          return () => clearInterval(iv);
        },
        doc(id) {
          return {
            async set(d) {
              const r = await api(col, id, { init: { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) } });
              if (!r.ok) throw new Error('save failed');
            },
            async get() {
              const r = await api(col, id);
              if (!r.ok) return { exists: false, id };
              const j = await r.json();
              return { exists: true, id, data: () => j };
            },
          };
        },
      };
      return q;
    };
    return { collection: coll };
  },
};
