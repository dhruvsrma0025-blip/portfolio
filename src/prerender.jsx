/**
 * Build-time prerender entry (runs in Node, never in the browser).
 *
 * Renders the public portfolio to static HTML and emits a complete SEO
 * `<head>`, so non-JS crawlers and social bots get full content, canonical,
 * Open Graph, Twitter and JSON-LD without executing React.
 */
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router";
import { PortfolioProvider } from "./context/PortfolioContext";
import PortfolioPage from "./pages/PortfolioPage";
import fallbackPortfolio from "./data/portfolio";
import { renderSeoHeadHtml } from "./lib/seo";

/** Static `<main>` markup; the client re-renders over it after hydration-free boot. */
export function renderPrerenderedBody() {
  return renderToString(
    <StaticRouter location="/">
      <PortfolioProvider>
        <PortfolioPage />
      </PortfolioProvider>
    </StaticRouter>,
  );
}

/** Complete SEO `<head>` fragment for the prerendered page. */
export function renderPrerenderedHead(origin = "") {
  return renderSeoHeadHtml(fallbackPortfolio, origin);
}
