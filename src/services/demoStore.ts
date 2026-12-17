import {
  AFDIAN_PLAN_IDS,
  AMBASSADOR_COMMISSION_RATE,
  buildAfdianCheckoutUrl,
  EXAM_SPRINT_PRICING,
  PLAN_PRICING,
  isAdminUser,
  type AdminOverview,
  type ChannelMetric,
  type CreemStatusResponse,
  type Currency,
  type OrderRecord,
  type OrderStatus,
  type PaymentMethod,
  type PlanTier,
  type RedemptionCodeRecord,
  type UserProfile,
  type UserRole,
} from '../types/auth';

const STORAGE_KEY = 'anatoflow_store_v1';

interface DemoUserRecord extends UserProfile {
  password: string;
}

interface DemoRedemptionUsage {
  id: string;
  codeId: string;
  userId: string;
  redeemedAt: string;
}

interface DemoStoreState {
  version: 1;
  currentUserId: string | null;
  users: DemoUserRecord[];
  codes: RedemptionCodeRecord[];
  orders: OrderRecord[];
  redemptions: DemoRedemptionUsage[];
}

function createInitialState(): DemoStoreState {
  const now = Date.now();
  const daysAgo = (days: number) => new Date(now - days * 86_400_000).toISOString();

  return {
    version: 1,
    currentUserId: null,
    users: [
      {
        id: 'usr-founder-01',
        email: 'founder@anatoflow.com',
        password: 'kine123456',
        nickname: 'AnatoFlow Founder',
        role: 'super_admin',
        plan: 'pro',
        planExpiresAt: null,
        referredBy: null,
        referralCode: 'founder',
        createdAt: daysAgo(45),
      },
      {
        id: 'usr-bsu-fjh',
        email: 'fanjunhua@bsu.edu.cn',
        password: 'bsu123456',
        nickname: '范俊华 (北体大)',
        role: 'admin',
        plan: 'pro',
        planExpiresAt: null,
        referredBy: 'founder',
        referralCode: 'bsu-fjh',
        createdAt: daysAgo(30),
      },
      {
        id: 'usr-bsu-zw',
        email: 'zhangwei@bsu.edu.cn',
        password: '123456',
        nickname: '张伟 · 运动人体科学',
        role: 'user',
        plan: 'pro',
        planExpiresAt: null,
        referredBy: 'bsu-fjh',
        referralCode: 'zw-bsu24',
        createdAt: daysAgo(12),
      },
      {
        id: 'usr-bsu-ly',
        email: 'linyue@bsu.edu.cn',
        password: '123456',
        nickname: '林悦 · 体能训练',
        role: 'user',
        plan: 'free',
        planExpiresAt: null,
        referredBy: 'bsu-fjh',
        referralCode: 'ly-bsu24',
        createdAt: daysAgo(3),
      },
    ],
    codes: [
      {
        id: 'code-bsu-2026',
        code: 'BSU2026',
        codeType: 'discount',
        plan: 'pro',
        durationDays: null,
        discountRmb: 30,
        maxUses: 500,
        usedCount: 2,
        channelTag: 'bsu-fjh',
        createdBy: 'usr-bsu-fjh',
        isActive: true,
        createdAt: daysAgo(28),
      },
      {
        id: 'code-bsu-try7',
        code: 'BSU-TRY7-2026',
        codeType: 'activate',
        plan: 'pro',
        durationDays: 7,
        discountRmb: 0,
        maxUses: 100,
        usedCount: 1,
        channelTag: 'bsu-fjh',
        createdBy: 'usr-bsu-fjh',
        isActive: true,
        createdAt: daysAgo(20),
      },
      {
        id: 'code-bsu-vip01',
        code: 'BSU-PRO-VIP01',
        codeType: 'activate',
        plan: 'pro',
        durationDays: null,
        discountRmb: 0,
        maxUses: 10,
        usedCount: 0,
        channelTag: 'bsu-fjh',
        createdBy: 'usr-bsu-fjh',
        isActive: true,
        createdAt: daysAgo(15),
      },
    ],
    orders: [
      {
        id: 'ord-seed-001',
        outTradeNo: 'KA20261124001',
        userId: 'usr-bsu-zw',
        userEmail: 'zhangwei@bsu.edu.cn',
        userNickname: '张伟 · 运动人体科学',
        plan: 'pro',
        amountRmb: 69,
        currency: 'CNY',
        paymentMethod: 'wechat_manual',
        status: 'paid',
        referralCode: 'bsu-fjh',
        commissionRmb: 24,
        note: '使用优惠码 BSU2026（立减 ¥30）· 北体大运动人体科学',
        createdAt: daysAgo(11),
        paidAt: daysAgo(11),
      },
      {
        id: 'ord-seed-002',
        outTradeNo: 'KA20261204002',
        userId: 'usr-bsu-ly',
        userEmail: 'linyue@bsu.edu.cn',
        userNickname: '林悦 · 体能训练',
        plan: 'pro',
        amountRmb: 69,
        currency: 'CNY',
        paymentMethod: 'wechat_manual',
        status: 'pending',
        referralCode: 'bsu-fjh',
        commissionRmb: 24,
        note: '微信尾号 8832 · 北体大24级体能',
        createdAt: daysAgo(1),
        paidAt: null,
      },
    ],
    redemptions: [],
  };
}

