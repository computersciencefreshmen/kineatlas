/**
 * Zero-dependency resilient fetch helper for AnatoFlow SEO/GEO CLI scripts.
 *
 * Strategy:
 * 1. Explicit HTTPS_PROXY / HTTP_PROXY env vars -> try proxy tunnel first (8s), then direct fetch retries (8s each).
 * 2. No proxy env var (CI/Linux/macOS, or Windows default) -> try direct native fetch() first
 *    (up to 3 bounded 8s attempts with 300ms backoff), then fall back to the Windows system proxy
 *    (HTTP CONNECT + TLS, 6s cap) only if every direct attempt fails with a transient socket/TLS error.
 */

import { execFileSync } from 'node:child_process';
import http from 'node:http';
import https from 'node:https';
import tls from 'node:tls';

const DEFAULT_TIMEOUT_MS = 15000;
const DIRECT_ATTEMPT_TIMEOUT_MS = 8000;
const FALLBACK_PROXY_TIMEOUT_MS = 6000;
const RETRY_BACKOFF_MS = 300;
const MAX_REDIRECTS = 5;

let windowsProxyCache;

function normalizeProxyUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
}

function parseWindowsProxyServer(raw, protocol) {
  const value = (raw || '').trim();
  if (!value) return null;
  if (!value.includes('=')) {
    return normalizeProxyUrl(value);
  }
  const entries = {};
  for (const part of value.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim().toLowerCase();
    const val = part.slice(eqIdx + 1).trim();
    if (key && val) entries[key] = val;
  }
  const picked =
    protocol === 'https:'
      ? entries.https || entries.http
      : entries.http || entries.https;
  return normalizeProxyUrl(picked);
}

