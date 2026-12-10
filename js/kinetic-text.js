/* =========================================
   KINETIC TEXT REVEALS
   GSAP + SplitType — Masked Typography
   ========================================= */

(function () {
  'use strict';

  // Wait for GSAP and SplitType to be available
  if (typeof gsap === 'undefined' || typeof SplitType === 'undefined') {
    console.warn('[KineticText] GSAP or SplitType not loaded.');
    return;
  }

  // Register ScrollTrigger if available
  if (typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
  }

  /* --- Custom ease matching the requested cubic-bezier(0.19, 1, 0.22, 1) --- */
  // This is equivalent to "power4.out" in GSAP
  const EASE = 'power4.out';
  const CHAR_STAGGER = 0.012;
  const DURATION = 0.85;

  /* --- Helper: Apply SplitType and create masked reveals --- */
  function createKineticReveal(element, options = {}) {
    const {
      triggerType = 'scroll', // 'immediate' or 'scroll'
      delay = 0,
    } = options;

    // Skip if already processed
    if (element.dataset.kineticReady) return;
    element.dataset.kineticReady = 'true';

    // Store original for accessibility
    const originalText = element.textContent;

    // SplitType splits into lines, words, chars
    const split = new SplitType(element, {
      types: 'lines,words,chars',
      tagName: 'span',
    });

    // Wrap each line in an overflow:hidden mask
    if (split.lines) {
      split.lines.forEach((line) => {
        const mask = document.createElement('div');
        mask.classList.add('kinetic-line-mask');
        mask.style.overflow = 'hidden';
        mask.style.display = 'block';
        // Slight padding to prevent clipping of descenders
        mask.style.paddingBottom = '0.08em';
        mask.style.paddingTop = '0.02em';
        line.parentNode.insertBefore(mask, line);
        mask.appendChild(line);
      });
    }

    // Set initial state — chars hidden below mask
    gsap.set(split.chars, {
      yPercent: 110,
      opacity: 0,
    });

    // Create the animation
    const tl = gsap.timeline({ paused: true });
    tl.to(split.chars, {
      yPercent: 0,
      opacity: 1,
      duration: DURATION,
      ease: EASE,
      stagger: CHAR_STAGGER,
    });

    if (triggerType === 'immediate') {
      // For hero title — play after a delay (loader finish)
      setTimeout(() => tl.play(), delay);
    } else if (triggerType === 'scroll' && typeof ScrollTrigger !== 'undefined') {
      // For section headings — trigger on scroll
      ScrollTrigger.create({
        trigger: element,
        start: 'top 85%',
        once: true,
        onEnter: () => tl.play(),
      });
    }

    // Accessibility
    element.setAttribute('aria-label', originalText);

    return { split, tl };
  }

  /* --- Initialize --- */
  function init() {
    const motionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    if ((motionQuery && motionQuery.matches) || window.innerWidth <= 600) {
      const heroSub = document.querySelector('.hero-subtitle');
      if (heroSub) {
        gsap.set(heroSub, { opacity: 1, y: 0 });
      }
      document.querySelectorAll('.hero-title, .section-title, .section-head h2').forEach((el) => {
        el.style.opacity = '1';
      });
      return;
    }

    function whenEntryReady(callback) {
      if (window.__PORTFOLIO_ENTRY_READY) {
        callback();
        return;
      }
      document.addEventListener('portfolio:entry-ready', callback, { once: true });
    }

    // 1. Hero title — immediate (after loader)
    const heroTitle = document.querySelector('.hero-title');
    const heroTitleReveal = heroTitle
      ? createKineticReveal(heroTitle, { triggerType: 'manual' })
      : null;

    // 2. Hero subtitle — fade in after title
    const heroSub = document.querySelector('.hero-subtitle');
    if (heroSub) {
      gsap.set(heroSub, { opacity: 0, y: 30 });
    }

    // Run hero animations only after loader/transition is finished
    whenEntryReady(() => {
      if (heroTitleReveal && heroTitleReveal.tl) {
        heroTitleReveal.tl.play(0);
      }

      if (heroSub) {
        gsap.to(heroSub, {
          opacity: 1,
          y: 0,
          duration: 0.95,
          ease: EASE,
          delay: 0.35,
        });
      }
    });

    // 3. Section headings — scroll-triggered
    document.querySelectorAll('.section-title').forEach((el) => {
      createKineticReveal(el, { triggerType: 'scroll' });
    });

    // 4. Section head h2 elements (if any)
    document.querySelectorAll('.section-head h2').forEach((el) => {
      createKineticReveal(el, { triggerType: 'scroll' });
    });

    // 5. Safety fallback — force-reveal hero text after 1.5s if still invisible
    setTimeout(function () {
      var heroEl = document.querySelector('.hero-title');
      if (heroEl) {
        var chars = heroEl.querySelectorAll('.char');
        chars.forEach(function (c) {
          if (parseFloat(getComputedStyle(c).opacity) < 0.5) {
            gsap.set(c, { yPercent: 0, opacity: 1 });
          }
        });
      }
    }, 1500);

    // 6. Safety fallback — force-reveal ALL kinetic text after 3s
    setTimeout(function () {
      document.querySelectorAll('.section-title, .hero-title').forEach(function (el) {
        var chars = el.querySelectorAll('.char');
        chars.forEach(function (c) {
          if (parseFloat(getComputedStyle(c).opacity) < 0.5) {
            gsap.set(c, { yPercent: 0, opacity: 1 });
          }
        });
      });
    }, 3000);
  }

  /* --- Run on DOMContentLoaded or immediately if already loaded --- */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    // Small delay to let other scripts initialize
    setTimeout(init, 50);
  }

})();
