// Test-only Worker entry for workerd. It serves the real API module with
// synthetic link digests and an injectable clock. Never deployed: the
// production entry is worker.mjs, which wrangler.jsonc names.
import { handleApi } from '../../app.mjs';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/__test/sql') {
      // Fixture setup and inspection, with D1's own result metadata.
      const { sql, params = [], mode = 'all' } = await request.json();
      try {
        return Response.json(await env.DB.prepare(sql).bind(...params)[mode]());
      } catch (error) {
        return Response.json({ error: String(error?.message ?? error) }, { status: 500 });
      }
    }
    const now = request.headers.get('X-Test-Now');
    try {
      return await handleApi(request, env.DB, now ? new Date(now) : new Date(), JSON.parse(env.KEYS));
    } catch (error) {
      return Response.json({ error: String(error?.message ?? error) }, { status: 500 });
    }
  },
};