function readWindowsSystemProxy() {
  if (windowsProxyCache !== undefined) return windowsProxyCache;
  windowsProxyCache = null;
  if (process.platform !== 'win32') return null;

  try {
    const output = execFileSync(
      'reg',
      ['query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    );
    const enableMatch = /ProxyEnable\s+REG_DWORD\s+0x([0-9a-fA-F]+)/i.exec(output);
    const enabled = enableMatch ? parseInt(enableMatch[1], 16) === 1 : false;
    if (!enabled) return null;
    const serverMatch = /ProxyServer\s+REG_SZ\s+(.+)/i.exec(output);
    if (!serverMatch) return null;
    windowsProxyCache = serverMatch[1].trim();
    return windowsProxyCache;
  } catch {
    return null;
  }
}

function isBypassedByNoProxy(hostname) {
  const raw = process.env.NO_PROXY || process.env.no_proxy || '';
  if (!raw.trim()) return false;
  const host = hostname.toLowerCase();
  return raw
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
    .some((pattern) => {
      if (pattern === '*') return true;
      const clean = pattern.replace(/^\*\./, '.');
      if (clean.startsWith('.')) {
        return host === clean.slice(1) || host.endsWith(clean);
      }
      return host === clean || host.endsWith(`.${clean}`);
    });
}

function getEnvProxyUrl(parsed) {
  const envProxy =
    parsed.protocol === 'https:'
      ? process.env.HTTPS_PROXY ||
        process.env.https_proxy ||
        process.env.HTTP_PROXY ||
        process.env.http_proxy
      : process.env.HTTP_PROXY ||
        process.env.http_proxy ||
        process.env.HTTPS_PROXY ||
        process.env.https_proxy;
  return envProxy ? normalizeProxyUrl(envProxy) : null;
}

export function resolveProxyUrl(targetUrl) {
  let parsed;
  try {
    parsed = targetUrl instanceof URL ? targetUrl : new URL(String(targetUrl));
  } catch {
    return null;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
  if (isBypassedByNoProxy(parsed.hostname)) return null;

  const envUrl = getEnvProxyUrl(parsed);
  if (envUrl) return envUrl;

  if (process.platform === 'win32') {
    const winRaw = readWindowsSystemProxy();
    return winRaw ? parseWindowsProxyServer(winRaw, parsed.protocol) : null;
  }
  return null;
}

export function getDetectedProxyUrl(targetUrl = 'https://anatoflow.com') {
  try {
    const parsed = new URL(String(targetUrl));
    if (isBypassedByNoProxy(parsed.hostname)) return null;
    return getEnvProxyUrl(parsed) || null;
  } catch {
    return null;
  }
}

function normalizeHeaders(headersInit) {
  const out = {};
  if (!headersInit) return out;
  if (typeof headersInit.forEach === 'function') {
    headersInit.forEach((value, key) => {
      out[key] = String(value);
    });
    return out;
  }
  if (Array.isArray(headersInit)) {
    for (const [key, value] of headersInit) {
      out[key] = String(value);
    }
    return out;
  }
  for (const [key, value] of Object.entries(headersInit)) {
    if (value !== undefined && value !== null) {
      out[key] = String(value);
    }
  }
  return out;
}

function toBodyBuffer(body) {
  if (body === undefined || body === null) return null;
  if (Buffer.isBuffer(body)) return body;
  if (typeof body === 'string') return Buffer.from(body, 'utf8');
  if (body instanceof Uint8Array) return Buffer.from(body);
  return Buffer.from(String(body), 'utf8');
}

function buildFetchLikeResponse(finalUrl, res, bodyBuffer) {
  const headersMap = new Map();
  for (const [key, value] of Object.entries(res.headers || {})) {
    if (Array.isArray(value)) {
      headersMap.set(key.toLowerCase(), value.join(', '));
    } else if (value !== undefined) {
      headersMap.set(key.toLowerCase(), String(value));
    }
  }
  const textValue = bodyBuffer.toString('utf8');
  return {
    ok: res.statusCode >= 200 && res.statusCode < 300,
    status: res.statusCode || 0,
    statusText: res.statusMessage || '',
    url: finalUrl,
    headers: {
      get: (name) => headersMap.get(String(name).toLowerCase()) ?? null,
      has: (name) => headersMap.has(String(name).toLowerCase()),
    },
    text: async () => textValue,
    json: async () => JSON.parse(textValue),
    arrayBuffer: async () =>
      bodyBuffer.buffer.slice(bodyBuffer.byteOffset, bodyBuffer.byteOffset + bodyBuffer.byteLength),
  };
}

function createAttemptSignal(outerSignal, timeoutMs) {
  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort(new Error(`Attempt timed out after ${timeoutMs}ms`));
  }, timeoutMs);

  let combinedSignal = controller.signal;
  let cleanupOuter = () => {};

  if (outerSignal) {
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.any === 'function') {
      combinedSignal = AbortSignal.any([outerSignal, controller.signal]);
    } else {
      const onOuterAbort = () => controller.abort(outerSignal.reason);
      if (outerSignal.aborted) {
        controller.abort(outerSignal.reason);
      } else {
        outerSignal.addEventListener('abort', onOuterAbort, { once: true });
        cleanupOuter = () => outerSignal.removeEventListener('abort', onOuterAbort);
      }
    }
  }

  return {
    signal: combinedSignal,
    didTimeout: () => timedOut,
    cleanup: () => {
      clearTimeout(timer);
      cleanupOuter();
    },
  };
}

function isAbortError(err) {
  return err?.name === 'AbortError' || err?.code === 'ABORT_ERR';
}

function isRetryableNetworkError(err, attemptTimedOut, outerAborted) {
  if (outerAborted) return false;
  if (attemptTimedOut) return true;
  if (!err) return false;
  if (err.name === 'TimeoutError') return true;
  if (isAbortError(err)) return false;
  const code = err.code || err.cause?.code || '';
  const msg = `${err.message || ''} ${err.cause?.message || ''}`;
  return (
    /^(ECONNRESET|ECONNREFUSED|ETIMEDOUT|EPIPE|EAI_AGAIN|ENOTFOUND|UND_ERR_CONNECT_TIMEOUT|UND_ERR_SOCKET)$/.test(
      code,
    ) ||
    /fetch failed|disconnected before secure TLS|socket hang up|Proxy CONNECT failed|timed out/i.test(
      msg,
    )
  );
}

