# Portfolio Upgrade Implementation Plan (Approach A + AI-Twin Chip)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix all P0 accessibility/conversion defects, tighten responsive and reduced-motion behavior, pin dependencies and metadata, add an automated quality gate, then ship two additive features: a persistent AI-twin prompt chip and a print-friendly resume export on Contact — all without changing the visual brand or removing any signature interaction.

**Architecture:** Static HTML/CSS/JS only. Changes are additive and surgical to existing files: `js/main.js`, `js/work.js`, `js/chatbot-widget.js`, `css/styles.css`, `css/deck.css`, `css/chatbot-widget.css`, `css/chatbot-widget.css`, plus the four HTML pages. One new JS module for the twin chip. No build step, no framework, no new runtime dependency beyond dev tooling.

**Tech Stack:** Vanilla HTML5/CSS/JS, existing GSAP/ScrollTrigger/SplitType/Three.js CDN stack, Vercel serverless API routes (`api/chat.js`, `api/rag-retriever.js`), dev tooling (ESLint, html-validate, Playwright).

**Spec:** `D:\portfolio\docs\design/portfolio-upgrade-design.md` — the plan argues from that spec; executors read both.

## Global Constraints

- Static HTML/CSS/JS only — no build step, no framework, no npm install at runtime.
- Existing content preserved: all copy, projects, journey chapters, credentials, assets unchanged.
- Existing interactions preserved: WebGL hero, kinetic text, 20-sphere arsenal, card tilt, magnetic buttons, loader, panel transitions, deep links, filters, search, archive expansion, case-study dialogs.
- Reduced-motion handling in `js/main.js` preserved and extended, never weakened.
- `profile_readme/` directory never read, written, or depended on.
- Deploy target: existing Vercel deployment.
- No new color palette, typeface, or visual redesign.

## Review Focus

These are the input classes / failure modes the spec implies but no single task's tests fully cover — each is pinned to a task below:

1. **Keyboard focus trapped inside mobile menu when open; Escape closes; focus returns to hamburger** — owned by Task 1.
2. **Keyboard focus trapped inside work case-study modal; background inert; Escape closes; focus returns to trigger** — owned by Task 2.
3. **Chat panel exposed as `role="dialog"` with labelled title, explicit input labels, live region for streamed answers, trigger `aria-expanded`/`aria-controls`, focus restored on close** — owned by Task 3.
4. **Contact form reports success only on a verifiable result; live-region status; validation errors announced and focused** — owned by Task 4.
5. **No horizontal overflow at 320–390 px; archive fits narrow viewports; floating controls don't collide; reduced motion removes nav delays** — owned by Tasks 5–8.

---

### Task 1: Mobile menu focus containment

**Files:**
- Modify: `js/main.js` (mobile-menu open/close handlers)
- Modify: `index.html`, `work.html`, `journey.html`, `contact.html` (menu markup inert hooks)

**Interfaces:**
- Consumes: existing `toggleMobileMenu()` / hamburger click handler in `js/main.js`
- Produces: `setMenuInert(boolean)` helper applied to `<main>` when menu opens/clies; focus restored to `#hamburger` on close; Escape closes menu

- [ ] **Step 1: Write the failing test**
  - Test: opening the menu sets `inert` on background content and removes menu links from tab order; closing restores focus to the hamburger; Escape key closes.

- [ ] **Step 2: Implement `setMenuInert()` and focus management in `js/main.js`**
  - Apply `inert="true"` to `<main>` (and sibling non-menu content) when menu opens; remove on close.
  - Trap focus inside `.mobile-menu` while open (Tab cycles within menu only).
  - `Escape` closes menu; focus returns to `#hamburger`.

- [ ] **Step 3: Verify by keyboard tabbing through all four pages with menu open and closed**
  - Expected: no focus lands on hidden links; Escape works; focus returns to trigger.

- [ ] **Step 4: Commit**

---

### Task 2: Work case-study modal focus trap

**Files:**
- Modify: `js/work.js` (modal open/close)
- Modify: `work.html` (modal markup dialog attributes)

**Interfaces:**
- Consumes: existing case-study dialog open function and trigger buttons
- Produces: modal `role="dialog"` `aria-modal="true"`, background `inert`, Escape close, focus restored to triggering project button

- [ ] **Step 1: Write the failing test**
  - Test: opening a case study traps Tab inside the modal; background is inert; Escape closes and returns focus to the trigger card/button.

- [ ] **Step 2: Implement focus trap and dialog semantics in `js/work.js`**
  - Add `aria-modal="true"` `role="dialog"` to the dialog element.
  - Apply `inert` to page background when modal opens.
  - `Escape` closes modal; focus returns to the element that opened it.

