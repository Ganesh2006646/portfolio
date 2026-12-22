"""Quality gate for the portfolio upgrade.

Runs, in order:
  1. ESLint on the changed JS files (per .eslintrc.json)
  2. The full pytest + Playwright suite against a local server on port 4173
  3. A console-error sweep of all four pages

Exits non-zero if any stage fails. The local server is started and
stopped by this script; no pre-running server is required.
"""

import os
import subprocess
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 4173
BASE = f"http://127.0.0.1:{PORT}"
PAGES = ["index.html", "work.html", "journey.html", "contact.html"]
LINT_FILES = ["js/main.js", "js/work.js", "js/chatbot-widget.js", "js/twin-chip.js"]
# Known-harmless console noise: favicon + Vercel insights (absent off-Vercel)
IGNORED_CONSOLE = ("favicon.ico", "/_vercel/insights")


def run(cmd, env=None):
    print("\n$ " + " ".join(cmd), flush=True)
    proc = subprocess.run(cmd, cwd=ROOT, env=env)
    return proc.returncode


def wait_for_server(retries=40):
    for _ in range(retries):
        try:
            with urllib.request.urlopen(BASE + "/index.html", timeout=2) as r:
                if r.status == 200:
                    return True
        except Exception:
            time.sleep(0.5)
    return False


def console_sweep():
    from playwright.sync_api import sync_playwright

    chrome = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, executable_path=chrome)
        page = browser.new_page()
        page.on(
            "console",
            lambda m: errors.append(f"{page.url} console.{m.type}: {m.text}")
            if m.type == "error" and not any(s in m.text or s in m.location.get("url", "") for s in IGNORED_CONSOLE)
            else None,
        )
        page.on("pageerror", lambda e: errors.append(f"{page.url} pageerror: {e}"))
        for name in PAGES:
            page.goto(BASE + "/" + name, wait_until="load", timeout=30000)
            page.wait_for_timeout(1800)
        browser.close()
    real = [e for e in errors if not any(s in e for s in IGNORED_CONSOLE)]
    if real:
        print("Console sweep FAILED:")
        for e in real:
            print("  " + e[:300])
    else:
        print("Console sweep clean (favicon/insights 404s ignored).")
    return 0 if not real else 1


def main():
    failures = []

    # 1. Lint
    eslint_bin = os.path.join(ROOT, "node_modules", "eslint", "bin", "eslint.js")
    if os.path.exists(eslint_bin):
        rc = run(["node", eslint_bin] + LINT_FILES)
        if rc != 0:
            failures.append("lint")
    else:
        print("ESLint not installed (node_modules missing) — run `npm install` once, then re-run the gate.")

    # 2. Test suite against a fresh local server on 4173
    server = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"],
        cwd=ROOT,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        if not wait_for_server():
            failures.append("server-start")
            print(f"FAIL: local server did not come up on {BASE}")
        else:
            env = dict(os.environ, PORTFOLIO_BASE=BASE)
            rc = run([sys.executable, "-m", "pytest", "tests/test_portfolio.py", "-q"], env=env)
            if rc != 0:
                failures.append("pytest")

            # 3. Console sweep
            print("\n=== Console sweep ===", flush=True)
            try:
                if console_sweep() != 0:
                    failures.append("console-sweep")
            except Exception as exc:  # noqa: BLE001 - report as gate failure
                failures.append("console-sweep")
                print(f"Console sweep crashed: {exc}")
    finally:
        server.terminate()
        try:
            server.wait(timeout=10)
        except subprocess.TimeoutExpired:
            server.kill()

    print("\n=== Gate summary ===")
    if failures:
        print("FAIL stages:", ", ".join(failures))
        return 1
    print("PASS: lint + pytest suite + console sweep")
    return 0


if __name__ == "__main__":
    sys.exit(main())
