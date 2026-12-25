import pytest
from playwright.sync_api import sync_playwright

import os

BASE = os.environ.get("PORTFOLIO_BASE", "http://127.0.0.1:8080")
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


@pytest.fixture
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, executable_path=CHROME)
        yield b
        b.close()


@pytest.fixture
def context(browser):
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    yield ctx
    ctx.close()


@pytest.fixture
def page(context):
    pg = context.new_page()
    yield pg
    pg.close()


def fill_valid_form(page):
    page.fill("#contact-name", "Test User")
    page.fill("#contact-email", "test@example.com")
    page.fill("#contact-company", "Test Corp")
    page.fill("#contact-message", "This is a test message for the contact form.")


def submit_form(page):
    """Trigger the form's submit handler without clicking the magnetic button."""
    page.evaluate("document.getElementById('contactForm').requestSubmit()")


def check_collaboration(page):
    """Select the first collaboration radio via the DOM (skips scroll-reveal flakiness)."""
    page.evaluate(
        "() => { const r = document.getElementById('collab-ai'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }"
    )


def wait_for_message_state(page, state, timeout=15000):
    page.wait_for_function(
        "state => { const el = document.getElementById('formMessage'); return !!el && el.classList.contains('show') && el.classList.contains(state); }",
        arg=state,
        timeout=timeout,
    )
    return read_message(page)


def wait_for_final_message(page, timeout=15000):
    """Wait until the form shows a terminal state (success/warning/error), not the transient info state."""
    page.wait_for_function(
        "() => { const el = document.getElementById('formMessage'); return !!el && el.classList.contains('show') && (el.classList.contains('success') || el.classList.contains('warning') || el.classList.contains('error')); }",
        timeout=timeout,
    )
    return read_message(page)


def read_message(page):
    return page.evaluate(
        "() => { const el = document.getElementById('formMessage'); return { text: el.textContent, html: el.innerHTML, cls: el.className }; }"
    )


def test_form_status_container_is_live_region(page):
    """The form status container must be a polite live region so screen readers announce updates."""
    page.goto(BASE + "/contact.html")
    status = page.evaluate(
        "() => { const el = document.getElementById('formMessage'); if (!el) return null; return { role: el.getAttribute('role'), live: el.getAttribute('aria-live') }; }"
    )
    assert status is not None, "formMessage element should exist"
    assert status["live"] == "polite", f"formMessage should have aria-live='polite', got {status['live']!r}"
    assert status["role"] == "status", f"formMessage should have role='status', got {status['role']!r}"


def test_missing_collaboration_announced_and_marked(page):
    """Submitting without a collaboration radio must mark the group invalid, describe the error, and focus it."""
    page.goto(BASE + "/contact.html")
    fill_valid_form(page)
    submit_form(page)
    state = page.evaluate(
        "() => { const fs = document.querySelector('fieldset'); if (!fs) return 'no fieldset'; return { invalid: fs.getAttribute('aria-invalid'), describedBy: fs.getAttribute('aria-describedby') }; }"
    )
    assert state != "no fieldset", "Collaboration fieldset should exist"
    assert state["invalid"] == "true", f"Fieldset should be aria-invalid='true', got {state['invalid']!r}"
    assert state["describedBy"], "Fieldset should point at an error message via aria-describedby"
    err = page.evaluate(
        "() => { const fs = document.querySelector('fieldset'); const err = document.getElementById(fs.getAttribute('aria-describedby')); return err ? err.textContent : null; }"
    )
    assert err and "collaboration" in err.lower(), f"Error element should describe the collaboration requirement, got {err!r}"
    focused = page.evaluate(
        "() => { const el = document.activeElement; if (!el) return 'none'; return { tag: el.tagName, type: el.type, name: el.name, checked: el.checked }; }"
    )
    assert isinstance(focused, dict) and focused.get("type") == "radio", f"Focus should move to the collaboration radio group, got {focused!r}"


def test_unreadable_response_never_claims_success(page):
    """If the endpoint responds with something we cannot read/verify, the form must not claim receipt."""
    page.goto(BASE + "/contact.html")
    # Simulate an opaque/unreadable response from the Apps Script endpoint
    page.route(
        "**/script.google.com/**",
        lambda route: route.fulfill(status=200, content_type="text/html", body="<html><body>error</body></html>"),
    )
    fill_valid_form(page)
    check_collaboration(page)
    submit_form(page)
    state = wait_for_final_message(page)
    text = state["text"].lower()
    assert "submitted successfully" not in text, f"Form must not claim a verified submission it cannot verify, got {state['text']!r}"
    assert "confirmed" in text or "email" in text, f"Message should be honest about unverifiable delivery and offer email, got {state['text']!r}"


