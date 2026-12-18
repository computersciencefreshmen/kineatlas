import { registerPlugin } from '@capacitor/core';
import { isAndroidNative, isNativeApp } from '../utils/platform';

interface FileExportPlugin {
  saveFile(options: {
    filename: string;
    mimeType: string;
    base64Data: string;
  }): Promise<{ saved: boolean; location: string; uri: string }>;
  shareFile(options: {
    filename: string;
    mimeType: string;
    base64Data: string;
    title?: string;
  }): Promise<{ shared: boolean }>;
  openExternalUrl(options: { url: string }): Promise<{ opened: boolean }>;
}

const FileExport = registerPlugin<FileExportPlugin>('FileExport');

export async function saveNativeExportFile(options: {
  filename: string;
  mimeType: string;
  base64Data: string;
}): Promise<{ saved: boolean; location: string; uri: string } | null> {
  if (!isAndroidNative()) return null;
  return FileExport.saveFile(options);
}

export async function shareNativeExportFile(options: {
  filename: string;
  mimeType: string;
  base64Data: string;
  title?: string;
}): Promise<boolean> {
  if (!isAndroidNative()) return false;
  const res = await FileExport.shareFile(options);
  return Boolean(res?.shared);
}

export async function openExternalUrl(url: string): Promise<void> {
  if (typeof window === 'undefined') return;
  const trimmed = url.trim();
  if (!trimmed) return;

  if (isAndroidNative()) {
    try {
      await FileExport.openExternalUrl({ url: trimmed });
      return;
    } catch {
      // Fallback below
    }
  }

  if (isNativeApp()) {
    window.open(trimmed, '_system', 'noopener,noreferrer');
    return;
  }

  window.open(trimmed, '_blank', 'noopener,noreferrer');
}
