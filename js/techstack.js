/* =========================================
   TECHSTACK — Interactive 20-Sphere 3D Arsenal
   + Category Filtering + Project Inspector
   + Full Reduced-Motion & Keyboard Support
   ========================================= */

(function () {
  'use strict';

  const SCALE_OPTIONS = [0.9, 1.05, 0.95, 1.1, 1.0];
  const MOUSE_RADIUS = 6.0;
  const DAMPING = 0.96;
  const CENTER_PULL = 0.2;
  const TARGET_RADIUS = 4.1;
  const MOUSE_PUSH = 24;
  const MAX_VELOCITY = 22;

  const GROUP_LABELS = {
    all: 'All 20 Core Technologies',
    ai: 'AI, Multi-Agent & RAG',
    fullstack: 'Full-Stack & Databases',
    data: 'ML, Analytics & BI',
    systems: 'Embedded, Edge & Automation'
  };

  /* Deterministic 20-skill dataset mapped 1:1 to 20 3D spheres */
  const TECH_DATA = [
    {
      id: 'gemini',
      name: 'Gemini / ADK',
      color: '#B794F6',
      group: 'ai',
      level: 'Production · Agents & Streaming',
      summary: 'Powers hybrid RAG synthesis, Kaggle VibeCast Google ADK 2.0 video pipelines, and ExecuCode RL code grading.',
      projects: [
        { label: 'VibeCast (Kaggle)', href: 'work.html#vibecast' },
        { label: 'AI Digital Twin', href: 'work.html#rag-twin' },
        { label: 'Dispute De-Escalator', href: 'work.html#dispute-deescalator' }
      ]
    },
    {
      id: 'rag',
      name: 'RAG & Vectors',
      color: '#22D3EE',
      group: 'ai',
      level: 'Hybrid Vector + Knowledge Graph',
      summary: 'Powers $0/mo Vercel RAG over 399 chunks (58,861 tokens), a 109-entity/110-edge Knowledge Graph, and Azure AI Search / pgvector pipelines.',
      projects: [
        { label: 'AI Digital Twin', href: 'work.html#rag-twin' },
        { label: 'PRAMANA (Blueprint)', href: 'work.html#pramana' }
      ]
    },
    {
      id: 'fastmcp',
      name: 'FastMCP',
      color: '#34D399',
      group: 'ai',
      level: 'Tool Protocol · Guardrails',
      summary: 'Structured model tool interfaces with typed validation and human-in-the-loop approval gates across multi-stage workflows.',
      projects: [
        { label: 'VibeCast (Kaggle)', href: 'work.html#vibecast' },
        { label: 'Sutradhara (Agent League)', href: 'work.html#sutradhara' }
      ]
    },
    {
      id: 'litellm',
      name: 'LiteLLM / Pathway',
      color: '#F472B6',
      group: 'ai',
      level: 'Real-Time AI Streaming',
      summary: 'Low-latency live telemetry stream parsing and real-time mitigation synthesis during Synaptix AI Hack at IIT Madras.',
      projects: [
        { label: 'Spectra-Shield (IITM)', href: 'work.html#spectra-shield' }
      ]
    },
    {
      id: 'azure-ai',
      name: 'Azure AI SDK',
      color: '#60A5FA',
      group: 'ai',
      level: '5-Agent Orchestration · 100% Eval',
      summary: 'Powers Sutradhara across Azure AI Search RAG, 8 structured tools, 11 REST endpoints, and an 8-scenario test harness.',
      projects: [
        { label: 'Sutradhara', href: 'work.html#sutradhara' }
      ]
    },
    {
      id: 'python',
      name: 'Python',
      color: '#3776AB',
      group: 'fullstack',
      level: 'Primary Language · 4+ Years',
      summary: 'Backend microservices, AST code analyzers, Scikit-Learn localization pipelines, H5P parsers, and NDA engineering.',
      projects: [
        { label: 'Wi-Fi Localization ML', href: 'work.html#wifi-localization' },
        { label: 'ExecuCode', href: 'work.html#execucode' },
        { label: 'Multi-Role Job Portal', href: 'work.html#job-portal' }
      ]
    },
    {
      id: 'django',
      name: 'Django',
      color: '#10B981',
      group: 'fullstack',
      level: 'Production MVT & DRF',
      summary: '5-table normalized MySQL schemas, email OTP onboarding, CSRF hardening, AJAX tracking, and NDA backend modules.',
      projects: [
        { label: 'Multi-Role Job Portal', href: 'work.html#job-portal' },
        { label: 'CoRide (Blueprint)', href: 'work.html#coride' }
      ]
    },
    {
      id: 'fastapi',
      name: 'FastAPI',
      color: '#14B8A6',
      group: 'fullstack',
      level: 'Async APIs & AI Workers',
      summary: 'Containerized OpenEnv code execution servers, VibeCast REST gateway, and AST analysis worker contracts.',
      projects: [
        { label: 'ExecuCode', href: 'work.html#execucode' },
        { label: 'VibeCast', href: 'work.html#vibecast' }
      ]
    },
    {
      id: 'react',
      name: 'React / Next.js',
      color: '#61DAFB',
      group: 'fullstack',
      level: 'Interactive Spatial & SaaS UIs',
      summary: 'React 19 GIS flood dashboards (Leaflet + Zustand), MERN platforms, and Next.js PWA blueprint architectures.',
      projects: [
        { label: 'PralayNetra (SIH 2026)', href: 'work.html#pralaynetra' },
        { label: 'ImpactFlow', href: 'work.html#impactflow' },
        { label: 'SatyaRaksha', href: 'work.html#satyaraksha' }
      ]
    },
    {
      id: 'nodejs',
      name: 'Node / Express',
      color: '#639143',
      group: 'fullstack',
      level: 'Express 5 · Vercel Serverless',
      summary: 'Powers Vercel SSE AI endpoints, Sutradhara REST orchestrator, Express 5 + PostgreSQL APIs, and MERN backends.',
      projects: [
        { label: 'AI Digital Twin', href: 'work.html#rag-twin' },
        { label: 'Mess Management System', href: 'work.html#mess-mgmt' },
        { label: 'ProjectHub & ShopEase', href: 'work.html#codsoft' }
      ]
    },
    {
      id: 'postgresql',
      name: 'PostgreSQL',
      color: '#4169E1',
      group: 'fullstack',
      level: 'Stored Procs & Relational Design',
      summary: 'ACID 6-table schemas with stored procedures (get_attendance_report), relational role workflows, and pgvector design.',
      projects: [
        { label: 'Mess Management System', href: 'work.html#mess-mgmt' },
        { label: 'PRAMANA (Blueprint)', href: 'work.html#pramana' }
      ]
    },
    {
      id: 'scikit',
      name: 'Scikit-Learn',
      color: '#F59E0B',
      group: 'data',
      level: 'Applied ML · 19,937-Row Pipeline',
      summary: 'Leakage-free 3-track UJIndoorLoc ML pipeline achieving R² = 0.9966 (KNN, RMSE 7.28m) & F1 = 0.9937 (SVM) on 3,988 test rows.',
      projects: [
        { label: 'Wi-Fi Localization ML', href: 'work.html#wifi-localization' },
        { label: 'CycleScope Analytics', href: 'work.html#cyclescope' }
      ]
    },
    {
      id: 'pandas',
      name: 'Pandas / NumPy',
      color: '#818CF8',
      group: 'data',
      level: 'Data Cleaning & Feature Engineering',
      summary: 'Feature-engineered 465 active WAP RSSI vectors and processed 29,076 NOAA microplastic records (1972–2026).',
      projects: [
        { label: 'Marine Microplastics BI', href: 'work.html#microplastics' },
        { label: 'Wi-Fi Localization ML', href: 'work.html#wifi-localization' }
      ]
    },
    {
      id: 'powerbi',
      name: 'Power BI / EDA',
      color: '#FBBF24',
      group: 'data',
      level: '30/30 Rubric Star Schemas',
      summary: 'Executive star-schema dashboards scoring 30/30 rubric on NOAA marine pollution and 30k-row credit/mobility analytics.',
      projects: [
        { label: 'Marine Microplastics (30/30)', href: 'work.html#microplastics' },
        { label: 'CycleScope Analytics', href: 'work.html#cyclescope' }
      ]
    },
    {
      id: 'mongodb',
      name: 'MongoDB Atlas',
      color: '#47A248',
      group: 'data',
      level: 'Document Store & MERN',
      summary: 'Persistence layer for ImpactFlow academic rubrics, CodSoft MERN deployments, and Sutradhara memory state.',
      projects: [
        { label: 'ImpactFlow', href: 'work.html#impactflow' },
        { label: 'Sutradhara', href: 'work.html#sutradhara' }
      ]
    },
    {
      id: 'stm32',
      name: 'STM32 / ESP32 (C)',
      color: '#EF4444',
      group: 'systems',
      level: 'Bare-Metal CMSIS · AIoT Sensing',
      summary: 'Direct register-level CMSIS firmware for STM32F401CCU6 radar sweep (zero HAL/RTOS) and ESP32 AIoT RFID/flow water monitoring.',
      projects: [
        { label: 'STM32 Radar Detector', href: 'work.html#stm32-radar' },
        { label: 'Team TRIVOK AIoT System', href: 'journey.html#chapter-02' }
      ]
    },
    {
      id: 'java',
      name: 'Java / JavaFX',
      color: '#ED8B00',
      group: 'systems',
      level: 'Game AI · DAA Flagship',
      summary: 'Minimax + Alpha-Beta pruning + Zobrist transposition tables powering Flip Wars (playable live on the web).',
      projects: [
        { label: 'Flip Wars', href: 'work.html#flip-wars' }
      ]
    },
    {
      id: 'flutter',
      name: 'Flutter / Drift',
      color: '#0284C7',
      group: 'systems',
      level: 'Offline-First Mobile v8.0.0',
      summary: 'Riverpod + Drift SQLite distribution software shipping GSTIN lookup, Excel I/O, PDF invoicing, and WhatsApp dispatch.',
      projects: [
        { label: 'RiceAgent Pro (#01 Flagship)', href: 'work.html#riceagent' }
      ]
    },
    {
      id: 'threejs',
      name: 'Three.js / WebGL',
      color: '#E2E8F0',
      group: 'systems',
      level: 'Custom GLSL & 3D Physics',
      summary: 'Simplex-noise gradient shaders, deterministic 20-sphere raycasting physics, and interactive GSAP scroll decks.',
      projects: [
        { label: 'Interactive Portfolio Engine', href: 'work.html#rag-twin' },
        { label: '6-Chapter Journey Deck', href: 'journey.html' }
      ]
    },
    {
      id: 'automation',
      name: 'Chrome MV3 / n8n / Docker',
      color: '#2496ED',
      group: 'systems',
      level: 'Browser Extensions & Workflows',
      summary: 'Shipped AutoFeed v2.0 (Outlook OTP bridge), Swayam-Auto v6.2, TAG-FastSubmit (5–7s POST verifier), and 156-item n8n GST flows.',
      projects: [
        { label: 'AutoFeed v2.0', href: 'work.html#autofeed' },
        { label: 'Swayam-Auto v6.2', href: 'work.html#swayam-auto' },
        { label: 'TAG-FastSubmit', href: 'work.html#tag-fastsubmit' }
      ]
    }
  ];

  const SPHERE_COUNT = TECH_DATA.length;

  let scene, camera, renderer;
  let particles = [];
  let isActive = false;
  let canvasContainer;
  let animationId;
  let mouse3D, mouseTarget;
  let mouse2D = new THREE.Vector2(-100, -100);
  let raycaster = new THREE.Raycaster();
  let hoveredMesh = null;
  let activeGroup = 'all';
  let selectedTechId = TECH_DATA[0].id;
  let materialCache = [];
  let sharedGeometry;
  let scrollProgress = 0;
  let assemblyProgress = 0;
  let hasAssembled = false;
  let scrollVelocity = 0;
  let lastScrollY = 0;
  const cameraBaseZ = 30;
  let cameraTargetZ = 30;

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function randomScatterPos() {
    const angle = Math.random() * Math.PI * 2;
    const elevAngle = (Math.random() - 0.5) * Math.PI;
    const radius = 18 + Math.random() * 10;
    return new THREE.Vector3(
      Math.cos(angle) * Math.cos(elevAngle) * radius,
      Math.sin(elevAngle) * radius,
      Math.sin(angle) * Math.cos(elevAngle) * radius * 0.4
    );
  }

  function assembledTargetPos(index, total) {
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const y = 1 - (index / Math.max(1, total - 1)) * 2;
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * index;
    return new THREE.Vector3(
      Math.cos(theta) * radiusAtY * TARGET_RADIUS,
      y * TARGET_RADIUS,
      Math.sin(theta) * radiusAtY * TARGET_RADIUS
    );
  }

  function createTechTexture(techData, size) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const brandColor = techData.color;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);

    const gradient = ctx.createRadialGradient(
      size * 0.35, size * 0.35, 0,
      size * 0.5, size * 0.5, size * 0.65
    );
    gradient.addColorStop(0, 'rgba(255,255,255,0)');
    gradient.addColorStop(0.8, 'rgba(240,240,248,0.45)');
    gradient.addColorStop(1, 'rgba(210,210,225,0.85)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = techData.name;
    let fontSize = size * 0.19;
    if (label.length > 9) fontSize = size * 0.145;
    if (label.length > 14) fontSize = size * 0.115;

    ctx.font = `800 ${fontSize}px 'Space Grotesk', 'Segoe UI', sans-serif`;
    ctx.shadowColor = brandColor;
    ctx.shadowBlur = size * 0.04;
    ctx.fillStyle = '#0F111A';
    ctx.fillText(label, size * 0.5, size * 0.5);
    ctx.shadowBlur = 0;
    ctx.fillText(label, size * 0.5, size * 0.5);
    ctx.restore();

    ctx.strokeStyle = brandColor;
    ctx.lineWidth = size * 0.03;
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.5, size * 0.47, 0, Math.PI * 2);
    ctx.stroke();

    const texture = new THREE.CanvasTexture(canvas);
    if ('SRGBColorSpace' in THREE && 'colorSpace' in texture) {
      texture.colorSpace = THREE.SRGBColorSpace;
    } else if ('sRGBEncoding' in THREE) {
      texture.encoding = THREE.sRGBEncoding;
    }
    texture.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 8;
    return texture;
  }

  function updateInspector(techId) {
    const tech = TECH_DATA.find((t) => t.id === techId) || TECH_DATA[0];
    selectedTechId = tech.id;

    const kickerEl = document.getElementById('arsenalInspectorKicker');
    const titleEl = document.getElementById('arsenalInspectorTitle');
    const descEl = document.getElementById('arsenalInspectorDesc');
    const linksEl = document.getElementById('arsenalInspectorLinks');

    if (kickerEl) kickerEl.textContent = `${GROUP_LABELS[tech.group] || 'Core Stack'} · ${tech.level}`;
    if (titleEl) titleEl.textContent = tech.name;
    if (descEl) descEl.textContent = tech.summary;

    if (linksEl) {
      linksEl.innerHTML = '';
      tech.projects.forEach((proj) => {
        const a = document.createElement('a');
        a.className = 'arsenal-project-chip';
        a.href = proj.href;
        a.textContent = proj.label;
        linksEl.appendChild(a);
      });
    }

    document.querySelectorAll('.legend-pill[data-tech]').forEach((pill) => {
      pill.classList.toggle('is-selected', pill.dataset.tech === tech.id);
    });
    document.querySelectorAll('.techstack-mobile-tag[data-tech]').forEach((pill) => {
      pill.classList.toggle('is-selected', pill.dataset.tech === tech.id);
    });
  }

  function applyCategoryFilter(group) {
    activeGroup = group || 'all';

    document.querySelectorAll('.arsenal-filter-btn').forEach((btn) => {
      const match = btn.dataset.group === activeGroup;
      btn.classList.toggle('active', match);
      btn.setAttribute('aria-pressed', match ? 'true' : 'false');
    });

    document.querySelectorAll('.legend-pill[data-group]').forEach((pill) => {
      const show = activeGroup === 'all' || pill.dataset.group === activeGroup;
      pill.classList.toggle('is-dimmed', !show);
    });

    document.querySelectorAll('.techstack-mobile-tag[data-group]').forEach((tag) => {
      const show = activeGroup === 'all' || tag.dataset.group === activeGroup;
      tag.style.display = show ? 'inline-flex' : 'none';
    });

    const firstMatch = TECH_DATA.find((t) => activeGroup === 'all' || t.group === activeGroup);
    if (firstMatch) updateInspector(firstMatch.id);
  }

  function createMaterials() {
    materialCache = TECH_DATA.map((tech) => {
      const texture = createTechTexture(tech, 512);
      return new THREE.MeshStandardMaterial({
        map: texture,
        emissive: new THREE.Color('#ffffff'),
        emissiveMap: texture,
        emissiveIntensity: 0.12,
        metalness: 0.0,
        roughness: 0.18
      });
    });
  }

  function initScene() {
    canvasContainer = document.getElementById('techstack-canvas');
    if (!canvasContainer) return false;

    const cw = canvasContainer.clientWidth || 800;
    const ch = canvasContainer.clientHeight || 540;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(32.5, cw / ch, 1, 100);
    camera.position.set(0, 0, cameraBaseZ);
    camera.lookAt(0, 0, 0);

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (_) {
      return false;
    }

    renderer.setSize(cw, ch);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.setAttribute(
      'aria-label',
      'Interactive 3D sphere cluster of 20 core technologies across AI, full-stack, data science, and embedded systems. Use the category filters or technology buttons below to inspect related builds.'
    );
    canvasContainer.innerHTML = '';
    canvasContainer.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 1.25));
    const spot = new THREE.SpotLight(0xffffff, 4);
    spot.position.set(20, 20, 25);
    spot.penumbra = 1;
    spot.angle = 0.22;
    scene.add(spot);

    const dir = new THREE.DirectionalLight(0xffffff, 2);
    dir.position.set(0, 5, -5);
    scene.add(dir);

    const rim = new THREE.PointLight(0x6C3CE1, 2.5, 50);
    rim.position.set(-15, -5, 10);
    scene.add(rim);

    window.addEventListener('resize', onResize);
    setTimeout(onResize, 100);
    return true;
  }

  function createSpheres() {
    sharedGeometry = new THREE.SphereGeometry(1, 28, 28);
    particles = [];

    for (let i = 0; i < SPHERE_COUNT; i++) {
      const tech = TECH_DATA[i];
      const scale = SCALE_OPTIONS[i % SCALE_OPTIONS.length];
      const mat = materialCache[i].clone();
      mat.transparent = true;
      mat.opacity = 0;

      const mesh = new THREE.Mesh(sharedGeometry, mat);
      mesh.scale.setScalar(scale);
      mesh.rotation.set(Math.random() * 0.6, Math.random() * 0.6, 0);
      mesh.userData.tech = tech;

      const scatterPos = randomScatterPos();
      const targetPos = assembledTargetPos(i, SPHERE_COUNT);
      mesh.position.copy(scatterPos);

      scene.add(mesh);
      particles.push({
        tech,
        mesh,
        scale,
        vx: 0, vy: 0, vz: 0,
        avx: 0, avy: 0, avz: 0,
        baseAvx: (Math.random() - 0.5) * 0.012,
        baseAvy: (Math.random() - 0.5) * 0.012,
        baseAvz: (Math.random() - 0.5) * 0.012,
        scatterPos,
        targetPos,
        assemblyDelay: i * 0.025
      });
    }
  }

  function updateAssembly() {
    assemblyProgress += (scrollProgress - assemblyProgress) * 0.05;
    cameraTargetZ = THREE.MathUtils.lerp(36, 28, assemblyProgress);
    camera.position.z += (cameraTargetZ - camera.position.z) * 0.04;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const staggered = Math.max(0, Math.min(1, (assemblyProgress - p.assemblyDelay) / (1 - p.assemblyDelay)));
      const eased = 1 - Math.pow(1 - staggered, 3);
      const lerpPos = new THREE.Vector3().lerpVectors(p.scatterPos, p.targetPos, eased);
      p.mesh.position.lerp(lerpPos, 0.1);
      p.mesh.material.opacity = Math.min(1, eased * 1.4);
      p.mesh.scale.setScalar(Math.max(0.05, p.scale * eased));
    }

    if (assemblyProgress > 0.92 && !hasAssembled) {
      hasAssembled = true;
    }
  }

  function physicsStep(dt) {
    if (dt > 0.05) dt = 0.05;
    const scrollBoost = 1 + Math.abs(scrollVelocity) * 0.004;

    raycaster.setFromCamera(mouse2D, camera);
    const intersects = raycaster.intersectObjects(particles.map((p) => p.mesh));
    hoveredMesh = intersects.length > 0 ? intersects[0].object : null;

    if (canvasContainer) {
      canvasContainer.style.cursor = hoveredMesh ? 'pointer' : 'crosshair';
    }

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const pos = p.mesh.position;
      const inActiveGroup = activeGroup === 'all' || p.tech.group === activeGroup;

      const dist = Math.max(0.1, pos.length());
      const shellForce = (dist - TARGET_RADIUS) * CENTER_PULL * dt * 28;
      p.vx -= (pos.x / dist) * shellForce;
      p.vy -= (pos.y / dist) * shellForce;
      p.vz -= (pos.z / dist) * shellForce;

      const swirlSpeed = 4.2 * dt * scrollBoost;
      p.vx -= (pos.y / dist) * swirlSpeed;
      p.vy += (pos.x / dist) * swirlSpeed;

      const isHovered = p.mesh === hoveredMesh;
      const isSelected = p.tech.id === selectedTechId;

      if (isHovered) {
        p.vz += 18.0 * dt;
        p.vx *= 0.8;
        p.vy *= 0.8;
      } else {
        const dx = pos.x - mouse3D.x;
        const dy = pos.y - mouse3D.y;
        const dz = pos.z - mouse3D.z;
        const mouseDist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (mouseDist > 0.1 && mouseDist < MOUSE_RADIUS + p.scale * 1.5) {
          const pushForce = (MOUSE_PUSH * dt) / (mouseDist * mouseDist);
          p.vx += (dx / mouseDist) * pushForce * 32;
          p.vy += (dy / mouseDist) * pushForce * 32;
          p.vz += (dz / mouseDist) * pushForce * 12;
        }
      }

      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const qpos = q.mesh.position;
        const cx = pos.x - qpos.x;
        const cy = pos.y - qpos.y;
        const cz = pos.z - qpos.z;
        const cDist = Math.sqrt(cx * cx + cy * cy + cz * cz);
        const minDist = p.scale + q.scale + 0.18;
        if (cDist > 0 && cDist < minDist) {
          const overlap = (minDist - cDist) * 0.5 * 0.22;
          const nx = cx / cDist;
          const ny = cy / cDist;
          const nz = cz / cDist;
          pos.x += nx * overlap; pos.y += ny * overlap; pos.z += nz * overlap;
          qpos.x -= nx * overlap; qpos.y -= ny * overlap; qpos.z -= nz * overlap;
        }
      }

      const speedSq = p.vx * p.vx + p.vy * p.vy + p.vz * p.vz;
      if (speedSq > MAX_VELOCITY * MAX_VELOCITY) {
        const speed = Math.sqrt(speedSq);
        p.vx = (p.vx / speed) * MAX_VELOCITY;
        p.vy = (p.vy / speed) * MAX_VELOCITY;
        p.vz = (p.vz / speed) * MAX_VELOCITY;
      }

      p.vx *= DAMPING; p.vy *= DAMPING; p.vz *= DAMPING;
      pos.x += p.vx * dt; pos.y += p.vy * dt; pos.z += p.vz * dt;

      if (isHovered || isSelected) {
        p.mesh.rotation.x *= 0.92;
        p.mesh.rotation.y *= 0.92;
      } else {
        p.mesh.rotation.x += p.baseAvx;
        p.mesh.rotation.y += p.baseAvy;
        p.mesh.rotation.z += p.baseAvz;
      }

      const groupScale = inActiveGroup ? (isHovered ? 1.28 : isSelected ? 1.15 : 1.04) : 0.72;
      const targetScale = p.scale * groupScale;
      p.mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.15);

      const targetOpacity = inActiveGroup ? 1.0 : 0.22;
      p.mesh.material.opacity += (targetOpacity - p.mesh.material.opacity) * 0.12;
      const targetEmissive = isHovered ? 0.42 : isSelected ? 0.26 : 0.1;
      p.mesh.material.emissiveIntensity += (targetEmissive - p.mesh.material.emissiveIntensity) * 0.12;
    }
  }

  let lastTime = 0;
  function animate(time) {
    animationId = requestAnimationFrame(animate);
    const dt = lastTime ? (time - lastTime) / 1000 : 0.016;
    lastTime = time;

    mouse3D.lerp(mouseTarget, 0.1);
    const currentScrollY = window.scrollY || 0;
    scrollVelocity += ((currentScrollY - lastScrollY) - scrollVelocity) * 0.15;
    lastScrollY = currentScrollY;

    if (isActive) {
      if (!hasAssembled) {
        updateAssembly();
      } else {
        physicsStep(dt);
        camera.position.z += (28 - camera.position.z) * 0.03;
      }
    }
    renderer.render(scene, camera);
  }

  function checkActivation() {
    const section = document.getElementById('arsenal');
    if (!section) { isActive = true; return; }
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight;
    isActive = rect.top < vh && rect.bottom > 0;
    if (isActive) {
      const sectionCenter = rect.top + rect.height * 0.5;
      scrollProgress = Math.max(0.45, Math.min(1, 1 - Math.abs(sectionCenter - vh * 0.5) / vh));
    }
  }

  function initScrollTrigger() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
      window.addEventListener('scroll', checkActivation, { passive: true });
      return;
    }
    gsap.registerPlugin(ScrollTrigger);
    const section = document.getElementById('arsenal');
    if (!section) return;
    ScrollTrigger.create({
      trigger: section,
      start: 'top 90%',
      end: 'bottom top',
      onUpdate: (self) => { scrollProgress = Math.max(scrollProgress, self.progress); isActive = true; },
      onToggle: (self) => { isActive = self.isActive; }
    });
  }

  function onMouseMove(e) {
    if (!canvasContainer || !camera || !isActive) return;
    const rect = canvasContainer.getBoundingClientRect();
    const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    mouse2D.set(ndcX, ndcY);

    const viewHeight = camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 2;
    const viewWidth = viewHeight * camera.aspect;
    mouseTarget.set(ndcX * viewWidth * 0.5, ndcY * viewHeight * 0.5, 0);

    if (hoveredMesh && hoveredMesh.userData.tech) {
      updateInspector(hoveredMesh.userData.tech.id);
    }
  }

  function onCanvasClick() {
    if (hoveredMesh && hoveredMesh.userData.tech) {
      updateInspector(hoveredMesh.userData.tech.id);
    }
  }

  function onMouseLeave() {
    mouseTarget.set(100, 100, 100);
    mouse2D.set(-100, -100);
    if (canvasContainer) canvasContainer.style.cursor = 'crosshair';
  }

  function onResize() {
    if (!canvasContainer || !camera || !renderer) return;
    const w = canvasContainer.clientWidth || 800;
    const h = canvasContainer.clientHeight || 540;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  function bindUIControls() {
    document.querySelectorAll('.arsenal-filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyCategoryFilter(btn.dataset.group));
    });
    document.querySelectorAll('.legend-pill[data-tech]').forEach((pill) => {
      pill.addEventListener('click', () => {
        if (activeGroup !== 'all' && pill.dataset.group !== activeGroup) {
          applyCategoryFilter('all');
        }
        updateInspector(pill.dataset.tech);
      });
    });
  }

  function initFallbackGrid() {
    const container = document.getElementById('techstack-canvas');
    if (!container) return;
    container.classList.add('techstack-mobile-fallback');
    container.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'techstack-mobile-grid';
    TECH_DATA.forEach((tech, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'techstack-mobile-tag';
      btn.dataset.tech = tech.id;
      btn.dataset.group = tech.group;
      btn.style.setProperty('--brand', tech.color);
      btn.style.animationDelay = `${Math.min(i, 10) * 0.04}s`;
      const dot = document.createElement('span');
      dot.className = 'tech-dot';
      const name = document.createElement('span');
      name.textContent = tech.name;
      btn.appendChild(dot);
      btn.appendChild(name);
      btn.addEventListener('click', () => updateInspector(tech.id));
      grid.appendChild(btn);
    });
    container.appendChild(grid);
  }

  function init() {
    bindUIControls();
    updateInspector(TECH_DATA[0].id);

    if (window.innerWidth <= 768 || prefersReducedMotion() || typeof THREE === 'undefined') {
      initFallbackGrid();
      return;
    }

    mouse3D = new THREE.Vector3(100, 100, 100);
    mouseTarget = new THREE.Vector3(100, 100, 100);

    createMaterials();
    if (!initScene()) {
      initFallbackGrid();
      return;
    }
    createSpheres();

    canvasContainer.addEventListener('mousemove', onMouseMove, { passive: true });
    canvasContainer.addEventListener('click', onCanvasClick);
    canvasContainer.addEventListener('mouseleave', onMouseLeave, { passive: true });

    initScrollTrigger();
    checkActivation();
    scrollProgress = 1;
    animate(0);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(init, 50));
  } else {
    setTimeout(init, 50);
  }
})();