def test_network_failure_offers_email_fallback(page):
    """When the endpoint is unreachable, the form must offer the email fallback and never claim success."""
    page.goto(BASE + "/contact.html")
    page.route("**/script.google.com/**", lambda route: route.abort())
    fill_valid_form(page)
    check_collaboration(page)
    submit_form(page)
    state = wait_for_final_message(page)
    text = state["text"].lower()
    assert "warning" in state["cls"], f"Network failure should end in warning state, got class {state['cls']!r} with text {state['text']!r}"
    assert "submitted successfully" not in text, f"Form must not claim success on network failure, got {state['text']!r}"
    assert ("email" in text) or ("could not" in text), f"Form should offer the email fallback, got {state['text']!r}"
    assert "mailto:" in state["html"], "Fallback message should contain a mailto link"


# ---------------- Task 5: mobile horizontal overflow ----------------

def _settle(page):
    """Wait for load animations/reveals to settle and scroll through the page."""
    page.wait_for_timeout(2500)
    page.evaluate("() => window.scrollTo(0, document.body.scrollHeight)")
    page.wait_for_timeout(1200)
    page.evaluate("() => window.scrollTo(0, 0)")
    page.wait_for_timeout(800)


@pytest.mark.parametrize("width", [320, 390])
@pytest.mark.parametrize("url", ["/index.html", "/work.html", "/journey.html", "/contact.html"])
def test_no_horizontal_overflow(browser, width, url):
    """No page may scroll horizontally at 320-390px: scrollWidth <= viewport + 2."""
    ctx = browser.new_context(viewport={"width": width, "height": 844})
    page = ctx.new_page()
    page.goto(BASE + url, wait_until="load")
    _settle(page)
    dims = page.evaluate("() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })")
    ctx.close()
    assert dims["sw"] <= dims["iw"] + 2, f"{url} at {width}px: scrollWidth {dims['sw']} > innerWidth {dims['iw']}"


def test_bento_image_within_viewport_at_320(browser):
    """The bento image cell must not force the grid wider than a 320px viewport."""
    ctx = browser.new_context(viewport={"width": 320, "height": 844})
    page = ctx.new_page()
    page.goto(BASE + "/index.html", wait_until="load")
    _settle(page)
    info = page.evaluate(
        "() => { const el = document.querySelector('.bento-image'); if (!el) return null; const r = el.getBoundingClientRect(); return { right: r.right, vw: window.innerWidth }; }"
    )
    ctx.close()
    assert info is not None, ".bento-image should exist"
    assert info["right"] <= info["vw"] + 2, f".bento-image right edge {info['right']:.0f} exceeds viewport {info['vw']}"


def test_deck_hero_title_within_viewport_at_320(browser):
    """The journey hero title must fit a 320px viewport without bleeding past the edge."""
    ctx = browser.new_context(viewport={"width": 320, "height": 844})
    page = ctx.new_page()
    page.goto(BASE + "/journey.html", wait_until="load")
    _settle(page)
    info = page.evaluate(
        "() => { const el = document.querySelector('.deck-hero-title'); if (!el) return null; const r = el.getBoundingClientRect(); return { right: r.right, vw: window.innerWidth }; }"
    )
    ctx.close()
    assert info is not None, ".deck-hero-title should exist"
    assert info["right"] <= info["vw"] + 2, f".deck-hero-title right edge {info['right']:.0f} exceeds viewport {info['vw']}"


# ---------------- Task 6: archive track fits narrow viewports ----------------

@pytest.mark.parametrize("width", [320, 375])
def test_archive_cards_fit_viewport(browser, width):
    """Archive cards must render within 320-375px viewports without clipping or overflow."""
    ctx = browser.new_context(viewport={"width": width, "height": 844})
    page = ctx.new_page()
    page.goto(BASE + "/work.html", wait_until="load")
    page.wait_for_timeout(2000)
    page.evaluate("() => document.getElementById('toggleArchiveBtn').scrollIntoView()")
    page.wait_for_timeout(1200)
    info = page.evaluate(
        """() => {
          const vw = window.innerWidth;
          const cards = Array.from(document.querySelectorAll('#workArchiveGrid .archive-card'));
          const offenders = cards.map(c => c.getBoundingClientRect()).filter(r => r.width > 0 && (r.right > vw + 2 || r.left < -2)).length;
          return { count: cards.length, offenders, sw: document.documentElement.scrollWidth, vw };
        }"""
    )
    ctx.close()
    assert info["count"] > 0, "Archive cards should exist"
    assert info["offenders"] == 0, f"{info['offenders']} archive cards extend beyond the {width}px viewport"
    assert info["sw"] <= info["vw"] + 2, f"scrollWidth {info['sw']} exceeds viewport {info['vw']} at {width}px"


