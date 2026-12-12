import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Cloud,
  Copy,
  Database,
  KeyRound,
  PauseCircle,
  PlayCircle,
  Receipt,
  RefreshCw,
  Search,
  Share2,
  Shield,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  apiAdminCreateCodes,
  apiAdminGetCodes,
  apiAdminGetOrders,
  apiAdminGetOverview,
  apiAdminGetUsers,
  apiAdminResolveOrder,
  apiAdminToggleCode,
  apiAdminUpdateUser,
} from '../../services/authApi';
import type { Lang } from '../../types/anatomy';
import { PromoPosterGenerator } from './PromoPosterGenerator';
import {
  AMBASSADOR_COMMISSION_RATE,
  type AdminOverview,
  type OrderRecord,
  type OrderStatus,
  type PlanTier,
  type RedemptionCodeRecord,
  type UserProfile,
  type UserRole,
} from '../../types/auth';

interface AdminDashboardModalProps {
  lang: Lang;
}

type AdminTab = 'overview' | 'users' | 'codes' | 'orders';
type CodePreset = 'trial_7d' | 'sprint_14d' | 'pro_lifetime' | 'creator_lifetime' | 'discount_30';
type OrderFilter = 'all' | 'pending' | 'paid';

const CODE_PRESET_CONFIG: Record<
  CodePreset,
  {
    label: string;
    codeType: 'activate' | 'discount';
    plan: PlanTier;
    durationDays: number | null;
    discountRmb: number;
  }
> = {
  trial_7d: {
    label: '7天体验码 (Pro 7天)',
    codeType: 'activate',
    plan: 'pro',
    durationDays: 7,
    discountRmb: 0,
  },
  sprint_14d: {
    label: '14天期末冲刺码 (Pro 14天)',
    codeType: 'activate',
    plan: 'pro',
    durationDays: 14,
    discountRmb: 0,
  },
  pro_lifetime: {
    label: 'Pro 永久激活码',
    codeType: 'activate',
    plan: 'pro',
    durationDays: null,
    discountRmb: 0,
  },
  creator_lifetime: {
    label: 'Creator 永久激活码',
    codeType: 'activate',
    plan: 'creator',
    durationDays: null,
    discountRmb: 0,
  },
  discount_30: {
    label: '¥30 折扣码 (如 BSU2026)',
    codeType: 'discount',
    plan: 'pro',
    durationDays: null,
    discountRmb: 30,
  },
};

