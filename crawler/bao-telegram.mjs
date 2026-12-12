// Nhắn Telegram cho anh Quang (TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID trong .env.local). Lỗi thì ghi log, không chặn việc chính.
export async function baoTelegram(text) {
  const { TELEGRAM_BOT_TOKEN: t, TELEGRAM_CHAT_ID: c } = process.env;
  if (!t || !c) { console.error("[telegram] thiếu cấu hình, không báo được"); return false; }
  try {
    const r = await fetch(`https://api.telegram.org/bot${t}/sendMessage`, {
      method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(20_000),
      body: JSON.stringify({ chat_id: c, text: String(text).slice(0, 4000), disable_web_page_preview: true }),
    });
    if (!r.ok) console.error(`[telegram] gửi lỗi HTTP ${r.status}`);
    return r.ok;
  } catch (e) { console.error("[telegram] gửi lỗi:", e.message); return false; }
}