# ---------------- Task 7: floating controls do not collide on mobile ----------------

@pytest.mark.parametrize("height", [844, 892])
def test_journey_rail_and_chat_trigger_clearance(browser, height):
    """At 390px wide, the journey rail and chat trigger must not overlap or touch."""
    ctx = browser.new_context(viewport={"width": 390, "height": height})
    page = ctx.new_page()
    page.goto(BASE + "/journey.html", wait_until="load")
    page.wait_for_timeout(2000)
    info = page.evaluate(
        """() => {
          const rail = document.querySelector('.journey-rail').getBoundingClientRect();
          const trig = document.querySelector('.rag-chat-trigger').getBoundingClientRect();
          return {
            vw: innerWidth, vh: innerHeight,
            railRight: rail.right, railBottom: rail.bottom, railTop: rail.top,
            trigLeft: trig.left, trigRight: trig.right, trigBottom: trig.bottom, trigTop: trig.top,
            gap: trig.left - rail.right,
          };
        }"""
    )
    ctx.close()
    assert info["gap"] >= 12, f"Rail and chat trigger need >=12px clearance at 390x{height}, got gap={info['gap']:.0f}px"
    assert info["railBottom"] <= info["vh"] and info["trigBottom"] <= info["vh"], "Neither control may be cut off at the bottom edge"
    assert info["trigRight"] <= info["vw"] + 2, "Chat trigger must stay within the viewport"


def test_chat_panel_fits_mobile_viewport(browser):
    """The opened chat panel must stay fully inside a 390x844 mobile viewport."""
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    page = ctx.new_page()
    page.goto(BASE + "/index.html", wait_until="load")
    page.wait_for_selector(".rag-chat-trigger", state="attached", timeout=10000)
    page.click(".rag-chat-trigger")
    page.wait_for_selector(".rag-chat-panel", state="visible", timeout=5000)
    page.wait_for_timeout(600)
    info = page.evaluate(
        "() => { const r = document.querySelector('.rag-chat-panel').getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, vw: innerWidth, vh: innerHeight }; }"
    )
    ctx.close()
    assert info["left"] >= -2 and info["top"] >= -2, f"Chat panel clipped at top/left: {info}"
    assert info["right"] <= info["vw"] + 2 and info["bottom"] <= info["vh"] + 2, f"Chat panel clipped at bottom/right: {info}"


# ---------------- Task 8: reduced-motion parity ----------------

def _reduced_page(browser, width=1440, height=900):
    ctx = browser.new_context(viewport={"width": width, "height": height}, reduced_motion="reduce")
    return ctx, ctx.new_page()


def test_reduced_motion_nav_has_no_delay(browser):
    """With reduced motion, page-transition nav links must navigate without the 520ms animation delay."""
    import time as _time

    ctx, page = _reduced_page(browser)
    page.goto(BASE + "/index.html", wait_until="load")
    page.wait_for_timeout(800)
    start = _time.perf_counter()
    page.evaluate("() => { const a = document.querySelector('a[data-transition][href=\"work.html\"]'); if (a) a.click(); }")
    page.wait_for_url("**/work.html", timeout=5000, wait_until="commit")
    elapsed_ms = (_time.perf_counter() - start) * 1000
    ctx.close()
    assert elapsed_ms < 400, f"Reduced-motion navigation took {elapsed_ms:.0f}ms (520ms animation delay still present)"


def test_reduced_motion_hash_jump_is_instant(browser):
    """With reduced motion, deep-link hash navigation on Work must jump instantly (no smooth scroll)."""
    ctx, page = _reduced_page(browser)
    page.goto(BASE + "/work.html#spectra-shield", wait_until="domcontentloaded")
    page.wait_for_timeout(600)
    info = page.evaluate(
        """() => {
          const el = document.getElementById('spectra-shield');
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { centerY: r.top + r.height / 2, vh: innerHeight };
        }"""
    )
    ctx.close()
    assert info is not None, "Deep-link target #spectra-shield should exist"
    drift = abs(info["centerY"] - info["vh"] / 2)
    assert drift < info["vh"] / 3, f"Hash target not centered promptly under reduced motion (drift {drift:.0f}px after 600ms — smooth scroll still running)"


