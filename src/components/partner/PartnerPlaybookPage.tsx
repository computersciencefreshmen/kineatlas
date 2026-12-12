import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  KeyRound,
  Lock,
  LogOut,
  MessageSquareText,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useAuth } from '../../context/AuthContext';
import type {
  PartnerKitError,
  PartnerPlaybookPayload,
} from '../../types/partner';
import { PartnerVisualStudio } from './PartnerVisualStudio';

interface PartnerPlaybookPageProps {
  slug: string;
  onExitPartner: () => void;
  onOpenCheatSheet: (channelRef?: string) => void;
}

const BSU_CHANNEL_PRESETS = [
  { id: 'bsu-fjh', label: '默认 bsu-fjh' },
  { id: 'bsu-classrep', label: '学委群 bsu-classrep' },
  { id: 'bsu-print', label: '打印店 bsu-print' },
  { id: 'bsu-wall', label: '校园墙 bsu-wall' },
  { id: 'bsu-bili', label: 'B 站 bsu-bili' },
  { id: 'bsu-club', label: '社团现场 bsu-club' },
] as const;

function withChannelRef(urlStr: string, refCode: string): string {
  try {
    const parsed = new URL(urlStr);
    parsed.searchParams.set('ref', refCode);
    return parsed.toString();
  } catch {
    return urlStr;
  }
}

type ActiveTab = 'all' | 'visuals' | 'copy' | 'rebuttals' | 'qr';

