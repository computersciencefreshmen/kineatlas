#!/usr/bin/env node
import { createHmac } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TMP_DIR = mkdtempSync(path.join(os.tmpdir(), 'anatoflow-verify-'));
after(() => rmSync(TMP_DIR, { recursive: true, force: true }));

globalThis.__mockSupabaseHandler = () => ({ data: null, error: null });
globalThis.__mockSupabase = {
  from(table) {
    const state = { table, op: 'select', payload: null, filters: {} };
    const exec = () => Promise.resolve(globalThis.__mockSupabaseHandler(state));
    const chain = {
      select: () => chain,
      insert: (p) => ((state.op = 'insert'), (state.payload = p), chain),
      update: (p) => ((state.op = 'update'), (state.payload = p), chain),
      eq: (k, v) => ((state.filters[k] = v), chain),
      lt: () => chain,
      maybeSingle: exec,
      single: exec,
      then: (res, rej) => exec().then(res, rej),
    };
    return chain;
  },
};

const supabaseStubPlugin = {
  name: 'mock-supabase',
  setup(build) {
    build.onResolve({ filter: /^@supabase\/supabase-js$/ }, () => ({ path: 'mock-supabase', namespace: 'mock-supabase' }));
    build.onLoad({ filter: /.*/, namespace: 'mock-supabase' }, () => ({
      contents: 'export function createClient() { return globalThis.__mockSupabase; }',
      loader: 'js',
    }));
  },
};

async function bundleAndImport(relPath, useMockSupabase = false) {
  const outFile = path.join(TMP_DIR, relPath.replace(/[/\\]/g, '_').replace(/\.tsx?$/, '.mjs'));
  await esbuild.build({
    entryPoints: [path.join(ROOT, relPath)],
    outfile: outFile,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node20',
    logLevel: 'silent',
    banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
    plugins: useMockSupabase ? [supabaseStubPlugin] : [],
  });
  return import(pathToFileURL(outFile).href);
}

function collectFiles(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) collectFiles(full, out);
    else if (/\.(ts|tsx|js|mjs|html|json|txt|xml|md)$/i.test(entry)) out.push(full);
  }
  return out;
}

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    setHeader(k, v) { this.headers[k] = v; return this; },
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; },
    send(data) { this.body = data; return this; },
  };
}

function resetCreemEnv(overrides = {}) {
  for (const k of [
    'CREEM_API_KEY', 'CREEM_WEBHOOK_SECRET', 'CREEM_PRODUCT_SPRINT14',
    'CREEM_PRODUCT_PRO', 'CREEM_PRODUCT_CREATOR', 'CREEM_TEST_MODE', 'CREEM_SUCCESS_URL',
  ]) delete process.env[k];
  Object.assign(process.env, overrides);
}

const [{ QUIZ_QUESTIONS }, { EXAM_GUIDES }, { TISSUES }, creem, entitlements, auth, checkoutMod, webhookMod] =
  await Promise.all([
    bundleAndImport('src/data/examQuiz.ts'),
    bundleAndImport('src/data/examGuides.ts'),
    bundleAndImport('src/data/tissues.ts'),
    bundleAndImport('api/_lib/creem.ts'),
    bundleAndImport('api/_lib/entitlements.ts'),
    bundleAndImport('api/_lib/auth.ts', true),
    bundleAndImport('api/billing/checkout.ts', true),
    bundleAndImport('api/webhooks/creem.ts', true),
  ]);

const TISSUE_IDS = new Set(TISSUES.map((t) => t.id));

