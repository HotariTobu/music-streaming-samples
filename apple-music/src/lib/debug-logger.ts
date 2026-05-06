window.addEventListener("error", (event) => {
  console.error("[uncaught error]", {
    message: event.message,
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
    stack: event.error?.stack,
  });
});

window.addEventListener("unhandledrejection", (event) => {
  const reason = event.reason;
  console.error("[unhandled rejection]", {
    message: reason?.message ?? String(reason),
    stack: reason?.stack,
  });
});

const originalFetch = window.fetch.bind(window);
window.fetch = async (input, init) => {
  const url =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url;
  const method =
    init?.method ?? (input instanceof Request ? input.method : "GET");
  const start = performance.now();
  console.log(`[fetch →] ${method} ${url}`);
  try {
    const res = await originalFetch(input, init);
    const dur = (performance.now() - start).toFixed(0);
    console.log(`[fetch ←] ${method} ${url} ${res.status} ${dur}ms`);
    if (!res.ok) {
      try {
        const text = await res.clone().text();
        console.error(`[fetch error body] ${method} ${url}`, text);
      } catch {}
    }
    return res;
  } catch (err) {
    const dur = (performance.now() - start).toFixed(0);
    console.error(`[fetch fail] ${method} ${url} ${dur}ms`, err);
    throw err;
  }
};

console.log("[debug] env", {
  userAgent: navigator.userAgent,
  language: navigator.language,
  platform: navigator.platform,
  online: navigator.onLine,
  cookieEnabled: navigator.cookieEnabled,
  viewport: `${window.innerWidth}x${window.innerHeight}@${window.devicePixelRatio}x`,
  href: location.href,
});
