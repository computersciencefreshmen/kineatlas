/**
 * Copy a PNG data URL directly to the system clipboard via ClipboardItem.
 * Falls back gracefully when the host browser blocks image clipboard writes.
 */
export async function copyPngDataUrlToClipboard(
  dataUrl: string,
): Promise<{ ok: boolean; error?: string }> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard?.write ||
    typeof ClipboardItem === 'undefined'
  ) {
    return {
      ok: false,
      error: '当前浏览器不支持直接复制图片，请长按图片或点击下载 PNG。',
    };
  }

  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const pngBlob =
      blob.type === 'image/png' ? blob : new Blob([blob], { type: 'image/png' });
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: '浏览器限制直接写入图片剪贴板，请直接长按图片或点击下载 PNG。',
    };
  }
}