describe('R3: 50-question Exam Quiz & clean copy', () => {
  it('has 50 sequential questions covering all 16 TissueIds with 4 bilingual options & distributed answers', () => {
    assert.equal(QUIZ_QUESTIONS.length, 50);
    assert.equal(TISSUE_IDS.size, 16);
    const covered = new Set();
    const counts = [0, 0, 0, 0];
    QUIZ_QUESTIONS.forEach((q, i) => {
      assert.equal(q.id, i + 1);
      assert.ok(TISSUE_IDS.has(q.tissueId), `Invalid tissueId: ${q.tissueId}`);
      covered.add(q.tissueId);
      assert.equal(q.options.zh.length, 4);
      assert.equal(q.options.en.length, 4);
      assert.ok(q.options.zh.every((s) => typeof s === 'string' && s.trim()));
      assert.ok(q.options.en.every((s) => typeof s === 'string' && s.trim()));
      assert.ok(Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex <= 3);
      counts[q.correctIndex] += 1;
    });
    assert.equal(covered.size, 16);
    assert.ok(counts.every((c) => c > 0), `Unbalanced correctIndex distribution: ${counts}`);
  });

  it('ExamQuizSection uses QUIZ_QUESTIONS.length and gates perfect banner on full run', () => {
    const src = readFileSync(path.join(ROOT, 'src/components/sections/ExamQuizSection.tsx'), 'utf8');
    assert.match(src, /QUIZ_QUESTIONS\.length/);
    assert.doesNotMatch(src, /\*\s*10\b/);
    assert.match(src, /answeredCount\s*===\s*QUIZ_QUESTIONS\.length/);
    assert.match(src, /wrongQuestions\.length\s*===\s*0/);
  });

  it('contains zero stale 10-question strings across src/, api/, scripts/prerender-pages.mjs, and dist/', () => {
    const staleRe = /10\s*题|10\s*道|10-Q|10-question/i;
    const files = [
      ...collectFiles(path.join(ROOT, 'src')),
      ...collectFiles(path.join(ROOT, 'api')),
      path.join(ROOT, 'scripts/prerender-pages.mjs'),
      ...collectFiles(path.join(ROOT, 'dist')),
    ];
    for (const f of files) {
      assert.equal(staleRe.test(readFileSync(f, 'utf8')), false, `Stale 10-question copy in ${f}`);
    }
  });
});

describe('R4: 12 Exam Guides & prerendered homepage links', () => {
  const ORIGINAL_SLUGS = [
    'pushup-biomechanics', 'squat-biomechanics', 'basketball-shooting-analysis',
    'pullup-biomechanics', 'trendelenburg-gluteus-medius', 'sports-anatomy-exam-cheatsheet',
  ];

  it('exports 12 unique exam guides preserving all 6 original slugs and valid content', () => {
    assert.equal(EXAM_GUIDES.length, 12);
    assert.equal(new Set(EXAM_GUIDES.map((g) => g.slug)).size, 12);
    assert.equal(new Set(EXAM_GUIDES.map((g) => g.title)).size, 12);
    assert.equal(new Set(EXAM_GUIDES.map((g) => g.description)).size, 12);
    for (const slug of ORIGINAL_SLUGS) assert.ok(EXAM_GUIDES.some((g) => g.slug === slug), `Missing ${slug}`);
    for (const g of EXAM_GUIDES) {
      assert.ok(g.recommendedTissues.length > 0 && g.recommendedTissues.every((id) => TISSUE_IDS.has(id)));
      assert.ok(g.phases.length > 0 && g.commonTraps.length > 0 && g.faqs.length > 0);
    }
  });

  it('dist/index.html and dist/zh/index.html link to all 12 /zh/guides/<slug>', () => {
    for (const rel of ['dist/index.html', 'dist/zh/index.html']) {
      const html = readFileSync(path.join(ROOT, rel), 'utf8');
      for (const g of EXAM_GUIDES) assert.ok(html.includes(`/zh/guides/${g.slug}`), `${rel} missing ${g.slug}`);
    }
  });
});

