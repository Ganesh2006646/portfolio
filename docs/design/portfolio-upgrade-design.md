# Portfolio Upgrade Design — Approach A (+ Persistent AI-Twin Chip)

**Date:** 2026-12-18  
**Status:** Proposed — awaiting approval  
**Approver:** Ganesh Giridhar  
**Repo:** `D:\portfolio` (branch `main`)  
**Author:** Agentic implementer (you)

---

## 1. Intent and why

The portfolio already has a strong creative identity (dark palette, WebGL hero, kinetic text, 20-sphere tech arsenal, case-study dialogs, AI digital twin, chaptered journey). The frontend audit found no critical visual failure, but confirmed **release-blocking defects that hurt recruiter conversion**:

- Keyboard users can tab into a visually hidden mobile menu, behind the work modal, and behind the chat panel (no focus containment / `inert` / Escape handling).
- The work case-study modal has no focus trap and background isn't inert.
- The chat panel is not exposed as an accessible dialog (no `role="dialog"`, no labels, no live region, no focus restore).
- The contact form reports "submitted successfully" from an unreadable cross-origin iframe load — false confirmations are possible.
- Form errors and live status are not announced to screen readers.

P1/P2 issues: mobile horizontal overflow, narrow archive overflow, floating-control collisions, unpinned CDN dependencies, missing canonical/JSON-LD metadata, no automated quality gate.

**Goal:** Fix the conversion-blocking defects first, then tighten the existing motion system so content reads clearly, then add one genuinely useful interaction — a persistent AI-twin prompt chip — without changing the brand or stack.

**Non-goals:**
- Do not switch to an editorial/neutral design (Approach B) or build a full AI-centric interactive experience (Approach C).
- Do not remove the WebGL hero, kinetic text, 3D arsenal, card tilt, magnetic buttons, loader, or panel transitions.
- Do not change the static HTML/CSS/JS stack or add a build step/framework.
- Do not touch the untracked `profile_readme/` directory.

---

## 2. Goals, non-goals, anti-goals

### Goals
1. **Accessibility:** mobile menu, work modal, chat panel, contact form all work by keyboard and screen reader (focus containment, `inert`, Escape, live regions, explicit labels).
2. **Conversion trust:** contact form only reports success on a verifiable result; form errors announced and focused.
3. **Responsive correctness:** no horizontal overflow on mobile (320–390 px), archive fits narrow viewports, floating controls don't collide.
4. **Reduced motion parity:** motion and JS delays pause/respect `prefers-reduced-motion` everywhere.
5. **One additive feature:** persistent, keyboard-accessible AI-twin prompt chip that scrolls with the page; print-friendly one-page resume export on Contact.
6. **Delivery quality:** pinned/versioned frontend assets, canonical + JSON-LD metadata, automated a11y/performance gate.

### Non-goals
- No visual redesign, no new color palette, no new typeface.
- No new pages, no framework, no build tooling.
- No removal of signature interactions (WebGL hero, kinetic text, arsenal, tilt, magnetic buttons).

### Anti-goals (would make this a failure even if it technically works)
- Introducing a second motion system that competes with the existing hero/marquee/parallax.
- Breaking the deep-link/filter/search behavior on Work.
- Shipping false contact confirmations.
- Overwriting or depending on `profile_readme/`.

---

## 3. Approaches considered

| Approach | Summary | Trade-offs | Why not picked |
|---|---|---|---|
| **A — Refined Motion-First Creative** (picked) | Keep brand + signature interactions; fix P0/P1/P2; add twin chip + resume export | Low risk, preserves brand, "next level" via precision | — |
| B — Clean Editorial / High-Contrast | Neutral grounds, one accent, photography-led, one section per screen | Professional but erases dark creative brand; removes signature interactions; feels generic/template-like | Conflicts with "not AI-template-like" requirement |
| C — Interactive AI-Centric | Persistent twin panel, 3D project explorer, live RAG micro-demo | Most differentiated but highest complexity/risk; easy to tip into gimmicky; hurts recruiter scannability | Defer twin explorer/micro-demo to v2 |

**Decision:** Approach A, with the persistent AI-twin chip from C folded in.

---

## 4. The how (decided scope)

