#!/usr/bin/env python3
"""
AnatoFlow Black-Box UI Elevation, Responsive, Accessibility & Android Policy Suite.
Runs against local `vite preview` in headless Chromium via Python Playwright.
"""

from __future__ import annotations

import argparse
import os
import re
import socket
import subprocess
import sys
import time
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from playwright.sync_api import Browser, ConsoleMessage, Page, Route, sync_playwright

ROOT = Path(__file__).resolve().parent.parent

FORBIDDEN_ANDROID_RE = re.compile(
    r"afdian|微信|wechat|支付宝|alipay|creem|bsu2026|bsu-try7|¥",
    re.IGNORECASE,
)
CJK_RE = re.compile(r"[\u4e00-\u9fff]")

FREE_USER_PAYLOAD = {
    "user": {
        "id": "qa-free-user",
        "email": "qa-free@example.com",
        "nickname": "FreeTester",
        "role": "user",
        "plan": "free",
        "planExpiresAt": None,
        "invitedCount": 0,
        "referralCode": "QAFREE01",
        "createdAt": "2026-01-01T00:00:00.000Z",
    }
}

PRO_USER_PAYLOAD = {
    "user": {
        "id": "qa-pro-user",
        "email": "qa-pro@example.com",
        "nickname": "ProTester",
        "role": "user",
        "plan": "pro",
        "planExpiresAt": None,
        "invitedCount": 0,
        "referralCode": "QAPRO01",
        "createdAt": "2026-01-01T00:00:00.000Z",
    }
}

ADMIN_FREE_USER_PAYLOAD = {
    "user": {
        "id": "qa-admin-free",
        "email": "qa-admin-free@example.com",
        "nickname": "AdminLongTester",
        "role": "admin",
        "plan": "free",
        "planExpiresAt": None,
        "invitedCount": 2,
        "referralCode": "QAADMIN01",
        "createdAt": "2026-01-01T00:00:00.000Z",
    }
}

EXPIRED_TRIAL_USER_PAYLOAD = {
    "user": {
        "id": "qa-expired-trial",
        "email": "qa-expired@example.com",
        "nickname": "ExpiredTester",
        "role": "user",
        "plan": "free",
        "planExpiresAt": "2020-01-01T00:00:00.000Z",
        "invitedCount": 0,
        "referralCode": "QAEXP01",
        "createdAt": "2020-01-01T00:00:00.000Z",
    }
}

ACTIVE_TRIAL_USER_PAYLOAD = {
    "user": {
        "id": "qa-active-trial",
        "email": "qa-trial@example.com",
        "nickname": "TrialTester",
        "role": "user",
        "plan": "pro",
        "planExpiresAt": "2099-01-01T00:00:00.000Z",
        "invitedCount": 1,
        "referralCode": "QATRY01",
        "createdAt": "2026-01-01T00:00:00.000Z",
    }
}

VIEWPORTS = [
    (1440, 900),
    (1024, 768),
    (768, 900),
    (390, 844),
]


@dataclass
class CheckResult:
    name: str
    passed: bool
    detail: str = ""


class SuiteRunner:
    def __init__(self) -> None:
        self.results: list[CheckResult] = []

    def check(self, name: str, fn) -> None:
        try:
            detail = fn() or "ok"
            self.results.append(CheckResult(name=name, passed=True, detail=detail))
            print(f"[PASS] {name}: {detail}", flush=True)
        except Exception as exc:
            self.results.append(CheckResult(name=name, passed=False, detail=str(exc)))
            print(f"[FAIL] {name}: {exc}", flush=True)

    def summary(self) -> int:
        passed = sum(1 for r in self.results if r.passed)
        failed = sum(1 for r in self.results if not r.passed)
        print("\n=== UI Elevation Suite Summary ===")
        print(f"Passed: {passed} | Failed: {failed} | Total: {len(self.results)}")
        if failed > 0:
            print("Failed checks:")
            for r in self.results:
                if not r.passed:
                    print(f"  - {r.name}: {r.detail}")
            return 1
        print("ALL UI ELEVATION CHECKS PASSED.")
        return 0


def find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


def start_preview_server(port: int) -> subprocess.Popen[str]:
    npx_cmd = "npx.cmd" if os.name == "nt" else "npx"
    proc = subprocess.Popen(
        [npx_cmd, "vite", "preview", "--host", "127.0.0.1", "--port", str(port), "--strictPort"],
        cwd=str(ROOT),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
    )
    url = f"http://127.0.0.1:{port}/"
    deadline = time.time() + 25.0
    while time.time() < deadline:
        if proc.poll() is not None:
            out = proc.stdout.read() if proc.stdout else ""
            raise RuntimeError(f"vite preview exited prematurely ({proc.returncode}):\n{out}")
        try:
            with urllib.request.urlopen(url, timeout=1.5) as resp:
                if resp.status == 200:
                    return proc
        except Exception:
            time.sleep(0.25)
    stop_preview_server(proc)
    raise TimeoutError(f"Timed out waiting for vite preview on {url}")


def stop_preview_server(proc: subprocess.Popen[str]) -> None:
    if proc.poll() is not None:
        return
    if os.name == "nt":
        subprocess.run(
            ["taskkill", "/F", "/T", "/PID", str(proc.pid)],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=False,
        )
    else:
        proc.terminate()
    try:
        proc.wait(timeout=5)
    except subprocess.TimeoutExpired:
        proc.kill()


def install_api_mocks(page: Page, user_payload: dict[str, Any] | None = None) -> None:
    me_body = user_payload if user_payload is not None else {"user": None}

    def handle_api(route: Route) -> None:
        url = route.request.url
        if "/api/auth/me" in url:
            route.fulfill(status=200, content_type="application/json", body=json_dumps(me_body))
            return
        if "/api/billing/checkout" in url and "creemStatus=1" in url:
            route.fulfill(
                status=200,
                content_type="application/json",
                body='{"configured":false,"mode":"unconfigured","plans":{"sprint14":false,"pro":false,"creator":false}}',
            )
            return
        if "/api/health" in url:
            route.fulfill(status=200, content_type="application/json", body='{"ok":true,"mode":"supabase"}')
            return
        route.fulfill(status=200, content_type="application/json", body="{}")

    page.route("**/api/**", handle_api)


def json_dumps(obj: Any) -> str:
    import json

    return json.dumps(obj, ensure_ascii=False)


def attach_error_listeners(page: Page) -> tuple[list[str], list[str]]:
    console_errors: list[str] = []
    page_errors: list[str] = []

    def on_console(msg: ConsoleMessage) -> None:
        if msg.type == "error":
            console_errors.append(msg.text)

    def on_pageerror(err: Exception) -> None:
        page_errors.append(str(err))

    page.on("console", on_console)
    page.on("pageerror", on_pageerror)
    return console_errors, page_errors


