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
    joint: '肩关节（盂肱 + 肩胛胸壁）',
    type: '球窝关节 · 多轴',
    keyPoint: '2:1 肩肱节律；肩袖 SITS 四肌下压肱骨头对抗三角肌上拉，防 60°–120° 肩峰撞击。',
  },
  {
    joint: '肘关节（肱尺 + 肱桡）',
    type: '滑车 + 车轴复合',
    keyPoint: '屈肘主力：肱肌、肱二头肌（中立/旋后最强）、肱桡肌；伸肘主力：肱三头肌。',
  },
  {
    joint: '桡尺关节（近/远端）',
    type: '车轴关节 · 单轴旋转',
    keyPoint: '尺骨为轴、桡骨斜跨旋转 ±85°；旋前圆肌（正中神经）vs 旋后肌与屈肘 90° 肱二头肌（旋后）。',
  },
  {
    joint: '髋关节',
    type: '球窝关节 · 三轴',
    keyPoint: '屈髋：髂腰肌 + 股直肌；伸髋：臀大肌 + 腘绳肌；单腿防骨盆向悬空侧下坠（Trendelenburg征）：支撑侧臀中肌。',
  },
  {
    joint: '膝关节',
    type: '滑车椭圆关节',
    keyPoint: '伸膝：股四头肌（髌骨增力约 30%，VMO 内侧稳髌骨）；屈膝：腘绳肌；终末伸膝锁扣外旋。',
  },
  {
    joint: '踝关节（距小腿 + 距下）',
    type: '滑车 + 距下联合',
    keyPoint: '跖屈：腓肠肌+比目鱼肌→跟腱（2–6cm 少血供区）；背屈：<10°（或跪姿膝触墙 <10cm）限制深蹲；足底腱膜绞盘抬弓。',
  },
  {
    joint: '附：脊柱与核心呼吸链',
    type: '多节段微动联合',
    keyPoint: '吸气主力：胸腹膈肌（C3–C5 膈神经）下沉 1.5–4cm；腹横肌如 360° 腰带增腹内压；竖脊肌伸脊柱。',
  },
];

