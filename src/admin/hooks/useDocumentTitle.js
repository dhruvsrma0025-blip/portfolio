import { useEffect } from "react";

export function useDocumentTitle(title) {
  useEffect(() => {
    const previous = document.title;
    document.title = title ? `${title} · Portfolio Admin` : "Portfolio Admin";
    return () => {
      document.title = previous;
    };
  }, [title]);
}