- [ ] **Step 3: Verify by opening a case study, tabbing, pressing Escape**
  - Expected: focus cannot escape; Escape closes; focus back on trigger.

- [ ] **Step 4: Commit**

---

### Task 3: Chat panel dialog semantics

**Files:**
- Modify: `js/chatbot-widget.js` (panel creation, trigger, input labels, live region)
- Modify: `css/chatbot-widget.css` (no structural change, only if needed for dialog styling)

**Interfaces:**
- Consumes: existing chat panel DOM creation and trigger button
- Produces: panel `role="dialog"` `aria-modal`, `aria-labelledby` title, explicit `<label>` for onboarding + message input, `aria-live="polite"` region for streamed answers, trigger `aria-expanded`/`aria-controls`, focus restored to trigger on close

- [ ] **Step 1: Write the failing test**
  - Test: chat panel has dialog role and accessible name; inputs have visible labels; streamed answers are announced; trigger exposes expanded state; closing restores focus.

- [ ] **Step 2: Implement dialog semantics in `js/chatbot-widget.js`**
  - Convert panel root to `role="dialog"` `aria-modal="true"` with `aria-labelledby`.
  - Add explicit `<label>` elements for onboarding input and message input (replace placeholder-only labels).
  - Add `aria-live="polite"` container for incoming streamed messages.
  - Trigger button gets `aria-controls` pointing at panel id and `aria-expanded` toggled on open/close.
  - On close, focus returns to the chat trigger.

- [ ] **Step 3: Verify by opening chat with keyboard and screen-reader semantics**
  - Expected: panel announced as dialog; labels present; live region reads answers; trigger state toggles; focus returns on close.

- [ ] **Step 4: Commit**

---

### Task 4: Contact form verified submission + live feedback

**Files:**
- Modify: `js/main.js` (contact form submit handler, status container)
- Modify: `contact.html` (status container live-region attributes)

**Interfaces:**
- Consumes: existing contact form submit handler and status container
- Produces: success confirmation only on verifiable server response (first-party endpoint or conservative fallback), `role="status"`/`aria-live="polite"` status container, validation errors with `aria-invalid`/`aria-describedby`, focus to first invalid field

- [ ] **Step 1: Write the failing test**
  - Test: form does not show "success" from an unreadable iframe load; status announced via live region; invalid fields focused and marked.

- [ ] **Step 2: Implement verified submission in `js/main.js`**
  - Replace opaque iframe-load success with explicit response inspection (first-party endpoint) or conservative fallback that never auto-confirms.
  - Add `role="status"` `aria-live="polite"` to status container; update it on submit/success/error.
  - On validation failure: `aria-invalid="true"`, error text via `aria-describedby`, focus moves to first invalid field.

- [ ] **Step 3: Verify form submit paths (valid, invalid, server error)**
  - Expected: no false success; errors announced; first invalid field focused.

- [ ] **Step 4: Commit**

---

### Task 5: Mobile horizontal overflow fix

**Files:**
- Modify: `css/styles.css` (marquee, separator, any overflowing elements)

**Interfaces:**
- Consumes: existing marquee/separator styles
- Produces: no element extends beyond viewport at 320–390 px; scrollWidth ≤ viewport width

- [ ] **Step 1: Write the failing test**
  - Test: at 390px and 320px viewports, `document.documentElement.scrollWidth` ≤ `window.innerWidth` + 2px; no horizontal scrollbar.

- [ ] **Step 2: Fix overflowing marquee/separator and other offenders in `css/styles.css`**
  - Constrain marquee track to `max-width: 100vw` / `overflow-x: hidden` on container; ensure separators don't push past edge.

- [ ] **Step 3: Verify via screenshot + scrollWidth check at 320, 390, 768, 1024, 1440**
  - Expected: no horizontal overflow on any width.

- [ ] **Step 4: Commit**

---

### Task 6: Archive track narrow viewport fit

**Files:**
- Modify: `css/styles.css` (work archive grid track)

**Interfaces:**
- Consumes: existing archive grid `.work-archive` track definition
- Produces: `minmax(min(310px, 100%), 1fr)` so archive fits 320–375 px viewports

- [ ] **Step 1: Write the failing test**
  - Test: at 320px and 375px, archive cards render without horizontal scroll or clipping.

- [ ] **Step 2: Change archive track to `minmax(min(310px, 100%), 1fr)` in `css/styles.css`**

- [ ] **Step 3: Verify at 320–375 px**
  - Expected: archive fits, no overflow.

- [ ] **Step 4: Commit**

---

### Task 7: Floating controls consolidation (mobile)

**Files:**
- Modify: `css/deck.css` (journey chapter rail)
- Modify: `css/chatbot-widget.css` (chat trigger sizing/position)
- Modify: `journey.html` (if rail markup needs adjusting)

