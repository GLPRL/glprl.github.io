(() => {
  "use strict";
  const cfg = window.SITE || {};
  const $ = (s) => document.querySelector(s);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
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
      if (t - last < 60 || document.hidden) return;
      last = t;
      ctx.fillStyle = "rgba(7, 7, 7, 0.12)";
      ctx.fillRect(0, 0, w, h);
      ctx.font = `${size - 2}px JetBrains Mono, monospace`;
      for (let i = 0; i < cols; i++) {
        if (Math.random() > 0.35) continue; // sparse
        const y = drops[i] * size;
        ctx.fillStyle = Math.random() > 0.96 ? "#ffffff" : "#8a1420";
        ctx.fillText(glyphs[(Math.random() * glyphs.length) | 0], i * size, y);
        if (y > h && Math.random() > 0.975) drops[i] = 0;
        drops[i]++;
      }
    };
    requestAnimationFrame(draw);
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
    if (reduceMotion || n === 0) { el.textContent = n; return; }
    const start = performance.now(), dur = 900;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / dur);
      el.textContent = Math.round(n * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  function cardHTML(r, pin) {
    const desc = (pin && pin.description) || r.description || "no description yet.";
    const tags = (pin && pin.tags) || r.topics || [];
    return `
      <a class="card${pin ? " pinned" : ""}" href="${esc(r.homepage || r.html_url)}" target="_blank" rel="noopener">
        <div class="top"><span>${pin ? "★ pinned" : "📁 repo"}</span><span>${esc(ago(r.pushed_at))}</span></div>
        <h3>${esc(r.name)}</h3>
        <p>${esc(desc)}</p>
        ${tags.length ? `<div class="tags">${tags.slice(0, 5).map((t) => `<span>#${esc(t)}</span>`).join("")}</div>` : ""}
        <div class="meta">
          ${r.language ? `<span><i class="lang-dot" style="background:${langColor(r.language)}"></i>${esc(r.language)}</span>` : ""}
          <span>★ ${r.stargazers_count}</span>
          <span>⑂ ${r.forks_count}</span>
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
      .filter((r) => !r.archived || pinMap.has(r.name.toLowerCase()))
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
      `<span style="flex-grow:${n};background:${langColor(l)}" title="${esc(l)}"></span>`).join("");
    $("#langlegend").innerHTML = entries.map(([l, n]) =>
      `<li><i class="lang-dot" style="background:${langColor(l)}"></i>${esc(l)} <span>${Math.round((n / total) * 100)}%</span></li>`).join("");
    $("#gh-langs").hidden = false;
  }

  loadGitHub()
    .then(({ user, repos }) => {
      const own = repos.filter((r) => !r.fork);
      countUp($("#stat-repos"), user.public_repos);
      countUp($("#stat-stars"), own.reduce((s, r) => s + r.stargazers_count, 0));
      countUp($("#stat-followers"), user.followers);
      if (user.avatar_url && $("#avatar")) $("#avatar").src = user.avatar_url + (user.avatar_url.includes("?") ? "&" : "?") + "s=400";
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

/* ── contact form (Formspree, submitted in place) ───────── */
(() => {
  const form = document.getElementById("contact-form");
  if (!form) return;
  const status = document.getElementById("form-status");
  const btn = form.querySelector("button[type=submit]");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    btn.disabled = true;
    status.className = "form-status";
    status.textContent = "sending...";
    try {
      const r = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
      if (!r.ok) {
        const data = await r.json().catch(() => ({}));
        throw new Error((data.errors || []).map((x) => x.message).join(", ") || `HTTP ${r.status}`);
      }
      form.reset();
      status.className = "form-status ok";
      status.textContent = "> message sent. I'll get back to you.";
    } catch (err) {
      status.className = "form-status err";
      status.textContent = `! couldn't send (${err.message}). try LinkedIn instead.`;
    } finally {
      btn.disabled = false;
    }
  });
})();

