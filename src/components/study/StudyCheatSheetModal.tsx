import { useEffect, useMemo, useState } from 'react';
import { FileText, Gift, Printer, Share2, X } from 'lucide-react';
import QRCode from 'qrcode';
import { useAuth } from '../../context/AuthContext';
import { TISSUES } from '../../data/tissues';
import { shareNativeExportFile } from '../../services/nativeFiles';
import type { Lang } from '../../types/anatomy';
import { isAndroidNative } from '../../utils/platform';

interface StudyCheatSheetModalProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  overrideRefCode?: string | null;
}

const SEVEN_JOINTS = [
  {
    joint: {
      zh: '肩关节（盂肱 + 肩胛胸壁）',
      en: 'Shoulder Complex (Glenohumeral + Scapulothoracic)',
    },
    type: {
      zh: '球窝关节 · 多轴',
      en: 'Ball-and-Socket · Multiaxial',
    },
    keyPoint: {
      zh: '2:1 肩肱节律；肩袖 SITS 四肌下压肱骨头对抗三角肌上拉，防 60°–120° 肩峰撞击。',
      en: '2:1 scapulohumeral rhythm; SITS rotator cuff depresses the humeral head against deltoid superior shear to prevent 60°–120° subacromial impingement.',
    },
  },
  {
    joint: {
      zh: '肘关节（肱尺 + 肱桡）',
      en: 'Elbow Joint (Humeroulnar + Humeroradial)',
    },
    type: {
      zh: '滑车 + 车轴复合',
      en: 'Hinge + Pivot Compound',
    },
    keyPoint: {
      zh: '屈肘主力：肱肌、肱二头肌（中立/旋后最强）、肱桡肌；伸肘主力：肱三头肌。',
      en: 'Primary flexors: brachialis, biceps brachii (peak torque in neutral/supination), brachioradialis; primary extensor: triceps brachii.',
    },
  },
  {
    joint: {
      zh: '桡尺关节（近/远端）',
      en: 'Radioulnar Joints (Proximal & Distal)',
    },
    type: {
      zh: '车轴关节 · 单轴旋转',
      en: 'Pivot Joint · Uniaxial Rotation',
    },
    keyPoint: {
      zh: '尺骨为轴、桡骨斜跨旋转 ±85°；旋前圆肌（正中神经）vs 旋后肌与屈肘 90° 肱二头肌（旋后）。',
      en: 'Radius crosses over a stable ulna (±85°); pronator teres (median nerve) opposes supinator and biceps brachii (strongest supinator at 90° elbow flexion).',
    },
  },
  {
    joint: {
      zh: '髋关节',
      en: 'Hip Joint (Acetabulofemoral)',
    },
    type: {
      zh: '球窝关节 · 三轴',
      en: 'Ball-and-Socket · Triaxial',
    },
    keyPoint: {
      zh: '屈髋：髂腰肌 + 股直肌；伸髋：臀大肌 + 腘绳肌；单腿防骨盆向悬空侧下坠（Trendelenburg征）：支撑侧臀中肌。',
      en: 'Flexion: iliopsoas + rectus femoris; extension: gluteus maximus + hamstrings; stance-side gluteus medius prevents contralateral pelvic drop (Trendelenburg sign).',
    },
  },
  {
    joint: {
      zh: '膝关节',
      en: 'Knee Joint (Tibiofemoral + Patellofemoral)',
    },
    type: {
      zh: '滑车椭圆关节',
      en: 'Modified Hinge (Trochoginglymus)',
    },
    keyPoint: {
      zh: '伸膝：股四头肌（髌骨增力约 30%，VMO 内侧稳髌骨）；屈膝：腘绳肌；终末伸膝锁扣外旋。',
      en: 'Extension: quadriceps (patella boosts moment arm ~30%, VMO stabilizes medially); flexion: hamstrings; screw-home external tibial rotation locks terminal extension.',
    },
  },
  {
    joint: {
      zh: '踝关节（距小腿 + 距下）',
      en: 'Ankle Complex (Talocrural + Subtalar)',
    },
    type: {
      zh: '滑车 + 距下联合',
      en: 'Hinge + Subtalar Coupled',
    },
    keyPoint: {
      zh: '跖屈：腓肠肌+比目鱼肌→跟腱（2–6cm 少血供区）；背屈：<10°（或跪姿膝触墙 <10cm）限制深蹲；足底腱膜绞盘抬弓。',
      en: 'Plantarflexion: gastrocnemius + soleus via Achilles (2–6 cm hypovascular zone); dorsiflexion <10° (<10 cm knee-to-wall) limits squat depth; windlass mechanism raises arch.',
    },
  },
  {
    joint: {
      zh: '附：脊柱与核心呼吸链',
      en: 'Spine & Core-Diaphragm Cylinder',
    },
    type: {
      zh: '多节段微动联合',
      en: 'Multisegmental Coupled Chain',
    },
    keyPoint: {
      zh: '吸气主力：胸腹膈肌（C3–C5 膈神经）下沉 1.5–4cm；腹横肌如 360° 腰带增腹内压；竖脊肌伸脊柱。',
      en: 'Primary inspiratory pump: diaphragm (phrenic nerve C3–C5) descends 1.5–4 cm; transversus abdominis acts as a 360° corset for IAP; erector spinae extends the spine.',
    },
  },
];