function loadStore(): DemoStoreState {
  if (typeof window === 'undefined') {
    return createInitialState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      saveStore(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<DemoStoreState>;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.users)) {
      const initial = createInitialState();
      saveStore(initial);
      return initial;
    }
    return {
      version: 1,
      currentUserId: parsed.currentUserId ?? null,
      users: parsed.users,
      codes: Array.isArray(parsed.codes) ? parsed.codes : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      redemptions: Array.isArray(parsed.redemptions) ? parsed.redemptions : [],
    };
  } catch {
    const initial = createInitialState();
    saveStore(initial);
    return initial;
  }
}

function saveStore(state: DemoStoreState): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function toPublicUser(record: DemoUserRecord): UserProfile {
  const { password: _password, ...profile } = record;
  return profile;
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

function generateRandomCodeSuffix(length = 4): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < length; i += 1) {
    result += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return result;
}

function generateUserReferralCode(email: string, existingCodes: Set<string>): string {
  const base = email
    .split('@')[0]
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 8) || 'kine';
  let candidate = `${base}-${generateRandomCodeSuffix(4).toLowerCase()}`;
  while (existingCodes.has(candidate)) {
    candidate = `${base}-${generateRandomCodeSuffix(4).toLowerCase()}`;
  }
  return candidate;
}

function requireCurrentUser(state: DemoStoreState): DemoUserRecord {
  if (!state.currentUserId) {
    throw new Error('请先登录后再继续操作 / Please sign in first');
  }
  const user = state.users.find((u) => u.id === state.currentUserId);
  if (!user) {
    throw new Error('登录状态已失效，请重新登录 / Session expired');
  }
  return user;
}

function requireAdminUser(state: DemoStoreState): DemoUserRecord {
  const user = requireCurrentUser(state);
  if (!isAdminUser(toPublicUser(user))) {
    throw new Error('需要管理员权限 / Admin permission required');
  }
  return user;
}

function computePlanExpiry(existingExpiresAt: string | null, durationDays: number | null): string | null {
  if (durationDays === null) {
    return null;
  }
  const nowMs = Date.now();
  const baseMs =
    existingExpiresAt && new Date(existingExpiresAt).getTime() > nowMs
      ? new Date(existingExpiresAt).getTime()
      : nowMs;
  return new Date(baseMs + durationDays * 86_400_000).toISOString();
}