/* ── interactive terminal ───────────────────────────────── */
(() => {
  const S = window.SITE || {};
  const term = document.getElementById("term");
  if (!term) return;
  const out = document.getElementById("term-out");
  const form = document.getElementById("term-form");
  const input = document.getElementById("term-in");
  const user = (S.user || "user").toLowerCase();
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const link = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(text || href)}</a>`;
  const print = (html, cls = "") => {
    const d = document.createElement("div");
    if (cls) d.className = cls;
    d.innerHTML = html;
    out.appendChild(d);
    out.scrollTop = out.scrollHeight;
  };
  const go = (id) => { close(); document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }); };
  const cv = S.cv || {};
  const featured = (S.featured || [])[0];
  const contacts = Object.entries(S.contact || {}).filter(([, v]) => v);

  const cmds = {
    help: ["list commands", () => Object.entries(cmds)
      .filter(([, [d]]) => d)
      .map(([k, [d]]) => `  ${k.padEnd(12)}${esc(d)}`).join("\n")],
    whoami: ["who this is", () => `${esc(S.name)}\n${esc(S.role)}\n${esc(S.tagline)}`],
    about: ["short bio", () => esc(S.about)],
    experience: ["work history", () => (cv.experience || []).map((j) =>
      `<span class="accent">${esc(j.hash || "")}</span> ${esc(j.period)}\n<b>${esc(j.role)}</b> @ ${esc(j.org)}\n` +
      (j.points || []).map((p) => `  - ${esc(p)}`).join("\n")).join("\n\n")],
    education: ["degrees and courses", () => (cv.education || []).map((e) => `- ${esc(e.name)}, ${esc(e.org)}`).join("\n")],
    certs: ["certifications and training", () => (cv.certifications || []).map((c) => `- ${esc(c.name)}: ${esc(c.detail)}`).join("\n")],
    skills: ["skills by area", (args) => {
      const groups = S.skills || [];
      const q = args.join(" ").toLowerCase();
      const pick = q ? groups.filter((g) => g.group.toLowerCase().includes(q)) : groups;
      if (!pick.length) return `<span class="err">no skill group matching "${esc(q)}"</span>`;
      return pick.map((g) => `<span class="accent">// ${esc(g.group)}</span>\n  ${g.items.map(esc).join(", ")}`).join("\n");
    }],
    projects: ["featured project and repos", () => {
      let s = "";
      if (featured) s += `<span class="accent">★ ${esc(featured.name)}</span>  ${esc(featured.summary)}\n  type 'cbrbrkr' for details\n`;
      s += `\nrepos: ${link(`https://github.com/${S.user}?tab=repositories`, `github.com/${S.user}`)}`;
      return s;
    }],
    cbrbrkr: ["about CBRBRKR", () => featured
      ? `<span class="accent">${esc(featured.name)}</span>: ${esc(featured.summary)}\n\n${esc(featured.description).trim()}\n\n` +
        (featured.modules || []).map((m) => `  › ${esc(m)}`).join("\n") +
        (featured.brochure ? `\n\nbrochure: ${link(featured.brochure, "CBRBRKR_Brochure.pdf")}` : "")
      : "no featured project"],
    resume: ["open the CV (PDF)", () => { window.open(S.cvPdf, "_blank", "noopener"); return `opening ${link(S.cvPdf, "resume.pdf")}`; }],
    brochure: ["open the CBRBRKR brochure", () => {
      if (!featured?.brochure) return "no brochure";
      window.open(featured.brochure, "_blank", "noopener");
      return `opening ${link(featured.brochure, "CBRBRKR_Brochure.pdf")}`;
    }],
    contact: ["ways to reach me", () => contacts.map(([k, v]) =>
      `  ${k.padEnd(10)}${k === "email" ? `<a href="mailto:${esc(v)}">${esc(v)}</a>` : link(v)}`).join("\n")],
    ls: ["list page sections", () => "about/  experience/  projects/  skills/  contact/"],
    cd: ["jump to a section, e.g. cd skills", (args) => {
      const id = (args[0] || "").replace(/\/$/, "");
      if (["about", "experience", "projects", "skills", "contact"].includes(id)) { go(id); return ""; }
      if (!id || id === "~") { close(); window.scrollTo({ top: 0, behavior: "smooth" }); return ""; }
      return `<span class="err">cd: no such section: ${esc(id)}</span>`;
    }],
    clear: ["clear the screen", () => { out.innerHTML = ""; return ""; }],
    exit: ["close the terminal", () => { close(); return ""; }],
    cv: [null, (a) => cmds.resume[1](a)],
    "cat": [null, (args) => {
      const f = (args[0] || "").toLowerCase();
      if (f === "about.md") return cmds.about[1]([]);
      if (f === "security.txt" || f === ".well-known/security.txt") return `see ${link("/.well-known/security.txt")}`;
      return `<span class="err">cat: ${esc(args[0] || "")}: no such file</span>`;
    }],
    sudo: [null, () => `<span class="err">${esc(user)} is not in the sudoers file.</span>`],
  };
  const aliases = { exp: "experience", work: "experience", certifications: "certs", "?": "help", man: "help", quit: "exit" };

  const history = [];
  let hIdx = 0;

  function run(line) {
    const raw = line.trim();
    print(`<span class="accent">${esc(user)}@github</span>:~$ <span class="cmd">${esc(raw)}</span>`);
    if (!raw) return;
    history.push(raw); hIdx = history.length;
    const [name, ...args] = raw.split(/\s+/);
    const key = aliases[name.toLowerCase()] || name.toLowerCase();
    const c = cmds[key];
    const res = c ? c[1](args) : `<span class="err">command not found: ${esc(name)}</span>. type 'help'.`;
    if (res) print(res);
  }

  let lastFocus = null;
  function open() {
    lastFocus = document.activeElement;
    term.hidden = false;
    if (!out.childElementCount) {
      print(`<span class="dim">${esc(S.name)} // interactive shell. type 'help' to list commands, Esc to close.</span>`);
      run("whoami");
    }
    input.focus();
  }
  function close() { term.hidden = true; lastFocus?.focus?.(); }

  document.querySelectorAll("[data-open-term]").forEach((b) => b.addEventListener("click", open));
  term.querySelector("[data-close-term]").addEventListener("click", close);
  term.addEventListener("click", (e) => { if (e.target === term) close(); });
  form.addEventListener("submit", (e) => { e.preventDefault(); run(input.value); input.value = ""; });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp") { e.preventDefault(); if (hIdx > 0) input.value = history[--hIdx]; }
    else if (e.key === "ArrowDown") { e.preventDefault(); hIdx = Math.min(history.length, hIdx + 1); input.value = history[hIdx] || ""; }
    else if (e.key === "Tab") {
      e.preventDefault();
      const v = input.value.trim().toLowerCase();
      const m = Object.keys(cmds).filter((k) => cmds[k][0] && k.startsWith(v));
      if (m.length === 1) input.value = m[0] + " ";
      else if (m.length > 1) print(m.join("  "), "dim");
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !term.hidden) close();
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if (e.key === "`" && term.hidden && !typing) { e.preventDefault(); open(); }
  });
})();