function executeSingleProxiedRequest(targetUrl, proxyUrl, options, timeoutMs) {
  const target = new URL(targetUrl);
  const proxy = new URL(proxyUrl);
  const method = (options.method || 'GET').toUpperCase();
  const headers = normalizeHeaders(options.headers);
  const bodyBuffer = toBodyBuffer(options.body);
  const externalSignal = options.signal;

  if (bodyBuffer && !Object.keys(headers).some((k) => k.toLowerCase() === 'content-length')) {
    headers['content-length'] = String(bodyBuffer.length);
  }
  if (!Object.keys(headers).some((k) => k.toLowerCase() === 'host')) {
    headers.host = target.host;
  }
  if (!Object.keys(headers).some((k) => k.toLowerCase() === 'connection')) {
    headers.connection = 'close';
  }

  const proxyHeaders = {};
  if (proxy.username || proxy.password) {
    const creds = `${decodeURIComponent(proxy.username)}:${decodeURIComponent(proxy.password)}`;
    proxyHeaders['proxy-authorization'] = `Basic ${Buffer.from(creds).toString('base64')}`;
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    let activeReq = null;
    let activeConnectReq = null;
    let activeSocket = null;
    let timeoutTimer = null;

    const cleanup = () => {
      if (timeoutTimer) {
        clearTimeout(timeoutTimer);
        timeoutTimer = null;
      }
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onAbort);
      }
    };

    const fail = (err) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (activeConnectReq) activeConnectReq.destroy();
      if (activeReq) activeReq.destroy();
      if (activeSocket) activeSocket.destroy();
      reject(err);
    };

    const onAbort = () => {
      fail(new DOMException('The operation was aborted.', 'AbortError'));
    };

    if (externalSignal) {
      if (externalSignal.aborted) {
        onAbort();
        return;
      }
      externalSignal.addEventListener('abort', onAbort, { once: true });
    }

    timeoutTimer = setTimeout(() => {
      fail(new Error(`Attempt timed out after ${timeoutMs}ms: ${targetUrl}`));
    }, timeoutMs);

    const handleResponse = (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve({ res, buffer: Buffer.concat(chunks) });
      });
      res.on('error', fail);
    };

    const proxyPort = proxy.port ? Number(proxy.port) : proxy.protocol === 'https:' ? 443 : 80;
    const targetPort = target.port ? Number(target.port) : target.protocol === 'https:' ? 443 : 80;

    if (target.protocol === 'http:') {
      activeReq = http.request(
        {
          hostname: proxy.hostname,
          port: proxyPort,
          method,
          path: target.href,
          headers: { ...headers, ...proxyHeaders },
        },
        handleResponse,
      );
      activeReq.on('error', fail);
      if (bodyBuffer) activeReq.write(bodyBuffer);
      activeReq.end();
      return;
    }

    activeConnectReq = http.request({
      hostname: proxy.hostname,
      port: proxyPort,
      method: 'CONNECT',
      path: `${target.hostname}:${targetPort}`,
      headers: {
        host: `${target.hostname}:${targetPort}`,
        ...proxyHeaders,
      },
    });

    activeConnectReq.on('connect', (connectRes, socket) => {
      activeSocket = socket;
      if (connectRes.statusCode !== 200) {
        socket.destroy();
        fail(new Error(`Proxy CONNECT failed with HTTP ${connectRes.statusCode} for ${target.host}`));
        return;
      }

      const tlsSocket = tls.connect({
        socket,
        servername: target.hostname,
      });
      activeSocket = tlsSocket;
      tlsSocket.on('error', fail);

      activeReq = https.request(
        {
          hostname: target.hostname,
          port: targetPort,
          method,
          path: `${target.pathname}${target.search}`,
          headers,
          createConnection: () => tlsSocket,
          agent: false,
        },
        handleResponse,
      );
      activeReq.on('error', fail);
      if (bodyBuffer) activeReq.write(bodyBuffer);
      activeReq.end();
    });

    activeConnectReq.on('error', fail);
    activeConnectReq.end();
  });
}

