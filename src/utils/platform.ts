import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

const NATIVE_TOKEN_KEY = 'anatoflow_native_jwt';
const DEFAULT_NATIVE_API_ORIGIN = 'https://anatoflow.com';

export function isNativeApp(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function isAndroidNative(): boolean {
  if (!isNativeApp()) return false;
  try {
    return Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export function getApiBaseUrl(): string {
  if (!isNativeApp()) return '';
  const override = import.meta.env.VITE_API_BASE_URL?.trim();
  return (override || DEFAULT_NATIVE_API_ORIGIN).replace(/\/+$/, '');
}

export function getNativeAuthToken(): string | null {
  if (!isNativeApp() || typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(NATIVE_TOKEN_KEY);
    return val && val.trim() ? val.trim() : null;
  } catch {
    return null;
  }
}

export function setNativeAuthToken(token: string | null | undefined): void {
  if (!isNativeApp() || typeof window === 'undefined') return;
  try {
    if (token && token.trim()) {
      window.localStorage.setItem(NATIVE_TOKEN_KEY, token.trim());
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function clearNativeAuthToken(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(NATIVE_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function triggerHaptic(
  style: 'light' | 'medium' | 'selection' = 'light',
): Promise<void> {
  if (!isNativeApp()) return;
  try {
    if (style === 'selection') {
      await Haptics.selectionStart();
      await Haptics.selectionChanged();
      await Haptics.selectionEnd();
      return;
    }
    await Haptics.impact({
      style: style === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light,
    });
  } catch {
    // Haptics unavailable on device or denied
  }
}
