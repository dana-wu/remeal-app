# re:meal — 政大活動剩食媒合

前端：React + Vite（部署在 GitHub Pages）
後端：Supabase（Postgres 資料庫、登入、即時更新、照片儲存）

```
supabase/schema.sql   資料表、權限（RLS）、所有業務規則（預約／候補／核銷…）
supabase/seed.sql     示範資料（3 個社團、3 個活動）
src/store.jsx         前端資料層：讀資料庫、呼叫 RPC、即時同步
src/screens/*.jsx     各畫面
```

---

## 一、建立 Supabase（約 10 分鐘，只要做一次）

1. 到 <https://supabase.com> 建立免費專案，Region 選 **Northeast Asia (Tokyo)** 或 **Southeast Asia (Singapore)**。
2. 左側 **SQL Editor** → New query → 貼上 `supabase/schema.sql` 全部內容 → **Run**。
3. （選用）再貼 `supabase/seed.sql` → Run，就會有示範活動。
4. **Project Settings → API**（或 Data API）複製兩個值，等等會用到：
   - Project URL：`https://xxxx.supabase.co`
   - Publishable key（舊專案叫 anon public key）

### 設定登入信（必做）

Supabase 內建的寄信服務每小時只寄 2 封，而且只寄給 Supabase 專案成員。新的免費專案沒設 SMTP 也不能改信件內容，所以要接自己的 SMTP。用 Gmail 最快：

1. Google 帳戶開兩步驟驗證 → 搜尋「應用程式密碼」→ 產生一組 16 碼密碼。
2. Supabase → **Authentication → Emails → SMTP Settings** → Enable custom SMTP：
   - Host `smtp.gmail.com`、Port `465`
   - Username：你的 Gmail；Password：剛剛的應用程式密碼
   - Sender email：同一個 Gmail；Sender name：`re:meal`
3. **Authentication → Emails → Templates**，把 **Magic link** 和 **Confirm signup** 兩個範本的內容都改成下面這段，信裡就會同時有驗證碼和連結：

   ```html
   <h2>re:meal 登入驗證碼</h2>
   <p style="font-size:28px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
   <p>在 App 輸入這組驗證碼，或在同一台裝置上 <a href="{{ .ConfirmationURL }}">點這裡登入</a>。</p>
   ```

4. **Authentication → URL Configuration**
   - Site URL：你的 GitHub Pages 網址，例如 `https://auroralin623.github.io/remeal/`
   - Redirect URLs：加入 `http://localhost:5173/**` 和 `https://auroralin623.github.io/remeal/**`

> 預設只有 `@nccu.edu.tw` 和 `@g.nccu.edu.tw` 能註冊。組員想先用 Gmail 測試的話，在 SQL Editor 執行：
> `update app_config set allowed_domains = allowed_domains || '{gmail.com}';`

---

> **已經跑過舊版 schema.sql 的專案**：依序到 SQL Editor 各執行一次：
> - `supabase/update-001-no-review.sql`（取消審核、自動帶入學號）
> - `supabase/update-002-end-listing-cancels.sql`（結束活動時自動取消未取餐的預約並通知學生）
> - `supabase/update-003-leaderboard-full-names.sql`（排行榜姓名中間遮住，例：林O蓉）
> - `supabase/update-005-map-pin.sql`（主辦方在校園地圖上標示取餐地點）

## 二、在自己電腦跑起來

```bash
npm install
```

在專案根目錄建立 `.env.local`（這個檔案不會被 commit）：

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=你的 publishable key
```

```bash
npm run dev
```

打開 <http://localhost:5173>。點「開始使用」後，第一次使用請選「註冊帳號」→ 用寄到政大信箱的驗證碼驗證 → 填寫個人資料、設定密碼。登出後，同一個瀏覽器會帶入上次的信箱，輸入密碼就能登入。換裝置時請輸入政大信箱和密碼。忘記密碼可選「忘記密碼？」接收驗證碼來重設。

---

## 三、開通管理員與主辦方

先用你的政大信箱在 App 登入一次，再到 SQL Editor 執行：

```sql
-- 1. 把自己設成管理員
update profiles set is_admin = true where email = '你的學號@nccu.edu.tw';

-- 2. 主辦方不用審核：在 App「我的 → 主辦方模式」填單位名稱就能直接發布。
--    要停用某個單位的發布功能：
update organizations set status = 'revoked' where name_zh = '…';

-- 3. 核准無障礙延長時間（學生在 App 開啟後狀態會是 pending）
update profiles set accessibility_status = 'approved' where email = '…@nccu.edu.tw';

