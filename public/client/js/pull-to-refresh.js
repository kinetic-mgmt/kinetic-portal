// Lightweight pull-to-refresh.
// Attach to a scrollable container; when the user drags down past a threshold
// from the top of scroll, fire onRefresh. Intentionally minimal — no overlay
// animation, just a small indicator at the top edge.

window.KineticPullToRefresh = (function () {
  const THRESHOLD = 64;       // px to trigger
  const MAX = 120;            // visual cap
  const RESIST = 0.45;        // resistance factor

  function attach(container, onRefresh) {
    if (!container) return;
    let startY = 0;
    let pulling = false;
    let dy = 0;

    const indicator = document.createElement('div');
    indicator.className = 'ptr-indicator';
    indicator.textContent = 'Pull to refresh';
    Object.assign(indicator.style, {
      position: 'absolute',
      top: '0',
      left: '0',
      right: '0',
      textAlign: 'center',
      fontSize: '12px',
      color: 'var(--mu, #888)',
      padding: '6px 0',
      pointerEvents: 'none',
      transform: 'translateY(-100%)',
      transition: 'transform 160ms ease, opacity 160ms ease',
      opacity: '0',
      zIndex: '10',
    });
    if (getComputedStyle(container).position === 'static') {
      container.style.position = 'relative';
    }
    container.prepend(indicator);

    container.addEventListener('touchstart', (e) => {
      if (container.scrollTop > 0) return;
      pulling = true;
      startY = e.touches[0].clientY;
      dy = 0;
    }, { passive: true });

    container.addEventListener('touchmove', (e) => {
      if (!pulling) return;
      dy = (e.touches[0].clientY - startY) * RESIST;
      if (dy <= 0) {
        indicator.style.transform = 'translateY(-100%)';
        indicator.style.opacity = '0';
        return;
      }
      const shown = Math.min(dy, MAX);
      indicator.style.transform = `translateY(${shown - indicator.offsetHeight}px)`;
      indicator.style.opacity = String(Math.min(1, shown / THRESHOLD));
      indicator.textContent = shown >= THRESHOLD ? 'Release to refresh' : 'Pull to refresh';
    }, { passive: true });

    container.addEventListener('touchend', async () => {
      if (!pulling) return;
      pulling = false;
      const wasReady = dy >= THRESHOLD;
      indicator.style.transform = 'translateY(-100%)';
      indicator.style.opacity = '0';
      if (wasReady) {
        indicator.style.transform = 'translateY(0)';
        indicator.style.opacity = '1';
        indicator.textContent = 'Refreshing…';
        try {
          await onRefresh();
        } catch (e) {
          console.warn('[ptr] refresh failed:', e);
        }
        indicator.style.transform = 'translateY(-100%)';
        indicator.style.opacity = '0';
      }
    });
  }

  return { attach };
})();
