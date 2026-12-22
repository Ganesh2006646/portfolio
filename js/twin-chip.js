/* =========================================
   PERSISTENT AI-TWIN CHIP — wiring
   Clicking #twinChip opens the RAG chat panel
   via window.GaneshTwinChat / openPortfolioTwin.
   The chip hides while the panel is open,
   synced to the orb trigger's `hidden` class.
   ========================================= */
(function () {
  'use strict';

  function initTwinChip() {
    const chip = document.getElementById('twinChip');
    if (!chip) return;

    function openTwinChat() {
      if (window.GaneshTwinChat && typeof window.GaneshTwinChat.open === 'function') {
        window.GaneshTwinChat.open();
      } else if (typeof window.openPortfolioTwin === 'function') {
        window.openPortfolioTwin();
      } else {
        const trigger = document.querySelector('.rag-chat-trigger');
        if (trigger) trigger.click();
      }
    }

    chip.addEventListener('click', openTwinChat);

    // Hide while the panel is open: the widget adds `hidden` to the orb
    // trigger on open and removes it on close — mirror that on the chip.
    const trigger = document.querySelector('.rag-chat-trigger');
    if (trigger && 'MutationObserver' in window) {
      const sync = function () {
        chip.classList.toggle('is-hidden', trigger.classList.contains('hidden'));
        chip.setAttribute('aria-expanded', trigger.classList.contains('hidden') ? 'true' : 'false');
      };
      new MutationObserver(sync).observe(trigger, { attributes: true, attributeFilter: ['class'] });
      sync();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTwinChip);
  } else {
    initTwinChip();
  }
})();