function upgradeUserPlan(
  user: DemoUserRecord,
  targetPlan: PlanTier,
  durationDays: number | null,
): void {
  if (targetPlan === 'free') return;

  if (targetPlan === 'creator') {
    user.plan = 'creator';
    user.planExpiresAt = computePlanExpiry(user.planExpiresAt, durationDays);
    return;
  }

  // targetPlan === 'pro'
  if (user.plan === 'creator') {
    if (durationDays === null) {
      user.planExpiresAt = null;
    }
    return;
  }

  user.plan = 'pro';
  user.planExpiresAt =
    durationDays === null
      ? null
      : computePlanExpiry(user.planExpiresAt, durationDays);
}

export async function demoLogin(
  email: string,
  password: string,
): Promise<{ user: UserProfile }> {
  const store = loadStore();
  const normalizedEmail = email.trim().toLowerCase();
  const user = store.users.find((u) => u.email.toLowerCase() === normalizedEmail);

  if (!user || user.password !== password) {
    throw new Error('邮箱或密码不正确 / Invalid email or password');
  }

  store.currentUserId = user.id;
  saveStore(store);
  return { user: toPublicUser(user) };
}

export async function demoRegister(params: {
  email: string;
  password: string;
  nickname: string;
  referralCode?: string | null;
  adminInviteCode?: string;
}): Promise<{ user: UserProfile }> {
  const store = loadStore();
  const normalizedEmail = params.email.trim().toLowerCase();
  const nickname = params.nickname.trim();

  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new Error('请输入有效的邮箱地址 / Please enter a valid email address');
  }
  if (!params.password || params.password.length < 6) {
    throw new Error('密码长度至少为 6 位 / Password must be at least 6 characters');
  }
  if (!nickname) {
    throw new Error('请填写昵称或姓名 / Please enter a display name');
  }

  const duplicate = store.users.some((u) => u.email.toLowerCase() === normalizedEmail);
  if (duplicate) {
    throw new Error('该邮箱已注册，请直接登录 / Email is already registered');
  }

  let role: UserRole = 'user';
  let plan: PlanTier = 'pro';
  let planExpiresAt: string | null = computePlanExpiry(null, 3);
  const existingRefCodes = new Set(store.users.map((u) => u.referralCode));
  let ownReferralCode = generateUserReferralCode(normalizedEmail, existingRefCodes);

  const invite = params.adminInviteCode?.trim().toUpperCase();
  if (invite) {
    if (invite === 'ANATOFLOW-FOUNDER-ADMIN' || invite === 'KINE-FOUNDER-ADMIN') {
      role = 'super_admin';
      plan = 'pro';
      planExpiresAt = null;
    } else if (invite === 'BSU-FANJUNHUA-ADMIN') {
      role = 'admin';
      plan = 'pro';
      planExpiresAt = null;
      ownReferralCode = 'bsu-fjh';
    } else {
      throw new Error(
        '管理员 / 合伙人激活码无效 / Invalid admin or partner invite code',
      );
    }
  }

  const referredBy = params.referralCode?.trim() || null;

  const newUser: DemoUserRecord = {
    id: generateId('usr'),
    email: normalizedEmail,
    password: params.password,
    nickname,
    role,
    plan,
    planExpiresAt,
    referredBy,
    referralCode: ownReferralCode,
    createdAt: new Date().toISOString(),
  };

  if (referredBy) {
    const referrer = store.users.find(
      (u) => u.referralCode.toLowerCase() === referredBy.toLowerCase(),
    );
    if (
      referrer &&
      referrer.id !== newUser.id &&
      (referrer.plan === 'free' || referrer.planExpiresAt !== null)
    ) {
      const nowMs = Date.now();
      const maxCapMs = nowMs + 14 * 86_400_000;
      const currentMs = referrer.planExpiresAt ? new Date(referrer.planExpiresAt).getTime() : 0;
      const baseMs = Math.max(nowMs, Number.isFinite(currentMs) ? currentMs : 0);
      referrer.plan = 'pro';
      referrer.planExpiresAt = new Date(Math.min(maxCapMs, baseMs + 3 * 86_400_000)).toISOString();
    }
  }

  store.users.unshift(newUser);
  store.currentUserId = newUser.id;
  saveStore(store);
  return { user: toPublicUser(newUser) };
}