def assert_no_overflow(page: Page, label: str) -> None:
    metrics = page.evaluate(
        "() => ({ scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth })"
    )
    if metrics["scrollW"] > metrics["clientW"]:
        raise AssertionError(
            f"{label}: horizontal overflow scrollWidth={metrics['scrollW']} > clientWidth={metrics['clientW']}"
        )


def new_clean_page(
    browser: Browser,
    width: int,
    height: int,
    locale: str = "en-US",
    user_payload: dict[str, Any] | None = None,
    android_native: bool = False,
    native_lang: str | None = None,
):
    context = browser.new_context(viewport={"width": width, "height": height}, locale=locale)
    if android_native:
        lang_js = f"window.localStorage.setItem('anatoflow_lang', '{native_lang}');" if native_lang else ""
        context.add_init_script(
            f"""
            window.androidBridge = {{ postMessage: () => {{}} }};
            window.CapacitorCustomPlatform = {{ name: 'android', plugins: {{}} }};
            {lang_js}
            """
        )
    page = context.new_page()
    page.set_default_timeout(5000)
    install_api_mocks(page, user_payload=user_payload)
    console_errors, page_errors = attach_error_listeners(page)
    return context, page, console_errors, page_errors


def run_suite(base_url: str) -> int:
    runner = SuiteRunner()

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        try:
            # 1. Responsive Web Matrix: EN & ZH across 4 viewports
            for lang, path_suffix, loc in [("en", "/", "en-US"), ("zh", "/zh", "zh-CN")]:
                for width, height in VIEWPORTS:
                    def _check_viewport(l=lang, ps=path_suffix, lc=loc, w=width, h=height):
                        ctx, page, c_errs, p_errs = new_clean_page(browser, w, h, locale=lc)
                        try:
                            resp = page.goto(f"{base_url}{ps}", wait_until="networkidle")
                            assert resp and resp.status == 200, f"HTTP {resp.status if resp else None}"
                            page.wait_for_timeout(250)
                            assert_no_overflow(page, f"{l} {w}x{h}")
                            assert not c_errs, f"Console errors: {c_errs}"
                            assert not p_errs, f"Page errors: {p_errs}"
                            return f"0px overflow, 0 console/page errors"
                        finally:
                            ctx.close()

                    runner.check(f"Responsive Web {lang.upper()} {width}x{height}", _check_viewport)

            # 2. Header & HeroStack at 1024x768 (EN/ZH, logged-out + signed-in free) & mobile drawer below xl
            for lang, path_suffix, loc in [("en", "/", "en-US"), ("zh", "/zh", "zh-CN")]:
                for signed_in in [False, True]:
                    def _check_1024(l=lang, ps=path_suffix, lc=loc, authed=signed_in):
                        payload = FREE_USER_PAYLOAD if authed else None
                        ctx, page, c_errs, p_errs = new_clean_page(browser, 1024, 768, locale=lc, user_payload=payload)
                        try:
                            page.goto(f"{base_url}{ps}", wait_until="networkidle")
                            page.wait_for_timeout(250)
                            assert_no_overflow(page, f"1024x768 {l} authed={authed}")

                            clipped_header = page.evaluate(
                                """() => {
                                    const bad = [];
                                    for (const el of document.querySelectorAll('header a, header button')) {
                                        const r = el.getBoundingClientRect();
                                        if (r.width === 0 || r.height === 0) continue;
                                        if (r.left < -0.5 || r.right > 1024.5) {
                                            bad.push({ text: el.innerText.trim(), left: Math.round(r.left), right: Math.round(r.right) });
                                        }
                                    }
                                    return bad;
                                }"""
                            )
                            assert not clipped_header, f"Header items overflow 1024px: {clipped_header}"

                            clipped_cards = page.evaluate(
                                """() => {
                                    const bad = [];
                                    const cards = document.querySelectorAll('section [role="button"][aria-label*="card"], section [role="button"][aria-label*="卡片"], section [role="button"][aria-label*="前排"], section [role="button"][aria-label*="front"]');
                                    for (const c of cards) {
                                        const r = c.getBoundingClientRect();
                                        if (r.width === 0 || r.height === 0) continue;
                                        if (r.left < -0.5 || r.right > 1024.5) {
                                            bad.push({ label: c.getAttribute('aria-label'), left: Math.round(r.left), right: Math.round(r.right) });
                                        }
                                    }
                                    return { count: cards.length, bad };
                                }"""
                            )
                            assert clipped_cards["count"] == 5, f"Expected 5 hero cards, got {clipped_cards['count']}"
                            assert not clipped_cards["bad"], f"Hero cards clipped at 1024px: {clipped_cards['bad']}"

                            # Below xl (<1280px), mobile drawer button should be visible and functional
                            menu_btn = page.locator('header button[aria-label="Open menu"]')
                            assert menu_btn.is_visible(), "Mobile drawer toggle should be visible at 1024px (< xl)"
                            menu_btn.click()
                            drawer = page.locator('header nav[aria-label="Mobile Navigation"]')
                            assert drawer.is_visible(), "Mobile navigation drawer did not open"
                            assert_no_overflow(page, f"1024x768 {l} drawer open")
                            page.locator('header button[aria-label="Close menu"]').click()
                            assert not c_errs and not p_errs, f"Errors: {c_errs} {p_errs}"
                            return "Header + 5 Hero cards within 1024px + drawer works"
                        finally:
                            ctx.close()

                    tag = "signed-in" if signed_in else "logged-out"
                    runner.check(f"Header & HeroStack 1024x768 {lang.upper()} ({tag})", _check_1024)

            # 3. StudyCheatSheetModal EN/ZH parity + 390x844 layout
            for lang, path_suffix, loc in [("en", "/", "en-US"), ("zh", "/zh", "zh-CN")]:
                def _check_cheatsheet(l=lang, ps=path_suffix, lc=loc):
                    ctx, page, c_errs, p_errs = new_clean_page(browser, 390, 844, locale=lc)
                    try:
                        page.goto(f"{base_url}{ps}", wait_until="networkidle")
                        btn_text = "Open A4 Cheat Sheet" if l == "en" else "查看 / 打印 A4 速记 PDF"
                        page.locator("#exam-quiz button", has_text=btn_text).click()
                        sheet = page.locator("#anatoflow-a4-sheet")
                        sheet.wait_for(state="visible", timeout=5000)
                        assert_no_overflow(page, f"StudyCheatSheetModal {l} 390x844")
                        text = sheet.inner_text()
                        if l == "en":
                            for kw in ["Joint", "Origin", "Insertion", "Innervation"]:
                                assert kw in text, f"Missing '{kw}' in EN cheat sheet"
                            cjk = CJK_RE.findall(text)
                            assert not cjk, f"Found Chinese fallback characters in EN cheat sheet: {''.join(cjk[:30])}"
                        else:
                            for kw in ["起点", "止点", "神经支配"]:
                                assert kw in text, f"Missing '{kw}' in ZH cheat sheet"
                        assert not c_errs and not p_errs, f"Errors: {c_errs} {p_errs}"
                        return f"{l.upper()} body parity verified, 0px overflow"
                    finally:
                        ctx.close()

                runner.check(f"StudyCheatSheetModal {lang.upper()} parity & mobile fit", _check_cheatsheet)

            # 4. TrialConversionBanner never shows "Pro Trial Expired" when planExpiresAt === null
            for lang, path_suffix, loc in [("en", "/", "en-US"), ("zh", "/zh", "zh-CN")]:
                def _check_trial_banner(l=lang, ps=path_suffix, lc=loc):
                    ctx, page, c_errs, p_errs = new_clean_page(browser, 1440, 900, locale=lc, user_payload=FREE_USER_PAYLOAD)
                    try:
                        page.goto(f"{base_url}{ps}", wait_until="networkidle")
                        page.wait_for_timeout(300)
                        body_text = page.locator("body").inner_text()
                        assert "Pro Trial Expired" not in body_text, "False 'Pro Trial Expired' banner shown for planExpiresAt=null"
                        assert "免费 Pro 体验已到期" not in body_text, "False '免费 Pro 体验已到期' banner shown for planExpiresAt=null"
                        assert not c_errs and not p_errs
                        return "No false Pro Trial Expired banner"
                    finally:
                        ctx.close()

                runner.check(f"TrialConversionBanner free user (planExpiresAt=null) {lang.upper()}", _check_trial_banner)

            # 5. TissueStudio interactive checks (Play/Pause, -1/+1, mode, layer, keyboard, Pro-lock Field Card CTA)
            for lang, path_suffix, loc in [("en", "/", "en-US"), ("zh", "/zh", "zh-CN")]:
                def _check_studio(l=lang, ps=path_suffix, lc=loc):
                    ctx, page, c_errs, p_errs = new_clean_page(browser, 1440, 900, locale=lc)
                    try:
                        page.goto(f"{base_url}{ps}", wait_until="networkidle")
                        studio = page.locator("#studio")
                        studio.scroll_into_view_if_needed()

                        # Pause motion if currently playing
                        pause_label = "暂停动画" if l == "zh" else "Pause motion"
                        play_label = "播放动画" if l == "zh" else "Play motion"
                        toggle_btn = studio.locator(f'button[aria-label="{pause_label}"], button[aria-label="{play_label}"]')
                        if toggle_btn.get_attribute("aria-label") == pause_label:
                            toggle_btn.click()
                        assert toggle_btn.get_attribute("aria-label") == play_label, "Play/Pause did not toggle"

                        # Read frame display and test +1 / -1
                        def get_frame_num() -> int:
                            txt = studio.locator("span", has_text=re.compile(r"^\d{2}\s*/\s*60$")).first.inner_text()
                            return int(txt.split("/")[0].strip())

                        f0 = get_frame_num()
                        studio.locator("button", has_text="+1").click()
                        f1 = get_frame_num()
                        assert f1 == (f0 % 60) + 1, f"Expected frame +1 from {f0}, got {f1}"
                        studio.locator("button", has_text="-1").click()
                        f2 = get_frame_num()
                        assert f2 == f0, f"Expected frame -1 back to {f0}, got {f2}"

                        # Free Layer toggle (Labels / 解剖标注 so logged-out state toggles directly)
                        layer_label = "解剖标注" if l == "zh" else "Labels"
                        layer_btn = studio.locator("button", has_text=layer_label).first
                        before_pressed = layer_btn.get_attribute("aria-pressed")
                        layer_btn.click()
                        after_pressed = layer_btn.get_attribute("aria-pressed")
                        assert before_pressed != after_pressed, f"Layer aria-pressed did not toggle ({before_pressed} -> {after_pressed})"

                        # Keyboard ArrowRight / ArrowLeft on unlocked stage container
                        stage_focusable = studio.locator('.blueprint-grid[tabindex="0"]').first
                        assert stage_focusable.count() == 1, "Stage container missing tabIndex=0"
                        stage_focusable.focus()
                        fk0 = get_frame_num()
                        page.keyboard.press("ArrowRight")
                        fk1 = get_frame_num()
                        assert fk1 != fk0, "ArrowRight did not step unlocked stage"
                        scroll_x = page.evaluate("() => window.scrollX")
                        assert scroll_x == 0, f"ArrowRight caused horizontal scrollX={scroll_x}"
                        page.keyboard.press("ArrowLeft")
                        fk2 = get_frame_num()
                        assert fk2 == fk0, f"ArrowLeft did not step back ({fk2} != {fk0})"

                        # Select a PRO specimen (Rotator Cuff)
                        pro_btn = studio.locator("button", has_text="肩袖肌群" if l == "zh" else "Rotator Cuff").first
                        pro_btn.click()
                        lock_badge = studio.locator("text=PRO 专属组织" if l == "zh" else "text=PRO SPECIMEN")
                        assert lock_badge.is_visible(), "Pro lock overlay did not appear"

                        # Keyboard ArrowRight MUST be ignored when locked
                        locked_f0 = get_frame_num()
                        stage_focusable.focus()
                        page.keyboard.press("ArrowRight")
                        locked_f1 = get_frame_num()
                        assert locked_f1 == locked_f0, f"Locked Pro rig scrubbed via ArrowRight ({locked_f0} -> {locked_f1})"

                        # Pro-lock Field Card CTA opens FieldManualModal
                        cta_text = "查看免费实践卡" if l == "zh" else "Open Free Field Card"
                        overlay_cta = studio.locator(".blueprint-grid button", has_text=cta_text)
                        assert overlay_cta.is_visible(), f"Pro-lock overlay missing '{cta_text}' button"
                        overlay_cta.click()
                        fm_modal = page.locator("#field-manual-modal")
                        fm_modal.wait_for(state="visible", timeout=4000)
                        page.keyboard.press("Escape")
                        fm_modal.wait_for(state="hidden", timeout=4000)

                        assert not c_errs and not p_errs, f"Errors: {c_errs} {p_errs}"
                        return "Play/Pause, -1/+1, free layer, keyboard lock guard, Field Card CTA verified"
                    finally:
                        ctx.close()

                runner.check(f"TissueStudio interactive suite {lang.upper()}", _check_studio)

            # 5b. TissueStudio Pro Contraction Mode Switch (Eccentric)
            for lang, path_suffix, loc in [("en", "/", "en-US"), ("zh", "/zh", "zh-CN")]:
                def _check_studio_pro_mode(l=lang, ps=path_suffix, lc=loc):
                    ctx, page, c_errs, p_errs = new_clean_page(browser, 1440, 900, locale=lc, user_payload=PRO_USER_PAYLOAD)
                    try:
                        page.goto(f"{base_url}{ps}", wait_until="networkidle")
                        studio = page.locator("#studio")
                        studio.scroll_into_view_if_needed()
                        ecc_label = "离心控制" if l == "zh" else "Eccentric"
                        studio.locator("button", has_text=ecc_label).click()
                        stage_hdr = studio.locator("span", has_text=re.compile(r"(ECCENTRIC|离心控制)", re.I)).first
                        assert stage_hdr.is_visible(), "Mode header did not switch to Eccentric"
                        assert not c_errs and not p_errs
                        return "Eccentric contraction mode switch verified"
                    finally:
                        ctx.close()

                runner.check(f"TissueStudio Pro mode switch {lang.upper()}", _check_studio_pro_mode)

            # 6. ExamQuizSection answer + 1-50 navigator jump
            for lang, path_suffix, loc in [("en", "/", "en-US"), ("zh", "/zh", "zh-CN")]:
                def _check_quiz(l=lang, ps=path_suffix, lc=loc):
                    ctx, page, c_errs, p_errs = new_clean_page(browser, 1440, 900, locale=lc)
                    try:
                        page.goto(f"{base_url}{ps}", wait_until="networkidle")
                        quiz = page.locator("#exam-quiz")
                        quiz.scroll_into_view_if_needed()

                        # Answer Q1
                        first_opt = quiz.locator(".grid button").first
                        first_opt.click()
                        fb_re = re.compile(r"(回答正确|再看一眼力学机制|Correct|Review the biomechanics)")
                        assert quiz.locator("span", has_text=fb_re).first.is_visible(), "Quiz answer feedback not visible"

                        # 1-50 navigator jump to Q25
                        nav_toggle = quiz.locator("button", has_text=re.compile(r"(1–50|1-50|题号|Jump|Navigator)", re.I))
                        if nav_toggle.count() > 0 and nav_toggle.first.is_visible():
                            # Expand if collapsed
                            q25 = quiz.locator('button[aria-label*="25"], button:text-is("25")')
                            if q25.count() == 0 or not q25.first.is_visible():
                                nav_toggle.first.click()
                        q25 = quiz.locator('button[aria-label*="25"], button:text-is("25")').first
                        assert q25.is_visible(), "1-50 question navigator button 25 not found"
                        q25.click()
                        expected_q25 = "第 25 / 50 题" if l == "zh" else "Question 25 of 50"
                        assert quiz.locator("text=" + expected_q25).is_visible(), f"Did not jump to '{expected_q25}'"
                        assert not c_errs and not p_errs
                        return "Q1 feedback + 1-50 navigator jump to Q25 verified"
                    finally:
                        ctx.close()

                runner.check(f"ExamQuizSection answer & 1-50 jump {lang.upper()}", _check_quiz)

            # 7. FieldManualModal search & filter + mobile overflow
            def _check_field_manual():
                ctx, page, c_errs, p_errs = new_clean_page(browser, 390, 844, locale="en-US")
                try:
                    page.goto(f"{base_url}/", wait_until="networkidle")
                    page.locator("header button:visible", has_text="Manual").first.click()
                    modal = page.locator("#field-manual-modal")
                    modal.wait_for(state="visible", timeout=4000)
                    assert_no_overflow(page, "FieldManualModal 390x844")

                    search_input = modal.locator('input[type="search"], input[placeholder*="Search"], input[placeholder*="搜索"]').first
                    search_input.fill("deltoid")
                    page.wait_for_timeout(150)
                    assert "Deltoid" in modal.inner_text(), "Deltoid missing after search"

                    # Clear search & test region filter
                    search_input.fill("")
                    knee_chip = modal.locator("button", has_text=re.compile(r"^Knee", re.I)).first
                    knee_chip.click()
                    page.wait_for_timeout(150)
                    assert "Quadriceps" in modal.inner_text() or "ACL" in modal.inner_text()
                    assert not c_errs and not p_errs
                    return "Search, region filter, and 390x844 fit verified"
                finally:
                    ctx.close()

            runner.check("FieldManualModal search & region filter (390x844)", _check_field_manual)

            # 8. CurriculumGrid filter pills
            def _check_curriculum():
                ctx, page, c_errs, p_errs = new_clean_page(browser, 1440, 900, locale="en-US")
                try:
                    page.goto(f"{base_url}/", wait_until="networkidle")
                    chapters = page.locator("#chapters")
                    chapters.scroll_into_view_if_needed()

                    live_pill = chapters.locator("button", has_text=re.compile(r"Live|11", re.I)).first
                    upcoming_pill = chapters.locator("button", has_text=re.compile(r"Upcoming|4", re.I)).first
                    all_pill = chapters.locator("button", has_text=re.compile(r"All.*15|15", re.I)).first

                    cards_sel = ".grid > button, .grid > div[aria-disabled='true']"
                    assert chapters.locator(cards_sel).count() == 15, "Expected 15 chapter cards initially"
                    live_pill.click()
                    assert chapters.locator(cards_sel).count() == 11, "Expected 11 live chapter cards"
                    upcoming_pill.click()
                    assert chapters.locator(cards_sel).count() == 4, "Expected 4 upcoming chapter cards"
                    all_pill.click()
                    assert chapters.locator(cards_sel).count() == 15, "Expected 15 cards after All"
                    assert not c_errs and not p_errs
                    return "All 15 / 11 Live / 4 Upcoming filter pills verified"
                finally:
                    ctx.close()

            runner.check("CurriculumGrid filter pills (15 / 11 / 4)", _check_curriculum)

            # 9. Prerendered static guide & legal pages at 390x844
            for static_path in [
                "/zh/guides/pushup-biomechanics",
                "/zh/guides/rotator-cuff-impingement-analysis",
                "/privacy",
                "/terms",
            ]:
                def _check_static(sp=static_path):
                    ctx, page, c_errs, p_errs = new_clean_page(browser, 390, 844, locale="zh-CN" if sp.startswith("/zh") else "en-US")
                    try:
                        resp = page.goto(f"{base_url}{sp}", wait_until="networkidle")
                        assert resp and resp.status == 200, f"HTTP {resp.status if resp else None}"
                        assert_no_overflow(page, f"Static {sp} 390x844")
                        assert not c_errs and not p_errs, f"Errors: {c_errs} {p_errs}"
                        return "HTTP 200, 0px overflow, 0 errors"
                    finally:
                        ctx.close()

                runner.check(f"Prerendered static page {static_path} (390x844)", _check_static)

            # 10. Computed color contrast & #8E8781 retirement audit
            for lang, path_suffix, loc in [("en", "/", "en-US"), ("zh", "/zh", "zh-CN")]:
                def _check_contrast(l=lang, ps=path_suffix, lc=loc):
                    ctx, page, _, _ = new_clean_page(browser, 1440, 900, locale=lc)
                    try:
                        page.goto(f"{base_url}{ps}", wait_until="networkidle")
                        audit = page.evaluate(
                            """() => {
                                function parseRgb(str) {
                                    const m = str && str.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/);
                                    if (!m) return null;
                                    return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
                                }
                                function relLum({ r, g, b }) {
                                    const f = (c) => {
                                        c /= 255;
                                        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
                                    };
                                    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
                                }
                                function effectiveBg(el) {
                                    let cur = el;
                                    while (cur && cur.nodeType === 1) {
                                        const bg = parseRgb(getComputedStyle(cur).backgroundColor);
                                        if (bg && bg.a >= 0.85) return bg;
                                        cur = cur.parentElement;
                                    }
                                    return { r: 255, g: 255, b: 255, a: 1 };
                                }
                                const oldMutedHits = [];
                                const rawOchreHits = [];
                                const lowContrastHits = [];
                                let brandTintCount = 0;
                                for (const el of document.querySelectorAll('body *')) {
                                    if (el.closest('svg')) continue;
                                    const hasDirectText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
                                    if (!hasDirectText) continue;
                                    const txt = el.innerText.trim();
                                    if (!txt || /^[/·|—•]+$/.test(txt)) continue;
                                    const st = getComputedStyle(el);
                                    if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) < 0.75) continue;
                                    const rect = el.getBoundingClientRect();
                                    if (rect.width === 0 || rect.height === 0) continue;
                                    const fg = parseRgb(st.color);
                                    const bg = effectiveBg(el);
                                    if (!fg || !bg) continue;
                                    const bgLum = relLum(bg);
                                    if (bgLum > 0.7 && fg.r === 142 && fg.g === 135 && fg.b === 129) {
                                        oldMutedHits.push(txt.slice(0, 40));
                                    }
                                    if (bgLum > 0.7 && fg.r === 201 && fg.g === 154 && fg.b === 73) {
                                        rawOchreHits.push(txt.slice(0, 40));
                                    }
                                    const fgLum = relLum(fg);
                                    const ratio = (Math.max(fgLum, bgLum) + 0.05) / (Math.min(fgLum, bgLum) + 0.05);
                                    const fontSize = parseFloat(st.fontSize);
                                    const isLarge = fontSize >= 24 || (fontSize >= 18.66 && parseInt(st.fontWeight, 10) >= 700);
                                    const minRatio = isLarge ? 3.0 : 4.5;
                                    const isBrandAccent =
                                        (fg.r === 187 && fg.g === 77 && fg.b === 77) ||
                                        (fg.r === 46 && fg.g === 139 && fg.b === 87) ||
                                        (fg.r === 154 && fg.g === 113 && fg.b === 39);
                                    if (ratio < minRatio - 0.05) {
                                        if (isBrandAccent && ratio >= 3.5) {
                                            brandTintCount += 1;
                                        } else {
                                            lowContrastHits.push({
                                                text: txt.slice(0, 35),
                                                ratio: +ratio.toFixed(2),
                                                minRatio,
                                                fg: st.color,
                                                bg: `rgb(${bg.r},${bg.g},${bg.b})`,
                                            });
                                        }
                                    }
                                }
                                return { oldMutedHits, rawOchreHits, lowContrastHits: lowContrastHits.slice(0, 10), totalLow: lowContrastHits.length, brandTintCount };
                            }"""
                        )
                        assert not audit["oldMutedHits"], f"Old #8E8781 still rendered on light bg: {audit['oldMutedHits'][:5]}"
                        assert not audit["rawOchreHits"], f"Low-contrast #C99A49 text on light bg: {audit['rawOchreHits'][:5]}"
                        assert audit["totalLow"] == 0, f"WCAG AA contrast failures ({audit['totalLow']}): {audit['lowContrastHits']}"
                        return f"0 #8E8781 hits, 0 #C99A49 text hits, 0 ink contrast failures (brand tint notes: {audit['brandTintCount']})"
                    finally:
                        ctx.close()

                runner.check(f"Computed color contrast & #8E8781 audit {lang.upper()}", _check_contrast)

            # 11. Android Native (isAndroidNative()) 5-Tab Shell + Policy Isolation + onJumpChapter
            for lang, loc in [("en", "en-US"), ("zh", "zh-CN")]:
                def _check_android_native(l=lang, lc=loc):
                    ctx, page, c_errs, p_errs = new_clean_page(
                        browser,
                        390,
                        844,
                        locale=lc,
                        user_payload=FREE_USER_PAYLOAD,
                        android_native=True,
                        native_lang=l,
                    )
                    try:
                        page.goto(f"{base_url}/", wait_until="networkidle")
                        page.wait_for_timeout(300)

                        # Verify 5-tab MobileBottomNav mounted
                        nav = page.locator('nav[aria-label*="Mobile Bottom Navigation"], nav[aria-label*="移动端底部导航"]')
                        assert nav.is_visible(), "Native MobileBottomNav not mounted"
                        tab_btns = nav.locator("button")
                        assert tab_btns.count() == 5, f"Expected 5 bottom tabs, got {tab_btns.count()}"

                        # Verify free user banner does not say Pro Trial Expired & SVG stage visible above fold
                        studio_text = page.locator("body").inner_text()
                        assert "Pro Trial Expired" not in studio_text, "False 'Pro Trial Expired' banner shown in Android studio"
                        assert "免费 Pro 体验已到期" not in studio_text, "False '免费 Pro 体验已到期' banner shown in Android studio"
                        stage_rect = page.locator("#studio .blueprint-grid").first.bounding_box()
                        assert stage_rect and stage_rect["y"] < 844, f"Studio SVG stage pushed below fold: {stage_rect}"

                        def scan_policy(where: str) -> None:
                            assert_no_overflow(page, f"Android {l} {where}")
                            snapshot = page.evaluate(
                                """() => ({
                                    text: document.body.innerText,
                                    placeholders: Array.from(document.querySelectorAll('input[placeholder]')).map(i => i.placeholder),
                                    hrefs: Array.from(document.querySelectorAll('a[href]')).map(a => a.href),
                                })"""
                            )
                            combined = "\n".join([snapshot["text"], *snapshot["placeholders"], *snapshot["hrefs"]])
                            m = FORBIDDEN_ANDROID_RE.search(combined)
                            assert not m, f"Forbidden policy term '{m.group(0)}' in Android {l} ({where})"

                        scan_policy("tab:studio")

                        # Test onJumpChapter from AnatomyInspector -> switches to Atlas tab
                        jump_btn = page.locator('#studio aside button:has-text("CH ")').first
                        assert jump_btn.is_visible(), "AnatomyInspector CH XX jump button not found"
                        jump_btn.click()
                        page.locator("#chapters").wait_for(state="visible", timeout=4000)
                        scan_policy("tab:atlas via onJumpChapter")

                        # Visit remaining tabs (manual, quiz, account)
                        for tab_idx, tab_name in [(1, "manual"), (2, "quiz"), (4, "account")]:
                            tab_btns.nth(tab_idx).click()
                            page.wait_for_timeout(200)
                            scan_policy(f"tab:{tab_name}")

                        # Open StudyCheatSheetModal from Account view & scan (no silent skip)
                        cs_row = page.locator("div.flex.items-center.justify-between", has_text=re.compile(r"Quick-Reference Anatomy Sheet|运动解剖速记手册")).last
                        cs_btn = cs_row.locator("button").first
                        assert cs_btn.is_visible(), f"Quick-Reference Anatomy Sheet button not visible in Android {l} account view"
                        cs_btn.click()
                        page.locator("#anatoflow-a4-sheet").wait_for(state="visible", timeout=4000)
                        scan_policy("StudyCheatSheetModal")
                        page.keyboard.press("Escape")
                        page.locator("#anatoflow-a4-sheet").wait_for(state="hidden", timeout=4000)

                        # Open UpgradeModal from Header Go Pro / Upgrade button & scan both tabs (no silent skip)
                        upgrade_btn = page.locator("header button", has_text=re.compile(r"Go Pro|升级 Pro", re.I)).first
                        assert upgrade_btn.is_visible(), f"Header Go Pro button not visible in Android {l}"
                        upgrade_btn.click()
                        page.wait_for_timeout(250)
                        scan_policy("UpgradeModal default tab")
                        redeem_tab = page.locator("button", has_text=re.compile(r"Redeem|兑换授权码|兑换码", re.I)).first
                        assert redeem_tab.is_visible(), f"UpgradeModal Redeem tab not visible in Android {l}"
                        redeem_tab.click()
                        page.wait_for_timeout(150)
                        scan_policy("UpgradeModal redeem tab")
                        page.keyboard.press("Escape")

                        assert not c_errs and not p_errs, f"Errors: {c_errs} {p_errs}"
                        return "5 tabs, onJumpChapter->atlas, above-fold stage, 0px overflow, 0 policy leaks"
                    finally:
                        ctx.close()

                runner.check(f"Android Native 5-Tab & Policy Isolation ({lang.upper()})", _check_android_native)

            # 12. Android Native AuthModal (logged-out register/login placeholders & 0 policy/BSU leaks)
            for lang, loc in [("en", "en-US"), ("zh", "zh-CN")]:
                def _check_android_auth(l=lang, lc=loc):
                    ctx, page, c_errs, p_errs = new_clean_page(
                        browser,
                        390,
                        844,
                        locale=lc,
                        user_payload=None,
                        android_native=True,
                        native_lang=l,
                    )
                    try:
                        page.goto(f"{base_url}/", wait_until="networkidle")
                        nav = page.locator('nav[aria-label*="Mobile Bottom Navigation"], nav[aria-label*="移动端底部导航"]')
                        nav.locator("button").nth(4).click()
                        page.wait_for_timeout(200)
                        reg_btn = page.locator("button", has_text=re.compile(r"Create Free Account|免费注册", re.I)).first
                        reg_btn.click()
                        page.wait_for_timeout(200)
                        assert_no_overflow(page, f"Android AuthModal {l}")
                        snapshot = page.evaluate(
                            """() => ({
                                text: document.body.innerText,
                                placeholders: Array.from(document.querySelectorAll('input[placeholder]')).map(i => i.placeholder),
                            })"""
                        )
                        combined = "\n".join([snapshot["text"], *snapshot["placeholders"]])
                        assert "bsu.edu.cn" not in combined.lower() and "北体大" not in combined, (
                            f"BSU-specific auth placeholder/copy leaked in Android {l}: {snapshot['placeholders']}"
                        )
                        m = FORBIDDEN_ANDROID_RE.search(combined)
                        assert not m, f"Forbidden policy term '{m.group(0)}' in Android AuthModal {l}"
                        assert not c_errs and not p_errs
                        return "Logged-out AuthModal register placeholders neutral, 0px overflow, 0 policy leaks"
                    finally:
                        ctx.close()

                runner.check(f"Android Native AuthModal isolation ({lang.upper()})", _check_android_auth)

            # 13. Boundary 320x568 ultra-narrow Header & page fit (EN/ZH, logged-out & Admin+non-Pro)
            for lang, path_suffix, loc in [("en", "/", "en-US"), ("zh", "/zh", "zh-CN")]:
                for label, payload in [("logged-out", None), ("admin-free", ADMIN_FREE_USER_PAYLOAD)]:
                    def _check_320(l=lang, ps=path_suffix, lc=loc, pl=payload):
                        ctx, page, c_errs, p_errs = new_clean_page(browser, 320, 568, locale=lc, user_payload=pl)
                        try:
                            page.goto(f"{base_url}{ps}", wait_until="networkidle")
                            page.wait_for_timeout(250)
                            assert_no_overflow(page, f"320x568 {l}")
                            clipped = page.evaluate(
                                """() => {
                                    const bad = [];
                                    for (const el of document.querySelectorAll('header a, header button')) {
                                        const r = el.getBoundingClientRect();
                                        if (r.width === 0 || r.height === 0) continue;
                                        if (r.left < -0.5 || r.right > 320.5) {
                                            bad.push({ text: el.innerText.trim(), left: Math.round(r.left), right: Math.round(r.right) });
                                        }
                                    }
                                    return bad;
                                }"""
                            )
                            assert not clipped, f"Header items clipped at 320px: {clipped}"
                            assert not c_errs and not p_errs, f"Errors: {c_errs} {p_errs}"
                            return "0px overflow & Header within 320px"
                        finally:
                            ctx.close()

                    runner.check(f"Boundary 320x568 {lang.upper()} ({label})", _check_320)

            # 14. Header & HeroStack 1024x768 widest signed-in Admin + non-Pro state
            for lang, path_suffix, loc in [("en", "/", "en-US"), ("zh", "/zh", "zh-CN")]:
                def _check_1024_admin(l=lang, ps=path_suffix, lc=loc):
                    ctx, page, c_errs, p_errs = new_clean_page(browser, 1024, 768, locale=lc, user_payload=ADMIN_FREE_USER_PAYLOAD)
                    try:
                        page.goto(f"{base_url}{ps}", wait_until="networkidle")
                        page.wait_for_timeout(250)
                        assert_no_overflow(page, f"1024x768 Admin+free {l}")
                        clipped = page.evaluate(
                            """() => {
                                const bad = [];
                                for (const el of document.querySelectorAll('header a, header button')) {
                                    const r = el.getBoundingClientRect();
                                    if (r.width === 0 || r.height === 0) continue;
                                    if (r.left < -0.5 || r.right > 1024.5) {
                                        bad.push({ text: el.innerText.trim(), left: Math.round(r.left), right: Math.round(r.right) });
                                    }
                                }
                                return bad;
                            }"""
                        )
                        assert not clipped, f"Admin+non-Pro Header items overflow 1024px: {clipped}"
                        assert not c_errs and not p_errs
                        return "Admin+non-Pro Header within 1024px, 0px overflow"
                    finally:
                        ctx.close()

                runner.check(f"Header 1024x768 Admin+non-Pro {lang.upper()}", _check_1024_admin)

            # 15. ExamQuizSection Expand-all-50 navigator grid container overflow check (390x844)
            for lang, path_suffix, loc in [("en", "/", "en-US"), ("zh", "/zh", "zh-CN")]:
                def _check_quiz_expand_mobile(l=lang, ps=path_suffix, lc=loc):
                    ctx, page, c_errs, p_errs = new_clean_page(browser, 390, 844, locale=lc)
                    try:
                        page.goto(f"{base_url}{ps}", wait_until="networkidle")
                        quiz = page.locator("#exam-quiz")
                        quiz.scroll_into_view_if_needed()
                        quiz.locator("button", has_text=re.compile(r"Expand all 50|展开全 50 题")).click()
                        page.wait_for_timeout(150)
                        assert_no_overflow(page, f"ExamQuiz Expand-50 {l} 390x844")
                        nav_metrics = page.evaluate(
                            """() => {
                                const nav = document.querySelector('#exam-quiz [role="navigation"]');
                                return { scrollW: nav.scrollWidth, clientW: nav.clientWidth };
                            }"""
                        )
                        assert nav_metrics["scrollW"] <= nav_metrics["clientW"], (
                            f"Expanded 1-50 navigator grid overflows container on 390px: scrollWidth={nav_metrics['scrollW']} > clientWidth={nav_metrics['clientW']}"
                        )
                        assert not c_errs and not p_errs
                        return "Expanded 1-50 grid fits cleanly within 390px container"
                    finally:
                        ctx.close()

                runner.check(f"ExamQuiz Expand-50 grid fit 390x844 {lang.upper()}", _check_quiz_expand_mobile)

            # 16. TrialConversionBanner all 4 boundary states (never-trial, expired, active trial, android compact)
            for label, payload, android_flag, expected_sub, forbidden_subs in [
                ("expired_web", EXPIRED_TRIAL_USER_PAYLOAD, False, "Pro Trial Expired", []),
                ("active_trial_web", ACTIVE_TRIAL_USER_PAYLOAD, False, "left in Pro Trial", ["Pro Trial Expired"]),
                ("never_trial_android_compact", FREE_USER_PAYLOAD, True, None, ["Pro Trial Expired", "Free Plan"]),
                ("expired_android_compact", EXPIRED_TRIAL_USER_PAYLOAD, True, "Pro Trial Expired", []),
                ("active_trial_android_compact", ACTIVE_TRIAL_USER_PAYLOAD, True, "left in Pro Trial", ["Pro Trial Expired"]),
            ]:
                def _check_banner_state(pl=payload, af=android_flag, exp=expected_sub, forb=forbidden_subs):
                    ctx, page, c_errs, p_errs = new_clean_page(
                        browser,
                        390 if af else 1440,
                        844 if af else 900,
                        locale="en-US",
                        user_payload=pl,
                        android_native=af,
                        native_lang="en" if af else None,
                    )
                    try:
                        page.goto(f"{base_url}/", wait_until="networkidle")
                        page.wait_for_timeout(250)
                        body = page.locator("body").inner_text()
                        if exp:
                            assert exp in body, f"Expected '{exp}' in banner"
                        for bad in forb:
                            assert bad not in body, f"Unexpected '{bad}' in banner"
                        if af:
                            m = FORBIDDEN_ANDROID_RE.search(body)
                            assert not m, f"Policy leak '{m.group(0)}' in banner"
                        assert not c_errs and not p_errs
                        return "Banner state verified"
                    finally:
                        ctx.close()

                runner.check(f"TrialConversionBanner state ({label})", _check_banner_state)

            # 17. AnatomyInspector <lg 3-tab switching + resize to lg (1024px)
            def _check_inspector_tabs_resize():
                ctx, page, c_errs, p_errs = new_clean_page(browser, 390, 844, locale="en-US")
                try:
                    page.goto(f"{base_url}/", wait_until="networkidle")
                    aside = page.locator("#studio aside")
                    aside.scroll_into_view_if_needed()
                    tabs = aside.locator('[role="tablist"]').first.locator('[role="tab"]')
                    assert tabs.count() == 3, f"Expected 3 mobile inspector tabs, got {tabs.count()}"
                    tabs.nth(0).click()
                    assert aside.locator("text=Origin").first.is_visible()
                    assert not aside.locator("text=Innervation").first.is_visible()
                    tabs.nth(1).click()
                    assert aside.locator("text=Innervation").first.is_visible()
                    tabs.nth(2).click()
                    assert aside.locator("text=For Artists").first.is_visible()
                    page.set_viewport_size({"width": 1024, "height": 768})
                    page.wait_for_timeout(200)
                    assert aside.locator("text=Origin").first.is_visible()
                    assert aside.locator("text=Innervation").first.is_visible()
                    assert aside.locator("text=For Artists").first.is_visible()
                    assert_no_overflow(page, "Inspector resize to 1024")
                    assert not c_errs and not p_errs
                    return "3-tab mobile switch + lg desktop restore verified"
                finally:
                    ctx.close()

            runner.check("AnatomyInspector <lg tabs & resize to lg", _check_inspector_tabs_resize)

            # 18. FieldManualModal & NativeManualView 0-match + Switch to first match
            def _check_manual_edge_cases():
                ctx, page, c_errs, p_errs = new_clean_page(browser, 390, 844, locale="en-US")
                try:
                    page.goto(f"{base_url}/", wait_until="networkidle")
                    page.locator("header button:visible", has_text="Manual").first.click()
                    modal = page.locator("#field-manual-modal")
                    modal.wait_for(state="visible")
                    search = modal.locator('input[type="search"]').first
                    search.fill("no_such_muscle_xyz")
                    page.wait_for_timeout(150)
                    assert modal.locator('[role="option"]').count() == 0, "Expected 0 options on unmatched query"
                    modal.locator("button", has_text=re.compile(r"Clear|Reset", re.I)).first.click()
                    page.wait_for_timeout(150)
                    modal.locator("button", has_text=re.compile(r"^Knee", re.I)).first.click()
                    page.wait_for_timeout(150)
                    switch_btn = modal.locator("button", has_text="Switch to first match")
                    assert switch_btn.is_visible(), "Expected 'Switch to first match' when active tissue is filtered out"
                    switch_btn.click()
                    page.wait_for_timeout(150)
                    assert not switch_btn.is_visible(), "'Switch to first match' should clear after switching"
                    assert not c_errs and not p_errs
                    return "0-match empty state + Switch to first match verified"
                finally:
                    ctx.close()

            runner.check("FieldManualModal 0-match & Switch to first match", _check_manual_edge_cases)

            # 19. prefers-reduced-motion starts TissueStudio paused at mid-contraction
            def _check_reduced_motion():
                ctx = browser.new_context(
                    viewport={"width": 1440, "height": 900},
                    locale="en-US",
                    reduced_motion="reduce",
                )
                page = ctx.new_page()
                page.set_default_timeout(5000)
                install_api_mocks(page)
                c_errs, p_errs = attach_error_listeners(page)
                try:
                    page.goto(f"{base_url}/", wait_until="networkidle")
                    studio = page.locator("#studio")
                    studio.scroll_into_view_if_needed()
                    play_btn = studio.locator('button[aria-label="Play motion"]')
                    assert play_btn.is_visible(), "Expected Studio to start paused under prefers-reduced-motion: reduce"
                    assert not c_errs and not p_errs, f"Errors: {c_errs} {p_errs}"
                    return "Studio starts paused under reduced-motion"
                finally:
                    ctx.close()

            runner.check("prefers-reduced-motion starts Studio paused", _check_reduced_motion)

            # 20. ExamQuizSection persists progress across reload & Retry Missed preserves correct answers
            def _check_quiz_persistence_retry():
                ctx, page, c_errs, p_errs = new_clean_page(browser, 1440, 900, locale="en-US")
                try:
                    page.goto(f"{base_url}/", wait_until="networkidle")
                    quiz = page.locator("#exam-quiz")
                    quiz.scroll_into_view_if_needed()
                    # Answer Q1 (find correct vs wrong by inspecting result badge)
                    opts = quiz.locator(".mt-4.grid button")
                    opts.nth(0).click()
                    page.wait_for_timeout(120)
                    q1_right = "✓ Correct" in quiz.inner_text()
                    # Go to Q2 and pick options until we have at least 1 wrong & 1 right (or finish after 4)
                    wrong_seen = 0 if q1_right else 1
                    right_seen = 1 if q1_right else 0
                    for step in range(1, 10):
                        quiz.locator("button", has_text="Next Question").click()
                        page.wait_for_timeout(80)
                        opts = quiz.locator(".mt-4.grid button")
                        # Alternate option indices to reliably hit both correct and wrong quickly
                        opts.nth(step % 4).click()
                        page.wait_for_timeout(80)
                        if "✓ Correct" in quiz.inner_text():
                            right_seen += 1
                        else:
                            wrong_seen += 1
                        if right_seen >= 1 and wrong_seen >= 1:
                            break
                    assert right_seen >= 1 and wrong_seen >= 1, f"Could not get mixed answers ({right_seen}/{wrong_seen})"
                    answered_before = right_seen + wrong_seen

                    # Reload and verify persistence
                    page.reload(wait_until="networkidle")
                    quiz = page.locator("#exam-quiz")
                    quiz.scroll_into_view_if_needed()
                    assert f"{right_seen}/{answered_before} right" in quiz.inner_text(), "Quiz progress did not persist across reload"

                    # Finish & trigger Retry Missed
                    quiz.locator("button", has_text="Finish & Review Score").click()
                    page.wait_for_timeout(120)
                    retry_btn = quiz.locator("button", has_text=f"Retry Missed ({wrong_seen})")
                    assert retry_btn.is_visible(), f"Expected Retry Missed ({wrong_seen}) button"
                    retry_btn.click()
                    page.wait_for_timeout(120)
                    assert f"{right_seen}/{right_seen} right" in quiz.inner_text(), "Retry Missed should preserve correct answers and clear missed ones"
                    assert not c_errs and not p_errs, f"Errors: {c_errs} {p_errs}"
                    return f"Persisted {answered_before} answers & Retry Missed cleared {wrong_seen} wrong while keeping {right_seen} right"
                finally:
                    ctx.close()

            runner.check("ExamQuiz persistence & Retry Missed Only", _check_quiz_persistence_retry)

            # 21. AnatomyInspector lens persistence & Copy Link button
            def _check_inspector_persist_copy():
                ctx, page, c_errs, p_errs = new_clean_page(browser, 1440, 900, locale="en-US")
                try:
                    page.goto(f"{base_url}/", wait_until="networkidle")
                    aside = page.locator("#studio aside")
                    aside.scroll_into_view_if_needed()
                    aside.locator('[role="tab"]', has_text="Sports & Rehab").click()
                    page.wait_for_timeout(100)
                    copy_btn = aside.locator('button[aria-label*="Copy share link"]')
                    assert copy_btn.is_visible(), "Copy share link button missing"
                    copy_btn.click()
                    page.wait_for_timeout(150)
                    # Clipboard may succeed via execCommand fallback; verify no errors either way
                    stored_lens = page.evaluate("() => window.localStorage.getItem('anatoflow_inspector_lens')")
                    assert stored_lens == "sports", f"Expected persisted lens 'sports', got {stored_lens}"
                    page.reload(wait_until="networkidle")
                    aside = page.locator("#studio aside")
                    sports_tab = aside.locator('[role="tab"]', has_text="Sports & Rehab")
                    assert sports_tab.get_attribute("aria-selected") == "true", "Sports & Rehab lens did not persist after reload"
                    assert not c_errs and not p_errs, f"Errors: {c_errs} {p_errs}"
                    return "Copy Link visible + Sports & Rehab lens persisted across reload"
                finally:
                    ctx.close()

            runner.check("AnatomyInspector lens persistence & Copy Link", _check_inspector_persist_copy)

            # 22. BicepsAnimation callout leader lines stay inside left margin (>= 10)
            def _check_biceps_callout_bounds():
                ctx, page, c_errs, p_errs = new_clean_page(browser, 1440, 900, locale="en-US")
                try:
                    page.goto(f"{base_url}/", wait_until="networkidle")
                    studio = page.locator("#studio")
                    studio.scroll_into_view_if_needed()
                    bad_points = page.evaluate(
                        """() => {
                            const svg = document.querySelector('#studio svg[viewBox="0 0 600 480"]');
                            if (!svg) return ['missing svg'];
                            const bad = [];
                            for (const poly of svg.querySelectorAll('polyline')) {
                                const pts = (poly.getAttribute('points') || '').trim().split(/\\s+/);
                                for (const pair of pts) {
                                    const [xs] = pair.split(',');
                                    const x = parseFloat(xs);
                                    if (!Number.isNaN(x) && x < 10) bad.push(pair);
                                }
                            }
                            return bad;
                        }"""
                    )
                    assert not bad_points, f"BicepsAnimation callout leader line extends past left margin: {bad_points}"
                    assert not c_errs and not p_errs, f"Errors: {c_errs} {p_errs}"
                    return "All BicepsAnimation callout leader lines >= 10px"
                finally:
                    ctx.close()

            runner.check("BicepsAnimation callout left-margin bounds", _check_biceps_callout_bounds)

        finally:
            browser.close()

    return runner.summary()


def main() -> int:
    parser = argparse.ArgumentParser(description="Run AnatoFlow black-box UI elevation Playwright suite.")
    parser.add_argument("--url", help="Use an already-running preview URL instead of spawning vite preview.")
    args = parser.parse_args()

    if args.url:
        return run_suite(args.url.rstrip("/"))

    port = find_free_port()
    proc = start_preview_server(port)
    try:
        return run_suite(f"http://127.0.0.1:{port}")
    finally:
        stop_preview_server(proc)


if __name__ == "__main__":
    sys.exit(main())