export function AdminDashboardModal({ lang }: AdminDashboardModalProps) {
  const {
    user,
    isAdmin,
    storageMode,
    adminModalOpen,
    closeAdminModal,
    refreshUser,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Overview state
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Users state
  const [userQuery, setUserQuery] = useState('');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  // Codes state
  const [codes, setCodes] = useState<RedemptionCodeRecord[]>([]);
  const [codePrefix, setCodePrefix] = useState('BSU');
  const [codeCount, setCodeCount] = useState(5);
  const [codePreset, setCodePreset] = useState<CodePreset>('trial_7d');
  const [codeMaxUses, setCodeMaxUses] = useState(1);
  const [codeChannelTag, setCodeChannelTag] = useState('bsu-fjh');
  const [creatingCodes, setCreatingCodes] = useState(false);

  // Orders state
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('all');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [resolvingOrderId, setResolvingOrderId] = useState<string | null>(null);

  const flashMessage = useCallback(
    (type: 'success' | 'error', text: string) => {
      setActionMessage({ type, text });
    },
    [],
  );

  const loadOverview = useCallback(async () => {
    const data = await apiAdminGetOverview();
    setOverview(data);
  }, []);

  const loadUsers = useCallback(async (q?: string) => {
    const res = await apiAdminGetUsers(q);
    setUsers(res.users);
  }, []);

  const loadCodes = useCallback(async () => {
    const res = await apiAdminGetCodes();
    setCodes(res.codes);
  }, []);

  const loadOrders = useCallback(async (filter: OrderFilter) => {
    const statusParam: OrderStatus | 'all' = filter;
    const res = await apiAdminGetOrders(statusParam);
    setOrders(res.orders);
  }, []);

  const refreshActiveTab = useCallback(
    async (tab: AdminTab) => {
      setLoading(true);
      try {
        if (tab === 'overview') {
          await loadOverview();
        } else if (tab === 'users') {
          await loadUsers(userQuery);
        } else if (tab === 'codes') {
          await loadCodes();
        } else if (tab === 'orders') {
          await loadOrders(orderFilter);
        }
      } catch (err) {
        flashMessage(
          'error',
          err instanceof Error ? err.message : '加载管理数据失败',
        );
      } finally {
        setLoading(false);
      }
    },
    [
      loadOverview,
      loadUsers,
      loadCodes,
      loadOrders,
      userQuery,
      orderFilter,
      flashMessage,
    ],
  );

  useEffect(() => {
    if (!adminModalOpen || !isAdmin) return;
    setActionMessage(null);
    void refreshActiveTab(activeTab);
  }, [adminModalOpen, isAdmin, activeTab, refreshActiveTab]);

  useEffect(() => {
    if (!adminModalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeAdminModal();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [adminModalOpen, closeAdminModal]);

  useEffect(() => {
    if (user?.referralCode) {
      setCodeChannelTag(user.referralCode);
    }
  }, [user?.referralCode]);

  if (!adminModalOpen || !isAdmin || !user) {
    return null;
  }

  const effectiveMode = overview?.storageMode ?? storageMode;
  const referralUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/zh?ref=${user.referralCode}`
      : `https://anatoflow.com/zh?ref=${user.referralCode}`;

  const bsuPromoScript = `整理运动解剖和康复实操时发现一个超顺手的随身动态图谱小手册，手机浏览器打开还能存桌面离线查看👇
刚更新了咱们最常用的【肩胛胸壁复合体(2:1节律)、肩袖四肌防撞击、髋关节(臀中肌/髋铰链)、踝关节防崴脚】实时力学动图！可以直接拖进度条看肌肉向心/离心发力，而且每块肌肉下面都有【体表触诊 + 常见代偿 + 1分钟筛查 + 激活强化动作】，平时健身房带课或康复实践随时翻太方便了。
前3组基础肌肉直接免费试玩，长按/扫海报二维码或浏览器访问：${referralUrl}
评论区扣“蹲”或私我领限量【7天全站Pro体验码】，用北体专属优惠码【BSU2026】永久买断立减 ¥30（仅 ¥69），5人宿舍拼团低至 ¥49/人～`;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      flashMessage('error', '复制失败，请手动选中复制');
    }
  };

  const handleUserSearch = (e: React.FormEvent) => {
    e.preventDefault();
    void refreshActiveTab('users');
  };

  const handleUpdateUser = async (
    targetUserId: string,
    patch: { role?: UserRole; plan?: PlanTier; planExpiresAt?: string | null },
  ) => {
    setUpdatingUserId(targetUserId);
    try {
      const res = await apiAdminUpdateUser(targetUserId, patch);
      setUsers((prev) =>
        prev.map((item) => (item.id === targetUserId ? res.user : item)),
      );
      await loadOverview();
      if (targetUserId === user.id) {
        await refreshUser();
      }
      flashMessage('success', `已更新用户 ${res.user.nickname} 的权限/套餐`);
    } catch (err) {
      flashMessage(
        'error',
        err instanceof Error ? err.message : '更新用户失败',
      );
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleCreateCodes = async (e: React.FormEvent) => {
    e.preventDefault();
    const preset = CODE_PRESET_CONFIG[codePreset];
    const safeCount = Math.max(1, Math.min(20, Math.floor(codeCount) || 1));
    setCreatingCodes(true);
    try {
      const res = await apiAdminCreateCodes({
        prefix: codePrefix.trim() || 'BSU',
        count: safeCount,
        codeType: preset.codeType,
        plan: preset.plan,
        durationDays: preset.durationDays,
        discountRmb: preset.discountRmb,
        maxUses: Math.max(1, Math.floor(codeMaxUses) || 1),
        channelTag: codeChannelTag.trim() || user.referralCode,
      });
      setCodes((prev) => [...res.codes, ...prev]);
      await loadOverview();
      flashMessage(
        'success',
        `成功批量生成 ${res.codes.length} 个「${preset.label}」`,
      );
    } catch (err) {
      flashMessage(
        'error',
        err instanceof Error ? err.message : '生成兑换码失败',
      );
    } finally {
      setCreatingCodes(false);
    }
  };

  const handleToggleCode = async (record: RedemptionCodeRecord) => {
    try {
      const res = await apiAdminToggleCode(record.id, !record.isActive);
      setCodes((prev) =>
        prev.map((c) => (c.id === record.id ? res.code : c)),
      );
      await loadOverview();
      flashMessage(
        'success',
        `${res.code.code} 已${res.code.isActive ? '启用' : '暂停'}`,
      );
    } catch (err) {
      flashMessage(
        'error',
        err instanceof Error ? err.message : '切换兑换码状态失败',
      );
    }
  };

  const handleResolveOrder = async (
    order: OrderRecord,
    action: 'approve' | 'reject',
  ) => {
    setResolvingOrderId(order.id);
    try {
      const res = await apiAdminResolveOrder(order.id, action);
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? res.order : o)),
      );
      await loadOverview();
      if (order.userId === user.id) {
        await refreshUser();
      }
      flashMessage(
        'success',
        action === 'approve'
          ? `已确认收款并开通 ${order.userEmail} 的 ${order.plan.toUpperCase()} 权限`
          : `已驳回订单 ${order.outTradeNo}`,
      );
    } catch (err) {
      flashMessage(
        'error',
        err instanceof Error ? err.message : '处理订单失败',
      );
    } finally {
      setResolvingOrderId(null);
    }
  };

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof BarChart3 }> = [
    { id: 'overview', label: '概览与北体推广', icon: BarChart3 },
    { id: 'users', label: '用户与权限', icon: Users },
    { id: 'codes', label: '发码工坊', icon: KeyRound },
    { id: 'orders', label: '订单审核', icon: Receipt },
  ];

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-[#151210]/75 p-2.5 backdrop-blur-sm sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAdminModal();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'zh' ? 'AnatoFlow 管理控制台' : 'AnatoFlow Admin Console'}
    >
      <div className="flex max-h-[93vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#36302B] bg-[#F8F7F6] shadow-2xl">
        {/* Dark Editorial Top Header */}
        <div className="border-b border-[#36302B] bg-[#1F1B18] px-5 py-4 text-white sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#3B332E] bg-[#2B2521] text-[#E67E7E]">
                <Shield className="h-4 w-4" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-base font-extrabold tracking-tight text-white sm:text-lg">
                    AnatoFlow 运营与校园大使控制台
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                      effectiveMode === 'supabase'
                        ? 'border-[#2E8B57]/60 bg-[#2E8B57]/20 text-[#7EE2A8]'
                        : 'border-[#C99A49]/50 bg-[#C99A49]/15 text-[#F6D38A]'
                    }`}
                  >
                    {effectiveMode === 'supabase' ? (
                      <>
                        <Cloud className="h-3 w-3" />
                        <span>Supabase Cloud</span>
                      </>
                    ) : (
                      <>
                        <Database className="h-3 w-3" />
                        <span>
                          Demo Local Store · 配置环境变量后自动切换云端同步
                        </span>
                      </>
                    )}
                  </span>
                </div>
                <p className="mt-0.5 font-mono text-[11px] text-[#A89F98]">
                  {lang === 'zh' ? '当前管理员' : 'Signed in as'}：{user.nickname} ({user.role}) · ref={user.referralCode}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void refreshActiveTab(activeTab)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3530] bg-[#2A2420] px-3 py-1.5 text-xs font-semibold text-[#E5DFDA] transition-colors hover:border-[#6B5F57] hover:text-white disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                />
                <span>{lang === 'zh' ? '刷新' : 'Refresh'}</span>
              </button>
              <button
                type="button"
                onClick={closeAdminModal}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#3D3530] bg-[#2A2420] text-[#E5DFDA] transition-colors hover:border-[#6B5F57] hover:text-white"
                aria-label="Close admin dashboard"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 4 Navigation Tabs */}
          <div className="mt-4 flex flex-wrap gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                    active
                      ? 'bg-[#BB4D4D] text-white shadow-sm'
                      : 'bg-[#2B2521] text-[#C8C0B9] hover:bg-[#362F2A] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {tab.id === 'orders' &&
                    overview &&
                    overview.pendingOrders > 0 && (
                      <span className="ml-1 rounded-full bg-white/20 px-1.5 py-0.2 font-mono text-[10px]">
                        {overview.pendingOrders}
                      </span>
                    )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Feedback Banner */}
        {actionMessage && (
          <div
            className={`flex items-center justify-between border-b px-5 py-2.5 text-xs font-semibold sm:px-7 ${
              actionMessage.type === 'success'
                ? 'border-[#2E8B57]/30 bg-[#EAF6EF] text-[#2E8B57]'
                : 'border-[#BB4D4D]/30 bg-[#F9ECEC] text-[#BB4D4D]'
            }`}
          >
            <span>{actionMessage.text}</span>
            <button
              type="button"
              onClick={() => setActionMessage(null)}
              className="opacity-70 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7">
          {/* TAB 1: Overview & BSU Growth */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* 4 KPI Cards */}
              <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                <div className="rounded-2xl border border-[#E7E1DD] bg-white p-4">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8E8781]">
                    总用户 · TOTAL USERS
                  </span>
                  <div className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-[#211D1B]">
                    {overview?.totalUsers ?? '—'}
                  </div>
                  <p className="mt-1 text-[11px] text-[#5E5853]">
                    注册账号总数
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E7E1DD] bg-white p-4">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8E8781]">
                    付费 Pro / Creator
                  </span>
                  <div className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-[#2E8B57]">
                    {overview
                      ? overview.proUsers + overview.creatorUsers
                      : '—'}
                  </div>
                  <p className="mt-1 text-[11px] text-[#5E5853]">
                    Pro {overview?.proUsers ?? 0} · Creator{' '}
                    {overview?.creatorUsers ?? 0}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E7E1DD] bg-white p-4">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8E8781]">
                    累计成交额 (¥)
                  </span>
                  <div className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-[#BB4D4D]">
                    ¥{overview?.totalRevenueRmb ?? 0}
                  </div>
                  <p className="mt-1 text-[11px] text-[#5E5853]">
                    已确认收款 {overview?.paidOrders ?? 0} 笔 · 佣金 ¥
                    {overview?.totalCommissionRmb ?? 0}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E7E1DD] bg-white p-4">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8E8781]">
                    待审订单 · PENDING
                  </span>
                  <div className="mt-2 font-mono text-2xl font-extrabold tabular-nums text-[#C99A49]">
                    {overview?.pendingOrders ?? 0}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="mt-1 text-[11px] font-semibold text-[#BB4D4D] hover:underline"
                  >
                    前往审核订单 →
                  </button>
                </div>
              </div>

              {/* My Ambassador Promotion Workbench */}
              <div className="rounded-2xl border border-[#211D1B]/15 bg-[#1F1B18] p-5 text-white">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Share2 className="h-4 w-4 text-[#E67E7E]" />
                      <h3 className="text-sm font-extrabold">
                        我的专属推广工作台（{Math.round(AMBASSADOR_COMMISSION_RATE * 100)}% 推广分佣）
                      </h3>
                    </div>
                    <p className="mt-1 text-xs text-[#C2B8B0]">
                      通过下方链接注册或使用您名下优惠码下单的用户，将自动归因至{' '}
                      <code className="rounded bg-[#2E2824] px-1.5 py-0.5 font-mono text-[#F6D38A]">
                        {user.referralCode}
                      </code>
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="rounded-xl border border-[#36302B] bg-[#28231F] p-3.5 lg:col-span-6">
                    <div className="text-[11px] font-semibold text-[#A89F98]">
                      专属推广邀请链接
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={referralUrl}
                        className="flex-1 rounded-lg border border-[#3D3530] bg-[#1A1614] px-3 py-2 font-mono text-xs text-[#F5EFEA] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void copyText('ref-url', referralUrl)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#BB4D4D] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#A33D3D]"
                      >
                        {copiedKey === 'ref-url' ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>已复制</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>复制链接</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#36302B] bg-[#28231F] p-3.5 lg:col-span-6">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-[#A89F98]">
                        北体大微信群 / 小红书推广文案
                      </span>
                      <button
                        type="button"
                        onClick={() => void copyText('bsu-copy', bsuPromoScript)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#211D1B] transition-colors hover:bg-[#F7F2EF]"
                      >
                        {copiedKey === 'bsu-copy' ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#2E8B57]" />
                            <span>已复制话术</span>
                          </>
                        ) : (
                          <>
                            <ClipboardCopy className="h-3.5 w-3.5" />
                            <span>一键复制北体推广文案</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="mt-2 line-clamp-2 font-mono text-[11px] leading-relaxed text-[#D8D0C8]">
                      {bsuPromoScript}
                    </p>
                  </div>
                </div>
              </div>

              {/* Campaign Poster & Exclusive QR Code Generator */}
              <PromoPosterGenerator
                defaultRefCode={user.referralCode}
                defaultDiscountCode="BSU2026"
                onNotify={flashMessage}
              />

              {/* Channel Attribution & Commission Breakdown */}
              <div className="overflow-hidden rounded-2xl border border-[#E7E1DD] bg-white">
                <div className="flex items-center justify-between border-b border-[#E7E1DD] px-5 py-3.5">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#211D1B]">
                      渠道归因与分佣明细表（35% 校园大使分成）
                    </h3>
                    <p className="text-[11px] text-[#5E5853]">
                      实时统计各推广渠道（如 bsu-fjh）的注册人数、付费成单数与待结分佣
                    </p>
                  </div>
                  <span className="rounded-full bg-[#F8F7F6] px-2.5 py-1 font-mono text-[10px] font-semibold text-[#5E5853]">
                    活跃兑换码：{overview?.activeCodes ?? 0}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E7E1DD] bg-[#F8F7F6] font-mono text-[10px] uppercase tracking-wider text-[#8E8781]">
                      <tr>
                        <th className="px-5 py-3">渠道标识 (Channel)</th>
                        <th className="px-5 py-3">归因注册数</th>
                        <th className="px-5 py-3">付费成单数</th>
                        <th className="px-5 py-3">注册转化率</th>
                        <th className="px-5 py-3">成交金额 (¥)</th>
                        <th className="px-5 py-3">分佣 35% (¥)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7E1DD]">
                      {overview?.channelBreakdown.length ? (
                        overview.channelBreakdown.map((row) => {
                          const cvr =
                            row.registrations > 0
                              ? `${((row.paidOrders / row.registrations) * 100).toFixed(1)}%`
                              : '—';
                          return (
                          <tr key={row.channel} className="hover:bg-[#F8F7F6]/60">
                            <td className="px-5 py-3 font-mono font-bold text-[#211D1B]">
                              {row.channel}
                            </td>
                            <td className="px-5 py-3 font-mono tabular-nums text-[#5E5853]">
                              {row.registrations}
                            </td>
                            <td className="px-5 py-3 font-mono tabular-nums text-[#5E5853]">
                              {row.paidOrders}
                            </td>
                            <td className="px-5 py-3 font-mono font-semibold tabular-nums text-[#BB4D4D]">
                              {cvr}
                            </td>
                            <td className="px-5 py-3 font-mono font-semibold tabular-nums text-[#211D1B]">
                              ¥{row.revenueRmb}
                            </td>
                            <td className="px-5 py-3 font-mono font-bold tabular-nums text-[#2E8B57]">
                              ¥{row.commissionRmb}
                            </td>
                          </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-5 py-6 text-center text-xs text-[#8E8781]"
                          >
                            暂无渠道归因数据
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Users & Roles */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              <form
                onSubmit={handleUserSearch}
                className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-[#E7E1DD] bg-white p-4"
              >
                <div className="relative min-w-[220px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E8781]" />
                  <input
                    type="text"
                    value={userQuery}
                    onChange={(e) => setUserQuery(e.target.value)}
                    placeholder="搜索用户昵称、邮箱、邀请码或渠道归因 (如 bsu-fjh)..."
                    className="w-full rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] py-2 pl-9 pr-3 text-xs text-[#211D1B] placeholder:text-[#8E8781] focus:border-[#BB4D4D] focus:bg-white focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-[#211D1B] px-4 py-2 text-xs font-bold text-white hover:bg-[#3A3431]"
                >
                  搜索用户
                </button>
              </form>

              <div className="overflow-hidden rounded-2xl border border-[#E7E1DD] bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E7E1DD] bg-[#F8F7F6] font-mono text-[10px] uppercase tracking-wider text-[#8E8781]">
                      <tr>
                        <th className="px-4 py-3">用户</th>
                        <th className="px-4 py-3">来源渠道</th>
                        <th className="px-4 py-3">角色权限 (Role)</th>
                        <th className="px-4 py-3">当前套餐</th>
                        <th className="px-4 py-3">快捷开通 / 调整套餐</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7E1DD]">
                      {users.map((u) => {
                        const busy = updatingUserId === u.id;
                        return (
                          <tr key={u.id} className="hover:bg-[#F8F7F6]/60">
                            <td className="px-4 py-3">
                              <div className="font-bold text-[#211D1B]">
                                {u.nickname}
                              </div>
                              <div className="font-mono text-[11px] text-[#5E5853]">
                                {u.email}
                              </div>
                            </td>
                            <td className="px-4 py-3 font-mono text-[11px] text-[#5E5853]">
                              {u.referredBy || '—'}
                            </td>
                            <td className="px-4 py-3">
                              <select
                                value={u.role}
                                disabled={busy}
                                onChange={(e) =>
                                  void handleUpdateUser(u.id, {
                                    role: e.target.value as UserRole,
                                  })
                                }
                                className="rounded-lg border border-[#E7E1DD] bg-[#F8F7F6] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#211D1B] focus:border-[#BB4D4D] focus:outline-none"
                              >
                                <option value="user">user</option>
                                <option value="partner">partner</option>
                                <option value="admin">admin</option>
                                <option value="super_admin">super_admin</option>
                              </select>
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                                  u.plan === 'creator'
                                    ? 'bg-[#FBF4E6] text-[#9A6F24]'
                                    : u.plan === 'pro'
                                      ? 'bg-[#EAF6EF] text-[#2E8B57]'
                                      : 'bg-[#F8F7F6] text-[#8E8781]'
                                }`}
                              >
                                {u.plan}
                                {u.planExpiresAt ? ' · 限时' : ''}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void handleUpdateUser(u.id, {
                                      plan: 'pro',
                                      planExpiresAt: null,
                                    })
                                  }
                                  className="rounded-lg border border-[#2E8B57]/40 bg-[#EAF6EF] px-2.5 py-1 text-[11px] font-semibold text-[#2E8B57] hover:bg-[#DCF0E4] disabled:opacity-50"
                                >
                                  Pro 永久
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void handleUpdateUser(u.id, {
                                      plan: 'creator',
                                      planExpiresAt: null,
                                    })
                                  }
                                  className="rounded-lg border border-[#C99A49]/40 bg-[#FBF4E6] px-2.5 py-1 text-[11px] font-semibold text-[#9A6F24] hover:bg-[#F5E9CE] disabled:opacity-50"
                                >
                                  Creator
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void handleUpdateUser(u.id, {
                                      plan: 'free',
                                      planExpiresAt: null,
                                    })
                                  }
                                  className="rounded-lg border border-[#E7E1DD] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#5E5853] hover:text-[#211D1B] disabled:opacity-50"
                                >
                                  Free
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Code Studio */}
          {activeTab === 'codes' && (
            <div className="space-y-5">
              <form
                onSubmit={handleCreateCodes}
                className="rounded-2xl border border-[#E7E1DD] bg-white p-5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-[#211D1B]">
                    发码工坊 · 批量生成体验码 / 永久码 / 校园折扣码
                  </h3>
                  <span className="font-mono text-[10px] text-[#8E8781]">
                    BATCH 1–20 CODES
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#5E5853]">
                      前缀 (Prefix)
                    </label>
                    <input
                      type="text"
                      value={codePrefix}
                      onChange={(e) =>
                        setCodePrefix(e.target.value.toUpperCase())
                      }
                      placeholder="BSU"
                      className="mt-1 w-full rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] px-3 py-2 font-mono text-xs font-bold uppercase text-[#211D1B] focus:border-[#BB4D4D] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#5E5853]">
                      发码类型
                    </label>
                    <select
                      value={codePreset}
                      onChange={(e) =>
                        setCodePreset(e.target.value as CodePreset)
                      }
                      className="mt-1 w-full rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] px-3 py-2 text-xs font-semibold text-[#211D1B] focus:border-[#BB4D4D] focus:bg-white focus:outline-none"
                    >
                      <option value="trial_7d">7天体验码</option>
                      <option value="pro_lifetime">Pro永久码</option>
                      <option value="creator_lifetime">Creator永久码</option>
                      <option value="discount_30">¥30折扣码</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#5E5853]">
                      生成数量 (1–20)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={codeCount}
                      onChange={(e) =>
                        setCodeCount(
                          Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                        )
                      }
                      className="mt-1 w-full rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] px-3 py-2 font-mono text-xs text-[#211D1B] focus:border-[#BB4D4D] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#5E5853]">
                      单码可用次数 (maxUses)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      value={codeMaxUses}
                      onChange={(e) =>
                        setCodeMaxUses(Math.max(1, Number(e.target.value) || 1))
                      }
                      className="mt-1 w-full rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] px-3 py-2 font-mono text-xs text-[#211D1B] focus:border-[#BB4D4D] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#5E5853]">
                      渠道归因标签 (channelTag)
                    </label>
                    <input
                      type="text"
                      value={codeChannelTag}
                      onChange={(e) => setCodeChannelTag(e.target.value)}
                      placeholder="bsu-fjh"
                      className="mt-1 w-full rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] px-3 py-2 font-mono text-xs text-[#211D1B] focus:border-[#BB4D4D] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={creatingCodes}
                    className="inline-flex items-center gap-2 rounded-full bg-[#BB4D4D] px-5 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#A33D3D] disabled:opacity-50"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>
                      {creatingCodes ? '生成中...' : `立即生成 ${codeCount} 个兑换码`}
                    </span>
                  </button>
                </div>
              </form>

              <div className="overflow-hidden rounded-2xl border border-[#E7E1DD] bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E7E1DD] bg-[#F8F7F6] font-mono text-[10px] uppercase tracking-wider text-[#8E8781]">
                      <tr>
                        <th className="px-4 py-3">兑换码</th>
                        <th className="px-4 py-3">类型与权益</th>
                        <th className="px-4 py-3">渠道标签</th>
                        <th className="px-4 py-3">使用进度</th>
                        <th className="px-4 py-3">状态</th>
                        <th className="px-4 py-3">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7E1DD]">
                      {codes.map((c) => (
                        <tr key={c.id} className="hover:bg-[#F8F7F6]/60">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <code className="rounded bg-[#F8F7F6] px-2 py-1 font-mono text-xs font-bold text-[#211D1B]">
                                {c.code}
                              </code>
                              <button
                                type="button"
                                onClick={() => void copyText(c.id, c.code)}
                                className="inline-flex items-center gap-1 rounded-md border border-[#E7E1DD] px-2 py-0.5 text-[10px] font-semibold text-[#5E5853] hover:text-[#211D1B]"
                              >
                                {copiedKey === c.id ? (
                                  <>
                                    <Check className="h-3 w-3 text-[#2E8B57]" />
                                    <span>已复制</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" />
                                    <span>复制</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </td>
                          <td className="px-4 py-3 font-medium text-[#211D1B]">
                            {c.codeType === 'discount'
                              ? `立减 ¥${c.discountRmb} 折扣码`
                              : `${c.plan.toUpperCase()} · ${
                                  c.durationDays
                                    ? `${c.durationDays}天体验`
                                    : '永久激活'
                                }`}
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] text-[#5E5853]">
                            {c.channelTag || '—'}
                          </td>
                          <td className="px-4 py-3 font-mono tabular-nums text-[#5E5853]">
                            {c.usedCount} / {c.maxUses}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                                c.isActive
                                  ? 'bg-[#EAF6EF] text-[#2E8B57]'
                                  : 'bg-[#F8F7F6] text-[#8E8781]'
                              }`}
                            >
                              {c.isActive ? '启用中' : '已暂停'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => void handleToggleCode(c)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E7E1DD] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#211D1B] hover:border-[#BB4D4D]/40"
                            >
                              {c.isActive ? (
                                <>
                                  <PauseCircle className="h-3.5 w-3.5 text-[#C99A49]" />
                                  <span>暂停</span>
                                </>
                              ) : (
                                <>
                                  <PlayCircle className="h-3.5 w-3.5 text-[#2E8B57]" />
                                  <span>恢复</span>
                                </>
                              )}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Orders */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E7E1DD] bg-white p-4">
                <div className="flex items-center gap-2">
                  {(
                    [
                      { id: 'all', label: 'All 全部订单' },
                      { id: 'pending', label: 'Pending 待审核' },
                      { id: 'paid', label: 'Paid 已收款' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setOrderFilter(f.id)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                        orderFilter === f.id
                          ? 'bg-[#211D1B] text-white'
                          : 'bg-[#F8F7F6] text-[#5E5853] hover:text-[#211D1B]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-[11px] text-[#8E8781]">
                  共 {orders.length} 条记录
                </span>
              </div>

              <div className="space-y-3">
                {orders.length === 0 ? (
                  <div className="rounded-2xl border border-[#E7E1DD] bg-white p-8 text-center text-xs text-[#8E8781]">
                    当前筛选条件下暂无订单
                  </div>
                ) : (
                  orders.map((order) => {
                    const busy = resolvingOrderId === order.id;
                    return (
                      <div
                        key={order.id}
                        className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E7E1DD] bg-white p-4 sm:flex-row sm:items-center"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#211D1B]">
                              {order.outTradeNo}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                                order.status === 'paid'
                                  ? 'bg-[#EAF6EF] text-[#2E8B57]'
                                  : order.status === 'pending'
                                    ? 'bg-[#FBF4E6] text-[#9A6F24]'
                                    : 'bg-[#F9ECEC] text-[#BB4D4D]'
                              }`}
                            >
                              {order.status}
                            </span>
                            <span className="rounded-full bg-[#F8F7F6] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#5E5853]">
                              {order.plan} · ¥{order.amountRmb}
                            </span>
                            {order.referralCode && (
                              <span className="rounded-full bg-[#EAF1FB] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#2E66B8]">
                                渠道: {order.referralCode} (佣金 ¥
                                {order.commissionRmb})
                              </span>
                            )}
                          </div>

                          <div className="text-xs text-[#211D1B]">
                            <span className="font-semibold">
                              {order.userNickname}
                            </span>{' '}
                            <span className="font-mono text-[#5E5853]">
                              ({order.userEmail})
                            </span>
                          </div>

                          {order.note && (
                            <p className="rounded-lg bg-[#F8F7F6] px-2.5 py-1.5 text-[11px] text-[#5E5853]">
                              买家备注 / 优惠：{order.note}
                            </p>
                          )}
                        </div>

                        {order.status === 'pending' && (
                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void handleResolveOrder(order, 'approve')
                              }
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#2E8B57] px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#247246] disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>确认收款并开通</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void handleResolveOrder(order, 'reject')
                              }
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#BB4D4D]/40 bg-[#F9ECEC] px-3.5 py-2 text-xs font-bold text-[#BB4D4D] transition-colors hover:bg-[#F4DADA] disabled:opacity-50"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>驳回</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