export async function demoLogout(): Promise<void> {
  const store = loadStore();
  store.currentUserId = null;
  saveStore(store);
}

export async function demoDeleteAccount(password: string): Promise<void> {
  const store = loadStore();
  const user = requireCurrentUser(store);
  if (user.password !== password) {
    throw new Error('密码不正确 / Incorrect password');
  }
  store.users = store.users.filter((u) => u.id !== user.id);
  store.orders = store.orders.filter((o) => o.userId !== user.id);
  store.redemptions = store.redemptions.filter((r) => r.userId !== user.id);
  store.currentUserId = null;
  saveStore(store);
}

export async function demoGetMe(): Promise<{ user: UserProfile | null }> {
  const store = loadStore();
  if (!store.currentUserId) {
    return { user: null };
  }
  const user = store.users.find((u) => u.id === store.currentUserId);
  if (!user) {
    store.currentUserId = null;
    saveStore(store);
    return { user: null };
  }
  const publicUser = toPublicUser(user);
  publicUser.invitedCount = store.users.filter(
    (u) => u.referredBy?.toLowerCase() === user.referralCode.toLowerCase(),
  ).length;
  return { user: publicUser };
}

export async function demoValidateDiscountCode(code: string): Promise<{
  valid: boolean;
  code?: RedemptionCodeRecord;
  message?: string;
}> {
  const store = loadStore();
  const normalized = code.trim().toUpperCase();
  if (!normalized) {
    return { valid: false, message: '请输入优惠码 / Please enter a discount code' };
  }

  const record = store.codes.find((c) => c.code.toUpperCase() === normalized);
  if (!record) {
    return { valid: false, message: '优惠码不存在 / Code not found' };
  }
  if (!record.isActive) {
    return { valid: false, message: '该优惠码已停用 / Code is inactive' };
  }
  if (record.usedCount >= record.maxUses) {
    return { valid: false, message: '该优惠码已达到使用上限 / Code usage limit reached' };
  }
  if (record.codeType !== 'discount') {
    return {
      valid: false,
      message: '该码为直充激活码，请在「兑换码激活」入口直接使用',
    };
  }

  return {
    valid: true,
    code: { ...record },
    message: `优惠码已生效：立减 ¥${record.discountRmb}`,
  };
}

export async function demoRedeemCode(
  code: string,
): Promise<{ user: UserProfile; code: RedemptionCodeRecord }> {
  const store = loadStore();
  const user = requireCurrentUser(store);
  const normalized = code.trim().toUpperCase();

  if (!normalized) {
    throw new Error('请输入兑换码 / Please enter a redemption code');
  }

  const codeRecord = store.codes.find((c) => c.code.toUpperCase() === normalized);
  if (!codeRecord) {
    throw new Error('兑换码不存在或拼写有误 / Redemption code not found');
  }
  if (!codeRecord.isActive) {
    throw new Error('该兑换码已被管理员停用 / Redemption code is disabled');
  }
  if (codeRecord.usedCount >= codeRecord.maxUses) {
    throw new Error('该兑换码名额已用完 / Redemption code limit reached');
  }
  if (codeRecord.codeType === 'discount') {
    throw new Error(
      `「${codeRecord.code}」为下单立减 ¥${codeRecord.discountRmb} 优惠码，请在购买弹窗的优惠码栏填写`,
    );
  }

  const alreadyUsed = store.redemptions.some(
    (r) => r.codeId === codeRecord.id && r.userId === user.id,
  );
  if (alreadyUsed) {
    throw new Error('您已使用过该兑换码 / You have already redeemed this code');
  }

  upgradeUserPlan(user, codeRecord.plan, codeRecord.durationDays);
  if (!user.referredBy && codeRecord.channelTag) {
    user.referredBy = codeRecord.channelTag;
  }

  codeRecord.usedCount += 1;
  store.redemptions.push({
    id: generateId('rdm'),
    codeId: codeRecord.id,
    userId: user.id,
    redeemedAt: new Date().toISOString(),
  });

  saveStore(store);
  return {
    user: toPublicUser(user),
    code: { ...codeRecord },
  };
}

