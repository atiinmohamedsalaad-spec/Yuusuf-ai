YUUSUF AI — Cloudflare Workers

Faylasha:
- worker.js: backend-ka Cloudflare Worker
- wrangler.toml: dejinta Worker + static assets
- package.json: dejinta Wrangler
- public/index.html: bogga website-ka

MUHIIM:
1. Ku hay GEMINI_API_KEY gudaha Cloudflare Worker > Settings > Variables and Secrets sidii Secret.
2. Ha gelin API key-ga gudaha index.html, GitHub, ama fariin/chat.
3. Worker-ku wuxuu u baahan yahay in Cloudflare deploy loo sameeyo iyadoo Worker entry point-ku yahay worker.js.
4. Static assets-ku waxay ku jiraan galka public.

Endpoint tijaabo:
https://MAGACA-WORKER-KA.workers.dev/api/health
Waa inuu soo celiyo JSON leh ok:true iyo configured:true haddii secret-ku sax u dejisan yahay.