const MOVEMENT_TEMPLATES = [
  {
    name: {
      zh: '俯卧撑（Push-Up）',
      en: 'Push-Up',
    },
    concentric: {
      zh: '撑起阶段：胸大肌水平内收（向心）+ 肱三头肌伸肘（向心）+ 前锯肌前伸贴稳肩胛骨。',
      en: 'Press phase: pectoralis major horizontal adduction (concentric) + triceps brachii elbow extension (concentric) + serratus anterior scapular protraction.',
    },
    eccentric: {
      zh: '下降阶段：上述同肌群转为离心制动控制；若肩胛内侧缘翘起提示前锯肌无力（翼状肩）。',
      en: 'Lowering phase: the same prime movers control descent eccentrically; medial border winging indicates serratus anterior weakness.',
    },
  },
  {
    name: {
      zh: '负重深蹲（Back / Goblet Squat）',
      en: 'Back / Goblet Squat',
    },
    concentric: {
      zh: '站起阶段：臀大肌+腘绳肌伸髋（向心）、股四头肌伸膝（向心）、小腿三头肌跖屈稳定。',
      en: 'Ascent phase: gluteus maximus + hamstrings hip extension (concentric), quadriceps knee extension (concentric), triceps surae ankle stabilization.',
    },
    eccentric: {
      zh: '下蹲阶段：臀大肌与股四头肌离心控制；膝内扣提示臀中肌/髋外旋不足，脚跟抬起提示踝背屈受限。',
      en: 'Descent phase: eccentric glute & quadriceps braking; knee valgus suggests weak hip abductors/external rotators, heel lift signals limited ankle dorsiflexion.',
    },
  },
  {
    name: {
      zh: '原地单手肩上投篮',
      en: 'One-Hand Set / Jump Shot',
    },
    concentric: {
      zh: '下肢蹬伸传力 → 三角肌前束/胸大肌屈肩 + 肱三头肌伸肘 + 桡侧腕屈肌鞭打拨球（近端到远端动量链）。',
      en: 'Triple-extension ground force → anterior deltoid/pectoralis major shoulder flexion + triceps elbow extension + wrist flexor snap (proximal-to-distal kinetic chain).',
    },
    eccentric: {
      zh: '出手后随挥缓冲阶段：肩后束与肩袖外旋肌群离心减速保护盂肱关节后囊。',
      en: 'Follow-through deceleration: posterior deltoid and rotator cuff external rotators brake eccentrically to protect the posterior glenohumeral capsule.',
    },
  },
];

