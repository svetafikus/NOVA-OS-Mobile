/**
 * Пример Cloudflare Worker: прокси к Gemini API.
 * НЕ кладите API-ключ в репозиторий. Ключ храните только в Secrets Worker.
 *
 * 1) Установите wrangler, войдите в аккаунт Cloudflare.
 * 2) Создайте Worker и задайте секрет:
 *      wrangler secret put GEMINI_API_KEY
 *    (вставьте ключ при запросе; создавайте ключ в Google AI Studio, не вставляйте ключи из чата/скриншотов)
 * 3) Задеплойте этот файл как worker.js (или подключите через wrangler.toml).
 * 4) В NOVA-OS-Mobile/js/system.js укажите PROXY_URL = "https://<ваш-worker>.<subdomain>.workers.dev/"
 *
 * CORS открыт для демо; в продакшене ограничьте origin.
 */

const MODEL = "gemini-2.0-flash";

export default {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Use POST" }), {
        status: 405,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      });
    }

    const apiKey = globalThis.GEMINI_API_KEY;
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "GEMINI_API_KEY is not set in Worker secrets" }), {
        status: 500,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON" }), {
        status: 400,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      });
    }

    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (!text) {
      return new Response(JSON.stringify({ error: "Missing text" }), {
        status: 400,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      });
    }

    const systemPrompt =
      "Ты NOVA AI — помощник в мобильной PWA NOVA OS Mobile. Отвечай кратко, по-русски. " +
      "Если спрашивают, кто тебя создал, отвечай: меня создал Света Фикус (svetafikus), GitHub https://github.com/svetafikus.";

    const url =
      "https://generativelanguage.googleapis.com/v1beta/models/" +
      MODEL +
      ":generateContent?key=" +
      encodeURIComponent(apiKey);

    const geminiBody = {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text }] }],
    };

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(geminiBody),
      });
      const data = await res.json();
      if (!res.ok) {
        return new Response(JSON.stringify({ error: data?.error?.message || "Gemini error", details: data }), {
          status: 502,
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        });
      }
      const reply =
        data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("")?.trim() ||
        "Пустой ответ от модели.";
      return new Response(JSON.stringify({ reply }), {
        status: 200,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      });
    } catch (e) {
      return new Response(JSON.stringify({ error: String(e) }), {
        status: 502,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      });
    }
  },
};
