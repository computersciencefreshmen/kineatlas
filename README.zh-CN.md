<div align="center">
  <img src="./public/icon.svg" width="88" height="88" alt="AnatoFlow 肌动流图标" />
  <h1>AnatoFlow · 肌动流</h1>
  <p><strong>肌肉从何起、止于何处、人体组织如何协同发力——60 FPS 实时交互式生物力学图谱，一眼看懂运动解剖。</strong></p>
  <p>
    <a href="https://anatoflow.com/?lang=zh"><strong>进入在线图谱</strong></a>
    · <a href="https://anatoflow.com/?lang=zh#studio">交互式动态工作室</a>
    · <a href="https://anatoflow.com/?lang=zh#chapters">十五章教学目录</a>
    · <a href="https://anatoflow.com/api/health">API 健康检查</a>
    · <a href="https://afdian.com/a/anatoflow">爱发电官方主页 (afdian.com/a/anatoflow)</a>
    · <a href="./docs/DEPLOYMENT_AND_GROWTH.md">国内加速与北体推广手册</a>
    · <a href="./supabase/schema.sql">数据库 Schema</a>
  </p>
  <p>
    <a href="./README.md">English</a> · <strong>简体中文</strong>
  </p>
  <p>
    <a href="https://github.com/computersciencefreshmen/kineatlas/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/computersciencefreshmen/kineatlas/actions/workflows/ci.yml/badge.svg" /></a>
    <img alt="React 18" src="https://img.shields.io/badge/React-18-149ECA?style=flat-square&logo=react&logoColor=white" />
    <img alt="TypeScript Strict" src="https://img.shields.io/badge/TypeScript-strict-245A8D?style=flat-square&logo=typescript&logoColor=white" />
    <img alt="Vite 5" src="https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white" />
    <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" />
    <img alt="Supabase Postgres" src="https://img.shields.io/badge/Supabase-Postgres-3ECF8E?style=flat-square&logo=supabase&logoColor=white" />
    <img alt="Vercel Production" src="https://img.shields.io/badge/Vercel-production-111111?style=flat-square&logo=vercel&logoColor=white" />
    <img alt="License MIT" src="https://img.shields.io/badge/License-MIT-BB4D4D?style=flat-square" />
  </p>
</div>

> [!IMPORTANT]
> **中国大陆与全球无阻塞访问优化：** 全站界面、拉丁斜体衬线与等宽遥测字体均已通过 `@fontsource/*` 本地打包进构建产物，彻底移除被国内屏蔽的 `fonts.googleapis.com` 与 `fonts.gstatic.com` 外部请求；数据库与订单接口通过同域 `/api/*` 代理转发，国内客户端无需直连海外数据库域名。

> [!NOTE]
> **Supabase 云端数据库 + 本地演示双模无缝切换：** 配置 `SUPABASE_URL`、`SUPABASE_SERVICE_ROLE_KEY` 与 `JWT_SECRET` 即可启用完整多端云端持久化；若暂未配置环境变量，系统自动降级至全功能本地演示存储（`src/services/demoStore.ts`），登录注册、北体专属码 `BSU2026` 折扣、体验码核销与 Admin 管理后台均可零门槛即时体验。

---

## 按你的角色快速开始

