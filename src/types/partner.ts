export type PartnerViewerRole = 'partner' | 'founder_preview';

export interface PartnerDeepLink {
  id: string;
  label: string;
  url: string;
  painPoint: string;
}

export interface PartnerCopyCard {
  id: string;
  channel: 'campus-wall' | 'xiaohongshu' | 'douyin-bilibili' | 'wechat-group';
  channelLabel: string;
  badge: string;
  recommendedMedia: string;
  titleOptions: string[];
  body: string;
  tags?: string;
}

export interface PartnerRebuttalCard {
  id: string;
  scenario: string;
  reply: string;
  supportsCodePlaceholder?: boolean;
}

export interface PartnerLaunchStep {
  dayLabel: string;
  title: string;
  action: string;
}

export interface PartnerPlaybookPayload {
  slug: string;
  partnerName: string;
  viewerRole: PartnerViewerRole;
  referralCode: string;
  promoCode: string;
  proPriceRmb: number;
  bsuPriceRmb: number;
  groupPriceRmb: number;
  commissionRatePercent: number;
  mainUrl: string;
  deepLinks: PartnerDeepLink[];
  goldenRules: Array<{ title: string; detail: string }>;
  copyCards: PartnerCopyCard[];
  rebuttalCards: PartnerRebuttalCard[];
  launchSteps: PartnerLaunchStep[];
  updatedAt: string;
}

export interface PartnerKitError {
  code: 'LOGIN_REQUIRED' | 'FORBIDDEN' | 'DEMO_MODE' | 'NOT_FOUND';
  error: string;
  signedInEmail?: string;
  signedInNickname?: string;
}