def test_reduced_motion_css_rests(browser):
    """With reduced motion, CSS transitions/animations must be effectively off."""
    ctx, page = _reduced_page(browser)
    page.goto(BASE + "/index.html", wait_until="load")
    page.wait_for_timeout(600)
    info = page.evaluate(
        """() => {
          const btn = document.querySelector('a[data-transition]');
          const marquee = document.querySelector('.marquee');
          return {
            btnTransition: btn ? parseFloat(getComputedStyle(btn).transitionDuration) : null,
            marqueeAnim: marquee ? getComputedStyle(marquee).animationName : null,
          };
        }"""
    )
    ctx.close()
    assert info["btnTransition"] is not None and info["btnTransition"] <= 0.001, f"Nav link transition should rest under reduced motion, got {info['btnTransition']}s"
    assert info["marqueeAnim"] == "none", f"Marquee animation should be none under reduced motion, got {info['marqueeAnim']!r}"


# ---------------- Task 9: role/outcome (context) filters on Work ----------------

def _visible_contexts(page):
    return page.evaluate(
        """() => {
          const flagship = Array.from(document.querySelectorAll('#workList .work-item'))
            .filter(el => !el.classList.contains('is-hidden'));
          const archive = Array.from(document.querySelectorAll('#workArchiveGrid .archive-card'))
            .filter(el => el.style.display !== 'none');
          const all = flagship.concat(archive);
          return {
            total: all.length,
            contexts: all.map(el => el.dataset.context),
            categories: all.map(el => el.dataset.category),
          };
        }"""
    )


def _open_work(page, url="/work.html"):
    page.goto(BASE + url, wait_until="load")
    page.wait_for_timeout(1500)


def test_context_filter_shows_only_matching(browser):
    """Clicking a context pill (e.g. Competition) shows only projects with that data-context."""
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    _open_work(page)
    page.click("button[data-context-filter='competition']")
    page.wait_for_timeout(400)
    info = _visible_contexts(page)
    ctx.close()
    assert info["total"] == 9, f"Competition filter should show 9 builds, got {info['total']}"
    assert set(info["contexts"]) == {"competition"}, f"All visible builds must be competition context, got {set(info['contexts'])}"


def test_context_and_domain_filters_intersect(browser):
    """Domain + context filters intersect: AI domain within Competition context."""
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    _open_work(page)
    page.click("button[data-category='ai']")
    page.click("button[data-context-filter='competition']")
    page.wait_for_timeout(400)
    info = _visible_contexts(page)
    ctx.close()
    assert info["total"] > 0, "AI + Competition intersection should be non-empty"
    assert set(info["categories"]) == {"ai"}, f"All visible must be ai domain, got {set(info['categories'])}"
    assert set(info["contexts"]) == {"competition"}, f"All visible must be competition context, got {set(info['contexts'])}"


def test_context_all_resets(browser):
    """The context 'All' pill resets the context axis while keeping the domain filter."""
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    _open_work(page)
    page.click("button[data-category='ai']")
    page.click("button[data-context-filter='competition']")
    page.wait_for_timeout(300)
    page.click("button[data-context-filter='all']")
    page.wait_for_timeout(400)
    info = _visible_contexts(page)
    pressed = page.evaluate("() => { const b = Array.from(document.querySelectorAll('button[data-context-filter]')).find(x => x.dataset.contextFilter === 'all'); return b ? b.getAttribute('aria-pressed') : null; }")
    ctx.close()
    assert info["total"] == 9, f"AI domain + context All should show 9 ai builds, got {info['total']}"
    assert set(info["categories"]) == {"ai"}, "Domain filter must survive the context reset"
    assert pressed == "true", "Context All pill should be aria-pressed after reset"


# ---------------- Task 10: persistent AI-twin prompt chip ----------------