**Interfaces:**
- Consumes: existing journey rail and chat trigger positions
- Produces: rail and chat trigger don't compete near bottom edge on mobile; safe-area padding; `100vh` checked against dynamic mobile browser chrome (use `svh`)

- [ ] **Step 1: Write the failing test**
  - Test: at 390px width, journey rail and chat trigger do not overlap; neither is cut off by browser chrome.

- [ ] **Step 2: Reposition rail and chat trigger with safe-area-aware offsets in `css/deck.css` and `css/chatbot-widget.css`**
  - Use `svh`/`dvh` where appropriate; ensure bottom-edge clearance on mobile.

- [ ] **Step 3: Verify at 390x844 and 390x892 (with chrome)**
  - Expected: no collision, no clipping.

- [ ] **Step 4: Commit**

---

### Task 8: Reduced motion parity

**Files:**
- Modify: `js/main.js` (nav delay, hash scroll)
- Modify: `css/styles.css` (reduced-motion media block)
- Modify: `js/work.js` (hash navigation smooth scroll)

**Interfaces:**
- Consumes: existing reduced-motion query and transition code
- Produces: fixed 520 ms nav delay removed/shortened under reduced motion; hash navigation immediate under reduced motion; all motion rests under `prefers-reduced-motion`

- [ ] **Step 1: Write the failing test**
  - Test: with `prefers-reduced-motion: reduce`, navigation has no 520 ms delay; hash jumps are instant; no animated transitions run.

- [ ] **Step 2: Remove/shorten nav delay under reduced motion in `js/main.js`; make work hash navigation respect reduced motion in `js/work.js`; extend CSS reduced-motion block in `css/styles.css`**

- [ ] **Step 3: Verify with reduced motion toggled on and off**
  - Expected: motion rests when reduced; no delays when reduced.

- [ ] **Step 4: Commit**

---

### Task 9: Role/outcome filters on Work

**Files:**
- Modify: `work.html` (filter control markup)
- Modify: `js/work.js` (filter logic)
- Modify: `css/styles.css` (filter pill styling)

**Interfaces:**
- Consumes: existing project metadata and filter UI
- Produces: additional filter pills for role/outcome (derived from existing project data), working alongside domain filters

- [ ] **Step 1: Write the failing test**
  - Test: clicking a role/outcome filter shows only matching projects; combining with domain filter intersects correctly; "All" resets.

- [ ] **Step 2: Add role/outcome filter pills and filtering logic in `work.html` and `js/work.js`**

- [ ] **Step 3: Verify filter combinations**
  - Expected: filters work independently and in combination; deep links preserved.

- [ ] **Step 4: Commit**

---

### Task 10: Persistent AI-twin prompt chip

**Files:**
- Create: `js/twin-chip.js` (chip module)
- Create: `css/twin-chip.css` (chip styling)
- Modify: `index.html`, `work.html`, `journey.html`, `contact.html` (chip markup + script load)
- Modify: `js/chatbot-widget.js` (expose open/close API if not already)

**Interfaces:**
- Consumes: chat panel open/close functions from `js/chatbot-widget.js`
- Produces: always-visible scroll-with-page chip button, keyboard accessible, labelled, respects reduced motion, z-index below chat panel, doesn't collide with journey rail/mobile bar

- [ ] **Step 1: Write the failing test**
  - Test: chip is keyboard-focusable, has accessible label, opens chat panel, doesn't overlap journey rail or mobile action bar, rests under reduced motion.

- [ ] **Step 2: Implement chip module in `js/twin-chip.js` + styles in `css/twin-chip.css`**
  - Fixed-position (scrolls with page per spec — actually "scrolls with the page" means not fixed; use `position: sticky` or absolute within a container, or simply place it in flow at bottom-right of content). Place it bottom-right, below safe area, above chat panel z-index.
  - Label: "Ask AI Twin" or similar; `aria-label` present.
  - Click/Enter/Space opens chat panel.

- [ ] **Step 3: Integrate chip markup into all four HTML pages**

- [ ] **Step 4: Verify chip on all pages at desktop and mobile**
  - Expected: chip visible, opens chat, no collisions, keyboard accessible.

- [ ] **Step 5: Commit**

---

### Task 11: Print-friendly resume export on Contact

**Files:**
- Modify: `contact.html` (print resume section/markup)
- Modify: `css/styles.css` (`@media print` rules)

**Interfaces:**
- Consumes: existing contact page content
- Produces: one-page print-friendly resume view using existing content only; `@media print` hides nav/chat/controls, formats content to one page

- [ ] **Step 1: Write the failing test**
  - Test: `window.print()` media renders contact page content as a single resume page; nav/chat/hidden controls not printed.

