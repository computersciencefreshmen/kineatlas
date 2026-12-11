import type { VercelRequest, VercelResponse } from '@vercel/node';
import type {
  PartnerKitError,
  PartnerPlaybookPayload,
  PartnerViewerRole,
} from '../../src/types/partner.js';
import { getSessionUser } from '../_lib/auth.js';
import { isSupabaseConfigured } from '../_lib/db.js';

const AUTHORIZED_SLUG = 'bsu-fjh';

export function buildFjhPlaybookPayload(
  viewerRole: PartnerViewerRole,
): PartnerPlaybookPayload {
  return {
    slug: AUTHORIZED_SLUG,
    partnerName: '范俊华',
    viewerRole,
    referralCode: 'bsu-fjh',
    promoCode: 'BSU2026',
    proPriceRmb: 99,
    bsuPriceRmb: 69,
    groupPriceRmb: 49,
    commissionRatePercent: 35,
    mainUrl: 'https://anatoflow.com/zh?ref=bsu-fjh',
    deepLinks: [
      {
        id: 'rotator-cuff',
        label: '肩袖肌群（4 肌防肩峰撞击）',
        url: 'https://anatoflow.com/zh/anatomy/rotator-cuff?ref=bsu-fjh',
        painPoint: '侧平举 60°–120° 疼痛弧 / 夹毛巾外旋',
      },
      {
        id: 'quadriceps-femoris',
        label: '股四头肌正面直视（VMO 稳髌骨）',
        url: 'https://anatoflow.com/zh/anatomy/quadriceps-femoris?ref=bsu-fjh',
        painPoint: '上下楼膝前磨痛 / 深蹲髌骨轨迹',
      },
      {
        id: 'hamstrings',
        label: '腘绳肌后正面直视（股二 vs 鹅足）',
        url: 'https://anatoflow.com/zh/anatomy/hamstrings?ref=bsu-fjh',
        painPoint: '短跑摆动末期离心拉伤 / 骨盆眨眼',
      },
      {
        id: 'thigh-adductor-lateral',
        label: '大腿内外侧（内收肌 + 髂胫束 ITB）',
        url: 'https://anatoflow.com/zh/anatomy/thigh-adductor-lateral?ref=bsu-fjh',
        painPoint: '5 km 跑步膝外侧摩擦 / 腹股沟拉伤',
      },
      {
        id: 'scapulothoracic-complex',
        label: '肩胛胸壁复合体（2:1 节律）',
        url: 'https://anatoflow.com/zh/anatomy/scapulothoracic-complex?ref=bsu-fjh',
        painPoint: '俯卧撑翼状肩胛 / 前锯肌与下斜方肌',
      },
      {
        id: 'achilles-tendon',
        label: '跟腱与小腿三头肌',
        url: 'https://anatoflow.com/zh/anatomy/achilles-tendon?ref=bsu-fjh',
        painPoint: '晨起第一步僵硬 / 2–6 cm 少血供区腱病',
      },
    ],
    goldenRules: [
      {
        title: '1. 千万别发像微商的硬广文案',
        detail:
          '不要一上来写“爆款神器、立减30、5人拼团”或放满屏价格大字。小红书/校园墙一看到硬广词 0.3 秒划走且容易限流；用“内测找同学提意见 / 带课顺手用”的真人语气，转化率高 5–10 倍。',
      },
      {
        title: '2. 永远先让对方免费白嫖，不要催买单',
        detail:
          '站内前 3 组肌肉和全部 16 张“实践速查卡（体表触诊 + 1 分钟筛查 + 3 步处方）”免登录全免费。评论区优先派发“7 天全站 Pro 体验码”，用完觉得带课/备考真顺手再顺便提 BSU2026 优惠。',
      },
      {
        title: '3. 微信小游戏/小程序里打不开纯文字网址',
        detail:
          '北体校园墙或微信群里别光丢文字域名，要么附在截图/二维码里长按识别，要么用评论区私信发带 ?ref=bsu-fjh 的专属直达链接，确保每笔注册和成交 100% 计入你的 35% 分成。',
      },
    ],
    copyCards: [
      {
        id: 'class-rep-seed',
        channel: 'campus-wall',
        channelLabel: '学委 / 班长群文件播种话术（12 月期末最高效渠道）',
        badge: 'P0 最高优先级',
        recommendedMedia:
          '点顶部「导出 A4 期末速记 PDF（自带专属码）」，直接生成带 bsu-fjh 二维码的 A4 速记 PDF 发给正在修《运动解剖学》的 2–3 个班级学委，顺带送学委一个永久 Pro 兑换码。',
        titleOptions: ['发给班级学委/班长的微信私信模板'],
        body: `XX 同学你好，我是大三的俊华～看到咱们班这学期要考《运动解剖学》，我跟做开发的朋友一起整理了一份《七大关节 + 16 组重点肌肉 + 俯卧撑/深蹲动作分析》的 A4 期末速记 PDF，还配了个免费 10 题期末自测和手机拖动看发力的网页小工具（anatoflow.com/zh?ref=bsu-fjh）。

你要是觉得合适，能帮忙转发进咱班群文件给同学们考前翻一翻吗？免登录就能刷 10 道期末题和看前 3 组动图，注册还直接送 3 天全站 Pro 试用和 PDF 下载。我再单独发你一个【永久 Pro 兑换码】留着自己用，资料要是有哪里需要按你们老师大纲补充的随时跟我说～`,
      },
      {
        id: 'print-shop-campus-formula',
        channel: 'campus-wall',
        channelLabel: '北体校园墙（考试倒计时公式版 + 打印店同步合作）',
        badge: '期末窗口专属',
        recommendedMedia:
          '先查教务系统确认 2–3 个目标班的《运动解剖学》确切考试日期填入首行；配图用上面工作台的「纯净干货配图」1–2 张（如股四头肌正面 + 肩袖），绝不放微商价格海报。同时可把 A4 PDF 免费给校内打印店送或低价印，页脚二维码全归你。',
        titleOptions: ['无需标题（按实际考试日期修改第一行后直接发）'],
        body: `【X 月 X 日考《运动解剖学》的大一/大二同学看一下】
我是北体大三的范俊华，跟朋友做了个专门针对动作分析的免费复习小手册（anatoflow.com/zh?ref=bsu-fjh），顺手整理了《七大关节+16 组重点肌》A4 期末速记 PDF（含俯卧撑/深蹲/投篮动作分析填空模板）和一套 10 题期末自测。

不用下载 App，手机打开就能先刷 10 道期末题，错题直接点进 60 帧动图看肌肉往哪拉、起止点在哪；邮箱注册 10 秒直接白嫖 3 天全站 16 组 Pro 和打印版 A4 速记 PDF（考前冲刺也新增了 ¥19/14 天一次性不续费包）。

资料都是我们自己对照教材整理的，有错漏欢迎评论区随时指正我马上改～`,
      },
      {
        id: 'campus-wall-beta',
        channel: 'campus-wall',
        channelLabel: '北体校园墙（主推·真人内测版）',
        badge: '最推荐第 2 贴',
        recommendedMedia:
          '配 1–2 张干净实机截图或 15 秒录屏（优先展示股四头肌正面 + 肩袖实时拖动界面），尽量不放带价格大字的海报。',
        titleOptions: ['无需标题（校园墙正文直接发）'],
        body: `最近和做开发的朋友一起打磨了个不用下载 App 的运动解剖网页小手册，手机浏览器打开还能存桌面离线查👇

昨天刚按上课和实践需求，把【肩袖四肌、肩胛 2:1 节律、股四头肌正面直视(含VMO)、腘绳肌后正面直视图、大腿内外侧、跟腱小腿三头肌】全补上了，拖动就能看起止点和向心/离心发力矢量，每块肌肉还配了触诊、1分钟筛查和训练处方。

目前还在找第一批北体同学内测提意见，前 3 组模型和全 16 张康复实践卡都是直接免费的；想试用完整 16 组 Pro 模型的同学评论区扣个「1」或者私我，我直接给你发 7 天全站体验码～`,
      },
      {
        id: 'xhs-rotator-cuff',
        channel: 'xiaohongshu',
        channelLabel: '小红书 / 抖音（肩峰撞击·去广告钩子版）',
        badge: '测试健身/私教流量',
        recommendedMedia:
          '传 15–17 秒肩袖实机演示视频，封面大字放“为什么一举手就肩峰痛？”，正文绝对不写价格和二维码，等评论区问“什么软件”再私信或回关键词。',
        titleOptions: [
          '举手 60°–120° 肩膀外侧卡痛？15秒看清谁在撞肩峰',
          '给会员讲肩峰撞击不用翻厚解剖书了，直接拖动看四肌怎么拉',
          '练肩总弹响卡顿？把三角肌和肩袖的“拔河关系”拆开给你看',
        ],
        body: `以前给会员或同学讲“为什么三角肌一发力，肩袖不稳就会往上顶肩峰”，拿静态解剖书比划半天还是听懵。

后来干脆直接掏手机在浏览器拖着看：
1️⃣ 冈上/冈下/小圆/肩胛下肌 4 块合力往下“吸”稳肱骨头，对抗三角肌向上剪切力
2️⃣ 切换深层结构和力线箭头，一眼看清 60°–120° 疼痛弧卡在哪
3️⃣ 点开随手查卡片：体表怎么摸 + Hawkins 1分钟筛查 + 夹毛巾外旋（3组×12–15次，3秒慢放）照着练就行

不用下 App 也不用翻墙，我平时放在手机桌面当随身实践手册用，想白嫖全站 7 天体验的评论区扣「肩袖」我踢你。`,
        tags: '#运动解剖 #肩峰撞击 #肩袖肌群 #健身私教 #体能训练 #运动康复 #练肩疼痛',
      },
      {
        id: 'xhs-lower-limb',
        channel: 'xiaohongshu',
        channelLabel: '小红书 / B 站（下肢直视·股四头肌+腘绳肌）',
        badge: '直击跑者/深蹲痛点',
        recommendedMedia:
          '传 20 秒下肢演示视频（依次展示股四头肌正面 VMO → 侧面髌骨杠杆 → 腘绳肌后正面 → 大腿内外侧 ITB），结尾简洁留引导即可。',
        titleOptions: [
          '深蹲膝前磨痛 / 跑步腿后老拉伤？正面直视一次分清下肢起止点',
          '跑步 5km 膝外侧刺痛？别死压髂胫束了，先看懂这条力学链',
          '学下肢解剖最烦只看侧面图！把股四头肌和腘绳肌掰到正面看',
        ],
        body: `练腿和学下肢解剖最容易搞混的，就是侧面图把肌肉叠在一起，根本分不清谁止在内侧谁止在外侧。

直接用正面直视图 + 后正面直视图看清高频痛点：
🔵 股四头肌正面：股直肌（髂前下棘）+ 外侧肌 + 内侧水滴肌 VMO（专门拉稳髌骨防外移，上下楼磨痛优先查它）
🔴 腘绳肌后正面：外侧股二头肌止腓骨头，内侧半腱/半膜肌止鹅足，跑步摆动末期离心拉伤多在这
🟡 内外侧平衡：内收肌/股薄肌 vs TFL 移行髂胫束（ITB）止 Gerdy 结节——膝外侧痛别拿泡沫轴死压膝盖边骨突！

16 张实践卡里把 Ely 测试、15cm 下台阶、Ober 测试和针对性处方全放一起了，免登录就能看。需要全站 7 天体验码的评论区扣「下肢」。`,
        tags: '#股四头肌 #腘绳肌 #跑步膝 #髂胫束 #运动解剖学 #深蹲膝盖痛 #运动康复',
      },
      {
        id: 'xhs-story-feedback',
        channel: 'xiaohongshu',
        channelLabel: '小红书 / 朋友圈（真实改需求故事·零推销感）',
        badge: '独立开发/口碑裂变极高',
        recommendedMedia:
          '图 1 用你提下肢正面图建议的聊天记录打码截图，图 2–3 放改好后的股四头肌正面与跟腱界面实拍。整篇不提价格，专钓评论区“求问什么软件”。',
        titleOptions: [
          '随口吐槽解剖图只有侧面不够用，朋友连夜把下肢正面全补齐了',
          '运动康复党真会用到的随身小手册：把起止点、筛查和处方装进浏览器',
        ],
        body: `平时带训练和康复最怕手里只有静态侧视图，跟人讲半天也指不出鹅足和 VMO 的准确位置。

跟做开发的朋友提了一嘴，把股四头肌正面直视、腘绳肌后正面、大腿内外侧和跟腱全补齐了，顺手把触诊、代偿信号和 1 分钟筛查塞进实践小手册，手机点开就能查。

顺便收集一下体院同学、私教和康复师的意见：平时带课或背考你们还最缺哪一块肌肉/关节模型？评论区告诉我我转给他继续加～`,
        tags: '#运动康复 #健身教练 #体能训练 #运动解剖 #学习工具 #康复治疗师',
      },
      {
        id: 'wechat-coach-group',
        channel: 'wechat-group',
        channelLabel: '私教 / 校友微信群（极简 3 行不招烦版）',
        badge: '群聊破冰专用',
        recommendedMedia:
          '直接丢文字 + 你的专属直达链接或单张纯白二维码，语气像同学群顺手安利，不要发长篇大论。',
        titleOptions: ['微信群/朋友圈短文案'],
        body: `最近带练和翻运动解剖一直在用这个随身小手册（浏览器打开就能用，不用下 App）：肩袖、VMO、腘绳肌、髂胫束、跟腱的 60 帧发力演示和 1 分钟筛查全在里面，前 3 组肌肉和全部 16 组康复实践卡都免费。
🔗 https://anatoflow.com/zh?ref=bsu-fjh
新注册秒送 3 天全站 Pro 试用，考前突击 14 天包只要 ¥19，长期用结账输 BSU2026 还能立减 30（永久 ¥69）～`,
      },
    ],
    rebuttalCards: [
      {
        id: 'reply-ask-app',
        scenario: '评论区问“这是什么软件 / 求链接”（防限流回复）',
        reply:
          '自己和朋友做的运动解剖网页小手册，叫 AnatoFlow 肌动流，不用下 App，手机浏览器打开就能直接玩（有 7 天全站体验码我可以私发你）。',
      },
      {
        id: 'reply-give-code',
        scenario: '私信派发 7 天体验码（把左边输入框生成的码自动带入）',
        supportsCodePlaceholder: true,
        reply:
          '来啦！这是给你的 7 天全站 Pro 体验码：【{CODE}】\n另外提醒一下：新账号直接注册其实就送 3 天全站 Pro 试用，打开 https://anatoflow.com/zh?ref=bsu-fjh 登录即可；想要延长 7 天点右上角升级/兑换码输入就能解锁全部 16 组动态模型、深层结构、运动残影和简明几何体。\n平时带着上课或复习觉得哪里不够顺手，随时跟我说我们直接改～',
      },
      {
        id: 'reply-pricing',
        scenario: '对方问“这个收费吗？多少钱？”（消除订阅焦虑）',
        reply:
          '前 3 组（肱二头肌、胸大肌、前臂旋前旋后）、10 题期末自测和全站 16 张康复实践卡是永久免费的，而且新号注册就秒送 3 天全站 Pro 试用（不绑卡）。\n考前应急的话，新增了 **14 天期末冲刺包仅 ¥19**（一次性不自动续费）；想长期带着用，Pro 永久买断是 ¥99，用咱体院专属码 BSU2026 立减 ¥30 到手 **¥69**（5 人拼团还能做到 ¥49/人），全部支持 7 天无理由退款。',
      },
      {
        id: 'reply-vs-3d',
        scenario: '对方说“我已经有 Complete Anatomy / Visible Body 了”',
        reply:
          '那两款确实很全，当解剖词典查冷门小肌肉最好；AnatoFlow 肌动流不是来替代百科词典的，它解决的是“带会员/背考时，怎么 10 秒看懂力学杠杆 + 60 帧拖动看离心收缩 + 旁边直接给你现成的 1 分钟筛查和训练处方”，手机浏览器秒开也不用等几个 G 的安装包加载，刚好互补。',
      },
      {
        id: 'reply-bsu-code',
        scenario: '对方试完体验码想买断（引导使用 BSU2026）',
        reply:
          '从这个专属链接进去 https://anatoflow.com/zh?ref=bsu-fjh ，如果只为了考前过关可以直接选 ¥19/14 天期末冲刺包；想一直留在手里升级永久 Pro，结账输入优惠码 BSU2026 自动立减 ¥30 变成 ¥69 永久买断（16 组实时模型+6 大图层+高清导出全开，手机平板都能存桌面离线用）。',
      },
      {
        id: 'reply-dorm-group',
        scenario: '宿舍 / 工作室 5 人拼团（¥49/人）',
        reply:
          '如果宿舍或教练团队刚好有 5 个人一起，告诉我凑齐人数可以直接走 5 人团购价 ¥49/人，每人各自独立账号永久买断，比单买再省 ¥20，联系我我直接让后台给你开团。',
      },
    ],
    launchSteps: [
      {
        dayLabel: '今天（第 1 波）',
        title: '北体校园墙重发第 2 贴（测试转化）',
        action:
          '用“北体校园墙·真人内测版”短文案 + 1 张股四头肌正面/肩袖实拍图 + 专属二维码，评论区专门用“扣 1 送 7 天体验码”把互动顶起来。',
      },
      {
        dayLabel: '明天（第 2 波）',
        title: '小红书发“真人改需求故事”或肩袖视频',
        action:
          '优先测试健身教练与运动康复党，切记正文不要放价格和硬广二维码，专等评论区问“啥工具”后顺势引导试用 + 体验码。',
      },
      {
        dayLabel: '第 3–5 天（转化闭环）',
        title: '回访领了 7 天体验码的人',
        action:
          '凡是领了体验码用过两三天的同学或私教，顺口问一句好不好用、要不要顺手用 BSU2026（¥69）买断或凑宿舍 5 人团（¥49/人），直接完成第一波成单与 35% 返佣闭环。',
      },
    ],
    updatedAt: '2026-12-08',
  };
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');

  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const rawSlug = Array.isArray(req.query.slug) ? req.query.slug[0] : req.query.slug;
  const slug = typeof rawSlug === 'string' ? rawSlug.trim().toLowerCase() : '';

  if (slug !== AUTHORIZED_SLUG) {
    const errBody: PartnerKitError = {
      code: 'NOT_FOUND',
      error: '未找到对应的专属合伙人空间。',
    };
    res.status(404).json(errBody);
    return;
  }

  if (!isSupabaseConfigured()) {
    const errBody: PartnerKitError = {
      code: 'DEMO_MODE',
      error: '当前运行在本地 Demo 模式，仅生产鉴权环境支持私密合伙人空间。',
    };
    res.status(503).json(errBody);
    return;
  }

  const user = await getSessionUser(req);
  if (!user) {
    const errBody: PartnerKitError = {
      code: 'LOGIN_REQUIRED',
      error: '请先登录范俊华专属合伙人账号后查看',
    };
    res.status(401).json(errBody);
    return;
  }

  const normalizedRef = user.referralCode?.trim().toLowerCase();
  const normalizedNickname = user.nickname?.trim();
  const isFjh = normalizedRef === AUTHORIZED_SLUG || normalizedNickname === '范俊华';
  const isFounder = user.role === 'super_admin';

  if (!isFjh && !isFounder) {
    const errBody: PartnerKitError = {
      code: 'FORBIDDEN',
      error: '此私密推广工作台仅限授权合伙人范俊华本人查看',
      signedInEmail: user.email,
      signedInNickname: user.nickname,
    };
    res.status(403).json(errBody);
    return;
  }

  const viewerRole: PartnerViewerRole = isFjh ? 'partner' : 'founder_preview';
  res.status(200).json(buildFjhPlaybookPayload(viewerRole));
}
