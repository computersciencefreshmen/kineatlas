#!/usr/bin/env node
import { mkdtempSync, readdirSync, readFileSync, rmSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';
import ts from 'typescript';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TMP_DIR = mkdtempSync(path.join(os.tmpdir(), 'anatoflow-policy-'));
after(() => rmSync(TMP_DIR, { recursive: true, force: true }));

async function bundleAndImport(relPath) {
  const outFile = path.join(TMP_DIR, relPath.replace(/[/\\]/g, '_').replace(/\.tsx?$/, '.mjs'));
  await esbuild.build({
    entryPoints: [path.join(ROOT, relPath)],
    outfile: outFile,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node20',
    logLevel: 'silent',
  });
  return import(pathToFileURL(outFile).href);
}

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

const [{ UI_TEXT }, { PLAN_PRICING, EXAM_SPRINT_PRICING }, { TISSUES }] = await Promise.all([
  bundleAndImport('src/data/i18n.ts'),
  bundleAndImport('src/types/auth.ts'),
  bundleAndImport('src/data/tissues.ts'),
]);

describe('Policy & Copy Invariants', () => {
  it('i18n.ts color semantics align Origin=Blue and Insertion=Green across EN and ZH', () => {
    const enLayerDesc = UI_TEXT.en.layers.originInsertion.description.toLowerCase();
    const enPillarDesc = UI_TEXT.en.methodology.pillars[0].description.toLowerCase();
    assert.match(enLayerDesc, /\bblue\b/);
    assert.match(enLayerDesc, /\bgreen\b/);
    assert.doesNotMatch(enLayerDesc, /\b(amber|teal)\b/);
    assert.match(enPillarDesc, /\bblue\b/);
    assert.match(enPillarDesc, /\bgreen\b/);
    assert.doesNotMatch(enPillarDesc, /\b(amber|teal)\b/);

    const zhLayerDesc = UI_TEXT.zh.layers.originInsertion.description;
    const zhPillarDesc = UI_TEXT.zh.methodology.pillars[0].description;
    assert.match(zhLayerDesc, /蓝/);
    assert.match(zhLayerDesc, /绿/);
    assert.doesNotMatch(zhLayerDesc, /琥珀|青绿/);
    assert.match(zhPillarDesc, /蓝/);
    assert.match(zhPillarDesc, /绿/);
    assert.doesNotMatch(zhPillarDesc, /琥珀|青绿/);
  });

  it('i18n.ts plans copy matches live PLAN_PRICING / EXAM_SPRINT_PRICING with zero stale monthly/yearly prices', () => {
    const enDump = JSON.stringify(UI_TEXT.en.plans);
    const zhDump = JSON.stringify(UI_TEXT.zh.plans);
    assert.doesNotMatch(enDump, /\$14\b|\$190\b/);
    assert.doesNotMatch(zhDump, /¥98\b|¥1,?380\b/);
    assert.ok(
      enDump.includes(`$${PLAN_PRICING.pro.usd}`) && enDump.includes(`$${PLAN_PRICING.creator.usd}`),
      `EN plans should reflect $${PLAN_PRICING.pro.usd} / $${PLAN_PRICING.creator.usd}`,
    );
    assert.ok(
      zhDump.includes(`¥${PLAN_PRICING.pro.rmb}`) && zhDump.includes(`¥${PLAN_PRICING.creator.rmb}`),
      `ZH plans should reflect ¥${PLAN_PRICING.pro.rmb} / ¥${PLAN_PRICING.creator.rmb}`,
    );
    assert.ok(EXAM_SPRINT_PRICING.rmb > 0 && EXAM_SPRINT_PRICING.usd > 0);
  });

  it('Android native-only modules contain zero forbidden Google Play policy strings', () => {
    const mobileDir = path.join(ROOT, 'src/components/mobile');
    const nativeFiles = [
      ...readdirSync(mobileDir).map((name) => path.join(mobileDir, name)),
      path.join(ROOT, 'src/services/playBilling.ts'),
      path.join(ROOT, 'src/services/nativeFiles.ts'),
      path.join(ROOT, 'src/utils/platform.ts'),
    ];
    const forbiddenRe = /afdian|微信|wechat|支付宝|alipay|creem|bsu2026|bsu-try7|¥/i;

    for (const file of nativeFiles) {
      if (!existsSync(file)) continue;
      const raw = readFileSync(file, 'utf8');
      const code = stripComments(raw);
      const match = code.match(forbiddenRe);
      assert.equal(
        match,
        null,
        `Forbidden policy token "${match?.[0]}" found in native-only file ${path.relative(ROOT, file)}`,
      );
    }
  });

  it('HTML & dist/ preserve zero external googleapis.com / gstatic.com font links', () => {
    const htmlTargets = [
      path.join(ROOT, 'index.html'),
      path.join(ROOT, 'dist/index.html'),
      path.join(ROOT, 'dist/zh/index.html'),
    ];
    for (const file of htmlTargets) {
      if (!existsSync(file)) continue;
      const html = readFileSync(file, 'utf8');
      assert.doesNotMatch(
        html,
        /fonts\.googleapis\.com|fonts\.gstatic\.com/i,
        `External Google Fonts reference found in ${path.relative(ROOT, file)}`,
      );
    }
  });

  it('TISSUES EN fields used by StudyCheatSheetModal export contain zero CJK characters', () => {
    const cjkRe = /[\u4e00-\u9fff]/;
    for (const t of TISSUES) {
      const enFields = [
        t.name.en,
        t.latinName,
        ...t.origin.map((o) => o.en),
        ...t.insertion.map((i) => i.en),
        t.innervation.en,
      ];
      for (const field of enFields) {
        assert.doesNotMatch(
          field,
          cjkRe,
          `CJK character found in EN field for tissue "${t.id}": ${field}`,
        );
      }
    }
  });

  it('shared components guard all Google Play policy-restricted literals behind !isAndroidNative() / !androidNative', () => {
    const sharedComponents = [
      'src/components/billing/UpgradeModal.tsx',
      'src/components/auth/AuthModal.tsx',
      'src/components/study/StudyCheatSheetModal.tsx',
      'src/components/growth/TrialConversionBanner.tsx',
      'src/components/sections/ExamQuizSection.tsx',
      'src/components/sections/UseCasesAndPlans.tsx',
      'src/components/sections/FooterAndStickyBar.tsx',
      'src/components/sections/Header.tsx',
    ];
    const forbiddenRe = /afdian|微信|wechat|支付宝|alipay|creem|bsu2026|bsu-try7|¥/i;
    const webOnlyTabs = new Set(['afdian', 'wechat', 'intl', 'group']);

    const nodeText = (n, sf) => n.getText(sf);

    const isAndroidCheckExpr = (expr, sf) => {
      if (!expr) return false;
      const txt = nodeText(expr, sf);
      return /\b(androidNative|isAndroidNative\s*\(\s*\))\b/.test(txt);
    };

    const isPositiveAndroidGuard = (expr, sf) => {
      if (!expr) return false;
      if (ts.isParenthesizedExpression(expr)) return isPositiveAndroidGuard(expr.expression, sf);
      if (ts.isIdentifier(expr) && expr.text === 'androidNative') return true;
      if (ts.isCallExpression(expr) && nodeText(expr, sf) === 'isAndroidNative()') return true;
      if (ts.isBinaryExpression(expr) && expr.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken) {
        const t = nodeText(expr, sf);
        return /\b(androidNative|isAndroidNative\(\))\s*===\s*true\b/.test(t);
      }
      return false;
    };

    const hasNegativeAndroidGuard = (expr, sf, derived) => {
      if (!expr) return false;
      let found = false;
      const visit = (n) => {
        if (found) return;
        if (ts.isPrefixUnaryExpression(n) && n.operator === ts.SyntaxKind.ExclamationToken) {
          if (isAndroidCheckExpr(n.operand, sf)) {
            found = true;
            return;
          }
        }
        if (ts.isIdentifier(n) && derived.negBoolVars.has(n.text)) {
          found = true;
          return;
        }
        if (ts.isBinaryExpression(n)) {
          const txt = nodeText(n, sf);
          if (derived.currencyVars.size > 0) {
            for (const cv of derived.currencyVars) {
              if (new RegExp(`\\b${cv}\\s*===\\s*['"]CNY['"]`).test(txt)) {
                found = true;
                return;
              }
            }
          }
          if (derived.hasAndroidSafeTabs && n.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken) {
            if (ts.isIdentifier(n.left) && n.left.text === 'activeTab' && ts.isStringLiteral(n.right) && webOnlyTabs.has(n.right.text)) {
              found = true;
              return;
            }
          }
          if (n.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) {
            visit(n.left);
            visit(n.right);
            return;
          }
        }
        if (ts.isParenthesizedExpression(n)) {
          visit(n.expression);
        }
      };
      visit(expr);
      return found;
    };

    const containsNode = (parent, target) =>
      target.pos >= parent.pos && target.end <= parent.end;

    const blockHasPriorAndroidReturn = (block, stmt, sf) => {
      for (const s of block.statements) {
        if (s === stmt) break;
        if (ts.isIfStatement(s) && isPositiveAndroidGuard(s.expression, sf)) {
          let hasReturn = false;
          const scanRet = (n) => {
            if (ts.isReturnStatement(n)) hasReturn = true;
            else ts.forEachChild(n, scanRet);
          };
          scanRet(s.thenStatement);
          if (hasReturn) return true;
        }
      }
      return false;
    };

    const collectDerivedGuards = (sf) => {
      const negBoolVars = new Set();
      const currencyVars = new Set();
      let hasAndroidSafeTabs = false;
      const src = sf.getFullText();
      if (/androidNative\s*\?\s*['"]google_play['"]/.test(src)) {
        hasAndroidSafeTabs = true;
      }
      const walk = (n) => {
        if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer) {
          const initTxt = nodeText(n.initializer, sf);
          if (/^!(?:androidNative|isAndroidNative\(\))/.test(initTxt)) {
            negBoolVars.add(n.name.text);
          }
          if (/^(?:androidNative|isAndroidNative\(\))\s*\?\s*['"]USD['"]/.test(initTxt)) {
            currencyVars.add(n.name.text);
          }
        }
        ts.forEachChild(n, walk);
      };
      walk(sf);
      return { negBoolVars, currencyVars, hasAndroidSafeTabs };
    };

    const isGuardedByAncestors = (target, sf, derived) => {
      let cur = target;
      while (cur && cur.parent) {
        const p = cur.parent;
        if (ts.isBinaryExpression(p) && p.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) {
          if (containsNode(p.right, cur) && hasNegativeAndroidGuard(p.left, sf, derived)) {
            return true;
          }
        }
        if (ts.isConditionalExpression(p)) {
          if (containsNode(p.whenFalse, cur) && isPositiveAndroidGuard(p.condition, sf)) {
            return true;
          }
          if (containsNode(p.whenTrue, cur) && hasNegativeAndroidGuard(p.condition, sf, derived)) {
            return true;
          }
        }
        if (ts.isIfStatement(p)) {
          if (containsNode(p.thenStatement, cur) && hasNegativeAndroidGuard(p.expression, sf, derived)) {
            return true;
          }
          if (containsNode(p.elseStatement ?? p.thenStatement, cur) && p.elseStatement && containsNode(p.elseStatement, cur) && isPositiveAndroidGuard(p.expression, sf)) {
            return true;
          }
        }
        if (ts.isBlock(p) && ts.isStatement(cur)) {
          if (blockHasPriorAndroidReturn(p, cur, sf)) {
            return true;
          }
        }
        cur = p;
      }
      return false;
    };

    const findEnclosingTopDecl = (node) => {
      let cur = node;
      let declName = null;
      let extraNames = [];
      let declNode = null;
      while (cur && cur.parent) {
        if (ts.isVariableDeclaration(cur)) {
          if (ts.isIdentifier(cur.name)) {
            declName = cur.name.text;
          } else if (ts.isArrayBindingPattern(cur.name)) {
            extraNames = cur.name.elements
              .filter((el) => ts.isBindingElement(el) && ts.isIdentifier(el.name))
              .map((el) => el.name.text);
            declName = extraNames[0] ?? null;
          }
          declNode = cur;
        } else if (ts.isFunctionDeclaration(cur) && cur.name) {
          declName = cur.name.text;
          declNode = cur;
        }
        if (ts.isBlock(cur.parent) && ts.isFunctionDeclaration(cur.parent.parent)) {
          return declName ? { names: extraNames.length ? extraNames : [declName], declNode: cur } : null;
        }
        cur = cur.parent;
      }
      return null;
    };

    const unguardedFindings = [];

    for (const relPath of sharedComponents) {
      const absPath = path.join(ROOT, relPath);
      const sourceText = readFileSync(absPath, 'utf8');
      const sf = ts.createSourceFile(absPath, sourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      const derived = collectDerivedGuards(sf);

      const allIdentifierRefs = new Map();
      const indexRefs = (n) => {
        if (ts.isIdentifier(n)) {
          const arr = allIdentifierRefs.get(n.text) ?? [];
          arr.push(n);
          allIdentifierRefs.set(n.text, arr);
        }
        ts.forEachChild(n, indexRefs);
      };
      indexRefs(sf);

      const isRefGuarded = (ref, visited) => {
        if (isGuardedByAncestors(ref, sf, derived)) return true;
        const enclosing = findEnclosingTopDecl(ref);
        if (!enclosing) return false;
        return areDeclNamesGuarded(enclosing.names, enclosing.declNode, visited);
      };

      const areDeclNamesGuarded = (names, declNode, visited = new Set()) => {
        const key = names.join(',');
        if (visited.has(key)) return false;
        const nextVisited = new Set(visited);
        nextVisited.add(key);

        let checkedAny = false;
        for (const name of names) {
          const refs = (allIdentifierRefs.get(name) ?? []).filter(
            (ref) => !containsNode(declNode, ref) && !ts.isTypeNode(ref.parent),
          );
          if (refs.length === 0) continue;
          checkedAny = true;
          if (!refs.every((ref) => isRefGuarded(ref, nextVisited))) {
            return false;
          }
        }
        return checkedAny;
      };

      const visit = (n) => {
        if (ts.isImportDeclaration(n) || ts.isTypeAliasDeclaration(n) || ts.isInterfaceDeclaration(n) || ts.isTypeNode(n)) {
          return;
        }

        const isLiteralOrText =
          ts.isStringLiteral(n) ||
          ts.isNoSubstitutionTemplateLiteral(n) ||
          ts.isTemplateHead(n) ||
          ts.isTemplateMiddle(n) ||
          ts.isTemplateTail(n) ||
          ts.isJsxText(n);

        if (isLiteralOrText) {
          const textVal = ts.isJsxText(n) ? n.getText(sf) : n.text;
          const match = textVal.match(forbiddenRe);
          if (match) {
            let guarded = isGuardedByAncestors(n, sf, derived);
            if (!guarded) {
              const topDecl = findEnclosingTopDecl(n);
              if (topDecl) {
                guarded = areDeclNamesGuarded(topDecl.names, topDecl.declNode);
              }
            }
            if (!guarded) {
              const { line } = sf.getLineAndCharacterOfPosition(n.getStart(sf));
              unguardedFindings.push(`${relPath}:${line + 1} token="${match[0]}" text=${JSON.stringify(textVal.trim().slice(0, 60))}`);
            }
          }
        }

        ts.forEachChild(n, visit);
      };

      visit(sf);
    }

    assert.deepEqual(
      unguardedFindings,
      [],
      `Unguarded policy-restricted literal(s) in shared components:\n  ${unguardedFindings.join('\n  ')}`,
    );
  });
});