@pytest.mark.parametrize("url", ["/index.html", "/work.html", "/journey.html", "/contact.html"])
def test_twin_chip_present_and_labelled(browser, url):
    """Every page shows the Ask AI Twin chip as a labelled, focusable button."""
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    page.goto(BASE + url, wait_until="load")
    page.wait_for_timeout(1200)
    info = page.evaluate(
        """() => {
          const chip = document.getElementById('twinChip');
          if (!chip) return null;
          chip.focus();
          return {
            tag: chip.tagName,
            label: chip.getAttribute('aria-label') || chip.textContent.trim(),
            focused: document.activeElement === chip,
            visible: !!(chip.offsetWidth || chip.offsetHeight),
          };
        }"""
    )
    ctx.close()
    assert info is not None, f"Twin chip should exist on {url}"
    assert info["tag"] == "BUTTON", f"Chip should be a button, got {info['tag']}"
    assert info["label"] and "twin" in info["label"].lower(), f"Chip needs an accessible label mentioning the twin, got {info['label']!r}"
    assert info["focused"], "Chip must be keyboard-focusable"
    assert info["visible"], "Chip must be visible"


def test_twin_chip_opens_chat_and_hides(browser):
    """Clicking the chip opens the chat panel; the chip hides while the panel is open."""
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    page.goto(BASE + "/index.html", wait_until="load")
    page.wait_for_selector("#twinChip", state="visible", timeout=10000)
    page.evaluate("() => document.getElementById('twinChip').click()")
    page.wait_for_selector(".rag-chat-panel", state="visible", timeout=5000)
    page.wait_for_timeout(500)
    hidden = page.evaluate(
        "() => { const chip = document.getElementById('twinChip'); const cs = getComputedStyle(chip); return chip.classList.contains('is-hidden') || cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0; }"
    )
    ctx.close()
    assert hidden is True, "Chip should hide while the chat panel is open"


def test_twin_chip_no_overlap_with_rail_mobile(browser):
    """On mobile journey page, the chip must not overlap the chapter rail or the chat trigger."""
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    page = ctx.new_page()
    page.goto(BASE + "/journey.html", wait_until="load")
    page.wait_for_timeout(2000)
    info = page.evaluate(
        """() => {
          const chip = document.getElementById('twinChip').getBoundingClientRect();
          const rail = document.querySelector('.journey-rail').getBoundingClientRect();
          const trig = document.querySelector('.rag-chat-trigger').getBoundingClientRect();
          const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
          return { chipRail: overlap(chip, rail), chipTrig: overlap(chip, trig) };
        }"""
    )
    ctx.close()
    assert info["chipRail"] == 0, f"Chip overlaps journey rail by {info['chipRail']:.0f}px^2"
    assert info["chipTrig"] == 0, f"Chip overlaps chat trigger by {info['chipTrig']:.0f}px^2"


def test_twin_chip_rests_under_reduced_motion(browser):
    """Under reduced motion the chip must not animate."""
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
    page = ctx.new_page()
    page.goto(BASE + "/index.html", wait_until="load")
    page.wait_for_timeout(1000)
    dur = page.evaluate(
        "() => { const chip = document.getElementById('twinChip'); if (!chip) return null; return parseFloat(getComputedStyle(chip).transitionDuration); }"
    )
    ctx.close()
    assert dur is not None and dur <= 0.001, f"Chip transition should rest under reduced motion, got {dur}s"


# ---------------- Task 11: print-friendly resume on Contact ----------------

def test_print_resume_hidden_on_screen(browser):
    """The print resume section must not appear in the screen layout."""
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    page.goto(BASE + "/contact.html", wait_until="load")
    page.wait_for_timeout(1000)
    disp = page.evaluate(
        "() => { const el = document.querySelector('.print-resume'); if (!el) return 'missing'; return getComputedStyle(el).display; }"
    )
    ctx.close()
    assert disp == "none", f"Print resume should be display:none on screen, got {disp!r}"


def test_print_media_shows_only_resume(browser):
    """Print media: resume visible with name/email; nav, chat, chip, form, footer hidden."""
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    page.goto(BASE + "/contact.html", wait_until="load")
    page.wait_for_timeout(1500)
    page.emulate_media(media="print")
    page.wait_for_timeout(300)
    info = page.evaluate(
        """() => {
          const disp = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el).display : 'missing'; };
          const resume = document.querySelector('.print-resume');
          const formEl = document.getElementById('contactForm');
          return {
            resume: resume ? getComputedStyle(resume).display : 'missing',
            resumeText: resume ? resume.textContent : '',
            header: disp('header'),
            footer: disp('footer'),
            chatTrigger: disp('.rag-chat-trigger'),
            twinChip: disp('#twinChip'),
            formVisible: formEl ? formEl.checkVisibility() : 'missing',
          };
        }"""
    )
    ctx.close()
    assert info["resume"] not in ("none", "missing"), f"Print resume must be displayed in print media, got {info['resume']!r}"
    assert "Ganesh" in info["resumeText"], "Resume should contain the candidate name"
    assert "kankatalaganeshgiridhar@gmail.com" in info["resumeText"], "Resume should contain the contact email"
    for sel in ("header", "footer", "chatTrigger", "twinChip"):
        assert info[sel] == "none", f"{sel} must be hidden in print, got {info[sel]!r}"
    assert info["formVisible"] is False, "Contact form must not be rendered in print"