const MOVEMENT_TEMPLATES = [
  {
    name: '俯卧撑（Push-Up）',
    concentric: '撑起阶段：胸大肌水平内收（向心）+ 肱三头肌伸肘（向心）+ 前锯肌前伸贴稳肩胛骨。',
    eccentric: '下降阶段：上述同肌群转为离心制动控制；若肩胛内侧缘翘起提示前锯肌无力（翼状肩）。',
  },
  {
    name: '负重深蹲（Back / Goblet Squat）',
    concentric: '站起阶段：臀大肌+腘绳肌伸髋（向心）、股四头肌伸膝（向心）、小腿三头肌跖屈稳定。',
    eccentric: '下蹲阶段：臀大肌与股四头肌离心控制；膝内扣提示臀中肌/髋外旋不足，脚跟抬起提示踝背屈受限。',
  },
  {
    name: '原地单手肩上投篮',
    concentric: '下肢蹬伸传力 → 三角肌前束/胸大肌屈肩 + 肱三头肌伸肘 + 桡侧腕屈肌鞭打拨球（近端到远端动量链）。',
    eccentric: '出手后随挥缓冲阶段：肩后束与肩袖外旋肌群离心减速保护盂肱关节后囊。',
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

  const targetUrl = useMemo(() => {
    return effectiveRef
      ? `https://anatoflow.com/zh?ref=${encodeURIComponent(effectiveRef)}`
      : 'https://anatoflow.com/zh';
  }, [effectiveRef]);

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

  const isZh = lang === 'zh';
  const androidNative = isAndroidNative();

  const handleShareCheatSheet = async () => {
    const lines = [
      '【AnatoFlow 肌动流 · 《运动解剖学》A4 期末速记手册】',
      '',
      '一、六大四肢关节与脊柱核心链',
      ...SEVEN_JOINTS.map((j) => `- ${j.joint}（${j.type}）：${j.keyPoint}`),
      '',
      '二、16 组核心肌群起止点与神经支配',
      ...TISSUES.map(
        (t) =>
          `- ${t.name.zh} (${t.name.en})｜起：${t.origin.map((o) => o.zh).join('；')}｜止：${t.insertion.map((i) => i.zh).join('；')}｜神经：${t.innervation.zh}`,
      ),
      '',
      '三、动作分析答题模板',
      ...MOVEMENT_TEMPLATES.map((m) => `- ${m.name}：${m.concentric} ${m.eccentric}`),
      '',
      `在线交互动图：${targetUrl}`,
    ].join('\n');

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
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#1F1B18]/70 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={isZh ? 'A4 运动解剖期末速记 PDF' : 'A4 Sports Anatomy Cheat Sheet'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#E7E1DD] bg-[#F8F7F6] shadow-2xl">
        {/* Action Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E1DD] bg-white px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#BB4D4D]" />
            <span className="text-sm font-extrabold text-[#211D1B]">
              {isZh
                ? androidNative
                  ? '《运动解剖学》A4 期末速记手册（16 组起止点总表）'
                  : '《运动解剖学》A4 期末速记手册（可直接打印 / 另存为 PDF）'
                : androidNative
                  ? 'Sports Anatomy Quick-Reference Sheet (16 Modules)'
                  : 'Printable A4 Sports Anatomy Study Sheet (PDF)'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#BB4D4D] px-4 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#A33D3D]"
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
              aria-label="关闭"
              className="rounded-full border border-[#E7E1DD] bg-white p-1.5 text-[#5E5853] hover:text-[#211D1B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {!user && !overrideRefCode && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2E8B57]/25 bg-[#EAF6EF] px-5 py-2 text-xs text-[#1E6B4B]">
            <span className="font-medium">
              {isZh
                ? '本 A4 速记手册完全免费可打印 · 10 秒免费注册即可顺带领取 3 天全站 16 组 Pro 动态模型试用（免绑卡）'
                : 'This printable A4 guide is 100% free · Sign up free to unlock a 3-day full 16-rig Pro trial'}
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                openAuthModal('register');
              }}
              className="inline-flex items-center gap-1 rounded-full bg-[#2E8B57] px-3 py-1 text-[11px] font-bold text-white transition hover:bg-[#236D44]"
            >
              <Gift className="h-3 w-3" />
              <span>{isZh ? '免费注册领 3 天 Pro' : 'Claim 3-Day Pro Trial'}</span>
            </button>
          </div>
        )}

        {/* Scrollable A4 Printable Sheet */}
        <div className="overflow-y-auto p-4 sm:p-6">
          <article
            id="anatoflow-a4-sheet"
            className="mx-auto max-w-[820px] space-y-5 rounded-xl border border-[#E7E1DD] bg-white p-6 text-[#211D1B] shadow-sm sm:p-8"
          >
            {/* Sheet Title */}
            <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#BB4D4D] pb-4">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#BB4D4D]">
                  {androidNative
                    ? 'ANATOFLOW 肌动流 · 运动解剖学与康复实践速记卡'
                    : 'ANATOFLOW 肌动流 · 运动解剖学与康复实践速记卡（A4 打印版）'}
                </p>
                <h1 className="mt-1 text-xl font-extrabold text-[#211D1B] sm:text-2xl">
                  六大四肢关节 + 脊柱核心 · 16 组必考肌群起止点 · 动作分析模板
                </h1>
                <p className="mt-1 text-xs text-[#5E5853]">
                  扫码打开交互网页可直接拖动 60fps 肌纤维收缩、查看体表触诊与 1 分钟筛查（前 3 组及 16 张实践卡全免费）。
                </p>
              </div>
              {qrDataUrl && (
                <div className="flex shrink-0 flex-col items-center rounded-lg border border-[#E7E1DD] bg-white p-1.5">
                  <img src={qrDataUrl} alt="AnatoFlow A4 QR" className="h-16 w-16" />
                  <span className="mt-0.5 font-mono text-[9px] text-[#5E5853]">
                    {effectiveRef ? `ref=${effectiveRef}` : '扫码看动图'}
                  </span>
                </div>
              )}
            </header>

            {/* 1. Seven Major Joints */}
            <section>
              <h2 className="mb-2 border-l-4 border-[#BB4D4D] pl-2.5 text-sm font-extrabold">
                一、六大四肢关节与脊柱核心链（运动轴 / 高频考点）
              </h2>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {SEVEN_JOINTS.map((j) => (
                  <div
                    key={j.joint}
                    className="rounded-lg border border-[#E7E1DD] bg-[#FAF8F5] px-3 py-2 text-[11px] leading-snug"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <strong className="text-[#211D1B]">{j.joint}</strong>
                      <span className="font-mono text-[10px] text-[#BB4D4D]">{j.type}</span>
                    </div>
                    <p className="mt-0.5 text-[#5E5853]">{j.keyPoint}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* 2. All 16 Tissues Origin/Insertion/Innervation Table */}
            <section>
              <h2 className="mb-2 border-l-4 border-[#BB4D4D] pl-2.5 text-sm font-extrabold">
                二、16 组核心肌群与复合体中英起止点 / 神经支配速查表
              </h2>
              <div className="overflow-x-auto rounded-lg border border-[#E7E1DD]">
                <table className="w-full border-collapse text-left text-[11px]">
                  <thead className="bg-[#F8F7F6] text-[#211D1B]">
                    <tr>
                      <th className="border-b border-[#E7E1DD] px-2.5 py-1.5 font-bold">肌群（中/英）</th>
                      <th className="border-b border-[#E7E1DD] px-2.5 py-1.5 font-bold">主要起点 Origin</th>
                      <th className="border-b border-[#E7E1DD] px-2.5 py-1.5 font-bold">主要止点 Insertion</th>
                      <th className="border-b border-[#E7E1DD] px-2.5 py-1.5 font-bold">神经支配 / 核心机制</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TISSUES.map((t, idx) => (
                      <tr
                        key={t.id}
                        className={idx % 2 === 0 ? 'bg-white' : 'bg-[#FAF8F5]/70'}
                      >
                        <td className="border-b border-[#E7E1DD] px-2.5 py-1.5 align-top font-semibold text-[#211D1B]">
                          <div>{t.name.zh}</div>
                          <div className="font-mono text-[9px] text-[#8E8781]">{t.name.en}</div>
                        </td>
                        <td className="border-b border-[#E7E1DD] px-2.5 py-1.5 align-top text-[#5E5853]">
                          {t.origin.map((o) => o.zh).join('；')}
                        </td>
                        <td className="border-b border-[#E7E1DD] px-2.5 py-1.5 align-top text-[#5E5853]">
                          {t.insertion.map((i) => i.zh).join('；')}
                        </td>
                        <td className="border-b border-[#E7E1DD] px-2.5 py-1.5 align-top text-[#5E5853]">
                          {t.innervation.zh}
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
                三、大题必背：动作分析答题公式与 3 大经典动作模板
              </h2>
              <p className="mb-2 rounded-md bg-[#F8F7F6] px-3 py-1.5 font-mono text-[11px] text-[#211D1B]">
                答题公式：动作阶段 → 关节运动 → 原动肌（向心/离心/等长）→ 拮抗肌与固定肌 → 代偿与易错点
              </p>
              <div className="space-y-1.5">
                {MOVEMENT_TEMPLATES.map((m) => (
                  <div
                    key={m.name}
                    className="rounded-lg border border-[#E7E1DD] px-3 py-2 text-[11px] leading-snug"
                  >
                    <strong className="text-[#BB4D4D]">{m.name}：</strong>
                    <span className="text-[#211D1B]">{m.concentric} </span>
                    <span className="text-[#5E5853]">{m.eccentric}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Footer */}
            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E1DD] pt-3 text-[10px] text-[#8E8781]">
              <span>
                AnatoFlow 肌动流（{targetUrl}）· 仅作《运动解剖学》教学复习与体能评估参考，不作为医疗诊断或临床治疗承诺。
              </span>
              <span className="font-mono">
                {androidNative
                  ? '官方支持：support@anatoflow.com'
                  : '校园优惠码 BSU2026 · 客服：afdian.com/a/anatoflow'}
              </span>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
}
