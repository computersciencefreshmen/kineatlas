# AnatoFlow (`AnatoFlow · 肌动流`) — Deployment, Cloud Sync & BSU Growth Playbook

> Bilingual Operations Manual / 中英文部署与北体大校园冷启动运营手册

---

## 1. Architecture & Dual-Mode Storage / 架构与双模式存储

AnatoFlow supports two runtime modes automatically:

1. **Supabase Cloud Mode (`storageMode: 'supabase'`)** — Active when `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are configured in Vercel Environment Variables. All accounts, roles, referral attribution (`referred_by`), redemption codes, and payment orders persist in PostgreSQL via Vercel Serverless Functions (`/api/*`).
2. **Demo Local Store Mode (`storageMode: 'demo'`)** — Zero-config fallback when Supabase env vars are absent. Uses deterministic browser `localStorage` persistence so local development, preview deployments, and product demos work immediately without database setup.

---

## 2. Supabase Cloud Setup / Supabase 数据库配置

### Step 1: Create Project & Run Schema
1. Create a new project in [Supabase](https://supabase.com) (recommended region: **Tokyo `ap-northeast-1`** or **Singapore `ap-southeast-1`** for low-latency Mainland China & global access).
2. Open **SQL Editor** in the Supabase Dashboard.
3. Paste and run the full contents of [`supabase/schema.sql`](../supabase/schema.sql).
4. Verify that the core tables (`kine_users`, `kine_redemption_codes`, `kine_code_redemptions`, `kine_orders`) and default seed codes (`BSU2026`, `BSU-TRY7-2026`) are created.

### Step 2: Configure Vercel Environment Variables
In **Vercel Dashboard → Project → Settings → Environment Variables**, add the following keys for **Production** (and **Preview** if desired):

| Variable Name | Required | Example / Description |
| --- | --- | --- |
| `SUPABASE_URL` | Yes (Cloud) | `https://xxxxxxxxxxxx.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes (Cloud) | Service role secret from **Project Settings → API** (server-side only, never expose to client) |
| `JWT_SECRET` | Yes (Cloud) | Long random 64-char hex/base64 secret for signing session tokens (`openssl rand -hex 32`) |
| `ADMIN_INVITE_CODES` | Recommended | Comma-separated invite codes that grant `admin` / `super_admin` on registration or upgrade (e.g. `KINE-ADMIN-2026,BSU-FOUNDER-01`) |

> **Important Security Note**: Never prefix `SUPABASE_SERVICE_ROLE_KEY` or `JWT_SECRET` with `VITE_`. They are consumed strictly by `/api/*` serverless handlers.

### Step 3: Redeploy & Verify
1. Trigger a Vercel redeploy (`vercel --prod` or via Git push).
2. Open the site, sign in with an admin account, and open **Admin Dashboard** (`管理后台`).
3. Confirm the top status pill displays **`Supabase Cloud`** instead of `Demo Local Store`.

---

## 3. Mainland China + Global Access / 中国大陆与全球加速部署方案

### Option A: Vercel + Custom Domain China CNAME (Fastest Launch / 无需备案快速上线)
The default `*.vercel.app` domain is often throttled or unreachable in Mainland China. Bind your own custom domain (`anatoflow.com`):

1. Add your custom domain in **Vercel → Settings → Domains**.
2. At your DNS provider (Cloudflare / Aliyun DNS / DNSPod), point the subdomain/root CNAME record to Vercel's China-optimized edge CNAME:
   ```text
   Type:  CNAME
   Name:  @ (or atlas)
   Value: cname-china.vercel-dns.com
   ```
   *(If root `@` CNAME flattening is unsupported by your DNS provider, use `www` → `cname-china.vercel-dns.com` and forward `@` to `https://www...`, or use Cloudflare DNS with CNAME flattening.)*
3. Wait for SSL certificate issuance (1–5 minutes) and test latency from Beijing (`北京体育大学` campus Wi-Fi & 4G/5G) as well as overseas nodes.

### Option B: Tencent EdgeOne Pages (After ICP Filing / 完成 ICP 备案后的大陆极致加速)
Once your domain completes Mainland China **ICP 备案 (ICP Filing)**:
1. Host static frontend assets (`dist/`) on **Tencent Cloud EdgeOne Pages** (`腾讯云 EdgeOne Pages`) with Mainland China acceleration nodes enabled.
2. Keep `/api/*` routed to either EdgeOne Edge Functions / SCF or proxy `/api/*` to your Vercel/API origin, or deploy a dedicated Mainland API gateway pointing to Supabase Singapore/Tokyo.
3. Result: `< 40ms` first-byte load times across Mainland China universities while preserving global CDN coverage.

---

## 4. BSU (北京体育大学) 4-Week Cold-Start Checklist / 北体大四周推广执行清单

- **Target Campus**: Beijing Sport University (北京体育大学) — 运动人体科学学院、运动康复系、体能训练学院、体育艺术系
- **Ambassador Channel Tag**: `bsu-fjh` (范俊华 · 35% ambassador commission on paid orders)
- **Campus Promo Code**: `BSU2026` (Pro 永久买断 `¥99` → **`¥69`**, instant `¥30` off)
- **Dorm / Lab Group Buy**: 5+ seats at **`¥49/人`**

### Week 1 — Seeding & Faculty / Club Anchors (种子内测与教研室切入)
- [ ] Verify custom domain + HTTPS opens smoothly on BSU campus Wi-Fi and China Mobile/Unicom 5G.
- [ ] Generate 10–15 `7天体验码` (`BSU-TRIAL-...`, channel tag `bsu-fjh`) in **Admin Dashboard → 发码工坊**.
- [ ] Share exclusive referral link `https://<your-domain>/?ref=<referralCode>` with 5–8 core classmates in 运动康复 / 解剖学助教群 / 健美校队.
- [ ] Collect 3 real classroom pain-point screenshots (e.g., 胸大肌锁骨部 vs 胸肋部肌纤维走向、跟腱离心滞后曲线、肌小节滑行) for social proof.

### Week 2 — Dormitory & Study Group Viral Push (宿舍群与学习小组裂变)
- [ ] Launch the **「北体大专属优惠码 `BSU2026` 立减 ¥30」** (`¥69` Pro lifetime) campaign across 2023/2024/2025 grade WeChat groups.
- [ ] Offer **「5人宿舍/实验室拼团 ¥49/人」** before midterms/practical anatomy spot tests (`运动解剖学实验/认图考`).
- [ ] Track registrations & conversion funnel daily inside **Admin Dashboard → 概览与北体推广**.

### Week 3 — Xiaohongshu & Bilibili Content Amplification (小红书 / B站精准内容放量)
- [ ] Post 2–3 screen-recorded 15–30s vertical demos (e.g., *“背了十遍起止点还是忘？把胸大肌和跟腱拆开拖一遍就懂了”*) on Xiaohongshu with comments pinned for trial code / `BSU2026`.
- [ ] Tag `#北京体育大学 #运动解剖学 #运动康复 #体能训练 #艺用解剖`.
- [ ] Review **订单审核** twice daily (noon & 22:00) to confirm WeChat manual orders within 10 minutes so student word-of-mouth stays high.

### Week 4 — Cross-Department Expansion & Commission Settlement (跨院系扩展与分佣结算)
- [ ] Expand to partner sports universities (上海体育大学、武汉体育学院、成都体育学院) and art/design anatomy clubs using dedicated `channelTag` batches in **发码工坊**.
- [ ] Export/reconcile month-1 channel attribution from **渠道归因与分佣明细表** (`paidOrders`, `revenueRmb`, `commissionRmb` at 35%).
- [ ] Recruit 2–3 sub-ambassadors (`partner` role in **用户与权限**) in Rehab & Martial Arts/Dance departments.

---

## 5. Ready-to-Paste Promotion Scripts for 范俊华 / 可直接复制的推广话术

### A. 微信朋友圈 / 专业课程群话术 (WeChat Moments & Class Groups)

```text
最近做运动解剖和康复实训，发现一个比死记硬背图文好使太多的动态解剖图谱网站 —— AnatoFlow 肌动流（anatoflow.com）！
不仅能 60 帧拖着看「肌肉起止点、力矩箭头、深层剥离、几何体块」，还能一键切换向心 / 离心 / 等长收缩（看跟腱回弹和肌小节滑行特别直观）。

网页直接免费体验核心模型与全部 14 组实践卡；如果要解锁全部 14 组组织与关节模型、6 大解剖图层、3 视角笔记和无水印高清图版导出（写论文/做PPT/康复宣教超省事）：
👉 我的北体专属链接：https://你的域名/?ref=你的专属邀请码
🎁 结账输入北体大专属折扣码【BSU2026】直接立减 ¥30（原价 ¥99 永久买断 → 到手 ¥69）！
🤝 宿舍/实验室凑够 5 人团购只要 ¥49/人，需要的同学私聊我领 7 天免费体验码先试！
```

### B. 小红书爆款笔记模板 (Xiaohongshu Post Copy)

```text
标题：北体人期末救星！把《运动解剖学》做成能直接上手拖拽的动态模型🔥

正文：
背《运动解剖学》起止点、神经支配和向心离心发力的时候，看静态插画真的很容易脑补卡壳😭
最近一直在用这个实时交互网站 **AnatoFlow 肌动流（anatoflow.com）**：
✅ 14 组动态模型 60fps 任意拖拽进度条（肱二头肌、胸大肌、前臂旋前旋后、三角肌、肩胛胸壁复合体、肩袖四肌、腘绳肌、髋关节复合体、脊柱核心、跟腱回弹、踝关节复合体、膈肌、心肌螺旋、肌小节滑行）
✅ 6 大解剖图层开关：起点(蓝) / 止点(绿) / 力学矢量(红) / 运动轨迹残影 / 几何简化体块 / 深层切面
✅ 支持 向心 / 离心 / 等长 模式切换 + 高清无水印 SVG/PNG 导出（做课程汇报、运动康复给客户讲解直接贴图！）

网页点开就能免费体验基础模型！
北体大 & 体育院校的宝子如果需要永久解锁全套模型和导出：
🎟️ 站内输入专属码 `BSU2026` 立减 30（永久版 ¥69）
💬 评论区扣【体验】，我私发你 7 天免费 Pro 体验兑换码（限量）！

#北京体育大学 #运动解剖学 #运动康复 #体能训练 #解剖学笔记 #人体结构 #艺用解剖
```

### C. 宿舍 / 教研室 5 人拼团对接话术 (Group-Buy DM Script)

```text
同学你好！这是 AnatoFlow 肌动流的「高校 5 人团购方案」：
- 权益：5 个独立账号永久 Pro 权限（全部 14 组动态组织与关节模型、6 大图层、离心/等长模式、无水印 SVG/PNG 导出、训练康复实践卡、艺用/康复/医学三重视角笔记）
- 团购价：¥49 / 人（5 人共 ¥245，比单买 ¥99 省一半，比券后 ¥69 再省 ¥20/人）
- 开通方式：5 位同学先在网站注册好账号，把各自注册邮箱发我（或转账备注团长邮箱），后台 5 分钟内批量激活永久 Pro！
```
