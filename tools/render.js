// Regenerates the CV PDF and the link-preview image from the built site.
// Usage:  bundle exec jekyll serve   (in another terminal)
//         node tools/render.js [http://localhost:4000]
// Needs Playwright:  npm i -D playwright && npx playwright install chromium
const { chromium } = require("playwright");
const path = require("path");

const base = (process.argv[2] || "http://localhost:4000").replace(/\/$/, "");
const root = path.resolve(__dirname, "..");

(async () => {
  const browser = await chromium.launch();

  const cv = await browser.newPage();
  await cv.goto(`${base}/cv/`, { waitUntil: "networkidle" });
  await cv.emulateMedia({ media: "print" });
  await cv.pdf({ path: path.join(root, "assets/docs/Gal_Pearl_CV.pdf"), format: "A4", printBackground: true, preferCSSPageSize: true });
  console.log("wrote assets/docs/Gal_Pearl_CV.pdf");

  const og = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await og.goto(`${base}/og-card/`, { waitUntil: "networkidle" });
  await og.screenshot({ path: path.join(root, "assets/og.png") });
  console.log("wrote assets/og.png");

  await browser.close();
})();