| 你的身份 | 推荐入口 | 核心价值 |
| --- | --- | --- |
| **艺用人体 / 绘画创作者** | [动态工作室](https://anatoflow.com/?lang=zh#studio) · [四步解剖法](https://anatoflow.com/?lang=zh#learning-path) | 简明几何体类比（杠杆、滑轮、扇面收敛）、骨骼体块透视与高清无水印 SVG / 2× PNG 导图。 |
| **体育科学 / 体能与康复教练** | [力学到运动对照](https://anatoflow.com/?lang=zh#mechanics-motion) · [Pro 永久版](https://anatoflow.com/?lang=zh#plans) | 实时切换向心 / 离心 / 等长收缩模式、肌腱弹性储能回弹、主动肌与拮抗肌力线演示。 |
| **医学生 / 北体考研复习** | [15 章教学大纲](https://anatoflow.com/?lang=zh#chapters) · [北体专属码 `BSU2026`](https://anatoflow.com/?lang=zh#plans) | 中英双语 + 拉丁学名对照、起点（皇家蓝）与止点（叶绿）骨骼锚区、神经支配、血供与微观肌节滑行机制。 |
| **校园主理人 / 管理员** | [国内部署与北体推广指南](./docs/DEPLOYMENT_AND_GROWTH.md) | 专属管理员邀请码（`BSU-FANJUNHUA-ADMIN`）、批量生成 7 天体验码与永久码、`35%` 渠道推广分佣（`?ref=bsu-fjh`）及微信订单一键审核。 |
| **全栈开发者** | [API 接口文档](./README.md#api-endpoints) · [数据库建表 SQL](./supabase/schema.sql) | 前后端严格 TypeScript、Vercel Serverless ESM 函数、原子化发码与核销逻辑、GitHub Actions CI。 |

---

## 核心功能矩阵

### 1. 14 组跨系统实时参数化组织与关节复合体动画（60 FPS SVG 运动学 + 实践手册）

区别于传统预录制视频，AnatoFlow 由 [kinematics.ts](file:///d:/AnatoBase/src/utils/kinematics.ts) 实时计算骨骼转角、肌腹隆起与胶原形变，支持 60 帧任意拖拽、单帧步进、`0.25×–2×` 倍速、三态收缩（3 组免费 + 11 组 Pro），并内置**痛点快速搜索、六大关节分区目录、14 组训练与康复实践卡（触诊 / 代偿信号 / 1 分钟筛查 / 处方）及离线 PWA 便携手册**：

1. **肱二头肌 (`CH 07` · 免费)** — 屈肘旋后双功能、长短双头起点与第三类杠杆类比
2. **胸大肌 (`CH 06` · 免费)** — 锁骨部/胸肋部/腹部三束收敛与 180° 双层肌腱扭转止点
3. **前臂旋前旋后 (`CH 08` · 免费)** — 桡骨绕尺骨交叉旋转与折叠丝带枢轴几何类比
4. **三角肌肩部复合体 (`CH 05` · Pro)** — 前/中/后三束外展、肩峰滑轮与深层冈上肌启动
5. **肩胛胸壁复合体 (`CH 05` · Pro)** — 0°–180° 2:1 肩肱节律、上下斜方肌+前锯肌上回旋力偶与翼状肩胛力学
6. **肩袖肌群 4 肌协同 (`CH 05` · Pro)** — 冈上/冈下/小圆/肩胛下肌下压居中力，对抗三角肌上切与肩峰下撞击
7. **腘绳肌与后表链 (`CH 11` · Pro)** — 坐骨结节跨髋膝双关节力臂与钳式杠杆演示
8. **髋关节复合体 (`CH 10` · Pro)** — 矢状面伸髋铰链（臀大肌 vs 髂腰肌）与冠状面单腿支撑（臀中肌防 Trendelenburg 骨盆下坠）
9. **核心柱与脊柱链 (`CH 04` · Pro)** — 腹直肌腱划收缩、360° 腹内压支撑、椎间盘楔形压缩与棘突后伸限位
10. **跟腱与小腿三头肌 (`CH 12` · Pro)** — 胶原波纹拉直储能、金色弹性回弹与足跟离心缓冲
11. **踝关节复合体与足底绞盘 (`CH 13` · Pro)** — 距小腿背屈跖屈、距下关节腓骨肌防崴脚与大脚趾背伸足底筋膜绞盘抬弓
12. **胸腹膈肌呼吸 (`CH 02` · Pro)** — 膈穹窿升降、桶柄式肋骨扩张与波义耳定律活塞模型
13. **心肌四腔与瓣膜 (`CH 02` · Pro)** — 心室壁螺旋增厚射血、房室/半月瓣启闭与浦肯野电传导波
14. **肌节粗细肌丝滑行 (`CH 01` · Pro)** — ATP 驱动肌球横桥摆动，实时缩放 I 带与 H 区（A 带恒定）

### 2. 商业化分层与北体大校园推广体系

| 版本档位 | 国内价格 (RMB) | 海外价格 (USD) | 解锁权限与说明 |
| --- | --- | --- | --- |
| **Free 免费体验版** | **¥0** | **$0** | 免登录即玩 3 组核心组织动画 + 全 14 组训练康复实践卡 + 起止点/力矢量/双语标注图层 + 轻水印导图 |
| **Pro 永久买断版（主推）** | **¥99**（输入北体码 `BSU2026` 立减 ¥30 → **¥69**） | **$39**（对比海外竞品 $229） | 解锁全部 14 组组织与关节复合体动画（3 免费 + 11 Pro）、全部 6 大剖视图层、离心/等长模式、高清无水印 2× PNG & SVG 导出 |
| **Creator 创作者 / 团体版** | **¥249**（5 人高校团购 **¥49/人**） | **$99**（团队 $25/席） | Pro 全部权益 + 课堂投屏/自媒体教学商用授权 + 新肌群优先定制权 |

- **校园大使与管理员开通**：注册时展开「管理员 / 合伙人激活码」输入 **`BSU-FANJUNHUA-ADMIN`** 即可自动提权为 `admin`、开通永久 Pro 权限并绑定专属推广码 `bsu-fjh`（支持在后台生成 7 天体验码、复制 `?ref=bsu-fjh` 推广链接、实时追踪 35% 推广佣金并一键审核微信转账订单）。

---

## 本地运行与云端部署

```bash
git clone https://github.com/computersciencefreshmen/kineatlas.git
cd kineatlas
npm install
npm run dev
```

类型检查与生产构建：

```bash
npx tsc -p tsconfig.app.json --noEmit
npx tsc -p tsconfig.api.json --noEmit
npm run build
```

完整国内加速域名（`cname-china.vercel-dns.com` / 腾讯云 EdgeOne Pages）、Supabase 配置与北体四周冷启动方案请阅读 **[`docs/DEPLOYMENT_AND_GROWTH.md`](./docs/DEPLOYMENT_AND_GROWTH.md)**。

---

## 开源协议

基于 [MIT License](./LICENSE) 开源，面向人体解剖学、艺用结构绘画与运动人体科学教学研究。