### P0 — Accessibility and conversion (all pages)
1. **Mobile menu:** treat as a modal surface — `inert` on background content when open, focus containment, Escape closes, focus restored to the hamburger trigger. Links removed from tab order while closed/hidden.
2. **Work case-study modal:** focus trap, `aria-modal="true"` / dialog semantics, background `inert`, Escape closes, focus restored to triggering project button.
3. **Chat panel:** `role="dialog"`, `aria-modal`, labelled title (`aria-labelledby`), explicit `<label>` for onboarding + input fields, live region for streamed answers, trigger exposes `aria-expanded`/`aria-controls`, focus restored to trigger on close.
4. **Contact form:** submission confirms only on a verifiable first-party result (or conservatively, never from an opaque iframe load). Live-region status container (`role="status"`/`aria-live="polite"`). Validation errors programmatically associated (`aria-invalid`, `aria-describedby`), focus moved to first invalid field.
5. **Shared focus rings / skip-link / heading order:** audit and unify across index, work, journey, contact.

### P1 — Responsive and recruiter UX
1. **Mobile horizontal overflow:** fix marquee/separator and any element pushing past viewport edge at 320–390 px.
2. **Work archive:** `minmax(min(310px, 100%), 1fr)` track so it fits 320–375 px viewports.
3. **Floating controls:** consolidate journey chapter rail + chat trigger so they don't compete near the bottom edge on mobile; safe-area padding.
4. **Reduced motion:** remove/shorten the fixed 520 ms navigation delay; hash navigation respects reduced motion; motion rests under `prefers-reduced-motion`.
5. **Role/outcome filters on Work:** add filters complementary to the existing domain filters so recruiters can discover by role/outcome.

### P2 — Delivery quality
1. **Dependencies:** pin exact versions of SplitType/GSAP/Three.js; vendor locally or add integrity; declare frontend assets in `package.json`.
2. **Metadata:** self-referencing canonical URLs on work/journey/contact; JSON-LD `Person` + `WebSite`/`ProfilePage` structured data on all pages.
3. **Automated gate:** HTML validation, ESLint, automated accessibility check, small Playwright suite covering navigation, modal, chat, filters, form feedback.

### Additive feature — Persistent AI-twin chip
- A small, always-visible (scrolls with page) chip/button that opens the chat panel.
- Keyboard accessible, labelled, respects reduced motion, doesn't collide with the journey rail or mobile action bar.
- Placement decided at build time (bottom-right corner, above safe area, z-index below the chat panel).

### Additive feature — Print resume export (Contact)
- One-page, print-friendly resume view exported from the contact page; uses existing content only.

---

## 5. Constraints

- **Stack:** static HTML/CSS/JS only. No build step, no framework, no npm install at runtime (dev tooling only).
- **Existing content preserved:** all copy, projects, journey chapters, credentials, assets stay as-is.
- **Existing interactions preserved:** WebGL hero, kinetic text, 20-sphere arsenal, card tilt, magnetic buttons, loader, panel transitions, deep links, filters, search, archive expansion, case-study dialogs.
- **Reduced motion:** existing handling in `js/main.js` must be preserved and extended, never weakened.
- **`profile_readme/`:** untracked, unrelated user work — never read, written, or depended on.
- **Deploy:** Vercel (existing). API routes (`api/chat.js`, `api/rag-retriever.js`) remain serverless functions.

---

## 6. What's left to the builder

These are implementation decisions the builder may settle without changing scope:

- Exact DOM structure of the persistent twin chip (button vs. anchor, markup) as long as it meets the a11y contract.
- Whether contact submission uses an existing first-party endpoint or a conservative client-side confirmation fallback (must be documented in the PR).
- Exact z-index layering for the chip vs. journey rail vs. chat panel on mobile, provided no collision occurs.
- Which role/outcome filter labels to add on Work (derived from existing project metadata).
- Whether to vendor frontend assets locally or pin via CDN with integrity attributes (either satisfies P2; local vendor preferred).
- ESLint/Playwright configuration specifics, provided the gate runs on CI/locally and covers the listed flows.

Items that require user input if they arise during build:
- A canonical domain for `rel="canonical"` (currently a comment; the report lists it). If the user wants live canonicals, they must supply the domain.
- A real form endpoint for contact if they want verified delivery instead of the conservative fallback.

---

## 7. Verification plan (before claiming done)

After implementation, verify by running commands and observing output:

- Responsive: screenshots at 1440, 1024, 768, 390; no horizontal overflow at 320–390 px.
- Accessibility: keyboard tab order on all four pages; mobile menu open/closed; work modal open/closed; chat panel open/closed; focus rings visible; skip-link works; reduced motion toggled on/off.
- Console: no new errors on any page.
- Core interactions: filters, search, archive expansion, case-study modal, deep links, magnetic buttons, hero kinetic text, contact form submit + status, twin chip open/close.
- Print: contact page resume export renders one page.

---

**Approval requested:** Please confirm this design doc is acceptable, or list changes. Once approved, I'll write the implementation plan and then implement only the agreed scope.