export async function demoGetCreemStatus(): Promise<CreemStatusResponse> {
  return {
    configured: false,
    mode: 'unconfigured',
    plans: {
      sprint14: false,
      pro: false,
      creator: false,
    },
  };
}

export async function demoCreateOrder(params: {
  plan: Exclude<PlanTier, 'free'>;
  currency: Currency;
  paymentMethod: PaymentMethod;
  discountCode?: string;
  durationDays?: number;
  note?: string;
}): Promise<{ order: OrderRecord; user?: UserProfile; checkoutUrl?: string }> {
  const store = loadStore();
  const user = requireCurrentUser(store);

  const isCreem = params.paymentMethod === 'creem';
  const effectiveCurrency: Currency = isCreem ? 'USD' : params.currency;
  const isSprint14 =
    params.plan === 'pro' &&
    params.durationDays === EXAM_SPRINT_PRICING.durationDays;

  const pricing = PLAN_PRICING[params.plan];
  let amountRmb = isSprint14
    ? effectiveCurrency === 'USD'
      ? Math.round(EXAM_SPRINT_PRICING.usd * 7.2)
      : EXAM_SPRINT_PRICING.rmb
    : effectiveCurrency === 'USD'
      ? Math.round(pricing.usd * 7.2)
      : pricing.rmb;

  let appliedDiscount: RedemptionCodeRecord | undefined;
  if (!isCreem && !isSprint14 && params.discountCode?.trim()) {
    const normalized = params.discountCode.trim().toUpperCase();
    const found = store.codes.find((c) => c.code.toUpperCase() === normalized);
    if (!found || !found.isActive || found.usedCount >= found.maxUses) {
      throw new Error('优惠码无效或已达到使用上限 / Invalid or exhausted discount code');
    }
    if (found.codeType !== 'discount') {
      throw new Error('该兑换码不是优惠抵扣码 / Code is not a discount code');
    }
    appliedDiscount = found;
    amountRmb = Math.max(0, amountRmb - found.discountRmb);
    found.usedCount += 1;
  }

  const referralCode = appliedDiscount?.channelTag || user.referredBy || null;
  if (!user.referredBy && referralCode) {
    user.referredBy = referralCode;
  }

  const commissionRmb = referralCode
    ? Math.round(amountRmb * AMBASSADOR_COMMISSION_RATE)
    : 0;

  const isManualPending = params.paymentMethod === 'wechat_manual';
  const nowIso = new Date().toISOString();
  const noteParts: string[] = [];
  if (isSprint14) {
    noteParts.push('Sprint14d');
  }
  if (appliedDiscount) {
    noteParts.push(`优惠码 ${appliedDiscount.code} (-¥${appliedDiscount.discountRmb})`);
  }
  if (params.note?.trim()) {
    noteParts.push(params.note.trim());
  }
  if (isCreem) {
    const amountUsd = isSprint14 ? EXAM_SPRINT_PRICING.usd : pricing.usd;
    noteParts.push(`USD $${amountUsd}`);
  }

  const order: OrderRecord = {
    id: generateId('ord'),
    outTradeNo: `KA${Date.now().toString().slice(-8)}${Math.floor(100 + Math.random() * 900)}`,
    userId: user.id,
    userEmail: user.email,
    userNickname: user.nickname,
    plan: params.plan,
    amountRmb,
    currency: effectiveCurrency,
    paymentMethod: params.paymentMethod,
    status: isManualPending ? 'pending' : 'paid',
    referralCode,
    commissionRmb,
    note: noteParts.join(' · '),
    createdAt: nowIso,
    paidAt: isManualPending ? null : nowIso,
  };

  store.orders.unshift(order);

  let updatedUser: UserProfile | undefined;
  if (!isManualPending) {
    upgradeUserPlan(user, params.plan, isSprint14 ? EXAM_SPRINT_PRICING.durationDays : null);
    updatedUser = toPublicUser(user);
  }

  let checkoutUrl: string | undefined;
  if (params.paymentMethod === 'afdian') {
    const planId = isSprint14
      ? AFDIAN_PLAN_IDS.sprint14
      : params.plan === 'creator'
        ? AFDIAN_PLAN_IDS.creator
        : amountRmb <= 69
          ? AFDIAN_PLAN_IDS.proCampus
          : AFDIAN_PLAN_IDS.proStandard;
    checkoutUrl = buildAfdianCheckoutUrl({
      planId,
      customOrderId: order.outTradeNo,
      remark: user.email,
    });
  } else if (isCreem) {
    checkoutUrl = '#demo-creem-checkout';
  }

  saveStore(store);
  return { order: { ...order }, user: updatedUser, checkoutUrl };
}