describe('R5: Creem helpers, checkout handler & webhook handler', () => {
  it('verifies Creem HMAC signatures, base URLs, public status, and product/tier mapping', () => {
    const secret = 'whsec_test_123';
    const raw = '{"eventType":"checkout.completed"}';
    const sig = createHmac('sha256', secret).update(raw).digest('hex');
    assert.equal(creem.verifyCreemSignature(raw, sig, secret), true);
    assert.equal(creem.verifyCreemSignature(Buffer.from(raw), sig.toUpperCase(), secret), true);
    assert.equal(creem.verifyCreemSignature(raw, 'bad', secret), false);
    assert.equal(creem.verifyCreemSignature(raw, sig, ''), false);

    resetCreemEnv();
    assert.equal(creem.getCreemBaseUrl('creem_test_abc'), 'https://test-api.creem.io');
    assert.equal(creem.getCreemBaseUrl('creem_live_abc'), 'https://api.creem.io');
    assert.deepEqual(creem.getCreemPublicStatus(), {
      configured: false, mode: 'unconfigured', plans: { sprint14: false, pro: false, creator: false },
    });

    resetCreemEnv({
      CREEM_API_KEY: 'creem_test_key', CREEM_PRODUCT_SPRINT14: 'prod_s14',
      CREEM_PRODUCT_PRO: 'prod_pro', CREEM_PRODUCT_CREATOR: 'prod_cr',
    });
    assert.equal(creem.getCreemPublicStatus().mode, 'test');
    assert.deepEqual(creem.mapCreemProductToTier('prod_s14'), { plan: 'pro', isSprint14: true });
    assert.deepEqual(creem.mapCreemProductToTier({ id: 'prod_cr' }), { plan: 'creator', isSprint14: false });
    assert.deepEqual(creem.mapCreemProductToTier('x', { tier: 'sprint14' }), { plan: 'pro', isSprint14: true });
    assert.deepEqual(creem.mapCreemProductToTier('x', { plan: 'creator' }), { plan: 'creator', isSprint14: false });
  });

  it('computeNextEntitlement handles sprint14, stacking, lifetime, and creator upgrades', () => {
    const s1 = entitlements.computeNextEntitlement({ plan: 'free', plan_expires_at: null }, 'pro', true);
    assert.equal(s1.plan, 'pro');
    assert.ok(s1.planExpiresAt);
    const future = new Date(Date.now() + 5 * 86_400_000).toISOString();
    const stacked = entitlements.computeNextEntitlement({ plan: 'pro', plan_expires_at: future }, 'pro', true);
    assert.ok(new Date(stacked.planExpiresAt).getTime() > new Date(future).getTime() + 13 * 86_400_000);
    assert.deepEqual(entitlements.computeNextEntitlement({ plan: 'pro', plan_expires_at: null }, 'pro', true), { plan: 'pro', planExpiresAt: null });
    assert.deepEqual(entitlements.computeNextEntitlement({ plan: 'creator', plan_expires_at: null }, 'pro', true), { plan: 'creator', planExpiresAt: null });
  });

  it('checkout returns 200 on GET ?creemStatus=1 and 503 CREEM_NOT_CONFIGURED on POST with 0 order DB calls', async () => {
    resetCreemEnv();
    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-key';

    const getRes = createMockRes();
    await checkoutMod.default({ method: 'GET', query: { creemStatus: '1' }, headers: {} }, getRes);
    assert.equal(getRes.statusCode, 200);
    assert.equal(getRes.body.configured, false);

    const orderCalls = [];
    globalThis.__mockSupabaseHandler = (q) => {
      if (q.table === 'kine_orders') orderCalls.push(q);
      if (q.table === 'kine_users') {
        return { data: { id: 'u1', email: 'u@example.com', nickname: 'U', role: 'user', plan: 'free', plan_expires_at: null, referred_by: null, referral_code: 'R1', created_at: '2026-01-01' }, error: null };
      }
      return { data: null, error: null };
    };
    const token = auth.signSessionToken({ id: 'u1', email: 'u@example.com', role: 'user' });
    const postRes = createMockRes();
    await checkoutMod.default({
      method: 'POST', query: {}, headers: { cookie: `anatoflow_session=${token}` },
      body: { plan: 'pro', paymentMethod: 'creem', durationDays: 14 },
    }, postRes);
    assert.equal(postRes.statusCode, 503);
    assert.equal(postRes.body.code, 'CREEM_NOT_CONFIGURED');
    assert.equal(orderCalls.length, 0);
  });

  it('webhook enforces secret, signature, raw body, event filtering, Path 1, and Path 2 (23505 & 23514)', async () => {
    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-key';
    delete process.env.NOTIFY_WEBHOOK_URL;
    const sign = (raw) => createHmac('sha256', 'whsec_live').update(raw).digest('hex');

    resetCreemEnv();
    const res503 = createMockRes();
    await webhookMod.default({ method: 'POST', headers: {}, body: '{}' }, res503);
    assert.equal(res503.statusCode, 503);

    resetCreemEnv({ CREEM_WEBHOOK_SECRET: 'whsec_live', CREEM_PRODUCT_PRO: 'prod_pro' });
    const res400 = createMockRes();
    await webhookMod.default({ method: 'POST', headers: { 'creem-signature': 'abc' }, body: { preParsed: true } }, res400);
    assert.equal(res400.statusCode, 400);

    const res401 = createMockRes();
    await webhookMod.default({ method: 'POST', headers: { 'creem-signature': 'bad' }, body: '{"eventType":"checkout.completed"}' }, res401);
    assert.equal(res401.statusCode, 401);

    const ign = JSON.stringify({ eventType: 'refund.created', object: {} });
    const resIgn = createMockRes();
    await webhookMod.default({ method: 'POST', headers: { 'creem-signature': sign(ign) }, body: ign }, resIgn);
    assert.equal(resIgn.statusCode, 200);
    assert.equal(resIgn.body.ignored, 'refund.created');

    // Path 1: atomic pending -> paid
    let p1User = null;
    globalThis.__mockSupabaseHandler = (q) => {
      if (q.table === 'kine_orders' && q.op === 'select') return { data: { id: 'o1', out_trade_no: 'KA-100', user_id: 'u1', user_email: 'u@example.com', plan: 'pro', amount_rmb: 129, note: '', status: 'pending', referral_code: null }, error: null };
      if (q.table === 'kine_orders' && q.op === 'update') return { data: { id: 'o1', out_trade_no: 'KA-100', user_id: 'u1', user_email: 'u@example.com', plan: 'pro', amount_rmb: 129, note: 'creem:ord_1', status: 'paid', referral_code: null }, error: null };
      if (q.table === 'kine_users' && q.op === 'select') return { data: { id: 'u1', plan: 'free', plan_expires_at: null }, error: null };
      if (q.table === 'kine_users' && q.op === 'update') p1User = q.payload;
      return { data: null, error: null };
    };
    const p1Raw = JSON.stringify({ eventType: 'checkout.completed', object: { id: 'chk_1', request_id: 'KA-100', product: 'prod_pro', order: { id: 'ord_1' } } });
    const resP1 = createMockRes();
    await webhookMod.default({ method: 'POST', headers: { 'creem-signature': sign(p1Raw) }, body: p1Raw }, resP1);
    assert.equal(resP1.statusCode, 200);
    assert.equal(resP1.body.outTradeNo, 'KA-100');
    assert.equal(p1User?.plan, 'pro');

    // Path 2: 23505 duplicate idempotency
    let p2DupUpdated = false;
    globalThis.__mockSupabaseHandler = (q) => {
      if (q.table === 'kine_users' && q.op === 'select') return { data: { id: 'u2', email: 'u2@example.com', nickname: 'U2', role: 'user', plan: 'free', plan_expires_at: null, referred_by: null, referral_code: 'R2', created_at: '2026-01-01' }, error: null };
      if (q.table === 'kine_orders' && q.op === 'insert') {
        assert.equal(q.payload.out_trade_no, 'CREEM-ORD_DUP');
        return { data: null, error: { code: '23505', message: 'duplicate key' } };
      }
      if (q.table === 'kine_users' && q.op === 'update') p2DupUpdated = true;
      return { data: null, error: null };
    };
    const p2DupRaw = JSON.stringify({ eventType: 'checkout.completed', object: { id: 'chk_dup', product: 'prod_pro', order: { id: 'ord_dup' }, customer: { email: 'u2@example.com' } } });
    const resP2Dup = createMockRes();
    await webhookMod.default({ method: 'POST', headers: { 'creem-signature': sign(p2DupRaw) }, body: p2DupRaw }, resP2Dup);
    assert.equal(resP2Dup.statusCode, 200);
    assert.equal(resP2Dup.body.duplicate, true);
    assert.equal(p2DupUpdated, false);

    // Path 2: 23514 constraint fallback -> stripe + [Creem] note
    const inserts = [];
    let p2FbUser = null;
    globalThis.__mockSupabaseHandler = (q) => {
      if (q.table === 'kine_users' && q.op === 'select') return { data: { id: 'u3', email: 'u3@example.com', nickname: 'U3', role: 'user', plan: 'free', plan_expires_at: null, referred_by: null, referral_code: 'R3', created_at: '2026-01-01' }, error: null };
      if (q.table === 'kine_orders' && q.op === 'insert') {
        inserts.push(q.payload);
        return inserts.length === 1 ? { data: null, error: { code: '23514', message: 'kine_orders_payment_method_check' } } : { data: q.payload, error: null };
      }
      if (q.table === 'kine_users' && q.op === 'update') p2FbUser = q.payload;
      return { data: null, error: null };
    };
    const p2FbRaw = JSON.stringify({ eventType: 'checkout.completed', object: { id: 'chk_fb', product: 'prod_pro', order: { id: 'ord_fb' }, customer: { email: 'u3@example.com' } } });
    const resP2Fb = createMockRes();
    await webhookMod.default({ method: 'POST', headers: { 'creem-signature': sign(p2FbRaw) }, body: p2FbRaw }, resP2Fb);
    assert.equal(resP2Fb.statusCode, 200);
    assert.equal(resP2Fb.body.outTradeNo, 'CREEM-ORD_FB');
    assert.equal(inserts.length, 2);
    assert.equal(inserts[0].payment_method, 'creem');
    assert.equal(inserts[1].payment_method, 'stripe');
    assert.match(inserts[1].note, /^\[Creem\]/);
    assert.equal(p2FbUser?.plan, 'pro');
  });
});
