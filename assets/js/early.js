// Runs in <head> before the page renders.
// 1. JS is available: enable scroll-reveal styles.
document.documentElement.classList.remove("no-js");
// 2. Don't render inside another site's frame (GitHub Pages can't send
//    X-Frame-Options or frame-ancestors, so this is the fallback).
if (window.top !== window.self) {
  try { window.top.location = window.self.location.href; } catch (_) { document.documentElement.style.display = "none"; }
}
// 3. Apply saved accessibility preferences before first paint (no flash).
try {
  const a = JSON.parse(localStorage.getItem("a11y") || "{}");
  const c = document.documentElement.classList;
  if (a.text === "115" || a.text === "130") c.add("a11y-text-" + a.text);
  ["contrast", "motion", "font", "links"].forEach((k) => { if (a[k]) c.add("a11y-" + k); });
} catch (_) { /* storage blocked: defaults */ }
