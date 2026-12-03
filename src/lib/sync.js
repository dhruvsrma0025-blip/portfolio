const CHANNEL_NAME = "dhruv-portfolio-content";

let channel = null;
if (typeof BroadcastChannel !== "undefined") {
  try {
    channel = new BroadcastChannel(CHANNEL_NAME);
  } catch {
    channel = null;
  }
}

/** Tell other open tabs that portfolio content changed. */
export function notifyPortfolioUpdated() {
  if (channel) {
    channel.postMessage({ type: "portfolio-updated", at: Date.now() });
  }
  window.dispatchEvent(new Event("portfolio:refresh"));
}

/** Refresh the public portfolio when admin changes are saved. */
export function subscribePortfolioUpdates(callback) {
  const onMessage = (event) => {
    if (event?.data?.type === "portfolio-updated") callback();
  };
  const onFocus = () => callback();
  const onRefresh = () => callback();

  if (channel) channel.addEventListener("message", onMessage);
  window.addEventListener("focus", onFocus);
  window.addEventListener("portfolio:refresh", onRefresh);

  return () => {
    if (channel) channel.removeEventListener("message", onMessage);
    window.removeEventListener("focus", onFocus);
    window.removeEventListener("portfolio:refresh", onRefresh);
  };
}