async function fetchViaProxyWithRedirects(url, proxyUrl, options, timeoutMs) {
  let currentUrl = String(url);
  let method = (options.method || 'GET').toUpperCase();
  let body = options.body;
  let headers = normalizeHeaders(options.headers);
  const redirectMode = options.redirect || 'follow';

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const { res, buffer } = await executeSingleProxiedRequest(
      currentUrl,
      proxyUrl,
      { ...options, method, body, headers },
      timeoutMs,
    );

    const status = res.statusCode || 0;
    const location = res.headers?.location;
    if (
      redirectMode === 'follow' &&
      location &&
      (status === 301 || status === 302 || status === 303 || status === 307 || status === 308)
    ) {
      if (hop === MAX_REDIRECTS) {
        throw new Error(`Too many redirects while fetching ${url}`);
      }
      currentUrl = new URL(location, currentUrl).toString();
      if (status === 303 || ((status === 301 || status === 302) && method === 'POST')) {
        method = 'GET';
        body = undefined;
        for (const k of Object.keys(headers)) {
          if (k.toLowerCase() === 'content-length' || k.toLowerCase() === 'content-type') {
            delete headers[k];
          }
        }
      }
      delete headers.host;
      delete headers.Host;
      continue;
    }

    return buildFetchLikeResponse(currentUrl, res, buffer);
  }

  throw new Error(`Failed to fetch ${url}`);
}

export async function proxyFetch(url, options = {}) {
  const urlStr = String(url);
  let parsed;
  try {
    parsed = new URL(urlStr);
  } catch {
    return fetch(urlStr, options);
  }

  const outerSignal = options.signal;
  const bypassed = isBypassedByNoProxy(parsed.hostname);
  const envProxy = bypassed ? null : getEnvProxyUrl(parsed);
  const winProxy =
    !bypassed && !envProxy && process.platform === 'win32'
      ? parseWindowsProxyServer(readWindowsSystemProxy(), parsed.protocol)
      : null;

  const attempts = [];
  if (envProxy) {
    attempts.push({ type: 'proxy', proxyUrl: envProxy, timeoutMs: DIRECT_ATTEMPT_TIMEOUT_MS });
    attempts.push({ type: 'direct', timeoutMs: DIRECT_ATTEMPT_TIMEOUT_MS });
    attempts.push({ type: 'direct', timeoutMs: DIRECT_ATTEMPT_TIMEOUT_MS });
  } else {
    attempts.push({ type: 'direct', timeoutMs: DIRECT_ATTEMPT_TIMEOUT_MS });
    attempts.push({ type: 'direct', timeoutMs: DIRECT_ATTEMPT_TIMEOUT_MS });
    attempts.push({ type: 'direct', timeoutMs: DIRECT_ATTEMPT_TIMEOUT_MS });
    if (winProxy) {
      attempts.push({ type: 'proxy', proxyUrl: winProxy, timeoutMs: FALLBACK_PROXY_TIMEOUT_MS });
    }
  }

  let lastErr;
  for (let i = 0; i < attempts.length; i += 1) {
    const attempt = attempts[i];
    const attemptGuard = createAttemptSignal(
      outerSignal,
      attempt.timeoutMs ?? options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    );
    try {
      if (attempt.type === 'proxy') {
        return await fetchViaProxyWithRedirects(
          urlStr,
          attempt.proxyUrl,
          { ...options, signal: attemptGuard.signal },
          attempt.timeoutMs,
        );
      }
      return await fetch(urlStr, { ...options, signal: attemptGuard.signal });
    } catch (err) {
      lastErr = err;
      const outerAborted = Boolean(outerSignal?.aborted);
      if (
        i === attempts.length - 1 ||
        !isRetryableNetworkError(err, attemptGuard.didTimeout(), outerAborted)
      ) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, RETRY_BACKOFF_MS));
    } finally {
      attemptGuard.cleanup();
    }
  }

  throw lastErr;
}