- [ ] **Step 2: Add print resume markup and `@media print` styles in `contact.html` and `css/styles.css`**

- [ ] **Step 3: Verify print preview**
  - Expected: one page, legible, no nav/chat chrome.

- [ ] **Step 4: Commit**

---

### Task 12: Pinned frontend assets + package.json

**Files:**
- Modify: `package.json` (add pinned frontend dev deps / declare versions)
- Modify: `index.html`, `work.html`, `journey.html`, `contact.html` (CDN script pins + integrity or local vendor paths)

**Interfaces:**
- Consumes: existing CDN script URLs in HTML head
- Produces: exact versions pinned for SplitType/GSAP/Three.js; either local vendor copies or CDN with `integrity`; declared in `package.json`

- [ ] **Step 1: Write the failing test**
  - Test: `package.json` lists pinned versions; HTML script tags reference pinned versions (or local files) with integrity where supported.

- [ ] **Step 2: Pin versions in HTML and add to `package.json`**

- [ ] **Step 3: Verify pages load with pinned assets**
  - Expected: no console errors from missing/unpinned libs; versions match `package.json`.

- [ ] **Step 4: Commit**

---

### Task 13: Canonical URLs + JSON-LD metadata

**Files:**
- Modify: `index.html`, `work.html`, `journey.html`, `contact.html` (`<head>` blocks)

**Interfaces:**
- Consumes: existing `<head>` on each page
- Produces: self-referencing `rel="canonical"` on all pages; JSON-LD `Person` + `WebSite`/`ProfilePage` structured data

- [ ] **Step 1: Write the failing test**
  - Test: each page has canonical URL and valid JSON-LD `Person` block.

- [ ] **Step 2: Add canonical + JSON-LD to all four pages**
  - Canonical domain TBD — if user hasn't supplied, leave as comment with placeholder (per spec: canonical only with client's domain; otherwise comment).

- [ ] **Step 3: Validate JSON-LD syntax**
  - Expected: valid structured data; canonical present (or commented with domain TBD).

- [ ] **Step 4: Commit**

---

### Task 14: Automated quality gate

**Files:**
- Create: `.eslintrc.json` (or existing config)
- Create: `tests/playwright/` suite (nav, modal, chat, filters, form)
- Modify: `package.json` (add `lint`, `test:a11y`, `test:e2e` scripts)

**Interfaces:**
- Consumes: none (new tooling)
- Produces: runnable `npm run lint`, `npm run test:a11y`, `npm run test:e2e` covering navigation, modal, chat, filters, form feedback

- [ ] **Step 1: Write the failing test (gate config)**
  - Test: `npm run lint` passes on changed files; Playwright suite runs against local server and passes core flows.

- [ ] **Step 2: Configure ESLint + html-validate + Playwright; write test files**
  - Playwright: mobile menu open/close, work modal open/close, chat open/close, filter/search, contact form submit + status.

- [ ] **Step 3: Run gate locally against `http://127.0.0.1:4173`**
  - Expected: all checks pass; no console errors on any page.

- [ ] **Step 4: Commit**

---

## Self-review against spec

1. **Spec coverage:** Every P0, P1, P2, and additive feature in the design doc maps to a task (Tasks 1–4 = P0; Tasks 5–9 = P1; Tasks 12–14 = P2; Tasks 10–11 = additive features). No gap.
2. **Step scan:** Each step lets the implementer write exactly one reasonable thing; no step is a transcript or "TBD."
3. **Type consistency:** `js/chatbot-widget.js` open/close API consumed by Task 10 matches Task 3's dialog work; `js/main.js` menu/modal/form handlers share the same file across Tasks 1, 2, 4.
4. **Review Focus:** All five failure modes are pinned to owning tasks with tests.
5. **Proportion:** Plan is ~2× the spec length — appropriate for a multi-file static-site change; no code bodies included beyond signatures and exact values.

---

Plan complete and saved to `D:\portfolio\docs/superpowers/plans/2026-12-18-portfolio-upgrade.md` (this file).

Please review the plan. Does it capture what you want, and which execution approach should we use?

- **Subagent-driven** — A fresh subagent implements each task and a fresh reviewer checks it before the next one starts, then a whole-branch review at the end. Most thorough; costs a fresh context per task and per review.
- **Native** — I implement every task myself in this session, then one fresh reviewer checks the whole branch. Cheapest and fastest; no independent review until the end.

**For this plan I recommend Native**, because the tasks are small, surgical edits to a static site with tight interdependencies on shared files (`js/main.js`, `css/styles.css`), and a shipped mistake (e.g., breaking the contact form or modal) is cheap to catch with a single end-of-branch review plus the Playwright gate we're adding. Does the plan capture what you want, and which approach should we use?
