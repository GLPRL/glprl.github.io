(() => {
  "use strict";
  const cfg = (() => {
    try { return JSON.parse(document.getElementById("site-data").textContent); } catch (_) { return {}; }
  })();
  window.SITE = cfg;
  const $ = (s) => document.querySelector(s);
  const motionOff = () => document.documentElement.classList.contains("a11y-motion");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches || motionOff();
  const API = "https://api.github.com";
  const CACHE_KEY = `gh-cache-${cfg.user}`;
  const CACHE_MS = 60 * 60 * 1000; // 1h, keeps us under the 60 req/h anonymous limit

  const LANG_COLORS = {
    JavaScript: "#f1e05a", TypeScript: "#3178c6", Python: "#3572A5", Java: "#b07219",
    C: "#555555", "C++": "#f34b7d", "C#": "#178600", Go: "#00ADD8", Rust: "#dea584",
    HTML: "#e34c26", CSS: "#563d7c", Shell: "#89e051", Ruby: "#701516", PHP: "#4F5D95",
    Kotlin: "#A97BFF", Swift: "#F05138", Dart: "#00B4AB", "Jupyter Notebook": "#DA5B0B",
    Vue: "#41b883", Assembly: "#6E4C13", Lua: "#000080", SCSS: "#c6538c", Dockerfile: "#384d54",
  };
  const langColor = (l) => LANG_COLORS[l] || "#ff2a3d";

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Only http(s) links reach an href (CWE-79: blocks javascript:/data: URLs
  // from API data or a tampered cache). The CSP also blocks javascript: URLs.
  const safeUrl = (u) => {
    try {
      const x = new URL(String(u), location.href);
      return x.protocol === "https:" || x.protocol === "http:" ? x.href : "#";
    } catch (_) { return "#"; }
  };
  const num = (n) => (Number.isFinite(Number(n)) ? Number(n) : 0);

  const ago = (d) => {
    const s = (Date.now() - new Date(d)) / 1000;
    const units = [["y", 31536000], ["mo", 2592000], ["d", 86400], ["h", 3600], ["m", 60]];
    for (const [u, n] of units) if (s >= n) return `${Math.floor(s / n)}${u} ago`;
    return "just now";
  };

  /* ── typing effect ─────────────────────────────────── */
  const typed = $("#typed");
  if (typed) {
    const text = typed.dataset.text || "";
    if (reduceMotion) typed.textContent = text;
    else [...text].forEach((ch, i) => setTimeout(() => (typed.textContent += ch), 400 + i * 110));
  }

  /* ── nav hide on scroll down ───────────────────────── */
  const nav = $(".nav");
  let lastY = scrollY;
  addEventListener("scroll", () => {
    const y = scrollY;
    nav.classList.toggle("hide", y > lastY && y > 200);
    lastY = y;
  }, { passive: true });

  /* ── reveal on scroll ──────────────────────────────── */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  /* ── mouse effects: shared pointer state ─────────────── */
  // Only for a real mouse, and never with reduced motion or high contrast.
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const osReduce = matchMedia("(prefers-reduced-motion: reduce)");
  const fxOff = () => !finePointer.matches || osReduce.matches || motionOff() ||
    document.documentElement.classList.contains("a11y-contrast");
  const mouse = { x: -9999, y: -9999, moved: 0 };
  let spotQueued = false;
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || fxOff()) return;
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.moved = performance.now();
    if (!spotQueued) {
      spotQueued = true;
      requestAnimationFrame(() => {
        spotQueued = false;
        const r = document.documentElement.style; // CSSOM, allowed by the CSP
        r.setProperty("--mx", `${mouse.x}px`);
        r.setProperty("--my", `${mouse.y}px`);
        document.documentElement.classList.add("fx-on");
      });
    }
    // card glow: track the cursor inside the hovered card
    const card = e.target.closest && e.target.closest(".fx");
    if (card) {
      const b = card.getBoundingClientRect();
      card.style.setProperty("--x", `${e.clientX - b.left}px`);
      card.style.setProperty("--y", `${e.clientY - b.top}px`);
    }
  }, { passive: true });
  document.documentElement.addEventListener("mouseleave", () => {
    mouse.x = mouse.y = -9999;
    document.documentElement.classList.remove("fx-on");
  });

  /* ── matrix-ish background ─────────────────────────── */
  const canvas = $("#bg");
  if (canvas && !reduceMotion) {
    const ctx = canvas.getContext("2d");
    const glyphs = "01アイウエオカキクケコサシスセソ<>/{}[]$#_=+*".split("");
    const size = 16;
    let cols, drops, w, h;
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = innerWidth; h = innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + "px"; canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / size);
      drops = Array.from({ length: cols }, () => Math.random() * -h / size);
    };
    resize();
    addEventListener("resize", resize);
    let last = 0;
    const draw = (t) => {
      requestAnimationFrame(draw);
      if (t - last < 60 || document.hidden || motionOff()) return;
      last = t;
      ctx.fillStyle = "rgba(7, 7, 7, 0.12)";
      ctx.fillRect(0, 0, w, h);
      ctx.font = `${size - 2}px JetBrains Mono, monospace`;
      const live = !fxOff() && t - mouse.moved < 1200; // cursor moved recently
      if (live) {
        // start a stream at the cursor: the column under it begins falling from there
        const c = Math.floor(mouse.x / size);
        for (const k of [c - 1, c, c + 1]) {
          if (k >= 0 && k < cols && Math.random() > 0.55) drops[k] = Math.max(0, mouse.y / size + (Math.random() * 2 - 1));
        }
      }
      for (let i = 0; i < cols; i++) {
        const x = i * size, y = drops[i] * size;
        const near = live && Math.hypot(x - mouse.x, y - mouse.y) < 140;
        if (!near && Math.random() > 0.35) continue; // sparse, except near the cursor
        ctx.fillStyle = near ? (Math.random() > 0.5 ? "#ffffff" : "#ff2a3d") : Math.random() > 0.96 ? "#ffffff" : "#8a1420";
        ctx.fillText(glyphs[(Math.random() * glyphs.length) | 0], x, y);
        if (y > h && Math.random() > 0.975) drops[i] = 0;
        drops[i]++;
      }
    };
    requestAnimationFrame(draw);
  }

  document.querySelectorAll(".skill-group, .side-card, .featured, .nf-box, .contact-form").forEach((el) => el.classList.add("fx"));

  /* ── avatar fallback (replaces an inline onerror, which the CSP blocks) ── */
  const av = $("#avatar");
  if (av) {
    const drop = () => av.parentElement && av.parentElement.remove();
    av.addEventListener("error", drop);
    if (av.complete && av.naturalWidth === 0) drop();
  }

  /* ── GitHub data ───────────────────────────────────── */
  async function getJSON(url) {
    const r = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
    if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
    return r.json();
  }

  async function loadGitHub() {
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      if (cached && Date.now() - cached.t < CACHE_MS) return cached.data;
    } catch (_) { /* ignore */ }
    const [user, repos] = await Promise.all([
      getJSON(`${API}/users/${cfg.user}`),
      getJSON(`${API}/users/${cfg.user}/repos?per_page=100&sort=pushed`),
    ]);
    const data = { user, repos };
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), data })); } catch (_) {}
    return data;
  }

  const countUp = (el, n) => {
    if (!el) return;
    if (reduceMotion || motionOff() || n === 0) { el.textContent = n; return; }
    const start = performance.now(), dur = 900;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / dur);
      el.textContent = Math.round(n * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  // Colours are set through the CSSOM: the CSP blocks inline style attributes.
  const paint = (root) => root.querySelectorAll("[data-color], [data-grow]").forEach((el) => {
    if (el.dataset.color) el.style.background = el.dataset.color;
    if (el.dataset.grow) el.style.flexGrow = el.dataset.grow;
  });

  function cardHTML(r, pin) {
    const desc = (pin && pin.description) || r.description || "no description yet.";
    const tags = (pin && pin.tags) || r.topics || [];
    return `
      <a class="card${pin ? " pinned" : ""}${r.archived ? " archived" : ""}" href="${esc(safeUrl(r.homepage || r.html_url))}" target="_blank" rel="noopener">
        <div class="top"><span><span aria-hidden="true">${pin ? "★" : r.archived ? "🗄" : "📁"} </span>${pin ? "pinned" : r.archived ? "archived" : "repo"}</span><span>${esc(ago(r.pushed_at))}</span></div>
        <h3>${esc(r.name)}</h3>
        <p>${esc(desc)}</p>
        ${tags.length ? `<div class="tags">${tags.slice(0, 5).map((t) => `<span>#${esc(t)}</span>`).join("")}</div>` : ""}
        <div class="meta">
          ${r.language ? `<span><i class="lang-dot" data-color="${langColor(r.language)}"></i>${esc(r.language)}</span>` : ""}
          <span><span aria-hidden="true">★</span> ${num(r.stargazers_count)}<span class="sr-only"> stars</span></span>
          <span><span aria-hidden="true">⑂</span> ${num(r.forks_count)}<span class="sr-only"> forks</span></span>
        </div>
      </a>`;
  }

  function renderRepos(repos) {
    const grid = $("#repo-grid");
    const filters = $("#filters");
    const pinned = Array.isArray(cfg.pinned) ? cfg.pinned : [];
    const pinMap = new Map(pinned.map((p) => [String(p.repo).toLowerCase(), p]));
    const hidden = new Set((cfg.hideRepos || []).map((s) => s.toLowerCase()));

    const list = repos
      .filter((r) => !hidden.has(r.name.toLowerCase()))
      .filter((r) => !(cfg.hideForks && r.fork) || pinMap.has(r.name.toLowerCase()))
      .sort((a, b) => {
        const pa = pinMap.has(a.name.toLowerCase()), pb = pinMap.has(b.name.toLowerCase());
        if (pa !== pb) return pb - pa;
        return b.stargazers_count - a.stargazers_count || new Date(b.pushed_at) - new Date(a.pushed_at);
      });

    if (!list.length) {
      grid.innerHTML = `<p class="dim">no public projects yet. <a href="https://github.com/${esc(cfg.user)}" target="_blank" rel="noopener">check github →</a></p>`;
      return;
    }

    const langs = [...new Set(list.map((r) => r.language).filter(Boolean))];
    const draw = (lang) => {
      grid.innerHTML = list
        .filter((r) => !lang || r.language === lang)
        .map((r) => cardHTML(r, pinMap.get(r.name.toLowerCase())))
        .join("");
      grid.querySelectorAll(".card").forEach((c, i) => (c.style.animationDelay = `${i * 50}ms`));
      paint(grid);
      grid.querySelectorAll(".card").forEach((c) => c.classList.add("fx"));
    };
    if (langs.length > 1) {
      filters.innerHTML = ["all", ...langs].map((l, i) =>
        `<button type="button" data-lang="${i ? esc(l) : ""}" aria-pressed="${i === 0}">${esc(l)}</button>`).join("");
      filters.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        filters.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b));
        draw(b.dataset.lang);
      });
    }
    draw("");
    renderLangs(list);
  }

  function renderLangs(repos) {
    const counts = {};
    repos.forEach((r) => { if (r.language) counts[r.language] = (counts[r.language] || 0) + 1; });
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    if (!entries.length) return;
    const total = entries.reduce((s, [, n]) => s + n, 0);
    $("#langbar").innerHTML = entries.map(([l, n]) =>
      `<span data-grow="${n}" data-color="${langColor(l)}" title="${esc(l)}"></span>`).join("");
    $("#langlegend").innerHTML = entries.map(([l, n]) =>
      `<li><i class="lang-dot" data-color="${langColor(l)}"></i>${esc(l)} <span>${Math.round((n / total) * 100)}%</span></li>`).join("");
    $("#langbar").setAttribute("aria-label", "Languages in public repos: " +
      entries.map(([l, n]) => `${l} ${Math.round((n / total) * 100)}%`).join(", "));
    paint($("#gh-langs"));
    $("#gh-langs").hidden = false;
  }

  if (!$("#repo-grid")) return; // pages without the projects section (e.g. 404)

  loadGitHub()
    .then(({ user, repos }) => {
      const own = repos.filter((r) => !r.fork);
      countUp($("#stat-repos"), num(user.public_repos));
      countUp($("#stat-stars"), own.reduce((s, r) => s + num(r.stargazers_count), 0));
      countUp($("#stat-followers"), num(user.followers));
      if (user.avatar_url && $("#avatar") && safeUrl(user.avatar_url).startsWith("https://avatars.githubusercontent.com/")) $("#avatar").src = user.avatar_url + (user.avatar_url.includes("?") ? "&" : "?") + "s=400";
      if (user.bio) $("#gh-bio").textContent = `// github bio: ${user.bio}`;
      renderRepos(repos);
    })
    .catch((err) => {
      console.warn("GitHub API:", err);
      $("#repo-grid").innerHTML =
        `<p class="error">! couldn't reach the GitHub API (${esc(err.message)}).</p>
         <p class="dim">browse the repos directly: <a href="https://github.com/${esc(cfg.user)}?tab=repositories" target="_blank" rel="noopener">github.com/${esc(cfg.user)}</a></p>`;
    });
})();
