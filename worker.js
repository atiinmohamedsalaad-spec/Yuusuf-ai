const DEFAULT_MODEL = "gemini-2.5-flash";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

async function handleChat(request, env) {
  if (!env.GEMINI_API_KEY) {
    return json({ error: "GEMINI_API_KEY secret lama dejin Cloudflare Worker-ka." }, 503);
  }

  let body;
  try {
    const raw = await request.text();
    if (raw.length > 100_000) return json({ error: "Codsigu aad buu u weyn yahay." }, 413);
    body = JSON.parse(raw || "{}");
  } catch {
    return json({ error: "Codsiga JSON sax ma aha." }, 400);
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return json({ error: "Fariin maqan." }, 400);
  }

  const contents = [];
  for (const message of body.messages.slice(-24)) {
    if (!message || !["user", "model"].includes(message.role) || typeof message.text !== "string") {
      return json({ error: "Qaabka fariinta sax ma aha." }, 400);
    }
    contents.push({
      role: message.role,
      parts: [{ text: message.text.slice(0, 12000) }]
    });
  }

  if (contents[contents.length - 1].role !== "user") {
    return json({ error: "Fariinta ugu dambaysa waa inay ka timaaddaa user." }, 400);
  }

  const model = env.GEMINI_MODEL || DEFAULT_MODEL;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  let geminiResponse;
  try {
    geminiResponse = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": env.GEMINI_API_KEY
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{
            text: "You are Yuusuf AI, a helpful, honest assistant. Reply in the language used by the user. If the user writes Somali, use clear natural Somali. Explain clearly and do not claim to have performed actions you did not perform."
          }]
        },
        contents,
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2048
        }
      })
    });
  } catch {
    return json({ error: "Lama xiriiri karo adeegga Gemini hadda. Mar kale isku day." }, 502);
  }

  let result;
  try {
    result = await geminiResponse.json();
  } catch {
    return json({ error: "Jawaabta Gemini ma ahayn JSON sax ah." }, 502);
  }

  if (!geminiResponse.ok) {
    // Avoid returning provider details that could expose configuration.
    const providerMessage = result?.error?.message || "";
    if (geminiResponse.status === 401 || geminiResponse.status === 403) {
      return json({ error: "Gemini API key-ga lama aqbalin. Hubi GEMINI_API_KEY secret-ka Cloudflare." }, 502);
    }
    if (geminiResponse.status === 429) {
      return json({ error: "Xadka isticmaalka Gemini ayaa la gaaray. Sug wax yar kadib isku day." }, 429);
    }
    return json({
      error: providerMessage
        ? `Gemini codsiga wuu fashilmay (HTTP ${geminiResponse.status}). Hubi model-ka iyo API key-ga.`
        : "Gemini codsiga wuu fashilmay. Mar kale isku day."
    }, 502);
  }

  const reply = result?.candidates?.[0]?.content?.parts
    ?.map(part => part.text || "")
    .join("")
    .trim();

  if (!reply) return json({ error: "Gemini jawaab qoraal ah ma soo celin." }, 502);
  return json({ reply, model });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health" && request.method === "GET") {
      return json({
        ok: true,
        configured: Boolean(env.GEMINI_API_KEY),
        model: env.GEMINI_MODEL || DEFAULT_MODEL
      });
    }

    if (url.pathname === "/api/chat" && request.method === "POST") {
      return handleChat(request, env);
    }

    if (url.pathname.startsWith("/api/")) {
      return json({ error: "API endpoint lama helin." }, 404);
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response("Yuusuf AI assets lama dejin. Hubi Cloudflare Assets configuration.", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }
};