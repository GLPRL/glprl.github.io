// Contact form and interactive terminal. Kept separate from main.js so an
// error in the effects or GitHub code can't stop these from working.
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
  const S = window.SITE || (() => {
    try { return JSON.parse(document.getElementById("site-data").textContent); } catch (_) { return {}; }
  })();
  const term = document.getElementById("term");
  if (!term) return;
  const out = document.getElementById("term-out");
  const form = document.getElementById("term-form");
  const input = document.getElementById("term-in");
  const user = (S.user || "user").toLowerCase();
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = (u) => {
    try {
      const x = new URL(String(u), location.href);
      return x.protocol === "https:" || x.protocol === "http:" ? x.href : "#";
    } catch (_) { return "#"; }
  };
  const link = (href, text) => `<a href="${esc(safeUrl(href))}" target="_blank" rel="noopener">${esc(text || href)}</a>`;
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
      `  ${k.padEnd(10)}${k === "email" ? `<a href="mailto:${esc(encodeURI(v))}">${esc(v)}</a>` : link(v)}`).join("\n")],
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

/* ── 404: show the path that was asked for ───────────────── */
(() => {
  let path = location.pathname;
  try { path = decodeURIComponent(path); } catch (_) { /* keep raw */ }
  ["nf-path", "nf-path-err"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.textContent = path; // textContent: the path is never parsed as HTML
  });
})();
