import { useEffect } from "react";

/**
 * Mark the current admin page as noindex, nofollow while mounted.
 * Admin pages are private; they must never appear in search results.
 */
export function useNoIndex() {
  useEffect(() => {
    const existing = document.head.querySelector('meta[name="robots"]');
    const created = !existing;
    const previousContent = existing?.getAttribute("content") ?? null;

    const meta = existing || document.createElement("meta");
    if (created) {
      meta.setAttribute("name", "robots");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", "noindex, nofollow");

    return () => {
      if (created) {
        meta.remove();
      } else if (previousContent !== null) {
        meta.setAttribute("content", previousContent);
      } else {
        meta.removeAttribute("content");
      }
    };
  }, []);
}
