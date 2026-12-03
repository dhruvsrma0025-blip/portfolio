/**
 * Prerender the public portfolio into an already-built static directory.
 *
 * Runs after `vite build` (or on the WASM preview output): renders the React
 * app to static HTML with `react-dom/server`, emits a complete SEO `<head>`
 * (title + description + canonical + Open Graph + Twitter + JSON-LD Person),
 * strips duplicate static SEO tags, and injects the prerendered markup into
 * `<div id="root">`. The client app still re-renders on top after load.
 *
 * Usage: node tools/prerender.mjs [outDir]   (default: dist)
 */
import esbuild from "esbuild-wasm";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.resolve(root, process.argv[2] || "dist");
const indexPath = path.join(outDir, "index.html");

function readEnv() {
  const env = {};
  const file = path.join(root, ".env");
  if (!fs.existsSync(file)) return env;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index === -1) continue;
    env[trimmed.slice(0, index)] = trimmed.slice(index + 1);
  }
  return env;
}

function stripManagedSeoTags(html) {
  return html
    .replace(/<title>[\s\S]*?<\/title>\s*/i, "")
    .replace(/<meta\s+name="description"[\s\S]*?\/>\s*/i, "")
    .replace(/<link\s+rel="canonical"[\s\S]*?\/>\s*/gi, "")
    .replace(/<link\s+rel="sitemap"[\s\S]*?\/>\s*/gi, "")
    .replace(/<meta\s+name="robots"[\s\S]*?\/>\s*/i, "")
    .replace(/<meta\s+property="og:[^"]*"[\s\S]*?\/>\s*/gi, "")
    .replace(/<meta\s+name="twitter:[^"]*"[\s\S]*?\/>\s*/gi, "");
}

if (!fs.existsSync(indexPath)) {
  console.error(`prerender: ${indexPath} not found; run the build first.`);
  process.exit(1);
}

const env = readEnv();
const clientEnv = Object.fromEntries(
  Object.entries(env).filter(([key]) => key.startsWith("VITE_")),
);
Object.assign(clientEnv, {
  BASE_URL: "/",
  MODE: "production",
  DEV: false,
  PROD: true,
});
const define = {
  "import.meta.env": JSON.stringify(clientEnv),
  "process.env.NODE_ENV": '"production"',
};

await esbuild.initialize({});

// Write the SSR bundle at the project root so `packages: "external"`
// resolves react/react-dom from the project's node_modules.
const prerenderOut = path.join(root, ".prerender.mjs");
await esbuild.build({
  entryPoints: [path.join(root, "src", "prerender.jsx")],
  bundle: true,
  format: "esm",
  platform: "node",
  outfile: prerenderOut,
  jsx: "automatic",
  loader: { ".js": "jsx", ".jsx": "jsx" },
  define,
  packages: "external",
  logLevel: "silent",
});

let headExtra = "";
let bodyHtml = "";
try {
  const prerender = await import(`${pathToFileURL(prerenderOut).href}?t=${Date.now()}`);
  headExtra = prerender.renderPrerenderedHead("");
  bodyHtml = prerender.renderPrerenderedBody();
} finally {
  fs.rmSync(prerenderOut, { force: true });
}

const source = fs.readFileSync(indexPath, "utf8");
const html = stripManagedSeoTags(source)
  .replace("</head>", `  ${headExtra}\n</head>`)
  .replace('<div id="root"></div>', `<div id="root">${bodyHtml}</div>`);

fs.writeFileSync(indexPath, html);
console.log(`Prerendered -> ${indexPath}`);

// esbuild-wasm keeps a worker thread alive; exit explicitly so `&&` chains proceed.
try {
  await esbuild.stop();
} catch {
  // ignore
}
process.exit(0);
