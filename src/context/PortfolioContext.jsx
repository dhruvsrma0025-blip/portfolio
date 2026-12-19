import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import fallbackPortfolio from "../data/portfolio";
import { api } from "../lib/api";
import { subscribePortfolioUpdates } from "../lib/sync";
import {
  PERSON_JSON_LD_ID,
  buildSeoModel,
  originBase,
  serializeJsonLd,
} from "../lib/seo";

const PortfolioContext = createContext(null);

function setMeta(selector, attribute, value) {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = document.createElement("meta");
    const nameMatch = selector.match(/\[name="([^"]+)"\]/);
    const propertyMatch = selector.match(/\[property="([^"]+)"\]/);
    if (nameMatch) element.setAttribute("name", nameMatch[1]);
    if (propertyMatch) element.setAttribute("property", propertyMatch[1]);
    document.head.appendChild(element);
  }
  element.setAttribute(attribute, value || "");
}

function setCanonical(canonicalUrl) {
  let canonical = document.head.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement("link");
    canonical.setAttribute("rel", "canonical");
    document.head.appendChild(canonical);
  }
  canonical.setAttribute("href", canonicalUrl);
}

function applyPersonJsonLd(person) {
  let script = document.getElementById(PERSON_JSON_LD_ID);

  if (!person) {
    script?.remove();
    return;
  }

  if (!script) {
    script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = PERSON_JSON_LD_ID;
    document.head.appendChild(script);
  }

  // Escape "<" so string values can never break out of the script element.
  script.textContent = serializeJsonLd(person);
}

function applySeo(data) {
  const profile = data?.profile || fallbackPortfolio.profile;
  const model = buildSeoModel(data, originBase(), {
    path: window.location?.pathname || "/",
  });

  document.title = model.title;
  setMeta('meta[name="description"]', "content", model.description);
  setMeta('meta[name="author"]', "content", profile.name || "");
  setMeta('meta[name="robots"]', "content", "index, follow");
  let sitemapLink = document.head.querySelector('link[rel="sitemap"]');
  if (!sitemapLink) {
    sitemapLink = document.createElement("link");
    sitemapLink.setAttribute("rel", "sitemap");
    sitemapLink.setAttribute("type", "application/xml");
    sitemapLink.setAttribute("title", "Sitemap");
    document.head.appendChild(sitemapLink);
  }
  sitemapLink.setAttribute("href", `${model.siteUrl}/sitemap.xml`);

  // Open Graph
  setMeta('meta[property="og:type"]', "content", "website");
  setMeta('meta[property="og:site_name"]', "content", model.siteName);
  setMeta('meta[property="og:title"]', "content", model.title);
  setMeta('meta[property="og:description"]', "content", model.description);
  setMeta('meta[property="og:locale"]', "content", model.ogLocale);
  setMeta('meta[property="og:image"]', "content", model.ogImage);
  setMeta('meta[property="og:image:secure_url"]', "content", model.ogImage);
  setMeta('meta[property="og:image:alt"]', "content", model.ogImageAlt);
  setMeta('meta[property="og:url"]', "content", model.canonicalUrl);

  // Twitter
  setMeta('meta[name="twitter:card"]', "content", "summary_large_image");
  setMeta('meta[name="twitter:title"]', "content", model.title);
  setMeta('meta[name="twitter:description"]', "content", model.description);
  setMeta('meta[name="twitter:image"]', "content", model.ogImage);
  setMeta('meta[name="twitter:image:alt"]', "content", model.ogImageAlt);

  setCanonical(model.canonicalUrl);
  applyPersonJsonLd(model.person);

  document.documentElement.dataset.theme = model.theme;
}

export function PortfolioProvider({ children }) {
  const [data, setData] = useState(fallbackPortfolio);
  const [status, setStatus] = useState("loading");

  const refresh = useCallback(async () => {
    try {
      const next = await api.get("/portfolio");
      if (next?.profile && next?.settings) {
        setData(next);
        setStatus("live");
      }
    } catch {
      setStatus((current) => (current === "live" ? current : "fallback"));
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get("/portfolio")
      .then((next) => {
        if (!active) return;
        if (next?.profile && next?.settings) {
          setData(next);
          setStatus("live");
        }
      })
      .catch(() => {
        if (active) setStatus("fallback");
      });

    const unsubscribe = subscribePortfolioUpdates(() => {
      if (active) refresh();
    });

    // Keep public content fresh automatically: new/updated blogs (and scheduled
    // blogs that become due) appear without a manual reload, even across
    // sessions. Light polling on top of the instant cross-tab notifications.
    const autoRefreshMs = Number(import.meta.env?.VITE_PORTFOLIO_REFRESH_MS) || 30000;
    const intervalId = setInterval(() => {
      if (active) refresh();
    }, autoRefreshMs);

    return () => {
      active = false;
      clearInterval(intervalId);
      unsubscribe();
    };
  }, [refresh]);

  useEffect(() => {
    applySeo(data);
  }, [data]);

  useEffect(() => {
    // Remove injected SEO tags when leaving the public page (e.g. admin).
    return () => {
      document.getElementById(PERSON_JSON_LD_ID)?.remove();
      document.head.querySelector('link[rel="canonical"]')?.remove();
    };
  }, []);

  const value = useMemo(
    () => ({ ...data, status, refresh }),
    [data, status, refresh],
  );

  return (
    <PortfolioContext.Provider value={value}>
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const context = useContext(PortfolioContext);
  if (!context) {
    throw new Error("usePortfolio must be used inside PortfolioProvider");
  }
  return context;
}