def test_print_pdf_is_single_page(browser):
    """The print stylesheet must produce a one-page resume PDF."""
    import re as _re

    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    page.goto(BASE + "/contact.html", wait_until="load")
    page.wait_for_timeout(1500)
    page.emulate_media(media="print")
    page.wait_for_timeout(300)
    pdf = page.pdf(print_background=False)
    ctx.close()
    counts = [int(m) for m in _re.findall(rb"/Count\s+(\d+)", pdf)]
    pages = max(counts) if counts else 0
    assert pages == 1, f"Print resume PDF should be exactly 1 page, got /Count values {counts}"


# ---------------- Task 12: pinned frontend assets + package.json ----------------

import json as _json
import os as _os
import re as _re


def _read(rel):
    root = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
    with open(_os.path.join(root, rel), encoding="utf-8") as f:
        return f.read()


def test_package_json_pins_frontend_versions():
    """package.json must declare exact pinned versions for GSAP, SplitType, and Three.js."""
    pkg = _json.loads(_read("package.json"))
    deps = {}
    deps.update(pkg.get("devDependencies", {}))
    deps.update(pkg.get("dependencies", {}))
    assert deps.get("gsap") == "3.12.5", f"gsap must be pinned 3.12.5, got {deps.get('gsap')!r}"
    assert deps.get("split-type") == "0.3.4", f"split-type must be pinned 0.3.4, got {deps.get('split-type')!r}"
    assert deps.get("three") in ("0.128.0", "r128"), f"three must be pinned to r128/0.128.0, got {deps.get('three')!r}"


def test_all_cdn_scripts_pinned_with_integrity():
    """Every CDN script tag on all pages must use an exact-version URL plus SRI integrity."""
    for page in ("index.html", "work.html", "journey.html", "contact.html"):
        html = _read(page)
        tags = _re.findall(r'<script[^>]*src="https://[^"]+"[^>]*>', html)
        assert tags, f"{page} should load CDN libraries"
        for tag in tags:
            assert 'integrity="sha384-' in tag, f"{page}: CDN script missing SRI integrity: {tag}"
            assert 'crossorigin="anonymous"' in tag, f"{page}: CDN script missing crossorigin: {tag}"
        assert 'unpkg.com/split-type' not in html, f"{page}: SplitType must be version-pinned"


def test_split_type_url_is_pinned_everywhere():
    """SplitType must reference split-type@0.3.4 on every page."""
    for page in ("index.html", "work.html", "journey.html", "contact.html"):
        html = _read(page)
        assert "split-type@0.3.4" in html, f"{page}: expected split-type@0.3.4 pinned URL"


# ---------------- Task 13: canonical URLs + JSON-LD ----------------

CANONICAL_EXPECTED = {
    "index.html": "https://brandofganesh.vercel.app/",
    "work.html": "https://brandofganesh.vercel.app/work.html",
    "journey.html": "https://brandofganesh.vercel.app/journey.html",
    "contact.html": "https://brandofganesh.vercel.app/contact.html",
}


@pytest.mark.parametrize("page", list(CANONICAL_EXPECTED))
def test_canonical_self_referencing(page):
    """Each page must carry a self-referencing canonical URL."""
    html = _read(page)
    m = _re.search(r'<link[^>]*rel="canonical"[^>]*href="([^"]+)"', html)
    assert m, f"{page}: canonical link missing"
    assert m.group(1) == CANONICAL_EXPECTED[page], f"{page}: canonical {m.group(1)!r} != expected {CANONICAL_EXPECTED[page]!r}"


