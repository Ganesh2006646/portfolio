import pytest
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8080"
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


@pytest.fixture
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, executable_path=CHROME)
        yield b
        b.close()


@pytest.fixture
def context(browser):
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    yield ctx
    ctx.close()


@pytest.fixture
def page(context):
    pg = context.new_page()
    yield pg
    pg.close()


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
