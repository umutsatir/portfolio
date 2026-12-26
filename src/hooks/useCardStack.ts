import { useEffect, type RefObject } from "react";

/** Phone layout breakpoint; keep in step with the `.pcards` rules in styles.css. */
const PHONE = "(max-width:720px)";
const REDUCED = "(prefers-reduced-motion:reduce)";

/** Height of the phone viewport with the browser's toolbars showing, so the answer doesn't change while scrolling. */
function smallViewportHeight() {
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;top:0;width:0;height:100vh;height:100svh;visibility:hidden";
  document.body.appendChild(probe);
  const h = probe.offsetHeight;
  probe.remove();
  return h;
}

/**
 * Project cards on phones: turns on the sticky stack (`.pcards.stack` in styles.css) when every card fits the screen
 * whole, buttons included, at its pinned position. Otherwise, or with reduced motion, they stay a plain list.
 * The browser does all the sticking; this only measures.
 */
export function useCardStack(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const list = ref.current;
    if (!list) return;
    const phone = matchMedia(PHONE);
    const reduced = matchMedia(REDUCED);
    const cards = () => [...list.children] as HTMLElement[];

    const measure = () => {
      list.classList.remove("stack");
      list.style.removeProperty("--card-h");
      if (!phone.matches || reduced.matches) return;
      const h = Math.ceil(Math.max(...cards().map((c) => c.offsetHeight)));
      list.classList.add("stack");
      const last = cards().at(-1)!;
      const lowest = parseFloat(getComputedStyle(last).top) + h + 9; // 9px: the card's hard shadow
      if (lowest > smallViewportHeight()) list.classList.remove("stack");
      else list.style.setProperty("--card-h", h + "px"); // equal heights, so each card fully covers the one below
    };

    // Tabbing into a card that others have covered: bring it back on top (the browser thinks it is already visible).
    const onFocus = (e: FocusEvent) => {
      const t = e.target as HTMLElement;
      if (!list.classList.contains("stack") || !t.matches(":focus-visible")) return;
      let y = list.getBoundingClientRect().top + scrollY;
      for (const c of cards()) {
        const s = getComputedStyle(c);
        if (c.contains(t)) return scrollTo({ top: y - parseFloat(s.top), behavior: "instant" });
        y += c.offsetHeight + parseFloat(s.marginBottom);
      }
    };

    measure();
    document.fonts.ready.then(measure);
    // Phones fire resize while the toolbars slide; only a real size change matters.
    let size = `${innerWidth}x${smallViewportHeight()}`;
    const onResize = () => {
      const now = `${innerWidth}x${smallViewportHeight()}`;
      if (now === size) return;
      size = now;
      measure();
    };
    addEventListener("resize", onResize);
    reduced.addEventListener("change", measure);
    list.addEventListener("focusin", onFocus);
    return () => {
      removeEventListener("resize", onResize);
      reduced.removeEventListener("change", measure);
      list.removeEventListener("focusin", onFocus);
    };
  }, [ref]);
}