@pytest.mark.parametrize("page", list(CANONICAL_EXPECTED))
def test_jsonld_person_valid(page):
    """Each page must include valid JSON-LD describing the Person."""
    html = _read(page)
    blocks = _re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, _re.S)
    assert blocks, f"{page}: no JSON-LD block found"
    person = None
    for block in blocks:
        data = _json.loads(block)  # raises if invalid JSON
        candidates = data if isinstance(data, list) else [data]
        for node in candidates:
            if isinstance(node, dict) and node.get("@type") == "ProfilePage":
                node = node.get("mainEntity", {})
            if isinstance(node, dict) and node.get("@type") == "Person":
                person = node
    assert person is not None, f"{page}: JSON-LD Person node not found"
    assert "Ganesh Giridhar" in person.get("name", ""), f"{page}: Person name should be Ganesh Giridhar, got {person.get('name')!r}"
    same_as = " ".join(person.get("sameAs", []))
    assert "linkedin.com" in same_as, f"{page}: Person sameAs should include LinkedIn"
    assert "github.com" in same_as, f"{page}: Person sameAs should include GitHub"


# ---------------- Restored Task 3: chat panel dialog semantics ----------------

def open_chat(page):
    """Open the chat panel via the dynamically-created trigger button."""
    page.goto(BASE + "/index.html")
    page.wait_for_selector(".rag-chat-trigger", state="attached", timeout=10000)
    page.click(".rag-chat-trigger")
    page.wait_for_selector(".rag-chat-panel", state="visible", timeout=5000)


def test_chat_panel_has_dialog_role(page):
    """Chat panel should have role='dialog' and aria-modal='true'."""
    open_chat(page)
    dialog = page.evaluate(
        "() => { const d = document.querySelector('.rag-chat-panel'); if (!d) return null; return { role: d.getAttribute('role'), 'aria-modal': d.getAttribute('aria-modal') }; }"
    )
    assert dialog is not None, "Chat panel should exist"
    assert dialog["role"] == "dialog", f"Panel should have role='dialog', got {dialog['role']!r}"
    assert dialog["aria-modal"] == "true", f"Panel should have aria-modal='true', got {dialog['aria-modal']!r}"


def test_chat_panel_has_live_region(page):
    """Chat panel messages container should have aria-live='polite' for streamed answers."""
    open_chat(page)
    live = page.evaluate(
        "() => { const d = document.querySelector('.rag-chat-messages'); if (!d) return null; return d.getAttribute('aria-live'); }"
    )
    assert live is not None, "Messages container should exist"
    assert live == "polite", f"Messages container should have aria-live='polite', got {live!r}"


def test_chat_panel_inputs_have_labels(page):
    """Onboarding and message inputs should have accessible names."""
    open_chat(page)
    msg_has_name = page.evaluate(
        "() => { const input = document.querySelector('.rag-chat-input'); if (!input) return 'no input'; return input.getAttribute('aria-label') ? 'has aria-label' : 'no accessible name'; }"
    )
    assert msg_has_name == "has aria-label", f"Message input should have accessible name, got {msg_has_name!r}"


def test_chat_trigger_aria(page):
    """Chat trigger should have aria-expanded and aria-controls."""
    page.goto(BASE + "/index.html")
    page.wait_for_selector(".rag-chat-trigger", state="attached", timeout=10000)
    trigger = page.evaluate(
        "() => { const btn = document.querySelector('.rag-chat-trigger'); if (!btn) return null; const expanded = btn.getAttribute('aria-expanded'); const controls = btn.getAttribute('aria-controls'); return { expanded: expanded !== null, controls: controls !== null }; }"
    )
    assert trigger is not None, "Chat trigger should exist"
    assert trigger["expanded"] is True, "Trigger should have aria-expanded"
    assert trigger["controls"] is True, "Trigger should have aria-controls pointing at panel"


def test_chat_focus_restores_on_close(page):
    """Escape should close the panel and return focus to the chat trigger."""
    open_chat(page)
    # Wait for the panel's delayed input focus to fire, so focus is genuinely inside the panel
    page.wait_for_function(
        "() => { const el = document.activeElement; return el && el.classList && el.classList.contains('rag-chat-input'); }",
        timeout=3000,
    )
    in_input = page.evaluate(
        "() => { const el = document.activeElement; return el ? (el.className || el.tagName) : 'none'; }"
    )
    assert "rag-chat-input" in str(in_input), f"Sanity: focus should be in the chat input before Escape, got {in_input!r}"
    page.keyboard.press("Escape")
    page.wait_for_timeout(400)  # allow the closing animation to finish
    focused = page.evaluate(
        "() => { const el = document.activeElement; if (!el) return 'none'; return el.className || el.tagName; }"
    )
    assert "rag-chat-trigger" in str(focused), f"Focus should return to the chat trigger after Escape, got {focused!r}"


# ---------------- Restored Task 1: mobile menu focus containment ----------------