export async function demoAdminGetOverview(): Promise<AdminOverview> {
  const store = loadStore();
  requireAdminUser(store);

  const paidOrdersList = store.orders.filter((o) => o.status === 'paid');
  const pendingOrdersList = store.orders.filter((o) => o.status === 'pending');

  const channelNames = new Set<string>();
  for (const u of store.users) {
    if (u.referredBy) channelNames.add(u.referredBy);
  }
  for (const o of store.orders) {
    if (o.referralCode) channelNames.add(o.referralCode);
  }
  for (const c of store.codes) {
    if (c.channelTag) channelNames.add(c.channelTag);
  }

  const channelBreakdown: ChannelMetric[] = Array.from(channelNames)
    .map((channel) => {
      const registrations = store.users.filter((u) => u.referredBy === channel).length;
      const channelPaidOrders = paidOrdersList.filter(
        (o) => o.referralCode === channel,
      );
      return {
        channel,
        registrations,
        paidOrders: channelPaidOrders.length,
        revenueRmb: channelPaidOrders.reduce((sum, o) => sum + o.amountRmb, 0),
        commissionRmb: channelPaidOrders.reduce((sum, o) => sum + o.commissionRmb, 0),
      };
    })
    .sort((a, b) => b.revenueRmb - a.revenueRmb || b.registrations - a.registrations);

  return {
    storageMode: 'demo',
    totalUsers: store.users.length,
    proUsers: store.users.filter((u) => u.plan === 'pro').length,
    creatorUsers: store.users.filter((u) => u.plan === 'creator').length,
    pendingOrders: pendingOrdersList.length,
    paidOrders: paidOrdersList.length,
    totalRevenueRmb: paidOrdersList.reduce((sum, o) => sum + o.amountRmb, 0),
    totalCommissionRmb: paidOrdersList.reduce((sum, o) => sum + o.commissionRmb, 0),
    activeCodes: store.codes.filter((c) => c.isActive).length,
    channelBreakdown,
  };
}

export async function demoAdminGetUsers(
  query?: string,
): Promise<{ users: UserProfile[] }> {
  const store = loadStore();
  requireAdminUser(store);

  const q = query?.trim().toLowerCase();
  const filtered = q
    ? store.users.filter(
        (u) =>
          u.email.toLowerCase().includes(q) ||
          u.nickname.toLowerCase().includes(q) ||
          u.referralCode.toLowerCase().includes(q) ||
          (u.referredBy?.toLowerCase().includes(q) ?? false),
      )
    : store.users;

  return { users: filtered.map(toPublicUser) };
}

export async function demoAdminUpdateUser(
  userId: string,
  patch: { role?: UserRole; plan?: PlanTier; planExpiresAt?: string | null },
): Promise<{ user: UserProfile }> {
  const store = loadStore();
  requireAdminUser(store);

  const target = store.users.find((u) => u.id === userId);
  if (!target) {
    throw new Error('用户不存在 / User not found');
  }

  if (patch.role !== undefined) {
    target.role = patch.role;
  }
  if (patch.plan !== undefined) {
    target.plan = patch.plan;
  }
  if (patch.planExpiresAt !== undefined) {
    target.planExpiresAt = patch.planExpiresAt;
  }

  saveStore(store);
  return { user: toPublicUser(target) };
}