function CopyButton({
  text,
  label = '一键复制',
  copiedLabel = '已复制',
  className = '',
}: {
  text: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
        copied
          ? 'border-[#2E7D5B]/40 bg-[#EDF8F2] text-[#1E6B4B]'
          : 'border-[#E7E1DD] bg-white text-[#211D1B] hover:border-[#BB4D4D]/50 hover:text-[#BB4D4D]'
      } ${className}`}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}

export function PartnerPlaybookPage({
  slug,
  onExitPartner,
  onOpenCheatSheet,
}: PartnerPlaybookPageProps) {
  const { user, loading: authLoading, openAuthModal, openAdminModal, logout } = useAuth();
  const [payload, setPayload] = useState<PartnerPlaybookPayload | null>(null);
  const [kitError, setKitError] = useState<PartnerKitError | null>(null);
  const [fetching, setFetching] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('all');
  const [trialCodeInput, setTrialCodeInput] = useState<string>('');
  const [selectedChannel, setSelectedChannel] = useState<string>(slug || 'bsu-fjh');
  const [selectedQrUrl, setSelectedQrUrl] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  // Enforce noindex & dedicated title while inside private partner workspace
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const prevTitle = document.title;
    document.title = '专属合伙人推广手册 · AnatoFlow';

    let robotsMeta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const createdMeta = !robotsMeta;
    const prevRobotsContent = robotsMeta?.getAttribute('content') ?? null;

    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.name = 'robots';
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.setAttribute('content', 'noindex, nofollow, noarchive');

    return () => {
      document.title = prevTitle;
      if (!robotsMeta) return;
      if (createdMeta) {
        robotsMeta.remove();
      } else if (prevRobotsContent !== null) {
        robotsMeta.setAttribute('content', prevRobotsContent);
      } else {
        robotsMeta.removeAttribute('content');
      }
    };
  }, []);

  const loadPlaybook = useCallback(async () => {
    setFetching(true);
    setKitError(null);
    try {
      const res = await fetch(`/api/partner/kit?slug=${encodeURIComponent(slug)}`, {
        method: 'GET',
        credentials: 'include',
        headers: { Accept: 'application/json' },
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setPayload(null);
        setKitError({
          code: 'DEMO_MODE',
          error: '当前运行在静态预览环境，需在已鉴权的生产环境中登录验证后访问。',
        });
        return;
      }

      const data = (await res.json()) as PartnerPlaybookPayload | PartnerKitError;
      if (!res.ok) {
        setPayload(null);
        setKitError(data as PartnerKitError);
        return;
      }

      const okData = data as PartnerPlaybookPayload;
      setPayload(okData);
      setSelectedQrUrl((prev) => prev || okData.mainUrl);
    } catch {
      setPayload(null);
      setKitError({
        code: 'LOGIN_REQUIRED',
        error: '无法验证当前登录态，请登录后重试。',
      });
    } finally {
      setFetching(false);
    }
  }, [slug]);

  useEffect(() => {
    if (authLoading) return;
    void loadPlaybook();
  }, [authLoading, loadPlaybook, user?.id, user?.role, user?.referralCode]);

  const effectiveMainUrl = useMemo(
    () => (payload ? withChannelRef(payload.mainUrl, selectedChannel) : ''),
    [payload, selectedChannel],
  );

  const qrOptions = useMemo(() => {
    if (!payload) return [];
    return [
      { id: 'main', label: `全站主入口 (?ref=${selectedChannel})`, url: effectiveMainUrl },
      ...payload.deepLinks.map((d) => ({
        id: d.id,
        label: d.label,
        url: withChannelRef(d.url, selectedChannel),
      })),
    ];
  }, [payload, selectedChannel, effectiveMainUrl]);

  useEffect(() => {
    const target = selectedQrUrl ? withChannelRef(selectedQrUrl, selectedChannel) : effectiveMainUrl;
    if (!target) return;
    let cancelled = false;
    QRCode.toDataURL(target, {
      width: 600,
      margin: 3,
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
  }, [effectiveMainUrl, selectedChannel, selectedQrUrl]);

  const handleDownloadQr = () => {
    if (!qrDataUrl || !payload) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `anatoflow-qr-${payload.referralCode}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Loading state
  if (authLoading || fetching) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] text-[#211D1B]">
        <div className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-4">
          <div className="w-full rounded-2xl border border-[#E7E1DD] bg-white p-8 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#BB4D4D]/10 text-[#BB4D4D]">
              <Lock className="h-5 w-5 animate-pulse" />
            </div>
            <h1 className="text-lg font-bold">正在验证专属合伙人权限…</h1>
            <p className="mt-2 text-sm text-[#5E5853]">
              仅授权合伙人及创始人账号可加载私密推广素材与话术库。
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Locked / Forbidden / Demo error gate (zero private data rendered)
  if (!payload) {
    const isForbidden = kitError?.code === 'FORBIDDEN';
    return (
      <div className="min-h-screen bg-[#FAF8F5] text-[#211D1B]">
        <header className="border-b border-[#E7E1DD] bg-white/90 backdrop-blur">
          <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
            <button
              type="button"
              onClick={onExitPartner}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#5E5853] hover:text-[#211D1B]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>返回 AnatoFlow 肌动流首页</span>
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E1DD] bg-[#FAF8F5] px-3 py-1 text-xs font-medium text-[#5E5853]">
              <Lock className="h-3.5 w-3.5 text-[#BB4D4D]" />
              私密合伙人空间
            </span>
          </div>
        </header>

        <main className="mx-auto flex max-w-xl flex-col px-4 py-16">
          <div className="rounded-3xl border border-[#E7E1DD] bg-white p-8 text-center shadow-sm">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#BB4D4D]/10 text-[#BB4D4D]">
              {isForbidden ? (
                <ShieldAlert className="h-7 w-7" />
              ) : (
                <Lock className="h-7 w-7" />
              )}
            </div>

            <span className="inline-block rounded-full border border-[#BB4D4D]/25 bg-[#F9ECEC] px-3 py-1 text-[11px] font-semibold tracking-wide text-[#A33D3D]">
              RESTRICTED · NOINDEX
            </span>

            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#211D1B]">
              {isForbidden ? '当前账号无权查看此工作台' : '此页面仅限范俊华本人登录后查看'}
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-[#5E5853]">
              {kitError?.error ||
                '这里集中存放您的专属推广直达链接、去广告版真实口吻文案、评论区回复话术及高清二维码。未登录访客或非本人账号无法读取任何内容。'}
            </p>

            {isForbidden && (kitError?.signedInEmail || user?.email) && (
              <div className="mt-4 rounded-xl border border-[#E7E1DD] bg-[#FAF8F5] px-4 py-3 text-xs text-[#5E5853]">
                当前登录账号：
                <span className="font-mono font-semibold text-[#211D1B]">
                  {kitError?.signedInNickname || user?.nickname}（
                  {kitError?.signedInEmail || user?.email}）
                </span>
              </div>
            )}

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              {isForbidden || user ? (
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    openAuthModal('login');
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-[#211D1B] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#BB4D4D]"
                >
                  <LogOut className="h-4 w-4" />
                  <span>切换合伙人账号登录</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="inline-flex items-center gap-2 rounded-full bg-[#BB4D4D] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#A33D3D]"
                >
                  <KeyRound className="h-4 w-4" />
                  <span>登录专属账号</span>
                </button>
              )}

              <button
                type="button"
                onClick={onExitPartner}
                className="inline-flex items-center gap-2 rounded-full border border-[#E7E1DD] bg-white px-5 py-2.5 text-sm font-semibold text-[#5E5853] transition hover:border-[#211D1B] hover:text-[#211D1B]"
              >
                返回公开图谱
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const formattedCode = trialCodeInput.trim() || 'AF7D-XXXX（填你生成的7天码）';

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#211D1B]">
      {/* Sticky top workspace bar */}
      <header className="sticky top-0 z-30 border-b border-[#E7E1DD] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExitPartner}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E7E1DD] bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold text-[#5E5853] transition hover:border-[#211D1B] hover:text-[#211D1B]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>返回动态图谱</span>
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <span className="whitespace-nowrap text-base font-extrabold tracking-tight text-[#211D1B]">
                Anato<span className="text-[#BB4D4D]">Flow</span> 肌动流
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#2E7D5B]/30 bg-[#EDF8F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#1E6B4B]">
                <ShieldCheck className="h-3 w-3" />
                {payload.viewerRole === 'founder_preview'
                  ? '创始人预览模式（仅你与范俊华可见）'
                  : '仅范俊华本人可见'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenCheatSheet(selectedChannel)}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#BB4D4D]/35 bg-[#F9ECEC] px-3.5 py-1.5 text-xs font-semibold text-[#BB4D4D] transition hover:bg-[#BB4D4D] hover:text-white"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>导出 A4 期末速记 PDF（带 {selectedChannel} 码）</span>
            </button>
            <button
              type="button"
              onClick={openAdminModal}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#211D1B] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#BB4D4D]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>打开发码工坊（生成 7 天体验码）</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:py-8">
        {/* Hero & attribution quick-copy */}
        <section className="rounded-3xl border border-[#E7E1DD] bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#BB4D4D]">
                PRIVATE PARTNER PLAYBOOK · REF={payload.referralCode}
              </p>
              <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#211D1B] sm:text-3xl">
                {payload.partnerName} · 专属实战文案与话术库
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5E5853]">
                已剔除所有容易让人反感的“硬广价格大字”。全部按<strong>真人内测分享、问题评论钩子与私信派码</strong>重写的现成文案，直接复制发就行；所有链接已绑定你的{' '}
                <strong>{payload.commissionRatePercent}% 合伙人分成</strong>。
              </p>
            </div>
            <div className="rounded-2xl border border-[#E7E1DD] bg-[#FAF8F5] px-4 py-3 text-xs">
              <div className="text-[#8E8781]">北体 / 合作专属优惠</div>
              <div className="mt-1 font-bold text-[#211D1B]">
                优惠码 <span className="font-mono text-[#BB4D4D]">{payload.promoCode}</span>
              </div>
              <div className="mt-0.5 text-[#5E5853]">
                Pro 原价 ¥{payload.proPriceRmb} → 到手 <strong>¥{payload.bsuPriceRmb}</strong> · 5人团{' '}
                <strong>¥{payload.groupPriceRmb}/人</strong>
              </div>
            </div>
          </div>

          {/* 5-Channel Attribution Matrix */}
          <div className="mt-5 rounded-2xl border border-[#E7E1DD] bg-[#FAF8F5] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#211D1B]">
                一码一渠道跟踪矩阵（切换后自动更新主链接、下方二维码与导出的 A4 速记 PDF 页脚码）：
              </span>
              <span className="font-mono text-[11px] font-bold text-[#BB4D4D]">
                当前渠道：?ref={selectedChannel}
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {BSU_CHANNEL_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setSelectedChannel(preset.id);
                    setSelectedQrUrl(withChannelRef(payload.mainUrl, preset.id));
                  }}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    selectedChannel === preset.id
                      ? 'bg-[#211D1B] text-white'
                      : 'border border-[#E7E1DD] bg-white text-[#5E5853] hover:text-[#211D1B]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Primary attribution link + code */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E7E1DD] bg-[#FAF8F5] px-4 py-3">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#8E8781]">全站主推广链接（自动带中文与 ¥69 校园价）</div>
                <div className="truncate font-mono text-xs font-semibold text-[#211D1B]">
                  {effectiveMainUrl}
                </div>
              </div>
              <CopyButton text={effectiveMainUrl} label="复制链接" className="shrink-0" />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E7E1DD] bg-[#FAF8F5] px-4 py-3">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#8E8781]">结账立减 ¥30 优惠码</div>
                <div className="font-mono text-sm font-bold text-[#BB4D4D]">
                  {payload.promoCode}
                </div>
              </div>
              <CopyButton text={payload.promoCode} label="复制优惠码" className="shrink-0" />
            </div>
          </div>

          {/* 6 Pain-point deep links */}
          <div className="mt-4">
            <div className="mb-2 text-xs font-semibold text-[#5E5853]">
              单肌群痛点直达链接（发评论或私信回复具体部位痛点时直接丢给对方，同样计入你的返佣）：
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {payload.deepLinks.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-[#E7E1DD] bg-white p-3"
                >
                  <div>
                    <div className="text-xs font-bold text-[#211D1B]">{item.label}</div>
                    <div className="mt-0.5 text-[11px] text-[#8E8781]">{item.painPoint}</div>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#BB4D4D] hover:underline"
                    >
                      <span>打开直达页</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <CopyButton text={item.url} label="复制" className="!px-2.5 !py-1 !text-[11px]" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3 Golden Rules */}
        <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {payload.goldenRules.map((rule) => (
            <div
              key={rule.title}
              className="rounded-2xl border border-[#E7E1DD] bg-white p-4 shadow-sm"
            >
              <h2 className="text-sm font-bold text-[#211D1B]">{rule.title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5E5853]">{rule.detail}</p>
            </div>
          ))}
        </section>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E7E1DD] pb-3">
          {(
            [
              { id: 'all', label: '全部内容' },
              { id: 'visuals', label: '配图与海报（一键复制）' },
              { id: 'copy', label: `分渠道文案 (${payload.copyCards.length})` },
              { id: 'rebuttals', label: `评论 / 私信话术 (${payload.rebuttalCards.length})` },
              { id: 'qr', label: '专属二维码下载' },
            ] as Array<{ id: ActiveTab; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? 'bg-[#211D1B] text-white'
                  : 'border border-[#E7E1DD] bg-white text-[#5E5853] hover:text-[#211D1B]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Section: Visual & Poster Studio */}
        {(activeTab === 'all' || activeTab === 'visuals') && (
          <PartnerVisualStudio
            referralCode={payload.referralCode}
            promoCode={payload.promoCode}
          />
        )}

        {/* Section: Copy Cards */}
        {(activeTab === 'all' || activeTab === 'copy') && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#211D1B]">
                一、分渠道去广告正文模板（直接复制发）
              </h2>
              <span className="text-xs text-[#8E8781]">更新于 {payload.updatedAt}</span>
            </div>

            <div className="space-y-4">
              {payload.copyCards.map((card) => {
                const fullWithTags = card.tags ? `${card.body}\n\n${card.tags}` : card.body;
                return (
                  <article
                    key={card.id}
                    className="rounded-2xl border border-[#E7E1DD] bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[#211D1B]">{card.channelLabel}</h3>
                        <span className="rounded-full border border-[#BB4D4D]/25 bg-[#F9ECEC] px-2.5 py-0.5 text-[11px] font-semibold text-[#A33D3D]">
                          {card.badge}
                        </span>
                      </div>
                      <CopyButton text={fullWithTags} label="一键复制正文" />
                    </div>

                    <p className="mt-2 rounded-xl border border-[#E7E1DD] bg-[#FAF8F5] px-3 py-2 text-xs text-[#5E5853]">
                      <strong className="text-[#211D1B]">配图 / 视频建议：</strong>
                      {card.recommendedMedia}
                    </p>

                    {card.titleOptions.length > 0 && card.titleOptions[0] !== '无需标题（校园墙正文直接发）' && (
                      <div className="mt-3 space-y-1.5">
                        <div className="text-[11px] font-semibold text-[#8E8781]">备选标题（点击右侧复制）：</div>
                        {card.titleOptions.map((title) => (
                          <div
                            key={title}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[#E7E1DD] bg-[#FAF8F5] px-3 py-1.5 text-xs"
                          >
                            <span className="font-medium text-[#211D1B]">{title}</span>
                            <CopyButton text={title} label="复制标题" className="!px-2.5 !py-1 !text-[11px] shrink-0" />
                          </div>
                        ))}
                      </div>
                    )}

                    <pre className="mt-3 whitespace-pre-wrap rounded-xl border border-[#E7E1DD] bg-[#FAF8F5] p-4 font-sans text-sm leading-relaxed text-[#211D1B]">
                      {card.body}
                    </pre>

                    {card.tags && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E7E1DD] bg-white px-3 py-2">
                        <span className="font-mono text-xs text-[#5E5853]">{card.tags}</span>
                        <CopyButton text={card.tags} label="复制标签" className="!px-2.5 !py-1 !text-[11px]" />
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Section: Comment & DM Rebuttal Scripts */}
        {(activeTab === 'all' || activeTab === 'rebuttals') && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <MessageSquareText className="h-5 w-5 text-[#BB4D4D]" />
                <h2 className="text-lg font-extrabold text-[#211D1B]">
                  二、评论区 & 私信高转化回复话术
                </h2>
              </div>
            </div>

            {/* Interactive 7-day code injector */}
            <div className="rounded-2xl border border-[#BB4D4D]/30 bg-[#F9ECEC]/50 p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-xs font-bold text-[#211D1B]">
                    7 天体验码快速拼装器（从顶部「打开发码工坊」生成码后粘进来，下面回复会自动填好）
                  </div>
                  <div className="text-[11px] text-[#5E5853]">
                    发码后记得提示对方从你的专属链接进站兑换，自动锁死 30 天归因。
                  </div>
                </div>
                <input
                  type="text"
                  value={trialCodeInput}
                  onChange={(e) => setTrialCodeInput(e.target.value)}
                  placeholder="粘贴 7 天体验码，如 AF7D-8K2M"
                  className="w-full rounded-xl border border-[#E7E1DD] bg-white px-3 py-2 font-mono text-xs text-[#211D1B] outline-none focus:border-[#BB4D4D] sm:w-64"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {payload.rebuttalCards.map((item) => {
                const resolvedReply = item.supportsCodePlaceholder
                  ? item.reply.split('{CODE}').join(formattedCode)
                  : item.reply;
                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#E7E1DD] bg-white p-4 shadow-sm"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#211D1B]">{item.scenario}</h3>
                        <CopyButton text={resolvedReply} label="复制" className="!px-2.5 !py-1 !text-[11px] shrink-0" />
                      </div>
                      <pre className="mt-2.5 whitespace-pre-wrap rounded-xl border border-[#E7E1DD] bg-[#FAF8F5] p-3 font-sans text-xs leading-relaxed text-[#211D1B]">
                        {resolvedReply}
                      </pre>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Section: QR Code Generator + 3-Step Execution */}
        {(activeTab === 'all' || activeTab === 'qr') && (
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#E7E1DD] bg-white p-5 shadow-sm lg:col-span-5">
              <div className="flex items-center gap-2">
                <QrCode className="h-5 w-5 text-[#BB4D4D]" />
                <h2 className="text-base font-extrabold text-[#211D1B]">
                  三、专属白底二维码（随手保存）
                </h2>
              </div>
              <p className="mt-1 text-xs text-[#5E5853]">
                切换直达部位后可实时生成对应 ?ref={payload.referralCode} 二维码，长按或点击下载。
              </p>

              <select
                value={selectedQrUrl || payload.mainUrl}
                onChange={(e) => setSelectedQrUrl(e.target.value)}
                aria-label="选择二维码落地页"
                className="mt-3 w-full rounded-xl border border-[#E7E1DD] bg-[#FAF8F5] px-3 py-2 text-xs font-medium text-[#211D1B] outline-none focus:border-[#BB4D4D]"
              >
                {qrOptions.map((opt) => (
                  <option key={opt.id} value={opt.url}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <div className="mt-4 flex flex-col items-center rounded-2xl border border-[#E7E1DD] bg-white p-4">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`AnatoFlow QR ${payload.referralCode}`}
                    className="h-44 w-44 rounded-lg border border-[#E7E1DD]"
                  />
                ) : (
                  <div className="flex h-44 w-44 items-center justify-center rounded-lg bg-[#FAF8F5] text-xs text-[#8E8781]">
                    二维码生成中…
                  </div>
                )}
                <div className="mt-2 break-all text-center font-mono text-[11px] text-[#5E5853]">
                  {selectedQrUrl ? withChannelRef(selectedQrUrl, selectedChannel) : effectiveMainUrl}
                </div>
                <button
                  type="button"
                  onClick={handleDownloadQr}
                  disabled={!qrDataUrl}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#211D1B] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#BB4D4D] disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>下载高清二维码 PNG</span>
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E7E1DD] bg-white p-5 shadow-sm lg:col-span-7">
              <h2 className="text-base font-extrabold text-[#211D1B]">
                四、3 天极简投放推进节奏
              </h2>
              <div className="mt-4 space-y-3">
                {payload.launchSteps.map((step) => (
                  <div
                    key={step.dayLabel}
                    className="rounded-xl border border-[#E7E1DD] bg-[#FAF8F5] p-4"
                  >
                    <div className="font-mono text-[11px] font-bold text-[#BB4D4D]">
                      {step.dayLabel}
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-[#211D1B]">{step.title}</div>
                    <p className="mt-1 text-xs leading-relaxed text-[#5E5853]">{step.action}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
