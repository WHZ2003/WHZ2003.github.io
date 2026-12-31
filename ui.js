/* Interface text, info panel and text version. The 3D part is in room.js and studio.js. */
window.UI = (() => {
  const P = window.PROFILE, $ = s => document.querySelector(s), body = document.body;
  const t = v => v ?? "";
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };

  const ICON = {
    home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z", exp: "M4 5h16v11H4zM9 20h6M12 16v4", lab: "M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8",
    work: "M5 4h4v16H5zM9 6h4v14H9zM14 7l4-1 3 13-4 1z", fpga: "M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4", wall: "M4 5h16v14H4zM7 16l4-5 3 3 2-2 2 4", tool: "M4 6h16v5H4zM4 13h16v5H4zM10 8.5h4M10 15.5h4",
    next: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6", play: "M7 7h10a5 5 0 0 1 5 5v2a3 3 0 0 1-5.5 1.7L15 14H9l-1.5 1.7A3 3 0 0 1 2 14v-2a5 5 0 0 1 5-5zM8 9v3M6.5 10.5h3M15.5 10.5h.01M17.5 11.5h.01",
    bots: "M7 9h11v7H7zM7 12L2 17M9 5h7v4M9 19a2 2 0 1 0 0-4a2 2 0 0 0 0 4M17 19a2 2 0 1 0 0-4a2 2 0 0 0 0 4",
    paper: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6", teach: "M4 5h16v11H4zM8 9h5M8 12h8M8 20l2-4M16 20l-2-4", scan: "M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M12 3a9 9 0 0 1 9 9M12 7a5 5 0 0 1 5 5M3 12a9 9 0 0 0 9 9M7 12a5 5 0 0 0 5 5"
  };
  const icon = k => { const d = el("div"); d.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`; return d.firstChild; };

  const Z = {
    home: { n: "Overview" },
    exp: { n: "Education", items: P.journey, spot: "Computer: my schools and courses" },
    lab: { n: "Research", items: P.research, spot: "Research models", intro: "Current work first. Four of these projects have a model in the cabinet." },
    next: { n: "Future", items: P.future, spot: "What I want to work on next", intro: "Where I want to go next." },
    play: { n: "Games", items: P.games, spot: "Games I play", intro: "What I play when the work is done." },
    paper: { n: "Paper", items: P.papers, spot: "Published paper" },
    work: { n: "Projects", items: P.projects, spot: "Project rack", intro: "Every box on the rack is a project. Pull one out." },
    fpga: { n: "FPGA", items: P.bench, spot: "FPGA bench: play or look inside", intro: "The bench is switched on. Pick what runs on the screen." },
    bots: { n: "Battlebot", items: P.arena, spot: "Battlebot arena: drive one" },
    wall: { n: "Results", items: P.results, spot: "Results wall", intro: "Real inputs and outputs from the work." },
    tool: { n: "Skills", items: P.skills, spot: "Tool chest", intro: "The tools I reach for." },
    teach: { n: "Teaching", items: P.teaching, spot: "Whiteboard", intro: "Courses I helped teach at UIUC." },
    scan: { n: "Scan", spot: "LiDAR: scan the room" },
    about: { n: "About", spot: "About me" },
    arcade: { n: "Arcade", items: P.arcade, note: "Five small games. Play them in the 3D version: Education, then the console next to the folders." },
    crs: { n: "Courses", name: "Courses", items: [], intro: "Pick a sheet to see what the course covers." }
  };
  const S = {
    cv: "Résumé", seeCv: "View résumé", enter: "Step inside", guide: "Robot tour", back: "Back to desk", all: "All",
    text: "Text version", music: "Music", time: "Day or night", walk: "Walk around",
    close: "Close", prev: "Previous", next: "Next", load: "Setting up the 3D room", soon: "One moment, it opens by itself",
    to3d: "Back to the 3D studio",
    no3d: "The 3D view can't run on this device, so here is the text version.",
    canvas: "3D studio. Drag to rotate, scroll to zoom, click objects for details. The navigation below and the text version hold the same content."
  };
  /* every place in the studio has an address, like #research/em2mesh or #fpga/risc-v-os */
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), key = it => slug(it.tag || it.spine || it.short || it.title);
  const path = (z, i = -1) => { const items = Z[z].items || []; return "#" + slug(Z[z].n) + (i >= 0 && items.length > 1 ? "/" + key(items[i]) : ""); };
  const route = h => { const [a, b] = h.slice(1).toLowerCase().split("/"), z = Object.keys(Z).find(k => k !== "crs" && slug(Z[k].n) === a); return z ? [z, b ? (Z[z].items || []).findIndex(it => key(it) === b) : -1] : null; };
  const at = h => { try { history.replaceState(null, "", h || location.pathname + location.search); } catch {} };

  const on = {};            // callbacks, filled in by studio.js
  let later = null;         // a click that came before the room was ready
  const soon = f => { later = f; $("#lMsg").textContent = t(S.soon); };
  on.go = (z, i) => soon(() => on.go(z, i)); for (const id of ["#enter", "#guide"]) $(id).onclick = () => soon(() => $(id).onclick());
  let cur = null;           // what the panel shows: {z, i}

  function links(list) { return list?.length ? el("p", { className: "links" }, ...list.map(([k, u]) => el("a", { href: u, target: "_blank", rel: "noopener", textContent: `View on ${k}` }))) : null; }
  function contacts() { return P.contact.map(c => el("li", {}, el("b", { textContent: t(c.label) }), el("a", { href: c.href, target: c.href.startsWith("http") ? "_blank" : "", rel: "noopener", textContent: c.value }))); }
  function authors(it) { return it.authors ? el("p", { className: "who" }, ...it.authors.flatMap((a, i) => [i ? ", " : "", a === P.name ? el("b", { textContent: a }) : a])) : null; }
  const dirs = P.journey.flatMap((j, s) => (j.folders || []).map((f, n, of) => ({ ...f, s, n, of: of.length + (s === P.journey.length - 1 ? 1 : 0) })));   // every course folder, with its school
  const last = dirs[dirs.length - 1], ARC = dirs.push({ title: "Arcade", color: "#f3e6d6", s: last.s, n: last.n + 1, of: last.of, items: P.arcade, arcade: true, intro: "Five small games I made for this site. Pick one." }) - 1;
  const count = f => `${f.items.length} courses`;
  function folders(it) {
    return it.folders ? el("div", { className: "crs" }, el("h4", { textContent: "Course folders" }), el("ul", { className: "list" }, ...it.folders.map(f => el("li", {}, el("button", { onclick: () => on.go("dir", dirs.findIndex(d => d.title === f.title)) }, el("span", { textContent: t(f.title) }), el("small", { textContent: count(f) })))))) : null;
  }
  function made(it) { return it.made ? el("div", { className: "made" }, el("p", { textContent: "What I made in it" }), ...it.made.map(s => { const i = P.projects.findIndex(p => p.spine === s); return el("button", { className: "btn", textContent: t(P.projects[i].title), onclick: () => on.go("work", i) }); })) : null; }
  const arcade = label => el("button", { className: "btn", textContent: label, onclick: () => on.go("arcade") });
  function from(it) { if (!it.from) return null; const [z, i] = it.from; return el("div", { className: "made" }, el("p", { textContent: "Where the idea comes from" }), el("button", { className: "btn", textContent: t(Z[z].items[i].title), onclick: () => on.go(z, i) })); }
  const code = it => it.also ? `${it.code} / ${it.also}` : it.code;       // some courses have two numbers
  function syllabus(it) {
    return (it.folders || []).map(f => el("div", { className: "crs" }, el("h4", { textContent: `Courses: ${t(f.title)}` }), el("ul", {}, ...f.items.map(c => el("li", {}, el("b", { textContent: t(c.title) }), " ", el("small", { textContent: `${code(c)}, ${c.when}` }), el("p", { textContent: t(c.text) }))))));
  }
  const line = it => `“${t(it.line).replace(" / ", " ")}”`;
  function detail(it) {
    const f = [];
    f.push(el("h3", { textContent: t(it.title) }));
    if (it.as) f.push(el("p", { className: "as", textContent: t(it.as) }));
    if (it.when) f.push(el("p", { className: "when", textContent: it.code ? `${code(it)}, ${t(it.when)}` : t(it.when) }));
    if (it.photo) f.push(el("figure", {}, el("img", { src: it.photo, alt: t(it.caption) || t(it.title) }), it.caption ? el("figcaption", { textContent: t(it.caption) }) : null));
    if (it.line) f.push(el("p", { className: "line", textContent: line(it) }));
    f.push(authors(it), el("p", { className: "txt", textContent: t(it.text) }));
    if (it.points) f.push(el("ul", { className: "pts" }, ...it.points.map(p => el("li", { textContent: t(p) }))));
    f.push(made(it), from(it), folders(it), it.folders ? el("div", { className: "made" }, el("p", { textContent: "Also in this computer" }), arcade("Arcade: five small games")) : null, links(it.links));
    return f.filter(Boolean);
  }
  const brief = (z, it) => it.brief ? t(it.brief) : ["lab", "tool", "teach", "next"].includes(z) ? t(it.text) : "";   // the line under a title in a list, so that a list says something by itself
  function panel(z, i) {
    cur = { z, i };
    const items = Z[z].items || [], b = $("#pBody");
    $("#panel").hidden = false; body.dataset.panel = 1;
    $("#pName").textContent = t(Z[z].n);
    if (z === "about") b.replaceChildren(el("figure", { className: "me" }, el("img", { src: P.portrait, alt: `Photo of ${P.name}` })), el("h3", { textContent: P.name }), el("p", { className: "line", textContent: t(P.tagline) }), el("p", { className: "txt", textContent: t(P.about) }), el("div", { className: "made" }, cv("btn main")), el("ul", { className: "contact" }, ...contacts()));
    else if (i < 0) b.replaceChildren(el("p", { textContent: t(Z[z].intro) }), el("ul", { className: "list" }, ...items.map((it, k) => el("li", {}, el("button", { onclick: () => on.go(z, k), className: it.line ? "tall" : "" }, el("span", { textContent: t(it.title) }), it.code || it.when ? el("small", { textContent: code(it) || t(it.when) }) : it.line ? el("small", { textContent: line(it) }) : null, brief(z, it) ? el("span", { className: z === "lab" || z === "next" ? "brief long" : "brief", textContent: brief(z, it) }) : null)))), ...(z === "play" ? [el("div", { className: "made" }, el("p", { textContent: "And five small ones I made for this site" }), arcade("Open the arcade"))] : []));
    else { const c = on.extra?.(z, i), d = detail(items[i]); if (c) { $("#pName").textContent = t(items[i].title); d.splice(0, 1, c); } b.replaceChildren(...d); }
    b.scrollTop = 0;
    const many = i >= 0 && items.length > 1;
    $("#pFoot").hidden = !many;
    $("#pList").hidden = z === "exp";
    if (many) $("#pNum").textContent = `${i + 1} / ${items.length}`;
  }
  function cv(c) { return el("a", { className: c, href: P.resume, textContent: t(S.seeCv) }); }
  function closePanel() { cur = null; $("#panel").hidden = true; body.dataset.panel = 0; }

  function textPage() {
    const sec = z => el("section", {}, el("h2", { textContent: t(Z[z].n) }), Z[z].note ? el("p", { textContent: Z[z].note }) : null, ...(z === "exp" ? [...Z[z].items].reverse() : Z[z].items).map(it => el("div", {},
      el("h3", {}, t(it.title), it.when ? el("small", { textContent: t(it.when) }) : null), it.as ? el("p", { className: "as", textContent: t(it.as) }) : null, it.line ? el("p", { textContent: line(it) }) : null, authors(it), el("p", { textContent: t(it.text) }),
      it.points ? el("ul", {}, ...it.points.map(p => el("li", { textContent: t(p) }))) : null, links(it.links))));
    const courses = el("section", {}, el("h2", { textContent: t(Z.crs.name) }), ...[...P.journey].reverse().flatMap(syllabus));
    $("#text").replaceChildren(el("article", {},
      el("div", { className: "top" }, el("h1", { textContent: P.name }), el("div", { className: "go" }, cv("btn main"), body.dataset.no3d ? null : el("button", { className: "btn", textContent: t(S.to3d), onclick: () => showText(false) }))),
      body.dataset.no3d ? el("p", { textContent: t(S.no3d) }) : null,
      el("p", { className: "lead", textContent: t(P.role) }), P.seeking ? el("p", { className: "lead", textContent: t(P.seeking) }) : null, el("p", { textContent: t(P.about) }), el("ul", { className: "contact" }, ...contacts()), ...["exp", "lab", "paper", "work", "tool", "teach", "next"].map(sec), courses, ...["fpga", "bots", "play", "arcade"].map(sec)));
  }
  function showText(v) { $("#text").hidden = !v; if (v) { textPage(); $("#text").querySelector("button,a")?.focus({ preventScroll: true }); $("#text").scrollTop = 0; at("#text"); } else { $("#bText").focus({ preventScroll: true }); at(on.here?.()); } }
  function no3d() { body.dataset.no3d = 1; $("#load").classList.add("off"); showText(true); }

  function paint() {
    $("#brand").textContent = $("#hi").textContent = P.name; $("#role").textContent = t(P.role);
    $("#role").nextElementSibling.className === "seek" && $("#role").nextElementSibling.remove(); if (P.seeking) $("#role").after(el("p", { className: "seek", textContent: t(P.seeking) }));
    $("#facts").replaceChildren(...P.facts.map(([a, b]) => el("div", {}, el("dt", { textContent: t(a) }), el("dd", { textContent: t(b) }))));
    $("#bCv").textContent = t(S.cv); $("#cv").textContent = t(S.seeCv); $("#bCv").href = $("#cv").href = P.resume;
    $("#enter").textContent = t(S.enter); $("#guide").textContent = t(S.guide); $("#back span").textContent = t(S.back); $("#back").setAttribute("aria-label", t(S.back)); $("#pList").textContent = t(S.all);
    $("#contact").replaceChildren(...contacts()); document.querySelectorAll("#contact a").forEach((a, i) => a.replaceChildren(el("span", { textContent: a.textContent }), el("em", { textContent: t(P.contact[i].label) })));   // small phones show the label only
    $("#lMsg").textContent = t(S.load); $("#stage").setAttribute("aria-label", t(S.canvas));
    for (const [id, k] of [["bText", "text"], ["bMusic", "music"], ["bTime", "time"], ["bWalk", "walk"], ["pClose", "close"], ["pPrev", "prev"], ["pNext", "next"]]) { const b = $("#" + id); b.title = t(S[k]); b.setAttribute("aria-label", t(S[k])); }
    const now = $("#nav [aria-current=true]")?.dataset.z;
    $("#nav").replaceChildren(...["home", "exp", "lab", "work", "paper", "tool", "teach", "wall", "next", "", "fpga", "bots", "play", "scan"].map(z => { if (!z) return el("i"); const b = el("button", { onclick: () => on.go?.(z) }, icon(z), el("span", { textContent: t(Z[z].n) })); b.dataset.z = z; b.id = "nav-" + z; return b; }));
    if (now) mark(now);
    if (cur) panel(cur.z, cur.i);
    if (!$("#text").hidden) textPage();
  }
  const more = () => { const n = $("#nav"); n.classList.toggle("more", n.scrollLeft + n.clientWidth < n.scrollWidth - 4); };
  $("#nav").addEventListener("scroll", more, { passive: true }); addEventListener("resize", more); document.fonts.ready.then(more); $("#fonts")?.addEventListener("load", () => setTimeout(() => document.fonts.ready.then(more)));
  function mark(z) { document.querySelectorAll("#nav button").forEach(b => { b.setAttribute("aria-current", b.dataset.z === z); if (b.dataset.z === z) b.scrollIntoView({ block: "nearest", inline: "nearest" }); }); }
  function hint(s) { const h = $("#hint"); h.hidden = !s; if (s) h.textContent = t(s); }

  $("#bText").onclick = () => showText(true);
  $("#pClose").onclick = () => on.close?.();
  $("#pList").onclick = () => on.go(cur.z);
  const step = d => { if (cur && cur.i >= 0) { const n = Z[cur.z].items.length; if (n > 1) on.go(cur.z, (cur.i + d + n) % n); } };
  $("#pPrev").onclick = () => step(-1); $("#pNext").onclick = () => step(1);
  addEventListener("keydown", e => {
    if (!$("#text").hidden) { if (e.key === "Escape" && !body.dataset.no3d) showText(false); return; }
    if (on.key?.(e)) return;
    if (e.key === "Escape") on.close?.();
    if (e.target.tagName === "INPUT") return;
    if (cur && e.key === "ArrowRight") step(1);
    if (cur && e.key === "ArrowLeft") step(-1);
  });
  paint(); more();
  if (location.hash === "#text") showText(true);
  return { P, Z, dirs, ARC, $, t, el, on, panel, closePanel, no3d, mark, hint, path, route, at, showText, get later() { return later; }, get cur() { return cur; } };
})();
