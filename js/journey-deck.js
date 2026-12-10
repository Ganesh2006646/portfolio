/* js/journey-deck.js — 6-Chapter Journey Deck + Chapter Scrubber + Reduced Motion */
document.addEventListener('DOMContentLoaded', () => {
  const motionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  const isReduced = motionQuery && motionQuery.matches;

  /* =============================================
     0. CHAPTER SCRUBBER RAIL (Active Intersection)
     ============================================= */
  const railLinks = Array.from(document.querySelectorAll('.journey-rail a'));
  const chapterSections = Array.from(document.querySelectorAll('section[id^="chapter-"]'));

  if (chapterSections.length && railLinks.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            railLinks.forEach((link) => {
              const match = link.getAttribute('href') === `#${id}`;
              if (match) link.setAttribute('aria-current', 'step');
              else link.removeAttribute('aria-current');
            });
          }
        });
      },
      { threshold: 0.35 }
    );
    chapterSections.forEach((sec) => observer.observe(sec));
  }

  /* =============================================
     1. THREE.JS PARTICLE BACKGROUND (Motion-gated)
     ============================================= */
  const canvas = document.getElementById('journey-bg-canvas');
  if (canvas) canvas.setAttribute('aria-hidden', 'true');

  if (canvas && window.THREE && !isReduced && window.innerWidth > 768) {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 1, 1000);
    camera.position.z = 400;
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setSize(innerWidth, innerHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

    const COUNT = 320;
    const pos = new Float32Array(COUNT * 3);
    const col = new Float32Array(COUNT * 3);
    const palette = [[0.42, 0.24, 0.88], [0.94, 0.46, 0.63], [0.13, 0.83, 0.93], [0.20, 0.83, 0.60], [0.83, 0.21, 0.87]];
    for (let i = 0; i < COUNT; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 900;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 900;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 500;
      const c = palette[Math.floor(Math.random() * palette.length)];
      col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 2, vertexColors: true, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
    const pts = new THREE.Points(geo, mat);
    scene.add(pts);

    let mx = 0, my = 0;
    let rafId = null;
    document.addEventListener('mousemove', (e) => {
      mx = (e.clientX / innerWidth - 0.5) * 2;
      my = (e.clientY / innerHeight - 0.5) * 2;
    });

    const clock = new THREE.Clock();
    function loop() {
      rafId = requestAnimationFrame(loop);
      const t = clock.getElapsedTime();
      const p = geo.attributes.position.array;
      for (let i = 0; i < COUNT; i++) {
        p[i * 3 + 1] += Math.sin(t * 0.3 + i * 0.01) * 0.08;
        p[i * 3] += Math.cos(t * 0.2 + i * 0.02) * 0.04;
      }
      geo.attributes.position.needsUpdate = true;
      pts.rotation.y += (mx * 0.08 - pts.rotation.y) * 0.015;
      pts.rotation.x += (-my * 0.06 - pts.rotation.x) * 0.015;
      pts.rotation.y += 0.0002;
      renderer.render(scene, camera);
    }
    loop();

    if (motionQuery && typeof motionQuery.addEventListener === 'function') {
      motionQuery.addEventListener('change', (ev) => {
        if (ev.matches && rafId) cancelAnimationFrame(rafId);
      });
    }

    window.addEventListener('resize', () => {
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(innerWidth, innerHeight);
    });
  }

  /* =============================================
     2. GSAP SCROLL CHOREOGRAPHY (w/ matchMedia)
     ============================================= */
  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
  gsap.registerPlugin(ScrollTrigger);
  if (typeof MotionPathPlugin !== 'undefined') gsap.registerPlugin(MotionPathPlugin);

  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const heroTitle = document.querySelector('.deck-hero-title');
    const heroSub = document.querySelector('.deck-hero-sub');
    const heroIndicator = document.querySelector('.scroll-indicator');
    const flairs = gsap.utils.toArray('.hero-flair');

    if (heroTitle) {
      gsap.fromTo(heroTitle, { yPercent: 0, scale: 1, opacity: 1 },
        { yPercent: -35, scale: 0.88, opacity: 0, ease: 'none',
          scrollTrigger: { trigger: '.deck-hero', start: 'top top', end: 'bottom top', scrub: 0.3 } });
    }
    if (heroSub) {
      gsap.fromTo(heroSub, { yPercent: 0, opacity: 1 },
        { yPercent: -55, opacity: 0, ease: 'none',
          scrollTrigger: { trigger: '.deck-hero', start: 'top top', end: '60% top', scrub: 0.3 } });
    }
    if (heroIndicator) {
      gsap.fromTo(heroIndicator, { opacity: 0.6 },
        { opacity: 0, ease: 'none',
          scrollTrigger: { trigger: '.deck-hero', start: '10% top', end: '30% top', scrub: 0.3 } });
    }
    flairs.forEach((f, i) => {
      const angle = (i / flairs.length) * Math.PI * 2;
      gsap.fromTo(f, { x: 0, y: 0, scale: 1, opacity: 0.6 },
        { x: Math.cos(angle) * 200, y: Math.sin(angle) * 150 - 100, scale: 0.3, opacity: 0, ease: 'none',
          scrollTrigger: { trigger: '.deck-hero', start: 'top top', end: 'bottom top', scrub: 0.3 } });
    });

    const drawPath = document.querySelector('#journeyDrawPath');
    const traveler = document.querySelector('.sec-path__traveler');
    const milestones = gsap.utils.toArray('.sec-path__milestone');

    if (drawPath) {
      const pathLen = drawPath.getTotalLength();
      gsap.set(drawPath, { strokeDasharray: pathLen, strokeDashoffset: pathLen });
      gsap.fromTo(drawPath, { strokeDashoffset: pathLen },
        { strokeDashoffset: 0, ease: 'none',
          scrollTrigger: { trigger: '.sec-path', start: 'top 70%', end: 'bottom 20%', scrub: 0.4 } });
    }

    if (traveler && drawPath && typeof MotionPathPlugin !== 'undefined') {
      gsap.fromTo(traveler, { opacity: 1 },
        { motionPath: { path: drawPath, align: drawPath, alignOrigin: [0.5, 0.5], autoRotate: false },
          ease: 'none',
          scrollTrigger: { trigger: '.sec-path', start: 'top 70%', end: 'bottom 20%', scrub: 0.4 } });
    }

    milestones.forEach((m, i) => {
      const progress = i / Math.max(1, milestones.length - 1);
      const startPct = 70 - progress * 50;
      gsap.fromTo(m, { opacity: 0.18, scale: 0.78 },
        { opacity: 1, scale: 1, ease: 'none',
          scrollTrigger: { trigger: '.sec-path', start: `top ${startPct}%`, end: `top ${startPct - 15}%`, scrub: 0.4 } });
    });

    const revealBlocks = [
      '.sec-path__text', '.sec-windmill__text', '.sec-flow__text',
      '.sec-lever__text', '.sec-arenas__text', '.sec-parallax__content'
    ];
    revealBlocks.forEach((sel) => {
      const el = document.querySelector(sel);
      if (!el) return;
      gsap.fromTo(el.children, { y: 28, opacity: 0 },
        { y: 0, opacity: 1, stagger: 0.07, duration: 0.55, ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 78%', once: true } });
    });

    const orbitDots = gsap.utils.toArray('.sec-lever__orbit-dot');
    orbitDots.forEach((dot, i) => {
      gsap.fromTo(dot, { rotation: i * 120, opacity: 0.3 },
        { rotation: i * 120 + 360, opacity: 1, ease: 'none',
          scrollTrigger: { trigger: '.sec-lever', start: 'top 80%', end: 'bottom 20%', scrub: 0.5 } });
    });

    const pFlairs = gsap.utils.toArray('.sec-parallax__flair');
    const speeds = [80, -60, 100, -45, 70, -35, 55, -80];
    pFlairs.forEach((f, i) => {
      const speed = speeds[i] || 50;
      gsap.fromTo(f, { yPercent: speed },
        { yPercent: -speed, ease: 'none',
          scrollTrigger: { trigger: '.sec-parallax', start: 'top bottom', end: 'bottom top', scrub: 0.3 } });
    });
  });

  mm.add('(prefers-reduced-motion: reduce)', () => {
    document.querySelectorAll('.sec-path__milestone').forEach((m) => {
      m.style.opacity = '1';
      m.style.transform = 'none';
    });
    const drawPath = document.querySelector('#journeyDrawPath');
    if (drawPath) {
      drawPath.style.strokeDasharray = 'none';
      drawPath.style.strokeDashoffset = '0';
    }
  });
});
