import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Crown,
  ExternalLink,
  Gift,
  KeyRound,
  Lock,
  LogIn,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Tag,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  apiCreateOrder,
  apiGetCreemStatus,
  apiValidateDiscountCode,
  apiVerifyGooglePlayPurchase,
} from '../../services/authApi';
import {
  acknowledgePlayPurchase,
  PLAY_FALLBACK_PRICES,
  purchasePlayProduct,
  queryPlayProducts,
  restorePlayPurchases,
  type PlayBillingProduct,
} from '../../services/playBilling';
import type { Lang } from '../../types/anatomy';
import {
  EXAM_SPRINT_PRICING,
  GOOGLE_PLAY_PACKAGE_NAME,
  GOOGLE_PLAY_PRODUCT_IDS,
  PLAN_PRICING,
  type CreemStatusResponse,
  type Currency,
  type OrderRecord,
  type PlanTier,
  type RedemptionCodeRecord,
} from '../../types/auth';
import { isAndroidNative, triggerHaptic } from '../../utils/platform';

const DEFAULT_CREEM_STATUS: CreemStatusResponse = {
  configured: false,
  mode: 'unconfigured',
  plans: {
    sprint14: false,
    pro: false,
    creator: false,
  },
};

interface UpgradeModalProps {
  lang: Lang;
}

type ActionTab = 'afdian' | 'wechat' | 'redeem' | 'group' | 'intl' | 'google_play';
type PaidPlan = Exclude<PlanTier, 'free'>;

