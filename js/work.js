/* =========================================
   WORK PAGE — Interactive Filter, Search,
   Archive Drawer & Deep-Dive Case Modal
   ========================================= */
(function () {
  'use strict';

  const CASE_STUDIES = {
    pralaynetra: {
      title: 'PralayNetra · HydroShield (SIH 2026)',
      badge: 'NTRO PS# SIH26161 · Geospatial & Physics Simulation',
      problem: 'Rapid dam-break events leave downstream responders without timely inundation footprints or evacuation path prioritization across rugged terrain.',
      architecture: 'React 19 + Vite 7 GIS frontend backed by Zustand state, Leaflet spatial overlays, Chart.js hydrographs, SPH + Delft3D hybrid inundation modelling, and automated Google Earth Engine validation.',
      outcome: 'Produces interactive flood-depth timelines, critical infrastructure intersection alerts, and GeoJSON/GIS evacuation route exports.',
      stack: ['React 19', 'Leaflet', 'Chart.js', 'Zustand', 'SPH + Delft3D', 'Google Earth Engine'],
      repo: 'https://github.com/Ganesh2006646/sih'
    },
    pramana: {
      title: 'PRAMANA (प्रमाण) — Verifiable Proof-of-Work Platform',
      badge: 'Private Repo · System Architecture & Product Blueprint (Lead: Ganesh, w/ G R Balji & J Manesh)',
      problem: 'University capstone reviews suffer from blind grading, last-minute commit dumps, and unverified student resumes that hide real code ownership.',
      architecture: 'Next.js portal + Node API + FastAPI worker architecture using PostgreSQL/Prisma, Redis/BullMQ GitHub App webhooks, Tree-sitter AST scoring across 40+ languages, Winnowing + sentence-transformers/pgvector similarity detection, Cloudflare R2 storage, and Gemini Flash AI Viva question synthesis.',
      outcome: 'v2.0 system blueprint targeting <10s webhook-to-dashboard latency, <500ms cross-team similarity lookup across 60-team cohorts, and NAAC/NBA/ABET accreditation export.',
      stack: ['Next.js', 'Node.js', 'FastAPI', 'PostgreSQL + Prisma', 'Tree-sitter AST', 'pgvector', 'Redis / BullMQ', 'Gemini Flash']
    },
    sutradhara: {
      title: 'Sutradhara — Microsoft Agent League 2026',
      badge: '5-Agent Orchestrator · Azure AI Inference SDK',
      problem: 'Enterprise tasks frequently stall between unstructured requests, stateful tool execution, evaluation checks, and human approvals.',
      architecture: 'Orchestrates 5 specialized agents over Azure AI Inference SDK and MongoDB Atlas (with automatic in-memory fallback), exposing 8 function-calling tools, 11 REST API endpoints, an 8-scenario evaluation harness, and M365 declarative manifest / Adaptive Cards flows.',
      outcome: 'Demonstrated deterministic tool dispatch, automated scenario grading, and modular multi-agent handoffs cleanly decoupled from UI channels.',
      stack: ['Node.js', 'Azure AI Inference SDK', 'MongoDB Atlas', 'REST API', 'M365 Adaptive Cards', 'Eval Harness'],
      repo: 'https://github.com/Ganesh2006646/Agent-League-Hackathon---microsoft'
    },
    riceagent: {
      title: 'RiceAgent Pro (v8.0.0) — #01 Personal Flagship',
      badge: 'Production Offline-First Distribution Platform',
      problem: 'Wholesale family rice distribution relied on manual ledgers, delayed GST invoice generation, and network-dependent tools that failed inside warehouses.',
      architecture: 'Flutter + Riverpod mobile architecture built over local Drift (SQLite) ACID storage with automated Excel import/export, GSTIN validation lookup, custom PDF invoice generation, and one-tap WhatsApp dispatch.',
      outcome: 'In active production through v8.0.0 with zero data loss offline and end-to-end automated GST billing cycles.',
      stack: ['Flutter', 'Dart', 'Drift (SQLite)', 'Riverpod', 'PDF Generation', 'GSTIN Workflow'],
      repo: 'https://github.com/Ganesh2006646/RICE_APP'
    },
    vibecast: {
      title: 'VibeCast — AI Agents Video Pipeline',
      badge: 'Google × Kaggle 5-Day AI Agents Intensive Capstone (Co-built w/ Mouli)',
      problem: 'Autonomous multi-step media generation pipelines fail silently or drift off-spec without structured tool boundaries and human approval checkpoints.',
      architecture: 'Python backend pairing Google ADK 2.0 agent orchestration with FastMCP tool servers, FastAPI endpoints, schema guardrails, and interactive human approval gates.',
      outcome: 'Verified by 39 automated unit tests alongside a working end-to-end video showcase.',
      stack: ['Python', 'Google ADK 2.0', 'FastMCP', 'FastAPI', 'Pytest (39 Tests)'],
      repo: 'https://github.com/CM71103/VibeCast',
      demo: 'https://www.youtube.com/watch?v=fTuPoLYmGrM',
      demoLabel: 'Watch Video Demo'
    },
    coride: {
      title: 'CoRide — Verified Campus Train Buddy & Cab Pooling',
      badge: 'Private Repo · Product & Privacy Architecture Blueprint (Amrita Vishwa Vidyapeetham)',
      problem: 'Students arriving at Coimbatore hubs (CBE/PTJ/PGT/CJB) coordinate over noisy WhatsApp chats while facing unverified strangers, luggage mismatch, and ₹500–₹1,200+ solo cab fares.',
      architecture: 'Next.js mobile-first PWA paired with Django + DRF + Channels backed by PostgreSQL and Redis. Enforces Amrita Outlook OTP verification, client-side IRCTC ERS QR parsing + raw PNR SHA-hashing (zero PNR stored), 3-tier matching (<500ms), WebCrypto E2EE chat (48h auto-delete), Same-Gender stealth toggle, and group survival transfer.',
      outcome: '12-week 6-sprint blueprint designed to operate near ₹70–₹700/month Indian student startup cost while eliminating PNR privacy leakage.',
      stack: ['Next.js PWA', 'Django + DRF + Channels', 'PostgreSQL', 'Redis', 'WebCrypto E2EE', 'Local PDF/QR Parsing']
    },
    'wifi-localization': {
      title: 'Wi-Fi Fingerprint Indoor Localization & Reliability Research',
      badge: '23CSE301 Capstone + ICCCT2027 Paper (Co-authored w/ Rohini S)',
      problem: 'Standard Wi-Fi RSSI benchmarks report artificially high accuracy on random splits while hiding severe degradation across time gaps, floor shifts, and client protocols.',
      architecture: '3-track ML pipeline trained on 19,937 UJIndoorLoc samples (465 active WAPs + 5 engineered RSSI statistical features), evaluating KNN, SVM, Random Forest, HGB, and XGBoost across 3,988 held-out test samples and 20 IEEE diagnostic plots.',
      outcome: 'Achieved R² = 0.9966 (KNN, RMSE 7.28m, MAE 2.06m) and F1 = 0.9937 (SVM), while proving floor accuracy drops 8.3–18.0 percentage points under temporal cross-protocol shifts.',
      stack: ['Python', 'Scikit-Learn', 'XGBoost', 'UJIndoorLoc (19,937 rows)', '20 IEEE Figures'],
      repo: 'https://github.com/Ganesh2006646/Machine-Learning---Case-Study'
    },
    'rag-twin': {
      title: 'Personal RAG AI Digital Twin',
      badge: 'Live Production Portfolio Engine · Hybrid RAG',
      problem: 'Static portfolios force recruiters to dig for specific stack metrics, and pure vector stores lag behind fast-moving new hackathon builds when offline embeddings are unavailable.',
      architecture: 'Vercel Node.js serverless SSE endpoint combining 3072-dim gemini-embedding-2 vectors (399 chunks) with deterministic lexical/BM25 retrieval over kb_updates.json, strict NDA/deprecation blocklists, AbortController cancellation, and role-aware visitor onboarding.',
      outcome: 'Answers technical, experience, and metric queries in real time with verified links and zero factual leakage.',
      stack: ['Node.js Serverless', 'Gemini 2.5 Flash', 'gemini-embedding-2', 'Hybrid BM25 + Vector', 'SSE Streaming'],
      repo: 'https://github.com/Ganesh2006646/Personal-Rag-LLM-Chatbot'
    },
    'flip-wars': {
      title: 'Flip Wars — #02 Personal Flagship',
      badge: 'DAA Game Theory & AI Search Engine',
      problem: 'Exhaustive game tree search stalls on mid-game branching complexity unless paired with aggressive pruning and state caching.',
      architecture: 'Java/JavaFX core ported to interactive web gameplay powered by depth-bounded Minimax, Alpha-Beta pruning, Zobrist hashing transposition tables, and a live AI move brain scanner visualization.',
      outcome: 'Playable live directly in browser with visible real-time evaluation trees.',
      stack: ['Java', 'JavaFX', 'Minimax', 'Alpha-Beta Pruning', 'Zobrist Hashing'],
      repo: 'https://github.com/Ganesh2006646/FLIP',
      demo: 'https://ganesh2006646.github.io/FLIP/',
      demoLabel: 'Play Live Game'
    },
    execucode: {
      title: 'ExecuCode — Meta PyTorch OpenEnv',
      badge: 'RL Code Execution & AST Evaluation Sandbox',
      problem: 'Single pass/fail unit tests ignore algorithmic complexity, structural readability, and progressive reward shaping needed for RL coding agents.',
      architecture: 'FastAPI evaluation gateway orchestrating Docker execution containers, Python AST cyclomatic/depth analysis, OpenEnv environment interface, and Gemini multi-dimensional feedback.',
      outcome: 'Delivers continuous reward vectors across correctness, execution runtime, and structural simplicity.',
      stack: ['FastAPI', 'Docker', 'Python AST', 'OpenEnv', 'Gemini SDK'],
      repo: 'https://github.com/Ganesh2006646/meta---hackathon'
    },
    satyaraksha: {
      title: 'SatyaRaksha (सत्यरक्षा) — Zero-Knowledge Dead Man’s Switch',
      badge: 'Codorra Global Hackathon 2026',
      problem: 'Whistleblowers face single-point key seizure and central server coercion when safeguarding sensitive public-interest disclosures.',
      architecture: 'Client-side AES-256-GCM encryption splits keys via Shamir’s 2-of-3 secret sharing across independent SQLite relay nodes, gated by periodic ECDSA P-256 signed check-in heartbeats.',
      outcome: 'Zero plaintext exposure at relay level while automating deterministic quorum reconstruction upon missed heartbeats.',
      stack: ['React', 'Node.js', 'WebCrypto AES-256-GCM', 'Shamir 2-of-3 SSS', 'ECDSA P-256', 'SQLite'],
      repo: 'https://github.com/MANIDEEP2407-SYS/codorra'
    },
    'job-portal': {
      title: 'Multi-Role Job Portal — Django MVT System',
      badge: 'Production Backend & Normalized MySQL Architecture',
      problem: 'Hiring workflows require strict separation between candidate applications, recruiter postings, email verification, and admin moderation.',
      architecture: 'Django MVT application built on a 5-table normalized MySQL schema implementing email OTP onboarding, Django CSRF protection, role-scoped permissions, and AJAX status updates.',
      outcome: 'Full end-to-end Candidate, Company, and Admin workflows backed by referential relational integrity.',
      stack: ['Django MVT', 'Python', 'MySQL (5 Tables)', 'Email OTP', 'AJAX', 'CSRF Protection'],
      repo: 'https://github.com/Ganesh2006646/django-project-job-portal'
    },
    'stm32-radar': {
      title: 'STM32 Radar Target Detection & Threat Alert System',
      badge: '23CSE304 Embedded Systems · Bare-Metal CMSIS',
      problem: 'HAL abstractions hide hardware timing mechanics needed for deterministic servo sweeping and low-latency ultrasonic/analog sensing.',
      architecture: 'Bare-metal C programmed directly on CMSIS registers of STM32F401CCU6 (no HAL/RTOS), driving HC-SR04 ultrasonic ping timing, SG90 120° PWM sweeps, ADC threshold checks, UART packet streaming, and a companion Android alert APK.',
      outcome: 'Verified live hardware sweeping and real-time mobile threat alerts on hardware demo video.',
      stack: ['Bare-Metal C (CMSIS)', 'STM32F401CCU6', 'HC-SR04', 'SG90 PWM', 'UART Telemetry', 'Android APK'],
      repo: 'https://github.com/Ganesh2006646/stm-32-based-target-detection-and-threat-alert-system',
      demo: 'https://youtu.be/lrETVZGZDfk',
      demoLabel: 'Watch Hardware Demo'
    },
    microplastics: {
      title: 'Global Marine Microplastic Pollution Analytics',
      badge: 'CSE355 Data Visualization · 30/30 Rubric Score',
      problem: 'Multi-decade oceanographic sampling tables exhibit skewed unit formats and missing spatial hierarchy needed for policy comparisons.',
      architecture: 'Python NOAA NCEI cleansing & normalization pipeline feeding a dimensional Power BI star schema across 29,076 records spanning 1972–2026.',
      outcome: 'Earned full 30/30 evaluation score with ocean-basin hot-spot decomposition and temporal density trends.',
      stack: ['Python EDA', 'Power BI', 'Star Schema Modeling', 'NOAA NCEI (29,076 rows)'],
      repo: 'https://github.com/Ganesh2006646/data_visualization'
    }
  };

  let activeCategory = 'all';
  let searchQuery = '';
  let lastFocusedTrigger = null;

  function initWork() {
    const filterTabs = Array.from(document.querySelectorAll('.work-filter-tab'));
    const searchInput = document.getElementById('workSearchInput');
    const statusEl = document.getElementById('workResultsStatus');
    const flagshipItems = Array.from(document.querySelectorAll('#workList .work-item'));
    const archiveItems = Array.from(document.querySelectorAll('#workArchiveGrid .archive-card'));
    const archiveToggle = document.getElementById('toggleArchiveBtn');
    const archiveGrid = document.getElementById('workArchiveGrid');
    let userExpandedArchive = false;

    function applyFilterAndSearch() {
      const q = searchQuery.trim().toLowerCase();
      const hasConstraint = activeCategory !== 'all' || q.length > 0;

      let flagshipVisible = 0;
      flagshipItems.forEach((item) => {
        const cat = item.dataset.category || '';
        const text = (item.dataset.search || item.textContent || '').toLowerCase();
        const catMatch = activeCategory === 'all' || cat === activeCategory;
        const searchMatch = !q || text.includes(q);
        const show = catMatch && searchMatch;
        item.classList.toggle('is-hidden', !show);
        if (show) {
          item.classList.add('visible');
          flagshipVisible++;
        }
      });

      let archiveVisible = 0;
      archiveItems.forEach((card) => {
        const cat = card.dataset.category || '';
        const text = (card.dataset.search || card.textContent || '').toLowerCase();
        const catMatch = activeCategory === 'all' || cat === activeCategory;
        const searchMatch = !q || text.includes(q);
        const show = catMatch && searchMatch;
        card.style.display = show ? 'flex' : 'none';
        if (show) archiveVisible++;
      });

      if (archiveGrid) {
        const shouldOpen = userExpandedArchive || hasConstraint;
        archiveGrid.hidden = !shouldOpen;
        if (archiveToggle) {
          archiveToggle.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
          if (!hasConstraint) {
            archiveToggle.textContent = userExpandedArchive
              ? 'Collapse Engineering Archive'
              : 'Show All 12 Archive Builds & Extensions (+12)';
          } else {
            archiveToggle.textContent = `Archive Matches Shown Below (${archiveVisible})`;
          }
        }
      }

      if (statusEl) {
        const totalVisible = flagshipVisible + archiveVisible;
        if (totalVisible === 0) {
          statusEl.textContent = `No builds matched "${searchQuery}". Try clearing the search or switching domain tabs.`;
        } else if (hasConstraint) {
          statusEl.textContent = `Showing ${totalVisible} matching builds (${flagshipVisible} flagship, ${archiveVisible} archive).`;
        } else {
          statusEl.textContent = `Showing ${flagshipVisible} curated flagship builds upfront · ${archiveVisible} additional verified builds ready in archive (26 total).`;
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

    /* Deep-link via URL hash (#vibecast, #autofeed, etc.) */
    if (window.location.hash) {
      const targetId = window.location.hash.slice(1);
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        if (targetEl.classList.contains('archive-card')) {
          userExpandedArchive = true;
          applyFilterAndSearch();
        }
        setTimeout(() => {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 250);
      }
    }

    applyFilterAndSearch();

    /* Case Study Modal Wiring */
    const backdrop = document.getElementById('workModalBackdrop');
    const closeBtn = document.getElementById('workModalClose');
    const titleEl = document.getElementById('workModalTitle');
    const badgeEl = document.getElementById('workModalBadge');
    const bodyEl = document.getElementById('workModalBody');

    function closeModal() {
      if (!backdrop) return;
      backdrop.hidden = true;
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
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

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
      if (e.key === 'Escape' && backdrop && !backdrop.hidden) {
        closeModal();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWork);
  } else {
    initWork();
  }
})();