export async function demoAdminGetCodes(): Promise<{
  codes: RedemptionCodeRecord[];
}> {
  const store = loadStore();
  requireAdminUser(store);
  return { codes: store.codes.map((c) => ({ ...c })) };
}

export async function demoAdminCreateCodes(params: {
  prefix: string;
  count: number;
  codeType: 'activate' | 'discount';
  plan: PlanTier;
  durationDays: number | null;
  discountRmb: number;
  maxUses: number;
  channelTag: string;
}): Promise<{ codes: RedemptionCodeRecord[] }> {
  const store = loadStore();
  const admin = requireAdminUser(store);

  const safeCount = Math.max(1, Math.min(100, Math.floor(params.count || 1)));
  const cleanPrefix =
    params.prefix
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '') || 'KINE';
  const existingCodes = new Set(store.codes.map((c) => c.code.toUpperCase()));
  const created: RedemptionCodeRecord[] = [];
  const nowIso = new Date().toISOString();

  for (let i = 0; i < safeCount; i += 1) {
    let codeStr =
      safeCount === 1 && !existingCodes.has(cleanPrefix)
        ? cleanPrefix
        : `${cleanPrefix}-${generateRandomCodeSuffix(4)}`;
    while (existingCodes.has(codeStr)) {
      codeStr = `${cleanPrefix}-${generateRandomCodeSuffix(5)}`;
    }
    existingCodes.add(codeStr);

    const record: RedemptionCodeRecord = {
      id: generateId('code'),
      code: codeStr,
      codeType: params.codeType,
      plan: params.plan,
      durationDays: params.codeType === 'activate' ? params.durationDays : null,
      discountRmb: params.codeType === 'discount' ? Math.max(0, params.discountRmb) : 0,
      maxUses: Math.max(1, params.maxUses),
      usedCount: 0,
      channelTag: params.channelTag.trim(),
      createdBy: admin.id,
      isActive: true,
      createdAt: nowIso,
    };

    created.push(record);
    store.codes.unshift(record);
  }

  saveStore(store);
  return { codes: created };
}

export async function demoAdminToggleCode(
  codeId: string,
  isActive: boolean,
): Promise<{ code: RedemptionCodeRecord }> {
  const store = loadStore();
  requireAdminUser(store);

  const codeRecord = store.codes.find((c) => c.id === codeId);
  if (!codeRecord) {
    throw new Error('兑换码不存在 / Redemption code not found');
  }

  codeRecord.isActive = isActive;
  saveStore(store);
  return { code: { ...codeRecord } };
}

export async function demoAdminGetOrders(
  status?: OrderStatus | 'all',
): Promise<{ orders: OrderRecord[] }> {
  const store = loadStore();
  requireAdminUser(store);

  const filtered =
    status && status !== 'all'
      ? store.orders.filter((o) => o.status === status)
      : store.orders;

  return {
    orders: [...filtered]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((o) => ({ ...o })),
  };
}

export async function demoAdminResolveOrder(
  orderId: string,
  action: 'approve' | 'reject',
): Promise<{ order: OrderRecord }> {
  const store = loadStore();
  requireAdminUser(store);

  const order = store.orders.find((o) => o.id === orderId);
  if (!order) {
    throw new Error('订单不存在 / Order not found');
  }

  if (action === 'approve') {
    order.status = 'paid';
    order.paidAt = new Date().toISOString();
    if (order.referralCode && order.commissionRmb === 0) {
      order.commissionRmb = Math.round(order.amountRmb * AMBASSADOR_COMMISSION_RATE);
    }
    const targetUser = store.users.find((u) => u.id === order.userId);
    if (targetUser) {
      const isSprint14 = order.note.includes('Sprint14d');
      upgradeUserPlan(
        targetUser,
        order.plan,
        isSprint14 ? EXAM_SPRINT_PRICING.durationDays : null,
      );
    }
  } else {
    order.status = 'rejected';
  }

  saveStore(store);
  return { order: { ...order } };
}
