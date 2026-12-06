// Re:meal · email everyone who opted in when a new listing is published.
//
// Called by a Database Webhook on INSERT into public.listings (see README).
// Secrets (Edge Functions → Secrets): SMTP_USER, SMTP_PASS; optional SITE_URL, SMTP_HOST, SMTP_PORT.
// Uses Gmail over port 465 (Edge Functions block ports 25 and 587).
import nodemailer from "npm:nodemailer@6.9.16";
import { createClient } from "npm:@supabase/supabase-js@2";

const BUILDINGS: Record<string, string> = {
  general: "綜合院館 270405",
  commerce: "商學院 1F 大廳",
  siwei: "四維堂 大廳",
  info: "資訊大樓 1F",
};
const BATCH = 50; // recipients per email (all in BCC, so nobody sees the others)

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const esc = (s: string) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const hm = (iso: string) =>
  new Intl.DateTimeFormat("zh-TW", { timeZone: "Asia/Taipei", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));

Deno.serve(async (req) => {
  const payload = await req.json().catch(() => ({}));
  const id = payload?.record?.id;
  if (payload?.type !== "INSERT" || payload?.table !== "listings" || !id) return json({ skipped: "not a new listing" });

  const user = Deno.env.get("SMTP_USER"), pass = Deno.env.get("SMTP_PASS");
  if (!user || !pass) return json({ error: "SMTP_USER / SMTP_PASS secrets are missing" }, 500);
  const site = Deno.env.get("SITE_URL") ?? "https://dana-wu.github.io/remeal-app/";
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // Claim the listing so it is emailed at most once (also ignores fake or replayed calls).
  const { data: l, error: claimErr } = await sb.from("listings").update({ emailed_at: new Date().toISOString() })
    .eq("id", id).is("emailed_at", null).eq("ended", false).select("*").maybeSingle();
  if (claimErr) return json({ error: claimErr.message }, 500);
  if (!l) return json({ skipped: "already emailed or not found" });

  const [{ data: org }, { data: members }, { data: people, error }] = await Promise.all([
    sb.from("organizations").select("name_zh").eq("id", l.org_id).maybeSingle(),
    sb.from("org_members").select("user_id").eq("org_id", l.org_id),
    sb.from("profiles").select("id, email, notify").not("name", "is", null),
  ]);
  if (error) return json({ error: error.message }, 500);

  const skip = new Set((members ?? []).map((m) => m.user_id));
  const to = (people ?? [])
    .filter((p) => !skip.has(p.id) && p.notify?.pause !== true && p.notify?.newFood !== false)
    .map((p) => p.email);
  if (!to.length) return json({ sent: 0 });

  const place = BUILDINGS[l.building] ?? l.building;
  const subject = `【Re:meal】新剩食可以預約：${l.meal_zh}（${l.total} 份）`;
  const lines = [
    `活動：${l.event_zh}${org?.name_zh ? `（${org.name_zh}）` : ""}`,
    `餐點：${l.meal_zh} · ${l.total} 份${l.veg ? " · 素食" : ""}`,
    `取餐地點：${place}`,
    `預約截止：${hm(l.book_by)}`,
    l.allergens_zh ? `過敏原：${l.allergens_zh}` : "",
  ].filter(Boolean);
  const text = `${lines.join("\n")}\n\n立即預約：${site}\n\n不想收到這類信？到 Re:meal「我的 → 通知」關閉「新活動發布」。`;
  const html = `<div style="font-family:sans-serif;line-height:1.6">
<h2 style="color:#2f5e57;margin:0 0 8px">有新的剩食可以預約了</h2>
${lines.map((x) => `<div>${esc(x)}</div>`).join("")}
<p><a href="${esc(site)}" style="display:inline-block;background:#2f5e57;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none">打開 Re:meal 預約</a></p>
<p style="color:#888;font-size:12px">名額有限，先預約先得。不想收到這類信？到 Re:meal「我的 → 通知」關閉「新活動發布」。</p></div>`;

  const port = Number(Deno.env.get("SMTP_PORT") ?? 465);
  const mail = nodemailer.createTransport({ host: Deno.env.get("SMTP_HOST") ?? "smtp.gmail.com", port, secure: port === 465, auth: { user, pass } });
  let sent = 0;
  const failed: string[] = [];
  for (let i = 0; i < to.length; i += BATCH) {
    const bcc = to.slice(i, i + BATCH);
    try {
      await mail.sendMail({ from: `"Re:meal" <${user}>`, to: user, bcc, subject, text, html });
      sent += bcc.length;
    } catch (e) {
      failed.push(String((e as Error).message ?? e));
    }
  }
  return json({ sent, failed }, failed.length && !sent ? 500 : 200);
});
