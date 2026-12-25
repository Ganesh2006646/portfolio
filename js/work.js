/* =========================================
   WORK PAGE — Interactive Filter, Search,
   Archive Gallery & Deep-Dive Case Modal
   ========================================= */
(function () {
  'use strict';

  const prefersReducedMotionWork = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const CASE_STUDIES = {
    riceagent: {
      title: 'RiceAgent Pro (v8.0.0) — #01 Personal Flagship',
      badge: 'Offline-First Wholesale Logistics App',
      problem: 'Wholesale rice distribution serving 150+ wholesalers and 120-quintal lorry dispatches stalled when warehouse laptops lost connectivity or synced manually.',
      architecture: 'Flutter + Riverpod mobile app over local Drift (SQLite) ACID persistence with cached pricing, automated GST & tiered bulk-discount calculations, Excel variety/price sync, PDF invoice export, WhatsApp dispatch, and rotating local backups.',
      outcome: 'Eliminated laptop dependency across low-connectivity field operations with zero downtime through v8.0.0.',
      stack: ['Flutter', 'Dart', 'Drift (SQLite)', 'Riverpod', 'GST & Bulk Billing', 'Excel Sync'],
      repo: 'https://github.com/Ganesh2006646/RICE_APP'
    },
    pralaynetra: {
      title: 'PralayNetra · HydroShield (SIH 2026)',
      badge: 'NTRO PS# SIH26161 · Geospatial & Flood Simulation',
      problem: 'Rapid dam-break events leave downstream responders without timely inundation footprints or evacuation corridor prioritization across terrain.',
      architecture: 'React 19 + Vite 7 GIS dashboard backed by Zustand state, Leaflet overlays, Chart.js hydrographs, SPH + Delft3D hybrid inundation modelling, and automated Google Earth Engine validation.',
      outcome: 'Produces interactive flood-depth timelines, critical asset overlays, and GIS evacuation route exports.',
      stack: ['React 19', 'Leaflet', 'Chart.js', 'Zustand', 'SPH + Delft3D', 'Google Earth Engine'],
      repo: 'https://github.com/Ganesh2006646/sih'
    },
    sutradhara: {
      title: 'Sutradhara — Multi-Agent Account Orchestrator',
      badge: 'Microsoft Agents League 2026 · Enterprise Agents Badge',
      problem: 'University IT account reactivation requests queued 24–48 hours between policy lookups, manual checks, and ticket handoffs.',
      architecture: '5-specialist multi-agent pipeline and orchestrator built on Node.js & Express with Azure AI Search RAG institutional policy citations, 8 structured tools, an 11-endpoint REST API, and PII/prompt-injection guardrails.',
      outcome: 'Automated triage & policy-grounded reactivation decisions with a 100% pass rate across an 8-scenario automated evaluation harness.',
      stack: ['Node.js', 'Express', 'Azure AI Search', 'RAG Guardrails', '8 Tools · 11 Endpoints', '100% Eval Pass'],
      repo: 'https://github.com/Ganesh2006646/Agent-League-Hackathon---microsoft'
    },
    'rag-twin': {
      title: 'Serverless RAG Digital Twin & Knowledge Graph',
      badge: 'Live Portfolio AI Core · 399 Chunks · 109-Entity Graph',
      problem: 'Static resumes hide system depth, while pure vector search misses fast-moving recent projects without offline re-embedding.',
      architecture: 'Live $0/month Vercel Serverless RAG engine running in-memory cosine similarity over 399 pre-embedded chunks (58,861 tokens), a 109-entity / 110-relationship Knowledge Graph, lexical fusion over kb_updates.json, strict NDA guardrails, and SSE streaming.',
      outcome: 'Answers deep architecture and credential questions instantaneously on portfolio pages with AbortController cancellation.',
      stack: ['Python', 'Node.js Serverless', 'Gemini 2.5 Flash', '399 Vectors (58.8k tok)', '109-Entity KG', 'SSE'],
      repo: 'https://github.com/Ganesh2006646/Personal-Rag-LLM-Chatbot'
    },
    pramana: {
      title: 'PRAMANA (प्रमाण) — Verifiable Proof-of-Work Platform',
      badge: 'Private Repo · System Architecture & Product Blueprint (Lead: Ganesh, w/ G R Balji & J Manesh)',
      problem: 'University capstone reviews suffer from blind grading, last-minute commit dumps, and unverified resumes hiding real code ownership.',
      architecture: 'Next.js + Node API + FastAPI worker blueprint backed by PostgreSQL/Prisma, Redis/BullMQ GitHub webhooks, Tree-sitter AST scoring across 40+ languages, Winnowing + sentence-transformers/pgvector similarity auditing, Cloudflare R2 storage, and Gemini Flash AI Viva questions.',
      outcome: 'v2.0 system design targeting <10s webhook-to-dashboard latency, <500ms 60-team similarity queries, and NAAC/NBA/ABET export.',
      stack: ['Next.js', 'Node.js', 'FastAPI', 'PostgreSQL + Prisma', 'Tree-sitter AST', 'pgvector', 'Redis / BullMQ']
    },
    vibecast: {
      title: 'VibeCast — Guardrailed AI Video Pipeline',
      badge: 'Google × Kaggle 5-Day AI Agents Intensive Capstone (w/ Mouli)',
      problem: 'Multi-step AI video generation workflows fail silently or drift off-spec without typed tool boundaries and human approval checkpoints.',
      architecture: 'Python engine pairing Google ADK 2.0 orchestration with FastMCP tool servers, FastAPI endpoints, schema guardrails, and human approval gates.',
      outcome: 'Verified across 39 passing unit tests alongside a working video showcase.',
      stack: ['Python', 'Google ADK 2.0', 'FastMCP', 'FastAPI', '39 Unit Tests'],
      repo: 'https://github.com/CM71103/VibeCast',
      demo: 'https://www.youtube.com/watch?v=fTuPoLYmGrM',
      demoLabel: 'Watch Video Demo'
    },
    'wifi-localization': {
      title: 'Wi-Fi Fingerprint Indoor Localization Using ML',
      badge: 'Leakage-Free 3-Track ML Pipeline · 19,937 Samples',
      problem: 'High-dimensional indoor RSSI readings suffer from signal variance and multi-floor ambiguity when models leak scaling statistics or under-tune hyperparameters.',
      architecture: 'Leakage-free 3-track ML pipeline (10 Regressors, 10 Classifiers, Clustering) over 19,937 UJIndoorLoc samples (465 active WAPs, 5 engineered spatial RSSI features) optimized with GridSearchCV.',
      outcome: 'Achieved R² = 0.9966 (RMSE 7.28 m, MAE 2.06 m) via KNN (k=5) coordinate regression and F1 = 0.9937 via SVM floor classification across 3,988 held-out test samples.',
      stack: ['Python', 'Scikit-Learn', 'Pandas', 'NumPy', 'GridSearchCV', 'R² = 0.9966'],
      repo: 'https://github.com/Ganesh2006646/Machine-Learning---Case-Study'
    },
    execucode: {
      title: 'ExecuCode — OpenEnv RL Code Grading Sandbox',
      badge: 'Meta PyTorch OpenEnv Hackathon',
      problem: 'Binary unit-test grading ignores algorithmic complexity, AST clarity, and iterative feedback needed by coding agents.',
      architecture: 'FastAPI evaluation service managing containerized Docker execution, Python AST structural complexity analysis, OpenEnv interfaces, and Gemini feedback loops.',
      outcome: 'Grades submissions across correctness, execution performance, and readability with actionable iterative diagnostics.',
      stack: ['FastAPI', 'Docker', 'Python AST', 'OpenEnv', 'Gemini SDK'],
      repo: 'https://github.com/Ganesh2006646/meta---hackathon'
    },
    'flip-wars': {
      title: 'Flip Wars — #02 Personal Flagship',
      badge: 'Adversarial Search Engine · Desktop + Live Web Play',
      problem: 'Brute-force lookahead stalls in branching tactical games unless paired with aggressive tree pruning and state deduplication.',
      architecture: 'Java/JavaFX core ported cleanly to browser gameplay using depth-bounded Minimax, Alpha-Beta pruning, Zobrist hashing transposition tables, and a live AI Brain Scanner move view.',
      outcome: 'Responsive real-time AI opponent playable directly in browser with transparent move scoring.',
      stack: ['Java', 'JavaFX', 'Minimax', 'Alpha-Beta Pruning', 'Zobrist Hashing'],
      repo: 'https://github.com/Ganesh2006646/FLIP',
      demo: 'https://ganesh2006646.github.io/FLIP/',
      demoLabel: 'Play Live Game'
    },
    satyaraksha: {
      title: 'SatyaRaksha (सत्यरक्षा) — Zero-Knowledge Dead Man’s Switch',
      badge: 'Codorra Global Hackathon 2026',
      problem: 'Single-server whistleblower vaults remain vulnerable to coercion and central decryption seizure.',
      architecture: 'Client-side AES-256-GCM encryption splits key shards via Shamir’s 2-of-3 secret sharing across independent SQLite relay nodes, gated by signed ECDSA P-256 periodic heartbeats.',
      outcome: 'Enforces zero plaintext exposure at relay level with automated cryptographic quorum release upon missed check-ins.',
      stack: ['React', 'Node.js', 'WebCrypto AES-256-GCM', 'Shamir 2-of-3', 'ECDSA P-256', 'SQLite'],
      repo: 'https://github.com/MANIDEEP2407-SYS/codorra'
    },
    'job-portal': {
      title: 'Multi-Role Job Portal — Django MVT Platform',
      badge: 'Normalized 5-Table SQL Schema · Email OTP & AJAX',
      problem: 'Recruitment portals require strict separation between job seekers, employers, and moderation admins without slow full-page reloads.',
      architecture: '3-portal Django MVT platform isolating Candidates, Companies, and Admins over a normalized 5-table relational schema with Email OTP verification, CSRF hardening, verified employer approvals, and AJAX CRUD flows.',
      outcome: 'Delivered seamless reload-free application submission, CRUD posting, and centralized admin oversight.',
      stack: ['Python', 'Django (MVT)', 'SQL (5-Table Schema)', 'Bootstrap', 'AJAX', 'Email OTP'],
      repo: 'https://github.com/Ganesh2006646/django-project-job-portal'
    },
    coride: {
      title: 'CoRide — Campus Train Buddy & Cab Pooling',
      badge: 'Private Repo · Product & Privacy Architecture Blueprint',
      problem: 'Students coordinating Coimbatore arrivals in noisy chat groups struggle with unverified riders, luggage limits, and expensive solo campus cabs.',
      architecture: 'Next.js mobile-first PWA + Django/DRF/Channels + PostgreSQL + Redis blueprint using Amrita Outlook OTP gating, local IRCTC ERS QR parsing with hashed PNR deduplication, <500ms 3-tier matching, and WebCrypto E2EE chat (48h auto-delete).',
      outcome: 'Designed a 12-week student startup blueprint eliminating raw PNR storage while automating trusted Same-Train cab splits.',
      stack: ['Next.js PWA', 'Django + DRF + Channels', 'PostgreSQL', 'Redis', 'WebCrypto E2EE']
    },
    'stm32-radar': {
      title: 'STM32 Radar Target Detection & Threat Alert',
      badge: '23CSE304 Embedded Firmware · Bare-Metal CMSIS',
      problem: 'High-level HAL layers obscure peripheral timing determinism required for smooth ultrasonic radar sweeping and instant alert streaming.',
      architecture: 'Bare-metal C programmed directly via CMSIS registers on STM32F401CCU6 (zero HAL/RTOS), driving HC-SR04 echo timing, SG90 120° PWM sweeps, ADC thresholds, UART frames, and a companion Android alert APK.',
      outcome: 'Verified live hardware sweeping and real-time proximity threat notifications on video demo.',
      stack: ['Bare-Metal C (CMSIS)', 'STM32F401CCU6', 'HC-SR04', 'SG90 PWM', 'UART Telemetry', 'Android APK'],
      repo: 'https://github.com/Ganesh2006646/stm-32-based-target-detection-and-threat-alert-system',
      demo: 'https://youtu.be/lrETVZGZDfk',
      demoLabel: 'Watch Hardware Demo'
    },
    microplastics: {
      title: 'Global Marine Microplastics Power BI & WebGL Suite',
      badge: 'CSE355 Evaluation · 30/30 Score',
      problem: 'Decades of disparate oceanographic sampling tables needed dimensional modeling and visual clarity for basin-level comparisons.',
      architecture: 'Star-Schema Power BI suite (1 Fact table, 6 Dimensions, 15+ DAX measures) paired with Python cleaning and an interactive WebGL globe dashboard across 29,076 NOAA NCEI records (1972–2026).',
      outcome: 'Scored a full 30/30 on course evaluation with interactive ocean-basin concentration slices.',
      stack: ['Power BI (DAX)', 'Star Schema (1F / 6D)', 'Python', 'WebGL', '29,076 NOAA Records'],
      repo: 'https://github.com/Ganesh2006646/data_visualization'
    }
  };

  let activeCategory = 'all';
  let activeContext = 'all';
  let searchQuery = '';
  let lastFocusedTrigger = null;

  function initWork() {
    const filterTabs = Array.from(document.querySelectorAll('.work-filter-tab[data-category]'));
    const searchInput = document.getElementById('workSearchInput');
    const statusEl = document.getElementById('workResultsStatus');
    const flagshipItems = Array.from(document.querySelectorAll('#workList .work-item'));
    const archiveItems = Array.from(document.querySelectorAll('#workArchiveGrid .archive-card'));
    const archiveToggle = document.getElementById('toggleArchiveBtn');
    const archiveGrid = document.getElementById('workArchiveGrid');
    let userExpandedArchive = true;

    function applyFilterAndSearch() {
      const q = searchQuery.trim().toLowerCase();
      const hasConstraint = activeCategory !== 'all' || activeContext !== 'all' || q.length > 0;

      let flagshipVisible = 0;
      flagshipItems.forEach((item) => {
        const cat = item.dataset.category || '';
        const ctx = item.dataset.context || '';
        const text = (item.dataset.search || item.textContent || '').toLowerCase();
        const show = (activeCategory === 'all' || cat === activeCategory) && (activeContext === 'all' || ctx === activeContext) && (!q || text.includes(q));
        item.classList.toggle('is-hidden', !show);
        if (show) {
          item.classList.add('visible');
          flagshipVisible++;
        }
      });

      let archiveVisible = 0;
      archiveItems.forEach((card) => {
        const cat = card.dataset.category || '';
        const ctx = card.dataset.context || '';
        const text = (card.dataset.search || card.textContent || '').toLowerCase();
        const show = (activeCategory === 'all' || cat === activeCategory) && (activeContext === 'all' || ctx === activeContext) && (!q || text.includes(q));
        card.style.display = show ? 'flex' : 'none';
        if (show) archiveVisible++;
      });

      if (archiveGrid) {
        const shouldOpen = userExpandedArchive || hasConstraint;
        archiveGrid.hidden = !shouldOpen;
        if (archiveToggle) {
          archiveToggle.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
          if (hasConstraint) {
            archiveToggle.textContent = `Extended Gallery Matches (${archiveVisible})`;
          } else {
            archiveToggle.textContent = userExpandedArchive
              ? 'Collapse Extended Gallery (-12)'
              : 'Expand Extended Gallery (+12)';
          }
        }
      }

      if (statusEl) {
        const totalVisible = flagshipVisible + archiveVisible;
        if (totalVisible === 0) {
          statusEl.textContent = `No builds matched "${searchQuery}". Try clearing search or switching domains.`;
        } else {
          statusEl.textContent = `Showing ${totalVisible} verified builds (${flagshipVisible} flagship spotlight · ${archiveVisible} extended archive).`;
        }
      }
    }

    filterTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        activeCategory = tab.dataset.category || 'all';
        filterTabs.forEach((t) => {
          const isMatch = t === tab;
          t.classList.toggle('active', isMatch);
          t.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
        });
        applyFilterAndSearch();
      });
    });

    const contextTabs = Array.from(document.querySelectorAll('.work-context-tab'));
    contextTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        activeContext = tab.dataset.contextFilter || 'all';
        contextTabs.forEach((t) => {
          const isMatch = t === tab;
          t.classList.toggle('active', isMatch);
          t.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
        });
        applyFilterAndSearch();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value || '';
        applyFilterAndSearch();
      });
    }

    if (archiveToggle) {
      archiveToggle.addEventListener('click', () => {
        userExpandedArchive = !userExpandedArchive;
        applyFilterAndSearch();
      });
    }

    if (window.location.hash) {
      const targetId = window.location.hash.slice(1);
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        if (targetEl.classList.contains('archive-card')) {
          userExpandedArchive = true;
          applyFilterAndSearch();
        }
        const reduced = prefersReducedMotionWork();
        setTimeout(() => {
          targetEl.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
        }, reduced ? 0 : 250);
      }
    }

    applyFilterAndSearch();

    /* Case Study Modal Wiring */
    const backdrop = document.getElementById('workModalBackdrop');
    const closeBtn = document.getElementById('workModalClose');
    const titleEl = document.getElementById('workModalTitle');
    const badgeEl = document.getElementById('workModalBadge');
    const bodyEl = document.getElementById('workModalBody');
    const main = document.getElementById('main');

    function closeModal() {
      if (!backdrop) return;
      backdrop.hidden = true;
      if (main) main.removeAttribute('inert');
      document.body.style.overflow = '';
      if (lastFocusedTrigger) {
        lastFocusedTrigger.focus();
        lastFocusedTrigger = null;
      }
    }

    function openModal(studyId, triggerEl) {
      const data = CASE_STUDIES[studyId];
      if (!data || !backdrop || !bodyEl || !titleEl || !badgeEl) return;

      lastFocusedTrigger = triggerEl || null;
      titleEl.textContent = data.title;
      badgeEl.textContent = data.badge;

      const actionsHtml = [];
      if (data.repo) {
        actionsHtml.push(`<a href="${data.repo}" target="_blank" rel="noopener noreferrer" class="work-action-btn work-action-btn--primary">View Repository</a>`);
      }
      if (data.demo) {
        actionsHtml.push(`<a href="${data.demo}" target="_blank" rel="noopener noreferrer" class="work-action-btn">${data.demoLabel || 'Live Demo'}</a>`);
      }
      actionsHtml.push(`<button type="button" class="work-action-btn work-action-btn--twin" id="modalAskTwinBtn">Ask AI Twin About This Build</button>`);

      bodyEl.innerHTML = `
        <h4>Problem Context</h4>
        <p>${data.problem}</p>
        <h4>System Architecture</h4>
        <p>${data.architecture}</p>
        <h4>Verified Outcome</h4>
        <p>${data.outcome}</p>
        <h4>Technical Stack</h4>
        <div class="work-item-actions" style="margin-top:0.5rem;">
          ${data.stack.map((s) => `<span class="project-rank-badge rank-silver" style="margin-bottom:0;">${s}</span>`).join('')}
        </div>
        <div class="work-item-actions" style="margin-top:1.5rem;">
          ${actionsHtml.join('')}
        </div>
      `;

      const twinBtn = document.getElementById('modalAskTwinBtn');
      if (twinBtn) {
        twinBtn.addEventListener('click', () => {
          closeModal();
          if (typeof window.openPortfolioTwin === 'function') {
            window.openPortfolioTwin(`Explain the system architecture and engineering details of ${data.title}.`);
          }
        });
      }

      backdrop.hidden = false;
      if (main) main.setAttribute('inert', 'true');
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    // Focus trap: keep Tab cycling inside the modal dialog while open
    backdrop.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        const focusable = backdrop.querySelectorAll(
          'a[href], button, [tabindex]:not([tabindex="-1"])'
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    });

    document.querySelectorAll('[data-case-study]').forEach((btn) => {
      btn.addEventListener('click', () => openModal(btn.dataset.caseStudy, btn));
    });

    document.querySelectorAll('[data-ask-twin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (typeof window.openPortfolioTwin === 'function') {
          window.openPortfolioTwin(btn.dataset.askTwin);
        }
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (backdrop) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && backdrop && !backdrop.hidden) closeModal();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWork);
  } else {
    initWork();
  }
})();