def test_mobile_menu_inert_trap_and_escape(browser):
    """Opening the mobile menu inerts <main>, traps Tab in the menu, Escape restores focus."""
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    page = ctx.new_page()
    page.goto(BASE + "/index.html", wait_until="load")
    page.wait_for_timeout(1200)
    page.evaluate("() => document.querySelector('.hamburger').click()")
    page.wait_for_timeout(500)
    opened = page.evaluate(
        """() => {
          const menu = document.querySelector('.mobile-menu');
          const main = document.getElementById('main');
          const ham = document.querySelector('.hamburger');
          return {
            menuActive: menu.classList.contains('active'),
            mainInert: main.hasAttribute('inert'),
            expanded: ham.getAttribute('aria-expanded'),
          };
        }"""
    )
    assert opened["menuActive"] is True, "Menu should gain .active on open"
    assert opened["mainInert"] is True, "<main> should be inert while the menu is open"
    assert opened["expanded"] == "true", "Hamburger aria-expanded should be true while open"

    page.evaluate("() => document.querySelector('.mobile-menu a').focus()")
    for _ in range(8):
        page.keyboard.press("Tab")
        inside = page.evaluate("() => { const el = document.activeElement; return !!(el && el.closest('.mobile-menu')); }")
        assert inside, "Tab must stay trapped inside the mobile menu"

    page.keyboard.press("Escape")
    page.wait_for_timeout(400)
    closed = page.evaluate(
        """() => {
          const menu = document.querySelector('.mobile-menu');
          const main = document.getElementById('main');
          const ham = document.querySelector('.hamburger');
          return {
            menuActive: menu.classList.contains('active'),
            mainInert: main.hasAttribute('inert'),
            focusOnHamburger: document.activeElement === ham,
          };
        }"""
    )
    ctx.close()
    assert closed["menuActive"] is False, "Escape should close the menu"
    assert closed["mainInert"] is False, "Escape should remove inert from <main>"
    assert closed["focusOnHamburger"] is True, "Escape should restore focus to the hamburger"


# ---------------- Restored Task 2: work modal focus trap ----------------

def test_work_modal_inert_trap_and_escape(browser):
    """Opening a case study inerts <main> (not the dialog), traps Tab, Escape refocuses trigger."""
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    page.goto(BASE + "/work.html", wait_until="load")
    page.wait_for_timeout(1500)
    page.evaluate("() => document.querySelector('[data-case-study=riceagent]').click()")
    page.wait_for_timeout(600)
    opened = page.evaluate(
        """() => {
          const main = document.getElementById('main');
          const backdrop = document.getElementById('workModalBackdrop');
          const ae = document.activeElement;
          return {
            hidden: backdrop.hidden,
            mainInert: main.hasAttribute('inert'),
            backdropInert: !!backdrop.closest('[inert]'),
            focusId: ae ? ae.id : 'none',
          };
        }"""
    )
    assert opened["hidden"] is False, "Modal backdrop should be visible after open"
    assert opened["mainInert"] is True, "<main> should be inert while modal is open"
    assert opened["backdropInert"] is False, "Dialog itself must NOT be inert (regression: backdrop inside main)"
    assert opened["focusId"] == "workModalClose", f"Focus should land on the close button, got {opened['focusId']!r}"

    # Tab trap: focus the last focusable element in the dialog, Tab should wrap to the first
    page.evaluate(
        """() => {
          const backdrop = document.getElementById('workModalBackdrop');
          const focusable = backdrop.querySelectorAll('a[href], button, [tabindex]:not([tabindex="-1"])');
          focusable[focusable.length - 1].focus();
        }"""
    )
    page.keyboard.press("Tab")
    wrapped = page.evaluate(
        "() => { const el = document.activeElement; return !!(el && el.closest('.work-modal')); }"
    )
    assert wrapped, "Tab from last dialog control must wrap inside the dialog"

    page.keyboard.press("Escape")
    page.wait_for_timeout(400)
    closed = page.evaluate(
        """() => {
          const backdrop = document.getElementById('workModalBackdrop');
          const main = document.getElementById('main');
          const ae = document.activeElement;
          return {
            hidden: backdrop.hidden,
            mainInert: main.hasAttribute('inert'),
            triggerCase: ae ? ae.dataset.caseStudy || null : null,
          };
        }"""
    )
    ctx.close()
    assert closed["hidden"] is True, "Escape should close the modal"
    assert closed["mainInert"] is False, "Closing should remove inert from <main>"
    assert closed["triggerCase"] == "riceagent", f"Focus should return to the riceagent trigger, got {closed['triggerCase']!r}"
