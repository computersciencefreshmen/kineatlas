import { registerPlugin } from '@capacitor/core';
import { GOOGLE_PLAY_PRODUCT_IDS } from '../types/auth';
import { isAndroidNative } from '../utils/platform';

export interface PlayBillingProduct {
  productId: string;
  title: string;
  description: string;
  formattedPrice: string;
  priceAmountMicros?: number;
  priceCurrencyCode?: string;
}

export interface PlayBillingPurchase {
  productId: string;
  purchaseToken: string;
  orderId?: string;
  purchaseTime?: number;
  purchaseState?: number;
  isAcknowledged?: boolean;
}

interface PlayBillingPluginInterface {
  queryProducts(options: {
    productIds: string[];
  }): Promise<{ products: PlayBillingProduct[] }>;
  purchaseProduct(options: {
    productId: string;
    obfuscatedAccountId?: string;
  }): Promise<PlayBillingPurchase>;
  queryPurchases(): Promise<{ purchases: PlayBillingPurchase[] }>;
  acknowledgePurchase(options: {
    purchaseToken: string;
  }): Promise<{ acknowledged: boolean }>;
}

const PlayBillingPlugin = registerPlugin<PlayBillingPluginInterface>('PlayBilling');

export const PLAY_FALLBACK_PRICES: Record<string, string> = {
  [GOOGLE_PLAY_PRODUCT_IDS.sprint14]: '$9.00',
  [GOOGLE_PLAY_PRODUCT_IDS.pro]: '$39.00',
  [GOOGLE_PLAY_PRODUCT_IDS.creator]: '$99.00',
};

export async function queryPlayProducts(): Promise<PlayBillingProduct[]> {
  if (!isAndroidNative()) return [];
  try {
    const res = await PlayBillingPlugin.queryProducts({
      productIds: Object.values(GOOGLE_PLAY_PRODUCT_IDS),
    });
    return Array.isArray(res?.products) ? res.products : [];
  } catch {
    return [];
  }
}

export async function purchasePlayProduct(
  productId: string,
  userId?: string,
): Promise<PlayBillingPurchase> {
  if (!isAndroidNative()) {
    throw new Error('Google Play Billing is only available in the Android app.');
  }
  return PlayBillingPlugin.purchaseProduct({
    productId,
    obfuscatedAccountId: userId,
  });
}

export async function restorePlayPurchases(): Promise<PlayBillingPurchase[]> {
  if (!isAndroidNative()) return [];
  const res = await PlayBillingPlugin.queryPurchases();
  return Array.isArray(res?.purchases) ? res.purchases : [];
}

export async function acknowledgePlayPurchase(
  purchaseToken: string,
): Promise<void> {
  if (!isAndroidNative() || !purchaseToken) return;
  try {
    await PlayBillingPlugin.acknowledgePurchase({ purchaseToken });
  } catch {
    // Non-fatal: server verification also calls Android Publisher :acknowledge
  }
}
