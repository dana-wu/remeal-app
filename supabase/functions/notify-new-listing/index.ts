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

  // Plain, personal-looking email (fewer spam signals): event name in the subject, no big button, no sales wording.
  const place = BUILDINGS[l.building] ?? l.building;
  const subject = `${l.event_zh} 有剩餘餐點可以預約領取`;
  const lines = [
    `${org?.name_zh ?? "主辦單位"}的「${l.event_zh}」有剩餘餐點：`,
    `餐點：${l.meal_zh}，共 ${l.total} 份${l.veg ? "（素食）" : ""}`,
    `取餐地點：${place}`,
    `預約截止：${hm(l.book_by)}`,
    l.allergens_zh ? `過敏原：${l.allergens_zh}` : "",
  ].filter(Boolean);
  const footer = "Re:meal 政大剩食媒合平台\n不想收到這類通知，可以到「我的 → 通知」關閉「新活動發布」。";
  const text = `嗨，\n\n${lines.join("\n")}\n\n預約請到：${site}\n\n${footer}`;
  const html = `<div style="font-family:sans-serif;line-height:1.7;color:#222">
<p>嗨，</p>
<p>${lines.map(esc).join("<br>")}</p>
<p>預約請到：<a href="${esc(site)}">${esc(site)}</a></p>
<p style="color:#777;font-size:13px">${esc(footer).replace("\n", "<br>")}</p></div>`;

  // One email per person: each recipient sees only their own address in "To".
  const port = Number(Deno.env.get("SMTP_PORT") ?? 465);
  const mail = nodemailer.createTransport({
    host: Deno.env.get("SMTP_HOST") ?? "smtp.gmail.com", port, secure: port === 465, auth: { user, pass },
    pool: true, maxConnections: 3,
  });
  const sendAll = async () => {
    let sent = 0;
    const failed: string[] = [];
    await Promise.all(to.map(async (addr) => {
      try {
        await mail.sendMail({
          from: `"Re:meal" <${user}>`, to: addr, subject, text, html,
          headers: { "List-Unsubscribe": `<mailto:${user}?subject=unsubscribe>` },
        });
        sent++;
      } catch (e) {
        failed.push(`${addr}: ${String((e as Error).message ?? e)}`);
      }
    }));
    mail.close();
    console.log(JSON.stringify({ listing: l.id, sent, failed }));
    return { sent, failed };
  };
  // Answer the webhook right away and keep sending in the background (many recipients can take a while).
  const runtime = (globalThis as { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }).EdgeRuntime;
  if (runtime) {
    runtime.waitUntil(sendAll());
    return json({ queued: to.length });
  }
  const r = await sendAll();
  return json(r, r.failed.length && !r.sent ? 500 : 200);
});
