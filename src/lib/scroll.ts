/**
 * Eased scroll to a point on the page. The browser's own smooth scroll is short and not adjustable, so
 * section jumps are driven from here: longer trips take longer, and touching the page stops the glide.
 */
let frame = 0;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function scrollToY(target: number) {
  cancelAnimationFrame(frame);
  const max = document.documentElement.scrollHeight - innerHeight;
  const to = Math.max(0, Math.min(target, max));
  const from = scrollY;
  const dist = to - from;
  if (Math.abs(dist) < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    scrollTo({ top: to, behavior: "instant" });
    return;
  }
  const dur = Math.min(1500, Math.max(750, 550 + Math.abs(dist) * 0.3));
  const t0 = performance.now();
  const stop = () => {
    cancelAnimationFrame(frame);
    removeEventListener("wheel", stop);
    removeEventListener("touchstart", stop);
    removeEventListener("keydown", stop);
  };
  addEventListener("wheel", stop, { passive: true });
  addEventListener("touchstart", stop, { passive: true });
  addEventListener("keydown", stop);
  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / dur);
    // "instant" so the stylesheet's `scroll-behavior: smooth` doesn't smooth every single frame again
    scrollTo({ top: from + dist * ease(p), behavior: "instant" });
    if (p < 1) frame = requestAnimationFrame(step);
    else stop();
  };
  frame = requestAnimationFrame(step);
}

/** Scroll so the element's top edge sits at the top of the viewport (honouring its scroll-margin-top). */
export function scrollToEl(el: Element) {
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  scrollToY(el.getBoundingClientRect().top + scrollY - margin);
}