export function UpgradeModal({ lang }: UpgradeModalProps) {
  const {
    user,
    isPro,
    isCreator,
    capturedRef,
    upgradeModalOpen,
    upgradeInitialPlan,
    upgradeReason,
    closeUpgradeModal,
    openAuthModal,
    redeemCode,
    refreshUser,
  } = useAuth();

  const isZh = lang === 'zh';
  const androidNative = isAndroidNative();
  const currency: Currency = androidNative ? 'USD' : isZh ? 'CNY' : 'USD';
  const [selectedPlan, setSelectedPlan] = useState<PaidPlan>('pro');
  const [durationMode, setDurationMode] = useState<'lifetime' | 'sprint14'>('lifetime');
  const [activeTab, setActiveTab] = useState<ActionTab>(
    androidNative ? 'google_play' : isZh ? 'afdian' : 'redeem',
  );
  const userPickedTabRef = useRef(false);

  // Google Play Billing state (native Android only)
  const [playProducts, setPlayProducts] = useState<Record<string, PlayBillingProduct>>({});
  const [purchasingPlay, setPurchasingPlay] = useState(false);
  const [restoringPlay, setRestoringPlay] = useState(false);
  const [playError, setPlayError] = useState<string | null>(null);
  const [playConfirmed, setPlayConfirmed] = useState(false);

  // Creem international checkout + polling state
  const [creemStatus, setCreemStatus] =
    useState<CreemStatusResponse>(DEFAULT_CREEM_STATUS);
  const [startingCreem, setStartingCreem] = useState(false);
  const [creemError, setCreemError] = useState<string | null>(null);
  const [creemCheckout, setCreemCheckout] = useState<{
    order: OrderRecord;
    checkoutUrl: string;
    baselinePlan: PlanTier;
    baselineExpiresAt: string | null;
  } | null>(null);
  const [creemConfirmed, setCreemConfirmed] = useState(false);
  const [checkingCreemPayment, setCheckingCreemPayment] = useState(false);

  // Afdian express checkout + polling state
  const [startingAfdian, setStartingAfdian] = useState(false);
  const [afdianError, setAfdianError] = useState<string | null>(null);
  const [afdianCheckout, setAfdianCheckout] = useState<{
    order: OrderRecord;
    checkoutUrl: string;
    baselinePlan: PlanTier;
    baselineExpiresAt: string | null;
  } | null>(null);
  const [afdianConfirmed, setAfdianConfirmed] = useState(false);
  const [checkingPayment, setCheckingPayment] = useState(false);

  // Discount code state
  const [discountInput, setDiscountInput] = useState('');
  const [appliedDiscount, setAppliedDiscount] =
    useState<RedemptionCodeRecord | null>(null);
  const [discountFeedback, setDiscountFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [validatingDiscount, setValidatingDiscount] = useState(false);

  // WeChat / Alipay manual checkout state
  const [qrChannel, setQrChannel] = useState<'wechat' | 'alipay'>('wechat');
  const [payerNote, setPayerNote] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);

  // Redeem code state
  const [redeemInput, setRedeemInput] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [redeemSuccess, setRedeemSuccess] = useState<{
    plan: PlanTier;
    durationDays: number | null;
    code: string;
  } | null>(null);

  // Group buy & email copy state
  const [copiedGroupMsg, setCopiedGroupMsg] = useState(false);
  const [copiedUserEmail, setCopiedUserEmail] = useState(false);

  useEffect(() => {
    if (!upgradeModalOpen) return;

    userPickedTabRef.current = false;
    setSelectedPlan(upgradeInitialPlan);
    setDurationMode('lifetime');
    setActiveTab(
      androidNative
        ? 'google_play'
        : lang === 'zh'
          ? 'afdian'
          : creemStatus.configured
            ? 'intl'
            : 'redeem',
    );
    setOrderError(null);
    setAfdianError(null);
    setAfdianCheckout(null);
    setAfdianConfirmed(false);
    setCreemError(null);
    setCreemCheckout(null);
    setCreemConfirmed(false);
    setPlayError(null);
    setPlayConfirmed(false);
    setRedeemError(null);
    setRedeemSuccess(null);

    if (androidNative) {
      setAppliedDiscount(null);
      setDiscountInput('');
      setDiscountFeedback(null);

      let cancelled = false;
      void queryPlayProducts().then((items) => {
        if (cancelled) return;
        const map: Record<string, PlayBillingProduct> = {};
        for (const item of items) {
          map[item.productId] = item;
        }
        setPlayProducts(map);
      });

      return () => {
        cancelled = true;
      };
    }

    if (lang !== 'zh') {
      setAppliedDiscount(null);
      setDiscountInput('');
      setDiscountFeedback(null);

      let cancelled = false;
      void apiGetCreemStatus()
        .then((status) => {
          if (cancelled) return;
          setCreemStatus(status);
          if (!userPickedTabRef.current) {
            setActiveTab(status.configured ? 'intl' : 'redeem');
          }
        })
        .catch(() => {
          // Graceful degradation when Creem status check fails
        });

      return () => {
        cancelled = true;
      };
    }

    const isBsuCampusRef = Boolean(capturedRef && /^bsu/i.test(capturedRef.trim()));
    if (!isBsuCampusRef) return;

    let cancelled = false;
    setDiscountInput('BSU2026');
    setValidatingDiscount(true);
    void apiValidateDiscountCode('BSU2026')
      .then((res) => {
        if (cancelled) return;
        if (res.valid && res.code) {
          setAppliedDiscount(res.code);
          setDiscountFeedback({
            type: 'success',
            text: `已自动套用北体校园码 BSU2026（立减 ¥${res.code.discountRmb}，永久 Pro 仅 ¥${Math.max(0, PLAN_PRICING.pro.rmb - res.code.discountRmb)}）`,
          });
        }
      })
      .catch(() => {
        // Ignore auto-apply network error; user can still click manually
      })
      .finally(() => {
        if (!cancelled) setValidatingDiscount(false);
      });

    return () => {
      cancelled = true;
    };
  }, [upgradeModalOpen, upgradeInitialPlan, lang, capturedRef, androidNative]);

  useEffect(() => {
    if (!upgradeModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeUpgradeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [upgradeModalOpen, closeUpgradeModal]);

  useEffect(() => {
    if (!upgradeModalOpen || !afdianCheckout || afdianConfirmed) return;

    let cancelled = false;
    let attempts = 0;

    const checkUpgrade = async () => {
      if (cancelled) return;
      attempts += 1;
      const latest = await refreshUser();
      if (cancelled || !latest) return;

      const { baselinePlan, baselineExpiresAt } = afdianCheckout;
      const upgradedToLifetime =
        (latest.plan === 'pro' || latest.plan === 'creator') &&
        latest.planExpiresAt === null &&
        (baselineExpiresAt !== null || baselinePlan === 'free');
      const upgradedToCreator =
        latest.plan === 'creator' && baselinePlan !== 'creator';
      const extendedSprint = Boolean(
        latest.planExpiresAt &&
          (!baselineExpiresAt ||
            new Date(latest.planExpiresAt).getTime() >
              new Date(baselineExpiresAt).getTime() + 5 * 86_400_000),
      );

      if (upgradedToLifetime || upgradedToCreator || extendedSprint) {
        setAfdianConfirmed(true);
      }
    };

    const timer = window.setInterval(() => {
      if (attempts >= 100) {
        window.clearInterval(timer);
        return;
      }
      void checkUpgrade();
    }, 3000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [upgradeModalOpen, afdianCheckout, afdianConfirmed, refreshUser]);

  useEffect(() => {
    if (!upgradeModalOpen || !creemCheckout || creemConfirmed) return;

    let cancelled = false;
    let attempts = 0;

    const checkUpgrade = async () => {
      if (cancelled) return;
      attempts += 1;
      const latest = await refreshUser();
      if (cancelled || !latest) return;

      const { baselinePlan, baselineExpiresAt } = creemCheckout;
      const upgradedToLifetime =
        (latest.plan === 'pro' || latest.plan === 'creator') &&
        latest.planExpiresAt === null &&
        (baselineExpiresAt !== null || baselinePlan === 'free');
      const upgradedToCreator =
        latest.plan === 'creator' && baselinePlan !== 'creator';
      const extendedSprint = Boolean(
        latest.planExpiresAt &&
          (!baselineExpiresAt ||
            new Date(latest.planExpiresAt).getTime() >
              new Date(baselineExpiresAt).getTime() + 5 * 86_400_000),
      );

      if (upgradedToLifetime || upgradedToCreator || extendedSprint) {
        setCreemConfirmed(true);
      }
    };

    const timer = window.setInterval(() => {
      if (attempts >= 100) {
        window.clearInterval(timer);
        return;
      }
      void checkUpgrade();
    }, 3000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [upgradeModalOpen, creemCheckout, creemConfirmed, refreshUser]);

  const pricingSummary = useMemo(() => {
    const discountRmb = appliedDiscount?.discountRmb ?? 0;
    const computePlan = (plan: PaidPlan) => {
      const base = PLAN_PRICING[plan];
      const finalRmb = Math.max(0, base.rmb - discountRmb);
      const usdDiscount =
        discountRmb > 0 ? Math.max(1, Math.round(discountRmb / 7.2)) : 0;
      const finalUsd = Math.max(0, base.usd - usdDiscount);
      return {
        ...base,
        finalRmb,
        finalUsd,
        hasDiscount: discountRmb > 0,
      };
    };

    return {
      pro: computePlan('pro'),
      creator: computePlan('creator'),
    };
  }, [appliedDiscount]);

  if (!upgradeModalOpen) {
    return null;
  }

  const isSprint14Selected = selectedPlan === 'pro' && durationMode === 'sprint14';
  const activeCreemTier: 'sprint14' | 'pro' | 'creator' = isSprint14Selected
    ? 'sprint14'
    : selectedPlan;
  const creemAvailableForTier =
    creemStatus.configured && creemStatus.plans[activeCreemTier];

  const activePricing = pricingSummary[selectedPlan];
  const finalAmountRmb = isSprint14Selected
    ? EXAM_SPRINT_PRICING.rmb
    : activePricing.finalRmb;
  const finalAmountUsd = isSprint14Selected
    ? EXAM_SPRINT_PRICING.usd
    : activePricing.finalUsd;
  const displayPrice =
    currency === 'CNY' ? `¥${finalAmountRmb}` : `$${finalAmountUsd}`;
  const displayOriginal = isSprint14Selected
    ? currency === 'CNY'
      ? `¥${EXAM_SPRINT_PRICING.rmbOriginal}`
      : `$${EXAM_SPRINT_PRICING.usdOriginal}`
    : currency === 'CNY'
      ? `¥${activePricing.rmbOriginal}`
      : `$${activePricing.usdOriginal}`;

  const activePlayProductId = isSprint14Selected
    ? GOOGLE_PLAY_PRODUCT_IDS.sprint14
    : selectedPlan === 'creator'
      ? GOOGLE_PLAY_PRODUCT_IDS.creator
      : GOOGLE_PLAY_PRODUCT_IDS.pro;
  const activePlayFormattedPrice =
    playProducts[activePlayProductId]?.formattedPrice ||
    PLAY_FALLBACK_PRICES[activePlayProductId] ||
    displayPrice;

  const handleGooglePlayPurchase = async () => {
    if (!user) {
      openAuthModal('register');
      return;
    }

    setPurchasingPlay(true);
    setPlayError(null);
    setPlayConfirmed(false);
    void triggerHaptic('light');

    try {
      const purchase = await purchasePlayProduct(activePlayProductId, user.id);
      await apiVerifyGooglePlayPurchase({
        productId: purchase.productId || activePlayProductId,
        purchaseToken: purchase.purchaseToken,
        orderId: purchase.orderId,
        packageName: GOOGLE_PLAY_PACKAGE_NAME,
      });
      await acknowledgePlayPurchase(purchase.purchaseToken);
      await refreshUser();
      setPlayConfirmed(true);
      void triggerHaptic('medium');
    } catch (err) {
      setPlayError(
        err instanceof Error
          ? err.message
          : isZh
            ? 'Google Play 购买未完成或验证失败，请重试。'
            : 'Google Play purchase did not complete. Please try again.',
      );
    } finally {
      setPurchasingPlay(false);
    }
  };

  const handleGooglePlayRestore = async () => {
    if (!user) {
      openAuthModal('login');
      return;
    }

    setRestoringPlay(true);
    setPlayError(null);
    try {
      const purchases = await restorePlayPurchases();
      if (purchases.length === 0) {
        setPlayError(
          isZh
            ? '当前 Google 账号名下未查询到已购买记录。'
            : 'No prior Google Play purchases were found for this Google account.',
        );
        return;
      }

      let restoredAny = false;
      for (const p of purchases) {
        if (!p.purchaseToken || !p.productId) continue;
        await apiVerifyGooglePlayPurchase({
          productId: p.productId,
          purchaseToken: p.purchaseToken,
          orderId: p.orderId,
          packageName: GOOGLE_PLAY_PACKAGE_NAME,
        });
        await acknowledgePlayPurchase(p.purchaseToken);
        restoredAny = true;
      }

      if (restoredAny) {
        await refreshUser();
        setPlayConfirmed(true);
        void triggerHaptic('medium');
      }
    } catch (err) {
      setPlayError(
        err instanceof Error
          ? err.message
          : isZh
            ? '恢复购买失败，请确认 Google Play 商店已登录。'
            : 'Failed to restore purchases from Google Play.',
      );
    } finally {
      setRestoringPlay(false);
    }
  };

  const handleSelectPlan = (plan: PaidPlan) => {
    setSelectedPlan(plan);
    setCreatedOrder(null);
    setCreemCheckout(null);
    setCreemError(null);
    setCreemConfirmed(false);
    setPlayError(null);
    setPlayConfirmed(false);
  };

  const handleSelectDuration = (mode: 'lifetime' | 'sprint14') => {
    setSelectedPlan('pro');
    setDurationMode(mode);
    setCreatedOrder(null);
    setCreemCheckout(null);
    setCreemError(null);
    setCreemConfirmed(false);
    setPlayError(null);
    setPlayConfirmed(false);
  };

  const groupInquiryMessage = `你好！我想申请 AnatoFlow 肌动流「高校/北体大 5 人团购」（¥49/人，共 ¥245）。
我们的需求：5 位同学已注册 AnatoFlow 账号，计划用于《运动解剖学》/ 运动康复学习与图谱导出。
注册邮箱列表：
1. 
2. 
3. 
4. 
5. 
请帮忙安排批量开通永久 Pro 权限，谢谢！`;

  const handleApplyDiscount = async (overrideCode?: string) => {
    const targetCode = (overrideCode ?? discountInput).trim().toUpperCase();
    if (!targetCode) {
      setDiscountFeedback({
        type: 'error',
        text:
          lang === 'zh'
            ? '请输入优惠码（如 BSU2026）'
            : 'Please enter a promo code (e.g. BSU2026)',
      });
      return;
    }

    setValidatingDiscount(true);
    setDiscountFeedback(null);
    try {
      const res = await apiValidateDiscountCode(targetCode);
      if (res.valid && res.code) {
        setAppliedDiscount(res.code);
        setDiscountInput(res.code.code);
        setDiscountFeedback({
          type: 'success',
          text:
            res.message ||
            (lang === 'zh'
              ? `已抵扣 ¥${res.code.discountRmb}`
              : `Saved ¥${res.code.discountRmb}`),
        });
      } else {
        setAppliedDiscount(null);
        setDiscountFeedback({
          type: 'error',
          text:
            res.message ||
            (lang === 'zh' ? '优惠码无效或已过期' : 'Invalid or expired code'),
        });
      }
    } catch (err) {
      setAppliedDiscount(null);
      setDiscountFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : lang === 'zh'
              ? '校验失败，请重试'
              : 'Validation failed',
      });
    } finally {
      setValidatingDiscount(false);
    }
  };

  const handleClearDiscount = () => {
    setAppliedDiscount(null);
    setDiscountInput('');
    setDiscountFeedback(null);
  };

  const handleStartAfdianCheckout = async () => {
    if (!user) {
      openAuthModal('register');
      return;
    }

    setStartingAfdian(true);
    setAfdianError(null);
    setAfdianConfirmed(false);
    try {
      const res = await apiCreateOrder({
        plan: selectedPlan,
        currency: 'CNY',
        paymentMethod: 'afdian',
        discountCode: isSprint14Selected ? undefined : appliedDiscount?.code,
        durationDays: isSprint14Selected ? EXAM_SPRINT_PRICING.durationDays : undefined,
        note: 'Afdian Express Checkout',
      });

      const checkoutUrl =
        res.checkoutUrl ||
        'https://afdian.com/a/anatoflow';

      setAfdianCheckout({
        order: res.order,
        checkoutUrl,
        baselinePlan: user.plan,
        baselineExpiresAt: user.planExpiresAt,
      });

      window.open(checkoutUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setAfdianError(
        err instanceof Error ? err.message : '创建爱发电订单失败，请重试',
      );
    } finally {
      setStartingAfdian(false);
    }
  };

  const handleManualCheckAfdianStatus = async () => {
    if (!afdianCheckout) return;
    setCheckingPayment(true);
    try {
      const latest = await refreshUser();
      if (latest) {
        const { baselinePlan, baselineExpiresAt } = afdianCheckout;
        const upgraded =
          (latest.planExpiresAt === null && (baselineExpiresAt !== null || baselinePlan === 'free')) ||
          (latest.plan === 'creator' && baselinePlan !== 'creator') ||
          Boolean(
            latest.planExpiresAt &&
              (!baselineExpiresAt ||
                new Date(latest.planExpiresAt).getTime() >
                  new Date(baselineExpiresAt).getTime() + 5 * 86_400_000),
          );
        if (upgraded) {
          setAfdianConfirmed(true);
        } else {
          setAfdianError('暂未检测到到账回调（爱发电异步通知通常在 3–10 秒内到达），请稍后再点检测或改用兑换码。');
        }
      }
    } finally {
      setCheckingPayment(false);
    }
  };

  const handleStartCreemCheckout = async () => {
    if (!user) {
      openAuthModal('register');
      return;
    }

    setStartingCreem(true);
    setCreemError(null);
    setCreemConfirmed(false);
    try {
      const res = await apiCreateOrder({
        plan: selectedPlan,
        currency: 'USD',
        paymentMethod: 'creem',
        durationDays: isSprint14Selected
          ? EXAM_SPRINT_PRICING.durationDays
          : undefined,
        note: 'Creem Express Checkout',
      });

      const checkoutUrl = res.checkoutUrl;
      if (!checkoutUrl) {
        throw new Error('Creem checkout URL was not returned. Please try again.');
      }

      setCreemCheckout({
        order: res.order,
        checkoutUrl,
        baselinePlan: user.plan,
        baselineExpiresAt: user.planExpiresAt,
      });

      if (res.user) {
        await refreshUser();
        setCreemConfirmed(true);
      } else {
        window.open(checkoutUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setCreemError(
        err instanceof Error
          ? err.message
          : 'Failed to create Creem checkout session. Please try again.',
      );
    } finally {
      setStartingCreem(false);
    }
  };

  const handleManualCheckCreemStatus = async () => {
    if (!creemCheckout) return;
    setCheckingCreemPayment(true);
    try {
      const latest = await refreshUser();
      if (latest) {
        const { baselinePlan, baselineExpiresAt } = creemCheckout;
        const upgraded =
          (latest.planExpiresAt === null &&
            (baselineExpiresAt !== null || baselinePlan === 'free')) ||
          (latest.plan === 'creator' && baselinePlan !== 'creator') ||
          Boolean(
            latest.planExpiresAt &&
              (!baselineExpiresAt ||
                new Date(latest.planExpiresAt).getTime() >
                  new Date(baselineExpiresAt).getTime() + 5 * 86_400_000),
          );
        if (upgraded) {
          setCreemConfirmed(true);
        } else {
          setCreemError(
            'Payment confirmation not received yet (Creem webhooks usually arrive within 3–10 seconds). Please check again shortly.',
          );
        }
      }
    } finally {
      setCheckingCreemPayment(false);
    }
  };

  const handleSubmitWechatOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('register');
      return;
    }

    setSubmittingOrder(true);
    setOrderError(null);
    try {
      const channelPrefix = qrChannel === 'wechat' ? '[微信扫码]' : '[支付宝扫码]';
      const formattedNote = payerNote.trim()
        ? `${channelPrefix} ${payerNote.trim()}`
        : `${channelPrefix} 待核验`;
      const res = await apiCreateOrder({
        plan: selectedPlan,
        currency,
        paymentMethod: 'wechat_manual',
        discountCode: isSprint14Selected ? undefined : appliedDiscount?.code,
        durationDays: isSprint14Selected ? EXAM_SPRINT_PRICING.durationDays : undefined,
        note: formattedNote,
      });
      setCreatedOrder(res.order);
      setPayerNote('');
      if (res.user) {
        await refreshUser();
      }
    } catch (err) {
      setOrderError(
        err instanceof Error
          ? err.message
          : lang === 'zh'
            ? '提交订单失败，请重试'
            : 'Failed to create order',
      );
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleRedeemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('register');
      return;
    }

    const code = redeemInput.trim().toUpperCase();
    if (!code) {
      setRedeemError(
        lang === 'zh' ? '请输入兑换码或 7 天体验码' : 'Please enter a code',
      );
      return;
    }

    setRedeeming(true);
    setRedeemError(null);
    setRedeemSuccess(null);
    try {
      const res = await redeemCode(code);
      setRedeemSuccess({
        plan: res.code.plan,
        durationDays: res.code.durationDays,
        code: res.code.code,
      });
      setRedeemInput('');
    } catch (err) {
      setRedeemError(
        err instanceof Error
          ? err.message
          : lang === 'zh'
            ? '兑换失败，请检查兑换码'
            : 'Failed to redeem code',
      );
    } finally {
      setRedeeming(false);
    }
  };

  const handleCopyUserEmail = async () => {
    if (!user?.email) return;
    try {
      await navigator.clipboard.writeText(user.email);
      setCopiedUserEmail(true);
      window.setTimeout(() => setCopiedUserEmail(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleCopyGroupMessage = async () => {
    try {
      await navigator.clipboard.writeText(groupInquiryMessage);
      setCopiedGroupMsg(true);
      window.setTimeout(() => setCopiedGroupMsg(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const proFeatures =
    lang === 'zh'
      ? [
          '解锁全部 16 组实时肌骨 / 关节复合体 / 内脏 / 肌小节动态模型',
          '完整 6 大解剖图层开关（含轨迹残影 / 简化体块 / 深层切面）',
          '向心 / 离心 / 等长收缩模式自由切换',
          '无水印 2× 高清 PNG 与矢量 SVG 图版导出',
          '全部 16 组训练与康复实践卡 + 三重视角笔记（限单设备同时在线）',
        ]
      : [
          'Unlock all 16 live musculoskeletal, joint-complex & visceral rigs',
          'All 6 dissection layers (onion-skin, simplified form, deep cutaway)',
          'Concentric, eccentric & isometric contraction modes',
          'Watermark-free 2× PNG & vector SVG plate export',
          'All 16 Field Cards & 3-discipline notes (1 active device at a time)',
        ];

  const creatorFeatures =
    lang === 'zh'
      ? [
          '包含 Pro 永久买断版全部功能与后续模型更新',
          '课堂教学 PPT、课程视频与自媒体内容商用授权',
          '支持 2 台设备同时在线（讲台电脑投影 + 平板控屏）',
          '优先响应新肌肉与新解剖系统模型定制需求',
        ]
      : [
          'Everything in Pro lifetime + future rig updates',
          'Commercial license for classroom decks, courses & videos',
          'Up to 2 simultaneous devices (classroom projector + tablet)',
          'Priority queue for new anatomical rig requests',
        ];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#1F1B18]/65 p-2.5 backdrop-blur-sm sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeUpgradeModal();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'zh' ? '升级 AnatoFlow 专业版' : 'Upgrade AnatoFlow'}
    >
      <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#E7E1DD] bg-[#F8F7F6] shadow-2xl">
        {/* Sticky Top Editorial Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#E7E1DD] bg-white px-4 py-3.5 sm:px-7 sm:py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F9ECEC] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#BB4D4D]">
                <Sparkles className="h-3 w-3" />
                {lang === 'zh' ? 'ANATOFLOW 专业授权' : 'ANATOFLOW STUDIO ACCESS'}
              </span>
              {user && (isPro || isCreator) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF6EF] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#2E8B57]">
                  <ShieldCheck className="h-3 w-3" />
                  {isCreator
                    ? lang === 'zh'
                      ? '当前：Creator 创作者版'
                      : 'Active: Creator'
                    : lang === 'zh'
                      ? '当前：Pro 权限生效中'
                      : 'Active: Pro'}
                </span>
              )}
            </div>
            <h2 className="mt-1.5 text-base font-extrabold tracking-tight text-[#211D1B] sm:text-xl">
              {lang === 'zh'
                ? '一次性买断完整动态解剖工作室'
                : 'Unlock the Full Living Biomechanics Studio'}
            </h2>
            {upgradeReason && (
              <p className="mt-1 rounded-lg border border-[#BB4D4D]/25 bg-[#F9ECEC]/70 px-3 py-1.5 text-xs font-medium text-[#A33D3D]">
                {upgradeReason}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <span className="hidden rounded-full border border-[#E7E1DD] bg-[#F8F7F6] px-3 py-1 font-mono text-[11px] font-semibold text-[#5E5853] sm:inline-flex">
              {currency === 'CNY' ? 'RMB ¥' : 'USD $'}
            </span>

            <button
              type="button"
              onClick={closeUpgradeModal}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E7E1DD] bg-white text-[#5E5853] transition-colors hover:border-[#211D1B]/30 hover:text-[#211D1B]"
              aria-label={lang === 'zh' ? '关闭弹窗' : 'Close'}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-7 sm:py-5">
          {/* Plan Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Pro Plan */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => handleSelectPlan('pro')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleSelectPlan('pro');
                }
              }}
              className={`relative flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-5 text-left transition-all ${
                selectedPlan === 'pro'
                  ? 'border-[#BB4D4D] bg-white shadow-[0_12px_30px_rgba(187,77,77,0.12)]'
                  : 'border-[#E7E1DD] bg-white/80 hover:border-[#BB4D4D]/45'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F9ECEC] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#BB4D4D]">
                    <Award className="h-3 w-3" />
                    {lang === 'zh' ? '最受欢迎 · 个人买断' : 'MOST POPULAR · LIFETIME'}
                  </span>
                  {!androidNative && appliedDiscount && !isSprint14Selected && (
                    <span className="rounded-full bg-[#EAF6EF] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#2E8B57]">
                      已抵扣 ¥{appliedDiscount.discountRmb}
                    </span>
                  )}
                </div>

                <h3 className="mt-3 text-lg font-extrabold text-[#211D1B]">
                  {isSprint14Selected
                    ? lang === 'zh'
                      ? 'Pro 期末 14 天冲刺包'
                      : 'Pro 14-Day Exam Pass'
                    : lang === 'zh'
                      ? 'Pro 永久买断'
                      : 'Pro Lifetime'}
                </h3>

                <div className="mt-2 flex items-baseline gap-2.5">
                  <span className="font-mono text-3xl font-extrabold tabular-nums text-[#211D1B]">
                    {isSprint14Selected
                      ? currency === 'CNY'
                        ? `¥${EXAM_SPRINT_PRICING.rmb}`
                        : `$${EXAM_SPRINT_PRICING.usd}`
                      : currency === 'CNY'
                        ? `¥${pricingSummary.pro.finalRmb}`
                        : `$${pricingSummary.pro.finalUsd}`}
                  </span>
                  {!androidNative && !isSprint14Selected && pricingSummary.pro.hasDiscount && currency === 'CNY' && (
                    <span className="font-mono text-sm text-[#6E6761] line-through tabular-nums">
                      ¥{pricingSummary.pro.rmb}
                    </span>
                  )}
                  <span className="font-mono text-sm text-[#6E6761] line-through tabular-nums">
                    {isSprint14Selected
                      ? currency === 'CNY'
                        ? `¥${EXAM_SPRINT_PRICING.rmbOriginal}`
                        : `$${EXAM_SPRINT_PRICING.usdOriginal}`
                      : currency === 'CNY'
                        ? `¥${pricingSummary.pro.rmbOriginal}`
                        : `$${pricingSummary.pro.usdOriginal}`}
                  </span>
                </div>

                <ul className="mt-4 space-y-2 text-xs text-[#5E5853]">
                  {proFeatures.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#BB4D4D]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 flex flex-col gap-2 border-t border-[#E7E1DD]/80 pt-3 text-[11px] font-semibold sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div className="grid w-full grid-cols-2 rounded-full border border-[#E7E1DD] bg-[#F8F7F6] p-0.5 sm:inline-flex sm:w-auto">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectDuration('sprint14');
                    }}
                    className={`min-h-[36px] rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                      selectedPlan === 'pro' && durationMode === 'sprint14'
                        ? 'bg-[#BB4D4D] text-white'
                        : 'text-[#5E5853] hover:text-[#211D1B]'
                    }`}
                  >
                    {currency === 'CNY'
                      ? `期末 14 天冲刺 ¥${EXAM_SPRINT_PRICING.rmb}`
                      : lang === 'zh'
                        ? `14 天冲刺 $${EXAM_SPRINT_PRICING.usd}`
                        : `14-Day Sprint $${EXAM_SPRINT_PRICING.usd}`}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectDuration('lifetime');
                    }}
                    className={`min-h-[36px] rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                      selectedPlan === 'pro' && durationMode === 'lifetime'
                        ? 'bg-[#211D1B] text-white'
                        : 'text-[#5E5853] hover:text-[#211D1B]'
                    }`}
                  >
                    {currency === 'CNY'
                      ? `永久买断 ¥${pricingSummary.pro.finalRmb}`
                      : lang === 'zh'
                        ? `永久买断 $${pricingSummary.pro.finalUsd}`
                        : `Lifetime $${pricingSummary.pro.finalUsd}`}
                  </button>
                </div>
                <span className="font-mono text-[#6E6761]">
                  {isSprint14Selected
                    ? lang === 'zh'
                      ? '14 天到期不续费'
                      : '14d one-time'
                    : lang === 'zh'
                      ? '一次付费 永久有效'
                      : 'One-time lifetime'}
                </span>
              </div>
            </div>

            {/* Creator Plan */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => handleSelectPlan('creator')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleSelectPlan('creator');
                }
              }}
              className={`relative flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-5 text-left transition-all ${
                selectedPlan === 'creator'
                  ? 'border-[#211D1B] bg-white shadow-[0_12px_30px_rgba(33,29,27,0.12)]'
                  : 'border-[#E7E1DD] bg-white/80 hover:border-[#211D1B]/35'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBF4E6] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#9A6F24]">
                    <Crown className="h-3 w-3" />
                    {lang === 'zh' ? '讲师 · 商用授权' : 'COMMERCIAL · EDUCATORS'}
                  </span>
                  {!androidNative && appliedDiscount && !isSprint14Selected && (
                    <span className="rounded-full bg-[#EAF6EF] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#2E8B57]">
                      已抵扣 ¥{appliedDiscount.discountRmb}
                    </span>
                  )}
                </div>

                <h3 className="mt-3 text-lg font-extrabold text-[#211D1B]">
                  {lang === 'zh' ? 'Creator 创作者版' : 'Creator Studio'}
                </h3>

                <div className="mt-2 flex items-baseline gap-2.5">
                  <span className="font-mono text-3xl font-extrabold tabular-nums text-[#211D1B]">
                    {currency === 'CNY'
                      ? `¥${pricingSummary.creator.finalRmb}`
                      : `$${pricingSummary.creator.finalUsd}`}
                  </span>
                  {!androidNative && pricingSummary.creator.hasDiscount && currency === 'CNY' && (
                    <span className="font-mono text-sm text-[#6E6761] line-through tabular-nums">
                      ¥{pricingSummary.creator.rmb}
                    </span>
                  )}
                  <span className="font-mono text-sm text-[#6E6761] line-through tabular-nums">
                    {currency === 'CNY'
                      ? `¥${pricingSummary.creator.rmbOriginal}`
                      : `$${pricingSummary.creator.usdOriginal}`}
                  </span>
                </div>

                <ul className="mt-4 space-y-2 text-xs text-[#5E5853]">
                  {creatorFeatures.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2E8B57]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E1DD]/80 pt-3 text-[11px] font-semibold">
                <span
                  className={
                    selectedPlan === 'creator'
                      ? 'text-[#211D1B]'
                      : 'text-[#6E6761]'
                  }
                >
                  {selectedPlan === 'creator'
                    ? lang === 'zh'
                      ? '● 已选择此方案'
                      : '● Selected'
                    : lang === 'zh'
                      ? '点击选择 Creator 商用版'
                      : 'Click to select Creator'}
                </span>
                <span className="font-mono text-[#6E6761]">
                  {lang === 'zh' ? '含教学/视频商用许可' : 'Commercial rights'}
                </span>
              </div>
            </div>
          </div>

          {/* Campus / Promo Discount Code Bar (Web CNY / ZH only — hidden in Play Store app) */}
          {isZh && !androidNative && !isSprint14Selected && (
          <div className="mt-4 rounded-xl border border-[#E7E1DD] bg-white p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF6EF] text-[#2E8B57]">
                  <Tag className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#211D1B]">
                      {lang === 'zh'
                        ? '校园 / 推广折扣码'
                        : 'Campus / Promo Discount Code'}
                    </span>
                    {appliedDiscount && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF6EF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#2E8B57]">
                        ✓ 已抵扣 ¥{appliedDiscount.discountRmb}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#5E5853]">
                    北体大同学可输入专属码{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setDiscountInput('BSU2026');
                        void handleApplyDiscount('BSU2026');
                      }}
                      className="rounded bg-[#F9ECEC] px-1.5 py-0.5 font-mono font-bold text-[#BB4D4D] underline-offset-2 hover:underline"
                    >
                      BSU2026
                    </button>{' '}
                    立减 ¥30（Pro 仅需 ¥69）
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value.toUpperCase())}
                  placeholder="BSU2026"
                  className="w-36 rounded-lg border border-[#E7E1DD] bg-[#F8F7F6] px-3 py-1.5 font-mono text-xs font-semibold uppercase text-[#211D1B] placeholder:text-[#6E6761] focus:border-[#BB4D4D] focus:bg-white focus:outline-none sm:w-40"
                />
                <button
                  type="button"
                  disabled={validatingDiscount}
                  onClick={() => void handleApplyDiscount()}
                  className="rounded-lg bg-[#211D1B] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#3A3431] disabled:opacity-50"
                >
                  {validatingDiscount
                    ? lang === 'zh'
                      ? '校验中...'
                      : 'Checking...'
                    : '应用折扣'}
                </button>
                {appliedDiscount && (
                  <button
                    type="button"
                    onClick={handleClearDiscount}
                    className="rounded-lg border border-[#E7E1DD] px-2.5 py-1.5 text-xs text-[#5E5853] hover:text-[#211D1B]"
                  >
                    {lang === 'zh' ? '清除' : 'Clear'}
                  </button>
                )}
              </div>
            </div>

            {discountFeedback && (
              <p
                className={`mt-2 text-xs font-medium ${
                  discountFeedback.type === 'success'
                    ? 'text-[#2E8B57]'
                    : 'text-[#BB4D4D]'
                }`}
              >
                {discountFeedback.text}
              </p>
            )}
          </div>
          )}

          {/* Action Tabs (Android Native Play Billing vs Web CNY / USD) */}
          <div className="mt-5 overflow-hidden rounded-2xl border border-[#E7E1DD] bg-white">
            {androidNative ? (
            <div className="grid grid-cols-2 border-b border-[#E7E1DD] bg-[#F8F7F6]">
              <button
                type="button"
                onClick={() => {
                  userPickedTabRef.current = true;
                  setActiveTab('google_play');
                }}
                className={`flex items-center justify-center gap-1.5 border-r border-[#E7E1DD] px-3 py-3 text-xs font-bold transition-colors sm:text-[13px] ${
                  activeTab === 'google_play'
                    ? 'border-b-2 border-[#BB4D4D] bg-white text-[#BB4D4D]'
                    : 'text-[#5E5853] hover:text-[#211D1B]'
                }`}
              >
                <Zap className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {`Google Play (${activePlayFormattedPrice})`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  userPickedTabRef.current = true;
                  setActiveTab('redeem');
                }}
                className={`flex items-center justify-center gap-1.5 px-3 py-3 text-xs font-bold transition-colors sm:text-[13px] ${
                  activeTab === 'redeem'
                    ? 'border-b-2 border-[#BB4D4D] bg-white text-[#BB4D4D]'
                    : 'text-[#5E5853] hover:text-[#211D1B]'
                }`}
              >
                <KeyRound className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {isZh ? '兑换授权码' : 'Redeem Code'}
                </span>
              </button>
            </div>
            ) : isZh ? (
            <div className="grid grid-cols-2 border-b border-[#E7E1DD] bg-[#F8F7F6] sm:grid-cols-4">
              <button
                type="button"
                onClick={() => setActiveTab('afdian')}
                className={`flex items-center justify-center gap-1.5 border-b border-r border-[#E7E1DD] px-2.5 py-3 text-xs font-bold transition-colors sm:border-b-0 sm:text-[12px] ${
                  activeTab === 'afdian'
                    ? 'border-b-2 border-[#BB4D4D] bg-white text-[#BB4D4D]'
                    : 'text-[#5E5853] hover:text-[#211D1B]'
                }`}
              >
                <Zap className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">爱发电自动开通（推荐）</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('redeem')}
                className={`flex items-center justify-center gap-1.5 border-b border-[#E7E1DD] px-2.5 py-3 text-xs font-bold transition-colors sm:border-b-0 sm:border-r sm:text-[12px] ${
                  activeTab === 'redeem'
                    ? 'border-b-2 border-[#BB4D4D] bg-white text-[#BB4D4D]'
                    : 'text-[#5E5853] hover:text-[#211D1B]'
                }`}
              >
                <KeyRound className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">兑换码 / 体验码</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('wechat')}
                className={`flex items-center justify-center gap-1.5 border-r border-[#E7E1DD] px-2.5 py-3 text-xs font-bold transition-colors sm:text-[12px] ${
                  activeTab === 'wechat'
                    ? 'border-b-2 border-[#BB4D4D] bg-white text-[#BB4D4D]'
                    : 'text-[#5E5853] hover:text-[#211D1B]'
                }`}
              >
                <QrCode className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">人工扫码（备用）</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('group')}
                className={`flex items-center justify-center gap-1.5 px-2.5 py-3 text-xs font-bold transition-colors sm:text-[12px] ${
                  activeTab === 'group'
                    ? 'border-b-2 border-[#BB4D4D] bg-white text-[#BB4D4D]'
                    : 'text-[#5E5853] hover:text-[#211D1B]'
                }`}
              >
                <Users className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">5人拼团 (¥49/人)</span>
              </button>
            </div>
            ) : (
            <div className="grid grid-cols-2 border-b border-[#E7E1DD] bg-[#F8F7F6]">
              <button
                type="button"
                onClick={() => {
                  userPickedTabRef.current = true;
                  setActiveTab('redeem');
                }}
                className={`flex items-center justify-center gap-1.5 border-r border-[#E7E1DD] px-3 py-3 text-xs font-bold transition-colors sm:text-[13px] ${
                  activeTab === 'redeem'
                    ? 'border-b-2 border-[#BB4D4D] bg-white text-[#BB4D4D]'
                    : 'text-[#5E5853] hover:text-[#211D1B]'
                }`}
              >
                <KeyRound className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Redeem Activation Code</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  userPickedTabRef.current = true;
                  setActiveTab('intl');
                }}
                className={`flex items-center justify-center gap-1.5 px-3 py-3 text-xs font-bold transition-colors sm:text-[13px] ${
                  activeTab === 'intl'
                    ? 'border-b-2 border-[#BB4D4D] bg-white text-[#BB4D4D]'
                    : 'text-[#5E5853] hover:text-[#211D1B]'
                }`}
              >
                {creemAvailableForTier ? (
                  <>
                    <CreditCard className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Card / Apple Pay ({displayPrice})</span>
                  </>
                ) : (
                  <>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Get License Key ({displayPrice})</span>
                  </>
                )}
              </button>
            </div>
            )}

            <div className="p-4 sm:p-5">
              {/* Native Android Google Play Billing Tab */}
              {androidNative && activeTab === 'google_play' && (
                <div className="mx-auto max-w-xl rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF6EF] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#2E8B57]">
                      <ShieldCheck className="h-3 w-3" />
                      {isZh
                        ? 'Google Play 官方安全支付 · 即时解锁'
                        : 'Google Play Billing · Instant Unlock'}
                    </span>
                    <span className="rounded-full border border-[#E7E1DD] bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#2E8B57]">
                      {isZh ? '支持 7 天退款' : '7-Day Refund Guarantee'}
                    </span>
                  </div>

                  <div className="mt-3 rounded-xl border border-[#E7E1DD] bg-white p-4">
                    <div className="flex items-center justify-between text-xs text-[#5E5853]">
                      <span>{isZh ? '当前方案' : 'Selected Plan'}</span>
                      <span className="font-bold text-[#211D1B]">
                        {isSprint14Selected
                          ? isZh
                            ? 'Pro 14 天冲刺包（一次性）'
                            : 'Pro 14-Day Exam Pass (one-time)'
                          : selectedPlan === 'creator'
                            ? isZh
                              ? 'Creator 创作者版（2 设备）'
                              : 'Creator Studio (2 devices)'
                            : isZh
                              ? 'Pro 永久买断'
                              : 'Pro Lifetime'}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-3 text-xs text-[#5E5853]">
                      <span className="shrink-0 whitespace-nowrap">{isZh ? '绑定账号' : 'Account'}</span>
                      <span className="min-w-0 truncate font-mono font-semibold text-[#211D1B]">
                        {user
                          ? user.email
                          : isZh
                            ? '请先登录/注册绑定授权'
                            : 'Sign in to bind license'}
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-baseline justify-between border-t border-[#E7E1DD] pt-2.5">
                      <span className="text-xs font-bold text-[#211D1B]">
                        {isZh ? 'Play Store 价格' : 'Total'}
                      </span>
                      <span className="font-mono text-2xl font-extrabold tabular-nums text-[#BB4D4D]">
                        {activePlayFormattedPrice}
                      </span>
                    </div>
                  </div>

                  {!user ? (
                    <div className="mt-4 rounded-xl border border-[#BB4D4D]/30 bg-[#F9ECEC]/70 p-4">
                      <p className="text-xs font-semibold text-[#211D1B]">
                        {isZh
                          ? '先免费注册（即送 3 天全站 Pro 试用），满意后再通过 Google Play 买断并同步到网页端与所有设备：'
                          : 'Sign up in 10 seconds (includes an instant 3-day free Pro trial) so your Google Play license syncs across Web & Android:'}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => openAuthModal('register')}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#BB4D4D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A33D3D]"
                        >
                          <LogIn className="h-3.5 w-3.5" />
                          <span>
                            {isZh ? '免费注册并试用 3 天 Pro' : 'Start Free 3-Day Pro Trial'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openAuthModal('login')}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E1DD] bg-white px-4 py-2 text-xs font-semibold text-[#211D1B]"
                        >
                          {isZh ? '已有账号登录' : 'Sign In'}
                        </button>
                      </div>
                    </div>
                  ) : playConfirmed ? (
                    <div className="mt-4 rounded-xl border border-[#2E8B57]/35 bg-[#EAF6EF] p-4">
                      <div className="flex items-center gap-2 text-sm font-bold text-[#2E8B57]">
                        <CheckCircle2 className="h-5 w-5" />
                        <span>
                          {isZh
                            ? 'Google Play 支付成功！全站 16 组 Pro 权限已解锁'
                            : 'Google Play purchase verified! All 16 Pro rigs are unlocked'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 space-y-2.5">
                      {playError && (
                        <p className="rounded-lg bg-[#F9ECEC] px-3 py-2 text-xs font-medium text-[#BB4D4D]">
                          {playError}
                        </p>
                      )}
                      <button
                        type="button"
                        disabled={purchasingPlay}
                        onClick={() => void handleGooglePlayPurchase()}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#BB4D4D] px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#A33D3D] disabled:opacity-50 sm:text-sm"
                      >
                        <Zap className="h-4 w-4" />
                        <span>
                          {purchasingPlay
                            ? isZh
                              ? '正在调起 Google Play...'
                              : 'Opening Google Play...'
                            : isZh
                              ? `通过 Google Play 购买 (${activePlayFormattedPrice})`
                              : `Purchase via Google Play (${activePlayFormattedPrice})`}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={restoringPlay}
                        onClick={() => void handleGooglePlayRestore()}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#E7E1DD] bg-white px-4 py-2 text-xs font-semibold text-[#5E5853] hover:text-[#211D1B] disabled:opacity-50"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 ${restoringPlay ? 'animate-spin' : ''}`} />
                        <span>
                          {restoringPlay
                            ? isZh
                              ? '正在恢复购买...'
                              : 'Restoring...'
                            : isZh
                              ? '已购买过？恢复 Google Play 授权'
                              : 'Restore Previous Google Play Purchase'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 0: Afdian Zero-Touch Automatic Checkout (Web ZH Default) */}
              {!androidNative && isZh && activeTab === 'afdian' && (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
                  <div className="rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] p-4 md:col-span-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF6EF] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#2E8B57]">
                        <Zap className="h-3 w-3" />
                        平台担保 · 自动回调开通
                      </span>
                      <span className="font-mono text-xs font-extrabold text-[#BB4D4D]">
                        {displayPrice}
                      </span>
                    </div>

                    <h4 className="mt-3 text-sm font-extrabold text-[#211D1B]">
                      通过爱发电官方收银台下单
                    </h4>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#5E5853]">
                      点击右侧按钮生成带您专属订单号（<span className="font-mono">KA-...</span>）的付款链接，跳转爱发电支持<strong>微信支付 / 支付宝</strong>；平台可查订单并支持 7 天退款，支付完成后站内自动轮询同步 Pro 权限。
                    </p>

                    <div className="mt-3 space-y-1.5 rounded-lg border border-[#E7E1DD] bg-white p-3 text-[11px] text-[#5E5853]">
                      <div>• 无需扫个人收款码，不经中间人工转账</div>
                      <div>• 已自动匹配：{isSprint14Selected ? '¥19 期末 14 天冲刺' : selectedPlan === 'creator' ? 'Creator 商用版' : finalAmountRmb <= 69 ? '¥69 北体/早鸟永久版' : '¥99 Pro 标准永久版'}</div>
                      <div>• 支持 7 天无理由全额退款 · 绝不自动续费</div>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between md:col-span-7">
                    <div className="rounded-xl border border-[#E7E1DD] bg-[#F7F2EF]/60 p-4">
                      <div className="flex items-center justify-between text-xs text-[#5E5853]">
                        <span>当前方案</span>
                        <span className="font-bold text-[#211D1B]">
                          {isSprint14Selected
                            ? 'Pro 期末 14 天冲刺包（不自动续费）'
                            : selectedPlan === 'pro'
                              ? 'Pro 永久买断'
                              : 'Creator 创作者版'}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs text-[#5E5853]">
                        <span>绑定账户邮箱</span>
                        <span className="font-mono font-semibold text-[#211D1B]">
                          {user ? user.email : '请先免费注册/登录'}
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-baseline justify-between border-t border-[#E7E1DD] pt-2.5">
                        <span className="text-xs font-bold text-[#211D1B]">应付金额</span>
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-2xl font-extrabold tabular-nums text-[#BB4D4D]">
                            {displayPrice}
                          </span>
                          <span className="font-mono text-xs text-[#6E6761] line-through">
                            {displayOriginal}
                          </span>
                        </div>
                      </div>
                    </div>

                    {!user ? (
                      <div className="mt-4 rounded-xl border border-[#BB4D4D]/30 bg-[#F9ECEC]/70 p-4">
                        <p className="text-xs font-semibold text-[#211D1B]">
                          免费注册只需 10 秒（立即赠送 3 天全站 Pro 试用），先体验满意后再跳转爱发电付款：
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => openAuthModal('register')}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#BB4D4D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#A33D3D]"
                          >
                            <LogIn className="h-3.5 w-3.5" />
                            <span>免费注册领 3 天 Pro 并购买</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openAuthModal('login')}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E1DD] bg-white px-4 py-2 text-xs font-semibold text-[#211D1B] hover:border-[#211D1B]/40"
                          >
                            已有账号登录
                          </button>
                        </div>
                      </div>
                    ) : afdianConfirmed ? (
                      <div className="mt-4 rounded-xl border border-[#2E8B57]/35 bg-[#EAF6EF] p-4">
                        <div className="flex items-center gap-2 text-sm font-bold text-[#2E8B57]">
                          <CheckCircle2 className="h-5 w-5" />
                          <span>已确认收款！全站 16 组 Pro 权限已自动激活</span>
                        </div>
                        <p className="mt-1.5 text-xs text-[#1E6B4B]">
                          现在即可关闭弹窗直接拖拽全部 16 组动态模型、切换 6 层剖析视图并导出无水印高清 SVG/PNG。
                        </p>
                      </div>
                    ) : afdianCheckout ? (
                      <div className="mt-4 space-y-3 rounded-xl border border-[#BB4D4D]/30 bg-[#FAF8F5] p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#211D1B]">
                            <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#BB4D4D]" />
                            <span>正在等待爱发电付款回调（订单 {afdianCheckout.order.outTradeNo}）</span>
                          </span>
                          <span className="font-mono text-[10px] text-[#6E6761]">每 3 秒自动检测</span>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <a
                            href={afdianCheckout.checkoutUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#BB4D4D] px-4 py-2 text-xs font-bold text-white hover:bg-[#A33D3D]"
                          >
                            <span>重新打开爱发电收银台 ({displayPrice})</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                          <button
                            type="button"
                            disabled={checkingPayment}
                            onClick={() => void handleManualCheckAfdianStatus()}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E1DD] bg-white px-4 py-2 text-xs font-bold text-[#211D1B] hover:border-[#211D1B]/40 disabled:opacity-50"
                          >
                            <RefreshCw className={`h-3.5 w-3.5 ${checkingPayment ? 'animate-spin' : ''}`} />
                            <span>{checkingPayment ? '检测中...' : '我已支付，立即检测开通'}</span>
                          </button>
                        </div>

                        {afdianError && (
                          <p className="text-[11px] font-medium text-[#BB4D4D]">{afdianError}</p>
                        )}
                      </div>
                    ) : (
                      <div className="mt-4 space-y-2.5">
                        {afdianError && (
                          <p className="text-xs font-medium text-[#BB4D4D]">{afdianError}</p>
                        )}
                        <button
                          type="button"
                          disabled={startingAfdian}
                          onClick={() => void handleStartAfdianCheckout()}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#BB4D4D] px-5 py-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#A33D3D] disabled:opacity-50 sm:text-sm"
                        >
                          <Zap className="h-4 w-4" />
                          <span>
                            {startingAfdian
                              ? '正在生成安全付款链接...'
                              : `一键前往爱发电安全支付 ${displayPrice}（微信 / 支付宝）`}
                          </span>
                          <ExternalLink className="h-4 w-4" />
                        </button>
                        <p className="text-center text-[11px] text-[#6E6761]">
                          下单页已自动填入您的注册邮箱，支付完成后本页面将在 3–10 秒内自动开通；也可联系「人工扫码」备选。
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 1: WeChat / Alipay Manual Verification (Web ZH Backup) */}
              {!androidNative && isZh && activeTab === 'wechat' && (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
                  {/* Left: Login-gated Dual-QR WeChat & Alipay Cashier */}
                  <div className="rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] p-4 md:col-span-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-semibold text-[#6E6761]">
                        人工核验开通（约 5–15 分钟）
                      </span>
                      <span className="rounded-full bg-[#EAF6EF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#2E8B57]">
                        {displayPrice}
                      </span>
                    </div>

                    {!user ? (
                      <div className="mt-3 rounded-xl border border-[#E7E1DD] bg-white p-5 text-center shadow-sm">
                        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#F9ECEC] text-[#BB4D4D]">
                          <Lock className="h-5 w-5" />
                        </div>
                        <h4 className="mt-3 text-xs font-extrabold text-[#211D1B]">
                          登录后展示收款码并绑定订单
                        </h4>
                        <p className="mt-1.5 text-[11px] leading-relaxed text-[#5E5853]">
                          免费注册立即获赠 <strong className="text-[#2E8B57]">3 天全站 16 组 Pro 试用</strong>，满意后再升级；登录后可扫码或直接用兑换码开通。
                        </p>
                      </div>
                    ) : (
                      <>
                        {/* WeChat / Alipay Channel Switcher */}
                        <div className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-xl border border-[#E7E1DD] bg-white p-1">
                          <button
                            type="button"
                            onClick={() => setQrChannel('wechat')}
                            className={`rounded-lg py-1.5 text-xs font-bold transition-all ${
                              qrChannel === 'wechat'
                                ? 'bg-[#07C160] text-white shadow-sm'
                                : 'text-[#5E5853] hover:text-[#211D1B]'
                            }`}
                          >
                            微信支付
                          </button>
                          <button
                            type="button"
                            onClick={() => setQrChannel('alipay')}
                            className={`rounded-lg py-1.5 text-xs font-bold transition-all ${
                              qrChannel === 'alipay'
                                ? 'bg-[#1677FF] text-white shadow-sm'
                                : 'text-[#5E5853] hover:text-[#211D1B]'
                            }`}
                          >
                            支付宝
                          </button>
                        </div>

                        <div className="mt-3 rounded-xl border border-[#E7E1DD] bg-white p-3 text-center shadow-sm">
                          <img
                            key={qrChannel}
                            src={qrChannel === 'wechat' ? '/pay-wechat.jpg' : '/pay-alipay.jpg'}
                            alt={
                              qrChannel === 'wechat'
                                ? '微信收款码 Henry (**宇)'
                                : '支付宝收款码 (**宇)'
                            }
                            className="mx-auto w-48 rounded-lg object-contain sm:w-52"
                          />
                          <p className="mt-2 text-[11px] font-semibold text-[#211D1B]">
                            {qrChannel === 'wechat'
                              ? `微信扫码或长按识别支付 ${displayPrice} · 收款人：Henry (**宇)`
                              : `支付宝扫一扫支付 ${displayPrice} · 收款人：**宇`}
                          </p>

                          <div className="mt-2.5 flex items-center justify-between gap-1.5 rounded-lg border border-[#E7E1DD] bg-[#F8F7F6] px-2.5 py-1.5 text-left">
                            <div className="min-w-0">
                              <span className="block font-mono text-[9px] uppercase text-[#6E6761]">
                                转账备注填此注册邮箱
                              </span>
                              <span className="block truncate font-mono text-[11px] font-semibold text-[#211D1B]">
                                {user.email}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={handleCopyUserEmail}
                              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#E7E1DD] bg-white px-2 py-1 text-[10px] font-semibold text-[#211D1B] hover:border-[#BB4D4D]/40"
                            >
                              {copiedUserEmail ? (
                                <>
                                  <Check className="h-3 w-3 text-[#2E8B57]" />
                                  <span className="text-[#2E8B57]">已复制</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  <span>复制</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </>
                    )}

                    <ol className="mt-3 space-y-1 text-[11px] text-[#5E5853]">
                      <li>1. 确认右侧金额（校园码 BSU2026 立减 ¥30）</li>
                      <li>2. 登录后使用微信/支付宝支付 {displayPrice}（备注邮箱）</li>
                      <li>3. 提交凭证后管理员人工核验，通常 5–15 分钟内开通</li>
                    </ol>

                    <a
                      href="https://afdian.com/a/anatoflow"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#BB4D4D]/30 bg-white px-3 py-2 text-[11px] font-bold text-[#BB4D4D] transition-colors hover:bg-[#F9ECEC]/60"
                    >
                      <span>不想扫个人码？去爱发电官方店下单购码</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  {/* Right: Order Summary & Proof Submission */}
                  <div className="flex flex-col justify-between md:col-span-7">
                    <div className="rounded-xl border border-[#E7E1DD] bg-[#F7F2EF]/60 p-4">
                      <div className="flex items-center justify-between text-xs text-[#5E5853]">
                        <span>{lang === 'zh' ? '当前选择方案' : 'Selected Plan'}</span>
                        <span className="font-bold text-[#211D1B]">
                          {isSprint14Selected
                            ? 'Pro 期末 14 天冲刺包（不自动续费）'
                            : selectedPlan === 'pro'
                              ? 'Pro 永久买断'
                              : 'Creator 创作者版'}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs text-[#5E5853]">
                        <span>{lang === 'zh' ? '优惠抵扣' : 'Promo Discount'}</span>
                        <span className="font-mono font-semibold text-[#2E8B57]">
                          {isSprint14Selected
                            ? '已享期末特惠直降价（不叠加折扣码）'
                            : appliedDiscount
                              ? `${appliedDiscount.code} (-¥${appliedDiscount.discountRmb})`
                              : lang === 'zh'
                                ? '未使用'
                                : 'None'}
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-baseline justify-between border-t border-[#E7E1DD] pt-2.5">
                        <span className="text-xs font-bold text-[#211D1B]">
                          {lang === 'zh' ? '应付总额' : 'Order Total'}
                        </span>
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-2xl font-extrabold tabular-nums text-[#BB4D4D]">
                            {displayPrice}
                          </span>
                          <span className="font-mono text-xs text-[#6E6761] line-through">
                            {displayOriginal}
                          </span>
                        </div>
                      </div>
                    </div>

                    {!user ? (
                      <div className="mt-4 rounded-xl border border-[#BB4D4D]/30 bg-[#F9ECEC]/70 p-4">
                        <p className="text-xs font-semibold text-[#211D1B]">
                          {lang === 'zh'
                            ? '请先注册或登录账号，以便将 Pro 权益绑定到您的个人账户：'
                            : 'Create or sign in to an account first so Pro access binds to your profile:'}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => openAuthModal('register')}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#BB4D4D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#A33D3D]"
                          >
                            <LogIn className="h-3.5 w-3.5" />
                            <span>
                              {lang === 'zh'
                                ? '立即注册并绑定推荐关系'
                                : 'Register Account'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openAuthModal('login')}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E1DD] bg-white px-4 py-2 text-xs font-semibold text-[#211D1B] hover:border-[#211D1B]/40"
                          >
                            {lang === 'zh' ? '已有账号去登录' : 'Sign In'}
                          </button>
                        </div>
                      </div>
                    ) : createdOrder ? (
                      <div className="mt-4 rounded-xl border border-[#2E8B57]/35 bg-[#EAF6EF] p-4">
                        <div className="flex items-center gap-2 text-sm font-bold text-[#2E8B57]">
                          <ShieldCheck className="h-4 w-4" />
                          <span>付款凭证已提交，等待管理员人工核验（预计 5–15 分钟）</span>
                        </div>
                        <div className="mt-2 space-y-1 font-mono text-[11px] text-[#211D1B]">
                          <div>订单号：{createdOrder.outTradeNo}</div>
                          <div>
                            金额：¥{createdOrder.amountRmb} · 状态：
                            {createdOrder.status === 'paid'
                              ? '已开通'
                              : '待管理员确认收款'}
                          </div>
                          {createdOrder.note && <div>备注：{createdOrder.note}</div>}
                        </div>
                        <p className="mt-2 text-[11px] text-[#5E5853]">
                          管理员（或校园大使）在后台点击「确认收款并开通」后，您的账号将自动升级。
                        </p>
                      </div>
                    ) : (
                      <form onSubmit={handleSubmitWechatOrder} className="mt-4 space-y-3">
                        <div>
                          <label className="block text-xs font-semibold text-[#211D1B]">
                            微信昵称 / 单号备注
                          </label>
                          <input
                            type="text"
                            value={payerNote}
                            onChange={(e) => setPayerNote(e.target.value)}
                            placeholder="例如：微信昵称张三 / 付款单号后4位 8832"
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] px-3.5 py-2.5 text-xs text-[#211D1B] placeholder:text-[#6E6761] focus:border-[#BB4D4D] focus:bg-white focus:outline-none"
                          />
                        </div>

                        {orderError && (
                          <p className="text-xs font-medium text-[#BB4D4D]">
                            {orderError}
                          </p>
                        )}

                        <button
                          type="submit"
                          disabled={submittingOrder}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#BB4D4D] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#A33D3D] disabled:opacity-50 sm:text-sm"
                        >
                          <span>
                            {submittingOrder
                              ? lang === 'zh'
                                ? '提交中...'
                                : 'Submitting...'
                              : '提交付款凭证（立即入账审核）'}
                          </span>
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 2: Redeem / 7-Day Trial Code */}
              {activeTab === 'redeem' && (
                <div className="mx-auto max-w-xl">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F9ECEC] text-[#BB4D4D]">
                      <Gift className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[#211D1B]">
                        {isZh
                          ? '输入兑换码或 7 天体验码，秒级解锁权限'
                          : 'Redeem an Activation or 7-Day Trial Code'}
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-[#5E5853]">
                        {androidNative ? (
                          isZh ? (
                            '输入已发放的体验码或授权激活码即可立即解锁对应权限。'
                          ) : (
                            'Paste any access code provided by your instructor or AnatoFlow team to unlock immediately.'
                          )
                        ) : isZh ? (
                          <>
                            适用于爱发电自助购码或北体大校园大使发放的 7 天体验码（如{' '}
                            <code className="rounded bg-[#F8F7F6] px-1.5 py-0.5 font-mono text-[#211D1B]">
                              BSU-TRY7-2026
                            </code>
                            ）、Pro 永久激活码或 Creator 创作者激活码。
                          </>
                        ) : (
                          'Paste any license key purchased via Creem, Afdian, or provided by your instructor to unlock all 16 rigs immediately.'
                        )}
                      </p>
                      {!androidNative && (
                        <a
                          href="https://afdian.com/a/anatoflow"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#BB4D4D] hover:underline"
                        >
                          <span>
                            {isZh
                              ? '还没有兑换码？前往爱发电官方主页购码 →'
                              : 'Need an activation key? Get yours on Afdian →'}
                          </span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  {!user ? (
                    <div className="mt-4 rounded-xl border border-[#BB4D4D]/30 bg-[#F9ECEC]/70 p-4">
                      <p className="text-xs font-semibold text-[#211D1B]">
                        {isZh
                          ? '请先注册或登录账号，再使用兑换码激活：'
                          : 'Please sign up or sign in first to redeem an activation code:'}
                      </p>
                      <button
                        type="button"
                        onClick={() => openAuthModal('register')}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#BB4D4D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A33D3D]"
                      >
                        <LogIn className="h-3.5 w-3.5" />
                        <span>{isZh ? '立即注册 / 登录' : 'Sign Up / Sign In'}</span>
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleRedeemSubmit} className="mt-4 space-y-3">
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          value={redeemInput}
                          onChange={(e) =>
                            setRedeemInput(e.target.value.toUpperCase())
                          }
                          placeholder={
                            androidNative
                              ? isZh
                                ? '输入激活码，例如 ANATO-PRO-XXXX'
                                : 'Enter activation code, e.g. ANATO-PRO-XXXX'
                              : isZh
                                ? '输入激活码，例如 BSU-TRY7-2026'
                                : 'Enter activation code, e.g. ANATO-PRO-XXXX'
                          }
                          className="min-h-[44px] flex-1 rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] px-4 py-2.5 font-mono text-xs font-semibold uppercase text-[#211D1B] placeholder:text-[#6E6761] focus:border-[#BB4D4D] focus:bg-white focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={redeeming}
                          className="min-h-[44px] rounded-xl bg-[#211D1B] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#3A3431] disabled:opacity-50"
                        >
                          {redeeming
                            ? isZh
                              ? '激活中...'
                              : 'Activating...'
                            : isZh
                              ? '立即激活'
                              : 'Activate Now'}
                        </button>
                      </div>

                      {redeemError && (
                        <p className="text-xs font-medium text-[#BB4D4D]">
                          {redeemError}
                        </p>
                      )}

                      {redeemSuccess && (
                        <div className="rounded-xl border border-[#2E8B57]/35 bg-[#EAF6EF] p-4">
                          <div className="flex items-center gap-2 text-sm font-bold text-[#2E8B57]">
                            <ShieldCheck className="h-4 w-4" />
                            <span>
                              {isZh ? (
                                <>
                                  兑换成功！已为您解锁{' '}
                                  {redeemSuccess.plan === 'creator'
                                    ? 'Creator 创作者版'
                                    : 'Pro 专业版'}
                                  （
                                  {redeemSuccess.durationDays
                                    ? `${redeemSuccess.durationDays} 天体验`
                                    : '永久买断'}
                                  ）
                                </>
                              ) : (
                                <>
                                  Activated!{' '}
                                  {redeemSuccess.plan === 'creator'
                                    ? 'Creator Studio'
                                    : 'Pro Plan'}{' '}
                                  unlocked (
                                  {redeemSuccess.durationDays
                                    ? `${redeemSuccess.durationDays}-Day Pass`
                                    : 'Lifetime'}
                                  )
                                </>
                              )}
                            </span>
                          </div>
                          <p className="mt-1 font-mono text-[11px] text-[#5E5853]">
                            {isZh
                              ? `激活码：${redeemSuccess.code} · 全部图层与无水印导出已立即可用`
                              : `Code: ${redeemSuccess.code} · All dissection layers and watermark-free exports are ready`}
                          </p>
                        </div>
                      )}
                    </form>
                  )}
                </div>
              )}

              {/* Tab 3: Campus / BSU 5-Person Group Buy (Web ZH only) */}
              {!androidNative && isZh && activeTab === 'group' && (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
                  <div className="space-y-3 md:col-span-6">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF1FB] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#2E66B8]">
                      BSU & UNIVERSITY GROUP BUY
                    </span>
                    <h4 className="text-base font-extrabold text-[#211D1B]">
                      宿舍 / 教研室 / 运动康复工作室 5 人拼团
                    </h4>
                    <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] p-3 text-center">
                      <div>
                        <div className="font-mono text-lg font-extrabold text-[#BB4D4D]">
                          ¥49
                        </div>
                        <div className="text-[10px] text-[#5E5853]">
                          每人永久 Pro
                        </div>
                      </div>
                      <div className="border-x border-[#E7E1DD]">
                        <div className="font-mono text-lg font-extrabold text-[#211D1B]">
                          5 人
                        </div>
                        <div className="text-[10px] text-[#5E5853]">
                          成团门槛
                        </div>
                      </div>
                      <div>
                        <div className="font-mono text-lg font-extrabold text-[#2E8B57]">
                          ¥245
                        </div>
                        <div className="text-[10px] text-[#5E5853]">
                          总价立省 ¥250
                        </div>
                      </div>
                    </div>
                    <ul className="space-y-1.5 text-xs text-[#5E5853]">
                      <li>• 5 个独立个人账号永久激活 Pro 全部功能</li>
                      <li>• 适合北京体育大学宿舍合买、解剖实训小组、康复导师带教</li>
                      <li>• 收集 5 位成员注册邮箱后统一由校园大使 / 管理员批量开通</li>
                    </ul>
                  </div>

                  <div className="flex flex-col justify-between rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] p-4 md:col-span-6">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#211D1B]">
                          一键复制团购申请模板
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleCopyGroupMessage()}
                          className="inline-flex items-center gap-1 rounded-full bg-[#211D1B] px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#3A3431]"
                        >
                          {copiedGroupMsg ? (
                            <>
                              <Check className="h-3 w-3 text-[#4ADE80]" />
                              <span>已复制</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>复制申请话术</span>
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="mt-2.5 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#E7E1DD] bg-white p-3 font-mono text-[11px] leading-relaxed text-[#5E5853]">
                        {groupInquiryMessage}
                      </pre>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 4: International Checkout via Creem (Web EN only — hidden in Play Store app) */}
              {!androidNative && !isZh && activeTab === 'intl' && (
                creemAvailableForTier ? (
                  <div className="mx-auto max-w-xl rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF6EF] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#2E8B57]">
                          <CreditCard className="h-3 w-3" />
                          Card · Apple Pay · Instant Unlock
                        </span>
                        {creemStatus.mode === 'test' && (
                          <span className="rounded-full bg-[#FBF4E6] px-2 py-0.5 font-mono text-[10px] font-bold text-[#9A6F24]">
                            TEST MODE
                          </span>
                        )}
                      </div>
                      <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#2E8B57] border border-[#E7E1DD]">
                        7-Day Refund Guarantee
                      </span>
                    </div>

                    <div className="mt-3 rounded-xl border border-[#E7E1DD] bg-white p-4">
                      <div className="flex items-center justify-between text-xs text-[#5E5853]">
                        <span>Selected Plan</span>
                        <span className="font-bold text-[#211D1B]">
                          {isSprint14Selected
                            ? 'Pro 14-Day Exam Pass (one-time)'
                            : selectedPlan === 'creator'
                              ? 'Creator Studio (2 devices + commercial)'
                              : 'Pro Lifetime'}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs text-[#5E5853]">
                        <span>Account Email</span>
                        <span className="font-mono font-semibold text-[#211D1B]">
                          {user ? user.email : 'Sign up free to bind license'}
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-baseline justify-between border-t border-[#E7E1DD] pt-2.5">
                        <span className="text-xs font-bold text-[#211D1B]">Total</span>
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-2xl font-extrabold tabular-nums text-[#BB4D4D]">
                            {displayPrice}
                          </span>
                          <span className="font-mono text-xs text-[#6E6761] line-through">
                            {displayOriginal}
                          </span>
                        </div>
                      </div>
                    </div>

                    {!user ? (
                      <div className="mt-4 rounded-xl border border-[#BB4D4D]/30 bg-[#F9ECEC]/70 p-4">
                        <p className="text-xs font-semibold text-[#211D1B]">
                          Sign up in 10 seconds to get an automatic 3-day Pro trial (no card required), then complete checkout anytime:
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => openAuthModal('register')}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#BB4D4D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#A33D3D]"
                          >
                            <LogIn className="h-3.5 w-3.5" />
                            <span>Start Free 3-Day Pro Trial &amp; Checkout</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openAuthModal('login')}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E1DD] bg-white px-4 py-2 text-xs font-semibold text-[#211D1B] hover:border-[#211D1B]/40"
                          >
                            Sign In
                          </button>
                        </div>
                      </div>
                    ) : creemConfirmed ? (
                      <div className="mt-4 rounded-xl border border-[#2E8B57]/35 bg-[#EAF6EF] p-4">
                        <div className="flex items-center gap-2 text-sm font-bold text-[#2E8B57]">
                          <CheckCircle2 className="h-5 w-5" />
                          <span>Payment confirmed! All 16 Pro rigs are now unlocked</span>
                        </div>
                        <p className="mt-1.5 text-xs text-[#1E6B4B]">
                          Close this modal to explore every anatomical layer and export watermark-free SVG/PNG plates.
                        </p>
                      </div>
                    ) : creemCheckout ? (
                      <div className="mt-4 space-y-3 rounded-xl border border-[#BB4D4D]/30 bg-white p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#211D1B]">
                            <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#BB4D4D]" />
                            <span>
                              Waiting for Creem payment confirmation (Order{' '}
                              {creemCheckout.order.outTradeNo})
                            </span>
                          </span>
                          <span className="font-mono text-[10px] text-[#6E6761]">
                            Checking every 3s
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <a
                            href={creemCheckout.checkoutUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#BB4D4D] px-4 py-2 text-xs font-bold text-white hover:bg-[#A33D3D]"
                          >
                            <span>Reopen Creem Checkout ({displayPrice})</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                          <button
                            type="button"
                            disabled={checkingCreemPayment}
                            onClick={() => void handleManualCheckCreemStatus()}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E1DD] bg-white px-4 py-2 text-xs font-bold text-[#211D1B] hover:border-[#211D1B]/40 disabled:opacity-50"
                          >
                            <RefreshCw
                              className={`h-3.5 w-3.5 ${checkingCreemPayment ? 'animate-spin' : ''}`}
                            />
                            <span>
                              {checkingCreemPayment
                                ? 'Checking...'
                                : "I've Paid — Check Status"}
                            </span>
                          </button>
                        </div>

                        {creemError && (
                          <p className="text-[11px] font-medium text-[#BB4D4D]">
                            {creemError}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="mt-4 space-y-2.5">
                        {creemError && (
                          <p className="text-xs font-medium text-[#BB4D4D]">
                            {creemError}
                          </p>
                        )}
                        <button
                          type="button"
                          disabled={startingCreem}
                          onClick={() => void handleStartCreemCheckout()}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#BB4D4D] px-5 py-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#A33D3D] disabled:opacity-50 sm:text-sm"
                        >
                          <CreditCard className="h-4 w-4" />
                          <span>
                            {startingCreem
                              ? 'Creating secure checkout session...'
                              : `Pay with Card / Apple Pay via Creem (${displayPrice})`}
                          </span>
                          <ExternalLink className="h-4 w-4" />
                        </button>
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E1DD] pt-3 text-[11px] text-[#5E5853]">
                      <button
                        type="button"
                        onClick={() => {
                          userPickedTabRef.current = true;
                          setActiveTab('redeem');
                        }}
                        className="font-semibold text-[#BB4D4D] underline"
                      >
                        Have a license key? Redeem Activation Code
                      </button>
                      <a
                        href="https://afdian.com/a/anatoflow"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold hover:text-[#211D1B] hover:underline"
                      >
                        <span>Official Afdian Store</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="mx-auto max-w-xl rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-sm font-extrabold text-[#211D1B]">
                        Official License Store ({displayPrice} one-time)
                      </h4>
                      <span className="rounded-full bg-[#EAF6EF] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#2E8B57]">
                        7-Day Refund Guarantee
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#5E5853]">
                      New accounts receive an automatic 3-day full Pro trial immediately upon signup (no credit card required). To unlock forever ({displayPrice}), obtain a license key from our official Afdian store and paste it in the{' '}
                      <button
                        type="button"
                        onClick={() => {
                          userPickedTabRef.current = true;
                          setActiveTab('redeem');
                        }}
                        className="font-bold text-[#BB4D4D] underline"
                      >
                        Redeem Activation Code
                      </button>{' '}
                      tab.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2.5">
                      <a
                        href="https://afdian.com/a/anatoflow"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#BB4D4D] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#A33D3D]"
                      >
                        <span>Open Official Afdian Store</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      {!user && (
                        <button
                          type="button"
                          onClick={() => openAuthModal('register')}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E1DD] bg-white px-4 py-2.5 text-xs font-bold text-[#211D1B] hover:border-[#211D1B]/40"
                        >
                          <span>Start Free 3-Day Pro Trial</span>
                        </button>
                      )}
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
          {/* Trust & Refund Guarantee Footer */}
          <div className="mt-4 rounded-xl border border-[#2E8B57]/25 bg-[#EAF6EF]/60 px-4 py-3 text-[11px] leading-relaxed text-[#211D1B]">
            <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-[#1E6B4B]">
              <span>
                {isZh
                  ? '✓ 支持 7 天无理由全额退款 · 一次性付款绝不自动续费扣款'
                  : '✓ 7-day no-questions-asked refund · One-time payment, zero auto-renewal'}
              </span>
              {androidNative ? (
                <a
                  href="mailto:support@anatoflow.com"
                  className="font-mono underline hover:text-[#BB4D4D]"
                >
                  support@anatoflow.com
                </a>
              ) : (
                <a
                  href={isZh ? 'https://afdian.com/a/anatoflow' : 'mailto:support@anatoflow.com'}
                  target={isZh ? '_blank' : undefined}
                  rel={isZh ? 'noopener noreferrer' : undefined}
                  className="font-mono underline hover:text-[#BB4D4D]"
                >
                  {isZh
                    ? '官方客服：爱发电私信 (afdian.com/a/anatoflow)'
                    : 'Support: support@anatoflow.com'}
                </a>
              )}
            </div>
            <p className="mt-1 text-[#5E5853]">
              {androidNative
                ? isZh
                  ? '如有内购或账号问题，请发送邮件至 support@anatoflow.com；站内康复实践卡仅作教学与评估参考，不构成医疗诊断或临床治疗承诺。'
                  : 'Need help with Google Play purchases or your account? Email support@anatoflow.com. Field Cards are strictly for educational reference, not medical diagnosis.'
                : isZh
                  ? '支付遇问题可直接点击上方爱发电主页私信客服或通过校园大使核对开通；站内康复实践卡仅作《运动解剖学》教学复习与体能评估参考，不作为医疗诊断或临床治疗承诺。'
                  : 'Need help with activation? Email support@anatoflow.com. Field Cards are strictly for educational reference, not medical diagnosis.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