export function StudyCheatSheetModal({
  open,
  onClose,
  lang,
  overrideRefCode,
}: StudyCheatSheetModalProps) {
  const { user, capturedRef, openAuthModal } = useAuth();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const effectiveRef = (
    overrideRefCode ||
    user?.referralCode ||
    capturedRef ||
    ''
  ).trim();

  const isZh = lang === 'zh';
  const androidNative = isAndroidNative();

  const targetUrl = useMemo(() => {
    const base = isZh ? 'https://anatoflow.com/zh' : 'https://anatoflow.com/';
    return effectiveRef
      ? `${base}?ref=${encodeURIComponent(effectiveRef)}`
      : base;
  }, [effectiveRef, isZh]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    QRCode.toDataURL(targetUrl, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#1F1B18', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [open, targetUrl]);

  if (!open) return null;

  const handleShareCheatSheet = async () => {
    const lines = (
      isZh
        ? [
            androidNative
              ? '【AnatoFlow 肌动流 · 《运动解剖学》速记手册】'
              : '【AnatoFlow 肌动流 · 《运动解剖学》A4 期末速记手册】',
            '',
            '一、六大四肢关节与脊柱核心链',
            ...SEVEN_JOINTS.map(
              (j) => `- ${j.joint.zh}（${j.type.zh}）：${j.keyPoint.zh}`,
            ),
            '',
            '二、16 组核心肌群起止点与神经支配',
            ...TISSUES.map(
              (t) =>
                `- ${t.name.zh} (${t.name.en})｜起：${t.origin.map((o) => o.zh).join('；')}｜止：${t.insertion.map((i) => i.zh).join('；')}｜神经：${t.innervation.zh}`,
            ),
            '',
            '三、动作分析答题模板',
            ...MOVEMENT_TEMPLATES.map(
              (m) => `- ${m.name.zh}：${m.concentric.zh} ${m.eccentric.zh}`,
            ),
            '',
            `在线交互动图：${targetUrl}`,
          ]
        : [
            'AnatoFlow · Sports Anatomy Quick-Reference Study Sheet',
            '',
            'I. Six Extremity Joints & Spine-Core Chain',
            ...SEVEN_JOINTS.map(
              (j) => `- ${j.joint.en} (${j.type.en}): ${j.keyPoint.en}`,
            ),
            '',
            'II. 16 Core Muscles & Complexes (Origin / Insertion / Innervation)',
            ...TISSUES.map(
              (t) =>
                `- ${t.name.en} (${t.latinName}) | Origin: ${t.origin.map((o) => o.en).join('; ')} | Insertion: ${t.insertion.map((i) => i.en).join('; ')} | Innervation: ${t.innervation.en}`,
            ),
            '',
            'III. Movement Analysis Templates',
            ...MOVEMENT_TEMPLATES.map(
              (m) => `- ${m.name.en}: ${m.concentric.en} ${m.eccentric.en}`,
            ),
            '',
            `Interactive 60 FPS Studio: ${targetUrl}`,
          ]
    ).join('\n');

    const bytes = new TextEncoder().encode(lines);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    const base64Data = btoa(binary);
    await shareNativeExportFile({
      filename: 'anatoflow-sports-anatomy-cheatsheet.txt',
      mimeType: 'text/plain',
      base64Data,
      title: isZh ? '分享 AnatoFlow 期末速记手册' : 'Share AnatoFlow Study Sheet',
    });
  };

  const handlePrintPdf = () => {
    if (androidNative) {
      void handleShareCheatSheet();
      return;
    }
    document.body.classList.add('anatoflow-printing-sheet');
    const cleanup = () => {
      document.body.classList.remove('anatoflow-printing-sheet');
    };
    window.addEventListener('afterprint', cleanup, { once: true });
    window.setTimeout(() => {
      window.print();
    }, 60);
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#1F1B18]/70 p-2.5 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={
        isZh
          ? androidNative
            ? '运动解剖期末速记手册'
            : 'A4 运动解剖期末速记 PDF'
          : androidNative
            ? 'Sports Anatomy Quick-Reference Study Guide'
            : 'A4 Sports Anatomy Cheat Sheet'
      }
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#E7E1DD] bg-[#F8F7F6] shadow-2xl">
        {/* Action Header */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[#E7E1DD] bg-white px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <FileText className="h-4 w-4 shrink-0 text-[#BB4D4D]" />
            <span className="truncate text-sm font-extrabold text-[#211D1B]">
              {isZh
                ? androidNative
                  ? '《运动解剖学》速记手册（16 组起止点总表）'
                  : '《运动解剖学》A4 期末速记手册（可直接打印 / 另存为 PDF）'
                : androidNative
                  ? 'Sports Anatomy Quick-Reference Sheet (16 Modules)'
                  : 'Printable A4 Sports Anatomy Study Sheet (PDF)'}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#BB4D4D] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#A33D3D] sm:px-4"
            >
              {androidNative ? (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span>{isZh ? '分享速记手册' : 'Share Study Sheet'}</span>
                </>
              ) : (
                <>
                  <Printer className="h-3.5 w-3.5" />
                  <span>{isZh ? '免费打印 / 导出 A4 PDF' : 'Print / Save A4 PDF'}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={isZh ? '关闭' : 'Close'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E7E1DD] bg-white text-[#5E5853] transition-colors hover:text-[#211D1B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {!user && !overrideRefCode && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#2E8B57]/25 bg-[#EAF6EF] px-4 py-2 text-xs text-[#1E6B4B] sm:px-5">
            <span className="font-medium">
              {isZh
                ? androidNative
                  ? '本速记手册完全免费查看与分享 · 10 秒免费注册即可顺带领取 3 天全站 16 组 Pro 动态模型试用（免绑卡）'
                  : '本 A4 速记手册完全免费可打印 · 10 秒免费注册即可顺带领取 3 天全站 16 组 Pro 动态模型试用（免绑卡）'
                : androidNative
                  ? 'This quick-reference study guide is 100% free · Sign up free to unlock a 3-day full 16-rig Pro trial'
                  : 'This printable A4 guide is 100% free · Sign up free to unlock a 3-day full 16-rig Pro trial'}
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                openAuthModal('register');
              }}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-[#2E8B57] px-3 py-1 text-[11px] font-bold text-white transition hover:bg-[#236D44]"
            >
              <Gift className="h-3 w-3" />
              <span>{isZh ? '免费注册领 3 天 Pro' : 'Claim 3-Day Pro Trial'}</span>
            </button>
          </div>
        )}

        {/* Scrollable Sheet */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6">
          <article
            id="anatoflow-a4-sheet"
            className="mx-auto max-w-[820px] space-y-5 rounded-xl border border-[#E7E1DD] bg-white p-4 text-[#211D1B] shadow-sm sm:p-8"
          >
            {/* Sheet Title */}
            <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#BB4D4D] pb-4">
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#BB4D4D]">
                  {isZh
                    ? androidNative
                      ? 'ANATOFLOW 肌动流 · 运动解剖学与康复实践速记卡'
                      : 'ANATOFLOW 肌动流 · 运动解剖学与康复实践速记卡（A4 打印版）'
                    : androidNative
                      ? 'ANATOFLOW · SPORTS ANATOMY & REHAB QUICK-REFERENCE SHEET'
                      : 'ANATOFLOW · SPORTS ANATOMY & REHAB CHEAT SHEET (A4 PRINT EDITION)'}
                </p>
                <h1 className="mt-1 text-lg font-extrabold text-[#211D1B] sm:text-2xl">
                  {isZh
                    ? '六大四肢关节 + 脊柱核心 · 16 组必考肌群起止点 · 动作分析模板'
                    : '6 Extremity Joints + Spine · 16 Essential Muscle Origins & Insertions · Movement Templates'}
                </h1>
                <p className="mt-1 text-xs text-[#5E5853]">
                  {isZh
                    ? '扫码打开交互网页可直接拖动 60fps 肌纤维收缩、查看体表触诊与 1 分钟筛查（前 3 组及 16 张实践卡全免费）。'
                    : 'Scan to open the interactive 60 FPS studio: scrub muscle contraction, inspect surface palpation, and review 1-minute screening cards (first 3 rigs + all 16 Field Cards free).'}
                </p>
              </div>
              {qrDataUrl && (
                <div className="flex shrink-0 flex-col items-center rounded-lg border border-[#E7E1DD] bg-white p-1.5">
                  <img
                    src={qrDataUrl}
                    alt={isZh ? 'AnatoFlow 速记手册二维码' : 'AnatoFlow Study Sheet QR Code'}
                    className="h-16 w-16"
                  />
                  <span className="mt-0.5 font-mono text-[9px] text-[#5E5853]">
                    {effectiveRef
                      ? `ref=${effectiveRef}`
                      : isZh
                        ? '扫码看动图'
                        : 'Scan for 60 FPS'}
                  </span>
                </div>
              )}
            </header>

            {/* 1. Seven Major Joints */}
            <section>
              <h2 className="mb-2 border-l-4 border-[#BB4D4D] pl-2.5 text-sm font-extrabold">
                {isZh
                  ? '一、六大四肢关节与脊柱核心链（运动轴 / 高频考点）'
                  : 'I. Six Extremity Joints & Spine-Core Chain (Axes & High-Yield Exam Points)'}
              </h2>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {SEVEN_JOINTS.map((j) => (
                  <div
                    key={j.joint.en}
                    className="rounded-lg border border-[#E7E1DD] bg-[#FAF8F5] px-3 py-2 text-[11px] leading-snug"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <strong className="text-[#211D1B]">
                        {isZh ? j.joint.zh : j.joint.en}
                      </strong>
                      <span className="font-mono text-[10px] text-[#BB4D4D]">
                        {isZh ? j.type.zh : j.type.en}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[#5E5853]">
                      {isZh ? j.keyPoint.zh : j.keyPoint.en}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* 2. All 16 Tissues Origin/Insertion/Innervation Table */}
            <section>
              <h2 className="mb-2 border-l-4 border-[#BB4D4D] pl-2.5 text-sm font-extrabold">
                {isZh
                  ? '二、16 组核心肌群与复合体中英起止点 / 神经支配速查表'
                  : 'II. 16 Core Muscles & Complexes — Origin, Insertion & Innervation Reference'}
              </h2>
              <div className="overflow-x-auto rounded-lg border border-[#E7E1DD]">
                <table className="w-full border-collapse text-left text-[11px]">
                  <thead className="bg-[#F8F7F6] text-[#211D1B]">
                    <tr>
                      <th className="border-b border-[#E7E1DD] px-2.5 py-1.5 font-bold">
                        {isZh ? '肌群（中/英）' : 'Muscle / Complex'}
                      </th>
                      <th className="border-b border-[#E7E1DD] px-2.5 py-1.5 font-bold">
                        {isZh ? '主要起点 Origin' : 'Origin'}
                      </th>
                      <th className="border-b border-[#E7E1DD] px-2.5 py-1.5 font-bold">
                        {isZh ? '主要止点 Insertion' : 'Insertion'}
                      </th>
                      <th className="border-b border-[#E7E1DD] px-2.5 py-1.5 font-bold">
                        {isZh ? '神经支配 / 核心机制' : 'Innervation'}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {TISSUES.map((t, idx) => (
                      <tr
                        key={t.id}
                        className={idx % 2 === 0 ? 'bg-white' : 'bg-[#FAF8F5]/70'}
                      >
                        <td className="border-b border-[#E7E1DD] px-2.5 py-1.5 align-top font-semibold text-[#211D1B]">
                          <div>{isZh ? t.name.zh : t.name.en}</div>
                          <div className="font-mono text-[9px] text-[#6E6761]">
                            {isZh ? t.name.en : t.latinName}
                          </div>
                        </td>
                        <td className="border-b border-[#E7E1DD] px-2.5 py-1.5 align-top text-[#5E5853]">
                          {t.origin.map((o) => (isZh ? o.zh : o.en)).join(isZh ? '；' : '; ')}
                        </td>
                        <td className="border-b border-[#E7E1DD] px-2.5 py-1.5 align-top text-[#5E5853]">
                          {t.insertion.map((i) => (isZh ? i.zh : i.en)).join(isZh ? '；' : '; ')}
                        </td>
                        <td className="border-b border-[#E7E1DD] px-2.5 py-1.5 align-top text-[#5E5853]">
                          {isZh ? t.innervation.zh : t.innervation.en}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 3. Movement Analysis Templates */}
            <section>
              <h2 className="mb-2 border-l-4 border-[#BB4D4D] pl-2.5 text-sm font-extrabold">
                {isZh
                  ? '三、大题必背：动作分析答题公式与 3 大经典动作模板'
                  : 'III. Exam Essay Formula & 3 Classic Movement Analysis Templates'}
              </h2>
              <p className="mb-2 rounded-md bg-[#F8F7F6] px-3 py-1.5 font-mono text-[11px] text-[#211D1B]">
                {isZh
                  ? '答题公式：动作阶段 → 关节运动 → 原动肌（向心/离心/等长）→ 拮抗肌与固定肌 → 代偿与易错点'
                  : 'Analysis Formula: Movement Phase → Joint Action → Prime Movers (Concentric / Eccentric / Isometric) → Antagonists & Stabilizers → Compensations'}
              </p>
              <div className="space-y-1.5">
                {MOVEMENT_TEMPLATES.map((m) => (
                  <div
                    key={m.name.en}
                    className="rounded-lg border border-[#E7E1DD] px-3 py-2 text-[11px] leading-snug"
                  >
                    <strong className="text-[#BB4D4D]">
                      {isZh ? `${m.name.zh}：` : `${m.name.en}: `}
                    </strong>
                    <span className="text-[#211D1B]">
                      {isZh ? m.concentric.zh : m.concentric.en}{' '}
                    </span>
                    <span className="text-[#5E5853]">
                      {isZh ? m.eccentric.zh : m.eccentric.en}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Footer */}
            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E1DD] pt-3 text-[10px] text-[#6E6761]">
              <span>
                {isZh
                  ? `AnatoFlow 肌动流（${targetUrl}）· 仅作《运动解剖学》教学复习与体能评估参考，不作为医疗诊断或临床治疗承诺。`
                  : `AnatoFlow (${targetUrl}) · For sports anatomy study, movement education, and assessment reference only; not medical diagnosis or treatment.`}
              </span>
              <span className="font-mono">
                {androidNative
                  ? isZh
                    ? '官方支持：support@anatoflow.com'
                    : 'Support: support@anatoflow.com'
                  : isZh
                    ? '校园优惠码 BSU2026 · 客服：afdian.com/a/anatoflow'
                    : 'Support: support@anatoflow.com'}
              </span>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
}
