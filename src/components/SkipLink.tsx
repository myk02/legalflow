/**
 * Skip link component for keyboard navigation.
 * Scrolls to whichever <main> is actually visible (desktop/mobile shells both
 * render one), since duplicate ids across the two layouts can't be used.
 */
import { useCallback } from "react";

export function SkipLink() {
  const handleClick = useCallback((event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const mains = Array.from(document.querySelectorAll<HTMLElement>("main"));
    const target =
      mains.find((m) => m.offsetParent !== null || m.getClientRects().length > 0) ??
      mains[0];
    if (!target) return;
    target.scrollIntoView({ behavior: "auto", block: "start" });
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  }, []);

  return (
    <a
      href="#main-content"
      onClick={handleClick}
      className="skip-link fixed top-0 left-0 z-[100] -translate-y-full bg-primary text-primary-foreground px-4 py-2 focus:translate-y-0 transition-transform"
      style={{
        // Ensure it's above everything when focused
        clipPath: 'inset(0)',
      }}
    >
      Skip to main content
    </a>
  );
}
