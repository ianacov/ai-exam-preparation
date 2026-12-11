// Cloudflare Worker: receives a report from the site and forwards it to Telegram.
// The bot token lives only here, as a secret; it must never be put in the static page.
//
// Secrets (Worker → Settings → Variables and Secrets):
//   BOT_TOKEN  token from @BotFather
//   CHAT_ID    your chat id with the bot

const ALLOWED_ORIGINS = ['https://ianacov.github.io', 'http://localhost:5173', 'http://localhost:4173'];
const MAX_LEN = 3000;

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    if (!ALLOWED_ORIGINS.includes(origin)) return new Response('Forbidden', { status: 403 });
    const cors = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: cors });

    let body;
    try {
      body = await request.json();
    } catch {
      return new Response('Bad JSON', { status: 400, headers: cors });
    }
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    if (!text || text.length > MAX_LEN) return new Response('Bad text', { status: 400, headers: cors });
    const page = typeof body.page === 'string' ? body.page.slice(0, 300) : '';

    // Plain text (no parse_mode), so user input can't inject Telegram formatting.
    const tg = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: env.CHAT_ID, text: `📝 Νέα αναφορά\n\n${text}\n\n${page}` }),
    });
    return new Response(tg.ok ? 'OK' : 'Telegram error', { status: tg.ok ? 200 : 502, headers: cors });
  },
};