-- 想直接用示範的「政大辯論社」測主辦方功能：
insert into org_members select '00000000-0000-0000-0000-0000000000d1', id from profiles where email = '你的學號@nccu.edu.tw';
```

也可以直接在 **Table Editor** 點表格修改。社團成員可以在 App「我的 → 新增社團幹部」加入其他幹部。

---

## 四、部署到 GitHub Pages

1. GitHub repo → **Settings → Secrets and variables → Actions → Variables** 分頁，新增兩個 **Repository variables**：
   `VITE_SUPABASE_URL`、`VITE_SUPABASE_ANON_KEY`（值和 `.env.local` 一樣）。
2. **Settings → Pages → Source** 選 **GitHub Actions**。
3. push 到 `main`，Actions 會自動 build 並部署。

Publishable／anon key 本來就是放在前端的公開金鑰，資料安全靠資料庫的 RLS 和 RPC 權限檢查，不要把 `service_role`／secret key 放進前端。

### （建議）每分鐘自動處理逾時

App 開著時每 30 秒會自動處理一次逾時。如果要在沒人開 App 時也照常處理：
**Database → Extensions** 啟用 `pg_cron`，再執行：

```sql
select cron.schedule('remeal-tick', '* * * * *', 'select public.tick()');
```

---

## 五、新活動 Email 通知（選用）

主辦方一發布活動，就寄信給所有註冊過、沒關掉「新活動發布」通知的人（全部用密件副本，收件人互相看不到）。程式在 `supabase/functions/notify-new-listing/index.ts`，用的是登入信那組 Gmail。

1. **SQL Editor** 執行一次 `supabase/update-004-email-new-listing.sql`。
2. **Edge Functions → Deploy a new function → Via Editor**：名稱填 `notify-new-listing`，把 `index.ts` 的內容整份貼上 → **Deploy**。
3. **Edge Functions → Secrets** 新增：
   - `SMTP_USER`：寄件的 Gmail
   - `SMTP_PASS`：那個 Gmail 的 16 碼應用程式密碼
   - `SITE_URL`：`https://dana-wu.github.io/remeal-app/`
4. **Database → Webhooks → Create a new hook**：
   - Name `notify-new-listing`；Table `listings`；Events 只勾 **Insert**
   - Type 選 **Supabase Edge Functions**，Function 選 `notify-new-listing`，Method `POST`
   - 打開 **Add auth header with service key** → **Create webhook**
5. 測試：發布一個活動，幾秒內信箱應該收到。沒收到就看 **Edge Functions → notify-new-listing → Logs**。

每個活動只會寄一次。Gmail 一天約 500 封（密件副本每個收件人都算一封），人多時建議改用 Resend／Brevo 的 SMTP，改 `SMTP_HOST`、`SMTP_PORT`（要用 465）、`SMTP_USER`、`SMTP_PASS` 這幾個 Secrets 就好。

## 系統規則（都在資料庫裡檢查，前端改不掉）

| 規則 | 實作位置 |
|---|---|
| 只有政大信箱能註冊 | `handle_new_user` trigger |
| 一人同時只能有 1 筆預約；同時搶最後一份不會超賣（鎖定該活動資料列） | `book()` |
| 取餐期限 = 預計抵達 + 15 分鐘（無障礙核准者 +5 分鐘） | `book()` |
| 預約 5 分鐘內取消免費；之後算逾時取消，每學期最多 2 次 | `cancel_booking()` |
| 過了取餐期限自動變「逾時」並釋出名額；一學期累計 3 次未取餐，暫停預約 7 天 | `expire_due()`、`book()` |
| 額滿可候補；有人取消時依順序通知下一位，保留 5 分鐘 | `promote()` |
| 只有該社團成員能掃碼核銷；能分辨已領取、逾時、別場活動、找不到 | `check_in()` |
| 只有該單位成員能發布；被管理員停用（revoked）的單位不能發布 | `assert_publisher()` |
| 修改份數不能少於已預約數 | `update_listing()` |
| 學生看不到別人的預約；主辦方只看得到自己活動的名單 | RLS policies |

## 通知

App 內有通知列表，並會即時更新。允許瀏覽器通知後，App 在背景時也會跳出提醒。目前會通知的事件：候補到了、取餐前 2 分鐘、未取餐、新活動發布、主辦方的新預約或取消、截止前 15 分鐘、活動結束摘要。「每週影響力摘要」目前只是設定開關，還沒有實作寄送。

## 其他注意事項

- 如果 App 顯示 `permission denied` 或找不到資料表：到 **Project Settings → Data API** 確認 Exposed schemas 有 `public`。
- 掃碼用手機相機，需要 HTTPS（GitHub Pages）或 localhost，並允許相機權限。掃不到時可以輸入備用取餐碼或末 4 碼。
- 地圖上的大樓列在 `src/data.js` 的 `BUILDINGS`（x / y 是校園地圖圖片上的座標），要新增取餐地點就加在這裡。
