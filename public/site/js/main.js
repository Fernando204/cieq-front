/* CIEQ Brasil — landing page: interações (versão 4)
 * Efeitos inspirados em Still/Form (abertura com foto fixada e névoa,
 * rolagem suave, menu com rolagem de texto), Spectup (bloco do estudo,
 * números grandes, pontos que se organizam) e Lando Norris (letras vivas
 * com fonte variável, relevo topográfico, cards com recorte no canto).
 * Globo em WebGL com imagens da NASA. Sem bibliotecas.
 * Desempenho: um único relógio (requestAnimationFrame) lê todas as
 * medidas primeiro e só depois escreve estilos; nada roda fora da tela. */
(function () {
  "use strict";

  /* ---------- Configuração ----------
   * PLATAFORMA_URL: endereço da plataforma de dados. Enquanto estiver vazio,
   *   o botão "Plataforma de dados" leva à seção de Inteligência.
   * RALLY_URL e PESQUISA_URL: páginas do Rally Equestre e do CIEQ Pesquisa
   *   (botões da abertura, abrem em nova aba). Troque pelo endereço definitivo
   *   quando as páginas estiverem publicadas no domínio do CIEQ. */
  var CONFIG = {
    PLATAFORMA_URL: "plataforma/",
    RALLY_URL: "https://claude.ai/artifact/7SzS4Cg4mBMGb2qhRgELuP",
    PESQUISA_URL: "https://claude.ai/artifact/75bKj6CeWhATekGmR39GWX"
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var vh = window.innerHeight, vw = window.innerWidth;
  var narrow = function () { return vw <= 860; };
  var io = "IntersectionObserver" in window;
  window.addEventListener("resize", function () { vh = window.innerHeight; vw = window.innerWidth; });

  /* ---------- botão da plataforma ---------- */
  $$("[data-plataforma]").forEach(function (a) { a.setAttribute("href", CONFIG.PLATAFORMA_URL || "#inteligencia"); if (/^https?:/.test(CONFIG.PLATAFORMA_URL)) { a.target = "_blank"; a.rel = "noopener"; } });
  [["[data-rally]", CONFIG.RALLY_URL], ["[data-pesquisa]", CONFIG.PESQUISA_URL]].forEach(function (c) { if (c[1]) $$(c[0]).forEach(function (a) { a.setAttribute("href", c[1]); }); });

  /* ---------- cortina de entrada ---------- */
  var curtain = $("[data-curtain]");
  function lift() {
    if (!curtain || curtain.classList.contains("is-out")) return;
    curtain.classList.add("is-out");
    document.documentElement.classList.add("is-ready");
    setTimeout(function () { curtain.remove(); }, 1000);
    playHero();
  }
  if (reduce) { if (curtain) curtain.remove(); } else { setTimeout(lift, 1250); window.addEventListener("load", function () { setTimeout(lift, 400); }); }

  /* =========================================================
     LETRAS VIVAS — divisão em palavras e letras
     ========================================================= */
  function splitText(root, wordCls, mask) {
    var st = { words: [], chars: [], i: 0, last: null };
    function makeWord(txt) {
      var w = document.createElement("span"); w.className = wordCls;
      var inner = w;
      if (mask) { inner = document.createElement("span"); w.appendChild(inner); }
      Array.from(txt).forEach(function (c) { var s = document.createElement("span"); s.className = "ch"; s.textContent = c; inner.appendChild(s); st.chars.push(s); });
      w.style.setProperty("--i", st.i++); st.words.push(w);
      return { el: w, inner: inner };
    }
    function charsInto(src, dst) {
      Array.prototype.slice.call(src.childNodes).forEach(function (c) {
        if (c.nodeType === 3) Array.from(c.textContent).forEach(function (ch) { var s = document.createElement("span"); s.className = "ch"; s.textContent = ch; dst.appendChild(s); st.chars.push(s); });
        else if (c.nodeType === 1) { var k = c.cloneNode(false); dst.appendChild(k); charsInto(c, k); }
      });
    }
    function build(src, dst) {
      Array.prototype.slice.call(src.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          c.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { dst.appendChild(document.createTextNode(" ")); st.last = null; return; }
            var w = makeWord(part); dst.appendChild(w.el); st.last = w;
          });
        } else if (c.nodeName === "BR") { dst.appendChild(c.cloneNode(false)); st.last = null; }
        else if (c.nodeType === 1) {
          var k = c.cloneNode(false);
          if (st.last && !/^\s/.test(c.textContent)) { st.last.inner.appendChild(k); charsInto(c, k); } // ponto final colado na palavra
          else { dst.appendChild(k); st.last = null; build(c, k); }
        }
      });
    }
    var src = root.cloneNode(true);
    root.textContent = "";
    build(src, root);
    return st;
  }

  var liveRoots = [];
  $$("[data-split]").forEach(function (el) {
    if (/^H[1-6]$/.test(el.nodeName)) el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    var st = splitText(el, "w", true);
    el.classList.add("is-split");
    if (el.classList.contains("vf")) liveRoots.push({ el: el, words: st.words, chars: st.chars, delay: 1300 });
  });
  // texto que acende palavra por palavra conforme a rolagem
  var scrubs = $$("[data-scrub]").map(function (el) {
    if (/^H[1-6]$/.test(el.nodeName)) el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    var st = splitText(el, "scrub-w", false);
    if (el.classList.contains("vf")) liveRoots.push({ el: el, words: st.words, chars: st.chars, delay: 0, ready: true });
    return { el: el, words: st.words };
  });

  /* ---------- rótulos do menu com rolagem de texto ---------- */
  $$(".roll span[data-t]").forEach(function (s) {
    var t = s.getAttribute("data-t");
    s.outerHTML = '<span class="roll__box"><span class="roll__in"><span>' + t + '</span><span aria-hidden="true">' + t + "</span></span></span>";
  });

  /* ---------- entradas ao rolar ---------- */
  $$(".study__stats, .frags, .icards, .rows, .hero__side, .gcards, .plogos").forEach(function (g) {
    $$(".reveal", g).forEach(function (el, i) { el.style.setProperty("--d", (i * 80) + "ms"); });
  });
  var heroBits = $$(".hero .reveal, .hero [data-split]");
  function playHero() { heroBits.forEach(function (el) { el.classList.add("is-in"); }); }
  if (reduce) playHero();
  var obs = io ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); obs.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 }) : null;
  $$(".reveal, [data-split]").forEach(function (el) {
    if (el.closest(".hero")) return;
    if (obs && !reduce) obs.observe(el); else el.classList.add("is-in");
  });

  /* ---------- contadores (com vírgula decimal) ---------- */
  function fmt(v, dec) { return dec ? v.toFixed(dec).replace(".", ",") : String(Math.round(v)); }
  $$("[data-count]").forEach(function (el) {
    var to = +el.getAttribute("data-count"), dec = +(el.getAttribute("data-dec") || 0);
    if (reduce || !io) { el.textContent = fmt(to, dec); return; }
    var cio = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return; cio.disconnect();
      var t0 = performance.now(), dur = 2000;
      (function step(t) { var p = clamp((t - t0) / dur, 0, 1); el.textContent = fmt(to * (1 - Math.pow(1 - p, 4)), dec); if (p < 1) requestAnimationFrame(step); })(t0);
    }, { threshold: 0.6 });
    cio.observe(el);
  });

  /* ---------- rolagem suave (inércia, como na Still/Form) ---------- */
  var smooth = { on: fine && !reduce, target: window.scrollY, cur: window.scrollY, running: false };
  var menuOpen = false;
  function maxY() { return document.documentElement.scrollHeight - vh; }
  // um passo por quadro, chamado pelo relógio único (lá embaixo)
  function smoothStep() {
    var d = smooth.target - smooth.cur;
    if (Math.abs(d) < 0.4) { smooth.cur = smooth.target; window.scrollTo(0, smooth.cur); smooth.running = false; return; }
    smooth.cur += d * 0.1; window.scrollTo(0, smooth.cur);
  }
  function smoothTo(y) {
    y = clamp(y, 0, maxY());
    if (!smooth.on) { window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" }); return; }
    smooth.target = y; if (!smooth.running) { smooth.cur = window.scrollY; smooth.running = true; }
  }
  if (smooth.on) {
    window.addEventListener("wheel", function (e) {
      if (e.ctrlKey || menuOpen) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // gesto lateral: deixa o carrossel rolar
      e.preventDefault();
      var dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? vh : 1);
      if (!smooth.running) smooth.cur = smooth.target = window.scrollY;
      smooth.target = clamp(smooth.target + dy, 0, maxY());
      smooth.running = true;
    }, { passive: false });
  } else { document.documentElement.classList.add("no-smooth"); }

  // âncoras internas
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute("href");
    if (id === "#") return;
    var t = id === "#home" ? document.body : $(id);
    if (!t) return;
    e.preventDefault();
    closeMenu();
    var hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 72;
    smoothTo(id === "#home" ? 0 : t.getBoundingClientRect().top + window.scrollY - hh + 8);
    if (history.replaceState) history.replaceState(null, "", id);
  });

  /* ---------- menu do celular ---------- */
  var burger = $("[data-burger]"), mm = $("[data-mmenu]");
  function closeMenu() {
    if (!menuOpen) return; menuOpen = false;
    burger.setAttribute("aria-expanded", "false"); burger.setAttribute("aria-label", "Abrir menu");
    mm.classList.remove("is-open"); document.body.style.overflow = "";
    setTimeout(function () { if (!menuOpen) mm.hidden = true; }, 700);
  }
  if (burger) burger.addEventListener("click", function () {
    if (menuOpen) return closeMenu();
    menuOpen = true; mm.hidden = false;
    burger.setAttribute("aria-expanded", "true"); burger.setAttribute("aria-label", "Fechar menu");
    document.body.style.overflow = "hidden";
    requestAnimationFrame(function () { requestAnimationFrame(function () { mm.classList.add("is-open"); }); });
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });

  /* ---------- molas ---------- */
  var springs = [], sraf = 0, slast = 0;
  function Spring(apply, k, d) {
    var sp = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, k: k || 170, d: d || 22, apply: apply };
    sp.to = function (x, y) { sp.tx = x; sp.ty = y || 0; if (!sraf) sraf = requestAnimationFrame(sloop); };
    sp.set = function (x, y) { sp.x = sp.tx = x; sp.y = sp.ty = y || 0; sp.vx = sp.vy = 0; sp.apply(sp.x, sp.y); };
    springs.push(sp); return sp;
  }
  function sloop(t) {
    var dt = Math.min(0.032, slast ? (t - slast) / 1000 : 0.016); slast = t; var moving = false;
    springs.forEach(function (sp) {
      if (sp.x === sp.tx && sp.y === sp.ty && !sp.vx && !sp.vy) return;
      sp.vx += (sp.k * (sp.tx - sp.x) - sp.d * sp.vx) * dt; sp.vy += (sp.k * (sp.ty - sp.y) - sp.d * sp.vy) * dt;
      sp.x += sp.vx * dt; sp.y += sp.vy * dt;
      if (Math.abs(sp.tx - sp.x) > 0.01 || Math.abs(sp.ty - sp.y) > 0.01 || Math.abs(sp.vx) > 0.01 || Math.abs(sp.vy) > 0.01) moving = true;
      else { sp.x = sp.tx; sp.y = sp.ty; sp.vx = sp.vy = 0; }
      sp.apply(sp.x, sp.y);
    });
    if (moving) sraf = requestAnimationFrame(sloop); else { sraf = 0; slast = 0; }
  }

  var mouse = { x: -9999, y: -9999, on: false, moved: false };
  if (fine && !reduce) {
    // a sombra das letras segue a luz do mouse — aplicada só nos títulos que estão na tela
    // (mudar a variável na raiz recalculava a página inteira a cada quadro)
    var lit = $$(".h-xl, .stat__num, .manifesto, .tile h3, .journey__count b, .closing__title, .hero__title").map(function (el) { return { el: el, vis: !io, sx: "", sy: "" }; });
    var lx = "0.0", ly = "0.0";
    var paintLit = function (o) { if (o.sx !== lx) { o.el.style.setProperty("--sx", lx); o.sx = lx; } if (o.sy !== ly) { o.el.style.setProperty("--sy", ly); o.sy = ly; } };
    var light = Spring(function (x, y) { lx = x.toFixed(1); ly = y.toFixed(1); for (var i = 0; i < lit.length; i++) if (lit[i].vis) paintLit(lit[i]); }, 60, 14);
    if (io) {
      var litIO = new IntersectionObserver(function (es) { es.forEach(function (e) { var o = e.target._lit; o.vis = e.isIntersecting; if (o.vis) paintLit(o); }); }, { rootMargin: "80px" });
      lit.forEach(function (o) { o.el._lit = o; litIO.observe(o.el); });
    }
    document.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; mouse.moved = true;
      light.to((0.5 - e.clientX / vw) * 26, (0.5 - e.clientY / vh) * 14);
    }, { passive: true });
    document.addEventListener("pointerleave", function () { mouse.on = false; mouse.moved = true; mouse.x = mouse.y = -9999; });
    // botões magnéticos
    $$("[data-magnetic]").forEach(function (b) {
      var m = Spring(function (x, y) { b.style.translate = x.toFixed(2) + "px " + y.toFixed(2) + "px"; }, 260, 20);
      b.addEventListener("pointermove", function (e) { var r = b.getBoundingClientRect(); m.to((e.clientX - r.left - r.width / 2) * 0.16, (e.clientY - r.top - r.height / 2) * 0.3); });
      b.addEventListener("pointerleave", function () { m.to(0, 0); });
    });
    // assinatura CIEQ | ESALQ
    $$("[data-tilt-soft]").forEach(function (el) {
      var t = Spring(function (x, y) { el.style.transform = (x || y) ? "perspective(900px) rotateY(" + (x * 7).toFixed(2) + "deg) rotateX(" + (y * -7).toFixed(2) + "deg)" : ""; }, 140, 18);
      el.addEventListener("pointermove", function (e) { var r = el.getBoundingClientRect(); t.to((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5); });
      el.addEventListener("pointerleave", function () { t.to(0, 0); });
    });
    // folhas do estudo inclinam com o mouse
    var stack = $("[data-stack]");
    if (stack) {
      var st3 = Spring(function (x, y) { stack.style.transform = (x || y) ? "perspective(1200px) rotateY(" + (x * 10).toFixed(2) + "deg) rotateX(" + (y * -8).toFixed(2) + "deg)" : ""; }, 120, 16);
      stack.addEventListener("pointermove", function (e) { var r = stack.getBoundingClientRect(); st3.to((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5); });
      stack.addEventListener("pointerleave", function () { st3.to(0, 0); });
    }
  }
  // reflexo que segue o mouse
  $$("[data-glow]").forEach(function (el) {
    el.addEventListener("pointermove", function (e) { var r = el.getBoundingClientRect(); el.style.setProperty("--gx", (e.clientX - r.left) + "px"); el.style.setProperty("--gy", (e.clientY - r.top) + "px"); });
  });

  /* ---------- letras vivas: peso variável perto do mouse ---------- */
  function measureLive(L) {
    L.el.classList.remove("is-live");
    L.words.forEach(function (w) { w.style.width = ""; });
    var widths = L.words.map(function (w) { return w.getBoundingClientRect().width; });
    L.words.forEach(function (w, i) { w.style.width = widths[i].toFixed(2) + "px"; });
    var R = L.el.getBoundingClientRect();
    L.chars.forEach(function (c) { var r = c.getBoundingClientRect(); c._x = r.left + r.width / 2 - R.left; c._y = r.top + r.height / 2 - R.top; c._k = c._k || 0; });
    L.rad = clamp(parseFloat(getComputedStyle(L.el).fontSize) * 2.1, 90, 260);
    L.el.classList.add("is-live");
    L.ready = true;
  }
  var liveOn = fine && !reduce && liveRoots.length;
  if (liveOn) {
    var measureAll = function () { liveRoots.forEach(function (L) { if (L.armed) measureLive(L); }); };
    liveRoots.forEach(function (L) {
      L.ready = false;
      var arm = function () { L.armed = true; measureLive(L); };
      if (L.delay) {
        // espera a entrada (máscara) terminar antes de medir
        var mo = new MutationObserver(function () { if (L.el.classList.contains("is-in")) { mo.disconnect(); setTimeout(arm, L.delay); } });
        mo.observe(L.el, { attributes: true, attributeFilter: ["class"] });
        if (L.el.classList.contains("is-in")) { mo.disconnect(); setTimeout(arm, L.delay); }
      } else setTimeout(arm, 600);
      if (io) new IntersectionObserver(function (es) { L.vis = es[0].isIntersecting; }, { rootMargin: "120px" }).observe(L.el);
      else L.vis = true;
    });
    var rt = 0;
    window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(measureAll, 220); });
    if (document.fonts) {
      if (document.fonts.ready) document.fonts.ready.then(function () { setTimeout(measureAll, 50); });
      if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { setTimeout(measureAll, 50); });
    }
  }
  var liveHot = false;
  // fase de leitura: posição de cada título na tela
  function readLive() {
    var out = [];
    for (var n = 0; n < liveRoots.length; n++) {
      var L = liveRoots[n];
      if (!L.ready || !L.vis) continue;
      var R = L.el.getBoundingClientRect(), rad = L.rad;
      var near = mouse.on && mouse.x > R.left - rad && mouse.x < R.right + rad && mouse.y > R.top - rad && mouse.y < R.bottom + rad;
      if (near || L.hot) out.push({ L: L, R: R, near: near });
    }
    return out;
  }
  // fase de escrita: peso de cada letra
  function writeLive(list) {
    liveHot = false;
    for (var n = 0; n < list.length; n++) {
      var L = list[n].L, R = list[n].R, near = list[n].near, rad = L.rad;
      var any = false;
      for (var i = 0; i < L.chars.length; i++) {
        var c = L.chars[i], target = 0;
        if (near) {
          var dx = mouse.x - (R.left + c._x), dy = (mouse.y - (R.top + c._y)) * 1.3, d = Math.sqrt(dx * dx + dy * dy);
          if (d < rad) { target = 1 - d / rad; target = target * target * (3 - 2 * target); }
        }
        var k = c._k + (target - c._k) * 0.16;
        if (Math.abs(k - c._k) > 0.002 || (target === 0 && c._k !== 0)) {
          if (target === 0 && k < 0.01) { k = 0; c.style.removeProperty("--k"); }
          else c.style.setProperty("--k", k.toFixed(3));
          c._k = k;
        }
        if (k > 0) any = true;
      }
      L.hot = any; if (any) liveHot = true;
    }
  }

  /* =========================================================
     RELEVO TOPOGRÁFICO (linhas de nível desenhadas uma vez)
     ========================================================= */
  function topoLines(stroke, accent) {
    var S = 1104, cell = 8, n = S / cell, N = n + 1, scale = 1; // linhas finas e translúcidas: 1x basta (4x menos pixels)
    var seed = 20260; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    var octs = [{ P: 3, a: 1 }, { P: 6, a: 0.42 }, { P: 12, a: 0.16 }];
    octs.forEach(function (o) { o.v = []; for (var i = 0; i < o.P * o.P; i++) o.v.push(rnd()); });
    function noise(u, v) {
      var s = 0, tot = 0;
      for (var q = 0; q < octs.length; q++) {
        var o = octs[q], X = u * o.P, Y = v * o.P, xi = Math.floor(X), yi = Math.floor(Y), fx = X - xi, fy = Y - yi;
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
        var x0 = ((xi % o.P) + o.P) % o.P, x1 = (x0 + 1) % o.P, y0 = ((yi % o.P) + o.P) % o.P, y1 = (y0 + 1) % o.P;
        var a = o.v[y0 * o.P + x0], b = o.v[y0 * o.P + x1], c = o.v[y1 * o.P + x0], d = o.v[y1 * o.P + x1];
        s += o.a * ((a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy); tot += o.a;
      }
      return s / tot;
    }
    var F = new Float32Array(N * N), i, j;
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) F[j * N + i] = noise((i % n) / n, (j % n) / n);
    var cv = document.createElement("canvas"); cv.width = cv.height = S * scale;
    var x = cv.getContext("2d"); x.scale(scale, scale); x.lineWidth = 1; x.lineJoin = x.lineCap = "round";
    var lv = 0;
    for (var L = 0.22; L < 0.8; L += 0.034) {
      lv++;
      x.strokeStyle = lv % 5 === 0 ? accent : stroke;
      x.beginPath();
      for (j = 0; j < n; j++) for (i = 0; i < n; i++) {
        var a = F[j * N + i], b = F[j * N + i + 1], c = F[(j + 1) * N + i + 1], d = F[(j + 1) * N + i];
        var idx = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (c > L ? 2 : 0) | (d > L ? 1 : 0);
        if (idx === 0 || idx === 15) continue;
        var T = [i + (L - a) / (b - a), j], Rr = [i + 1, j + (L - b) / (c - b)], B = [i + (L - d) / (c - d), j + 1], Lf = [i, j + (L - a) / (d - a)];
        var segs;
        switch (idx) {
          case 1: case 14: segs = [Lf, B]; break;
          case 2: case 13: segs = [B, Rr]; break;
          case 3: case 12: segs = [Lf, Rr]; break;
          case 4: case 11: segs = [T, Rr]; break;
          case 5: segs = [Lf, T, B, Rr]; break;
          case 6: case 9: segs = [T, B]; break;
          case 7: case 8: segs = [Lf, T]; break;
          case 10: segs = [T, Rr, Lf, B]; break;
        }
        for (var s = 0; s < segs.length; s += 2) { x.moveTo(segs[s][0] * cell, segs[s][1] * cell); x.lineTo(segs[s + 1][0] * cell, segs[s + 1][1] * cell); }
      }
      x.stroke();
    }
    return "url(" + cv.toDataURL("image/png") + ")";
  }
  // camada do relevo em cada seção, movida só com transform (sem repintar a seção)
  var topoLayers = $$(".topo").map(function (sec) {
    var bg = document.createElement("div"); bg.className = "topo__bg"; bg.setAttribute("aria-hidden", "true");
    var i = document.createElement("i"); bg.appendChild(i); sec.insertBefore(bg, sec.firstChild);
    return { sec: sec, layer: i, y: null };
  });
  setTimeout(function () {
    try {
      var rs = document.documentElement.style;
      rs.setProperty("--topo-d", topoLines("rgba(140,190,225,.075)", "rgba(63,214,139,.16)"));
      rs.setProperty("--topo-l", topoLines("rgba(8,29,52,.06)", "rgba(21,152,90,.16)"));
    } catch (err) { /* sem relevo, sem problema */ }
  }, 60);

  /* ---------- abertura ---------- */
  var hero = $("[data-hero]"), heroStage = $("[data-hero-stage]"), heroMedia = $("[data-hero-media]"), heroPhoto = $("[data-hero-photo]");
  var heroContent = $("[data-hero-content]"), heroStrip = $("[data-hero-strip]"), fog = $("[data-fog]");

  /* ---------- campos de pontos (cartões do setor): do caos à ordem ----------
   * Cada cartão mostra o problema em movimento (pontos soltos, ligações que se
   * rompem, formas sem padrão, sinais que caem). Ao passar o mouse — e sozinho,
   * em ciclos, no celular — os pontos se organizam: é a proposta do CIEQ. */
  var FG = [63, 214, 139], FM = [160, 240, 200], FB = [140, 190, 225];
  function mixc(a, b, k, al) { return "rgba(" + Math.round(a[0] + (b[0] - a[0]) * k) + "," + Math.round(a[1] + (b[1] - a[1]) * k) + "," + Math.round(a[2] + (b[2] - a[2]) * k) + "," + clamp(al, 0, 1).toFixed(3) + ")"; }
  function ease(k) { return k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k); }
  function Field(canvas, idx) {
    var card = canvas.closest("[data-frag]") || canvas.parentNode;
    var type = canvas.getAttribute("data-field"), ctx = canvas.getContext("2d");
    var W = 0, H = 0, pts = [], links = [], grid = null, cell = 20, base = 0;
    var t = idx * 3.1, h = 0, goal = 0, visible = false, raf = 0, lastT = 0, introAt = 0;
    var over = false, mx = -999, my = -999;
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function free(tx, ty) { return { x: rnd(0, W), y: rnd(0, H), vx: rnd(-.25, .25), vy: rnd(-.25, .25), r: rnd(.8, 2.2), p: rnd(0, 6.28), s: rnd(.5, 2), rot: rnd(0, 6.28), k: Math.floor(rnd(0, 3)), tx: tx, ty: ty, d: Math.random() }; }
    // área onde os pontos se organizam: acima do título
    function build() {
      var x0 = W * .12, x1 = W * .88, y0 = H * .2, y1 = H * .62, bw = x1 - x0, bh = y1 - y0, i, a, n;
      pts = []; links = []; grid = null;
      if (type === "rain") {
        n = W < 240 ? 14 : 20; cell = bw / n; base = y1 + H * .02;
        for (i = 0; i < n; i++) {
          a = free(x0 + (i + .5) * cell, 0); a.cx = (i + .5) * W / n; a.y = rnd(-H * .4, H);
          a.top = base - (bh + H * .02) * (.16 + .84 * Math.pow(i / (n - 1), 1.3)); // barras em alta
          pts.push(a);
        }
      } else if (type === "links") {
        // ordem: um núcleo, um anel de 8 e outro de 16 — tudo ligado ao centro
        var cx = x0 + bw / 2, cy = y0 + bh / 2, R = Math.min(bw, bh) / 2;
        cell = R / 3;
        pts.push(free(cx, cy));
        for (i = 0; i < 8; i++) { a = i / 8 * 6.2832 - 1.5708; pts.push(free(cx + Math.cos(a) * R * .5, cy + Math.sin(a) * R * .5)); }
        for (i = 0; i < 16; i++) { a = i / 16 * 6.2832 - 1.5708 - .19635; pts.push(free(cx + Math.cos(a) * R, cy + Math.sin(a) * R)); }
        for (i = 1; i <= 8; i++) links.push([0, i], [i, i % 8 + 1], [i, 9 + (i - 1) * 2], [i, 10 + (i - 1) * 2]);
        for (i = 0; i < 16; i++) links.push([9 + i, 9 + (i + 1) % 16]);
      } else {
        // ordem: uma tabela de pontos alinhados
        n = W < 240 ? 48 : 80;
        var cols = Math.max(4, Math.round(Math.sqrt(n * bw / bh))), rows = Math.ceil(n / cols);
        cell = Math.min(bw / cols, bh / rows);
        var gx0 = x0 + (bw - cell * (cols - 1)) / 2, gy0 = y0 + (bh - cell * (rows - 1)) / 2;
        grid = { x0: gx0, y0: gy0, cols: cols, rows: rows };
        for (i = 0; i < cols * rows; i++) pts.push(free(gx0 + (i % cols) * cell, gy0 + Math.floor(i / cols) * cell));
      }
    }
    function fade(y) { return clamp((H * .92 - y) / (H * .22), .12, 1); } // pontos somem perto do título
    function glow(x, y) {
      if (!over || h < .02) return 0;
      var dx = x - mx, dy = y - my, d = Math.sqrt(dx * dx + dy * dy), R = Math.max(42, cell * 3);
      return d < R ? (1 - d / R) * h : 0;
    }
    function dot(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); }

    function draw(dt) {
      ctx.clearRect(0, 0, W, H);
      var i, j, a, b, e, x, y, al, gl, r, n = pts.length, sp = dt * 60, m = 1 - h;
      // movimento livre (caos): desacelera conforme os pontos se organizam
      if (type !== "rain") for (i = 0; i < n; i++) {
        a = pts[i]; a.x += a.vx * sp * m; a.y += a.vy * sp * m;
        if (type === "noise") { a.x += Math.sin(t * 2 + a.p) * .6 * sp * m; a.y += Math.cos(t * 1.7 + a.p) * .6 * sp * m; a.rot += .012 * sp * (a.k - 1); }
        if (a.x < -4) a.x += W + 8; else if (a.x > W + 4) a.x -= W + 8;
        if (a.y < -4) a.y += H + 8; else if (a.y > H + 4) a.y -= H + 8;
      }

      if (type === "scatter" || type === "noise") {
        if (grid && h > .01) {
          // linhas da tabela
          ctx.strokeStyle = "rgba(63,214,139," + (.12 * h).toFixed(3) + ")"; ctx.lineWidth = 1; ctx.beginPath();
          var gx1 = grid.x0 + (grid.cols - 1) * cell, gy1 = grid.y0 + (grid.rows - 1) * cell, hc = cell / 2;
          for (i = 0; i < grid.rows; i++) { y = grid.y0 + i * cell; ctx.moveTo(grid.x0 - hc, y); ctx.lineTo(grid.x0 - hc + (gx1 - grid.x0 + cell) * h, y); }
          if (type === "scatter") for (i = 0; i < grid.cols; i++) { x = grid.x0 + i * cell; ctx.moveTo(x, grid.y0 - hc); ctx.lineTo(x, grid.y0 - hc + (gy1 - grid.y0 + cell) * h); }
          ctx.stroke();
        }
        for (i = 0; i < n; i++) {
          a = pts[i]; e = ease(h * 1.6 - a.d * .6);
          x = a.x + (a.tx - a.x) * e; y = a.y + (a.ty - a.y) * e;
          var tw = .45 + .55 * Math.abs(Math.sin(t * a.s + a.p)), wave = .55 + .45 * Math.sin(t * 3 - a.tx * .045 - a.ty * .02);
          gl = glow(x, y);
          if (type === "scatter") {
            al = (tw + (wave - tw) * e) * fade(y);
            ctx.fillStyle = mixc(FM, FG, e, al + gl);
            dot(x, y, a.r + (1.8 - a.r) * e + gl * 1.6);
          } else {
            // formas e tamanhos diferentes viram quadrados iguais
            if (e < 1) {
              var rr = a.r * (1 + 1.5 * Math.abs(Math.sin(t + a.p))) + .4, c = Math.cos(a.rot), s = Math.sin(a.rot);
              ctx.fillStyle = mixc(a.k === 0 ? FB : FM, FG, e, tw * (1 - e) * fade(y));
              if (a.k === 0) dot(x, y, rr);
              else {
                var q = a.k === 1 ? 4 : 3, rad = rr * (a.k === 1 ? 1.25 : 1.5);
                ctx.beginPath();
                for (j = 0; j < q; j++) { var an = j / q * 6.2832 + .785; var px = Math.cos(an) * rad, py = Math.sin(an) * rad; ctx[j ? "lineTo" : "moveTo"](x + px * c - py * s, y + px * s + py * c); }
                ctx.closePath(); ctx.fill();
              }
            }
            if (e > 0) {
              var sq = cell * .17 + gl * 2.2;
              ctx.fillStyle = mixc(FG, FG, 1, (.55 + .4 * wave) * e + gl);
              ctx.fillRect(x - sq, y - sq, sq * 2, sq * 2);
            }
          }
        }
      } else if (type === "links") {
        var P = [];
        for (i = 0; i < n; i++) { a = pts[i]; e = ease(h * 1.6 - a.d * .6); P.push([a.x + (a.tx - a.x) * e, a.y + (a.ty - a.y) * e, e]); }
        ctx.lineWidth = .8;
        if (h < .99) {
          // "desconectadas": as ligações piscam e se rompem
          var maxd = Math.max(70, W * .26);
          for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
            var dx = P[i][0] - P[j][0], dy = P[i][1] - P[j][1], dd = dx * dx + dy * dy;
            if (dd > maxd * maxd) continue;
            al = (1 - Math.sqrt(dd) / maxd) * .7 * Math.max(0, Math.sin(t * 1.3 + i * .7)) * m * fade(P[i][1]);
            if (al < .01) continue;
            ctx.strokeStyle = "rgba(63,214,139," + al.toFixed(3) + ")"; ctx.beginPath(); ctx.moveTo(P[i][0], P[i][1]); ctx.lineTo(P[j][0], P[j][1]); ctx.stroke();
          }
        }
        if (h > .01) {
          // conectadas: rede estável com dados circulando até o núcleo
          ctx.strokeStyle = "rgba(63,214,139," + (.42 * h).toFixed(3) + ")"; ctx.lineWidth = 1; ctx.beginPath();
          for (i = 0; i < links.length; i++) { a = P[links[i][0]]; b = P[links[i][1]]; ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
          ctx.stroke();
          ctx.fillStyle = "rgba(217,255,234," + (.9 * h).toFixed(3) + ")";
          for (i = 0; i < links.length; i++) {
            var f = (t * .45 + i * .173) % 1; a = P[links[i][1]]; b = P[links[i][0]];
            dot(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 1.3);
          }
          var C = P[0], pr = (t * .6) % 1;
          ctx.strokeStyle = "rgba(63,214,139," + (.6 * h * (1 - pr)).toFixed(3) + ")"; ctx.beginPath(); ctx.arc(C[0], C[1], 6 + pr * cell * 1.4, 0, 6.2832); ctx.stroke();
        }
        for (i = 0; i < n; i++) {
          a = pts[i]; e = P[i][2]; x = P[i][0]; y = P[i][1]; gl = glow(x, y);
          var tw2 = .45 + .55 * Math.abs(Math.sin(t * a.s + a.p));
          ctx.fillStyle = i === 0 && e > .5 ? "rgba(217,255,234," + (.6 + .4 * e).toFixed(3) + ")" : mixc(FM, FG, e, (tw2 + (.95 - tw2) * e) * fade(y) + gl);
          dot(x, y, a.r + ((i === 0 ? 4.4 : 2.3) - a.r) * e + gl * 1.6);
        }
      } else {
        // "baixa inteligência": sinais caem e se perdem; organizados, viram barras em alta
        var bwid = cell * .5, tops = [];
        ctx.lineCap = "butt";
        for (i = 0; i < n; i++) {
          a = pts[i]; e = ease(h * 1.6 - a.d * .6);
          var len = H * (.2 + .4 * Math.abs(Math.sin(a.p)));
          a.y += a.s * 1.4 * sp * Math.max(.15, m);
          if (a.y - len > H) { a.y = -10; a.p = rnd(0, 6.28); }
          var oy0 = a.top + Math.sin(t * 1.6 + i * .7) * H * .012;
          x = a.cx + (a.tx - a.cx) * e;
          var y0 = (a.y - len) + (oy0 - (a.y - len)) * e, y1 = a.y + (base - a.y) * e;
          var g = ctx.createLinearGradient(x, y0, x, y1 + .01);
          g.addColorStop(0, "rgba(63,214,139," + (.95 * e).toFixed(3) + ")");
          g.addColorStop(1, "rgba(63,214,139," + ((.8 * (1 - e) + .22 * e) * fade(a.y)).toFixed(3) + ")");
          ctx.strokeStyle = g; ctx.lineWidth = 1.2 + (bwid - 1.2) * e;
          ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
          var hy = y1 + (y0 - y1) * e; gl = glow(x, hy);
          ctx.fillStyle = "rgba(200,255,225," + clamp(.95 * fade(hy) + gl, 0, 1).toFixed(3) + ")";
          dot(x, hy, 1.1 + .5 * e + gl * 1.6);
          tops.push([x, y0]);
        }
        if (h > .01) {
          var xa = tops[0][0] - cell * .5, xb = tops[n - 1][0] + cell * .5;
          ctx.strokeStyle = "rgba(140,190,225," + (.3 * h).toFixed(3) + ")"; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(xa, base + .5); ctx.lineTo(xa + (xb - xa) * h, base + .5); ctx.stroke();
          ctx.strokeStyle = "rgba(217,255,234," + (.75 * h).toFixed(3) + ")"; ctx.lineWidth = 1.4; ctx.lineJoin = "round";
          ctx.beginPath();
          for (i = 0; i < n; i++) { y = tops[i][1] - cell * .6; if (i) ctx.lineTo(tops[i][0], y); else ctx.moveTo(tops[i][0], y); }
          ctx.stroke();
          var fp = ((t * .16) % 1) * (n - 1), fi = Math.floor(fp), ff = fp - fi, A = tops[fi], B = tops[Math.min(n - 1, fi + 1)];
          ctx.fillStyle = "rgba(63,214,139," + (.25 * h).toFixed(3) + ")"; dot(A[0] + (B[0] - A[0]) * ff, A[1] + (B[1] - A[1]) * ff - cell * .6, 6);
          ctx.fillStyle = "rgba(217,255,234," + h.toFixed(3) + ")"; dot(A[0] + (B[0] - A[0]) * ff, A[1] + (B[1] - A[1]) * ff - cell * .6, 2.4);
        }
      }
    }

    function frame(now) {
      var dt = lastT ? Math.min(.05, (now - lastT) / 1000) : .016; lastT = now; t += dt;
      // meta: mouse em cima (computador), ciclos automáticos (celular) ou a demonstração inicial
      var g = over ? 1 : !fine ? (((now / 1000 + idx * 1.25) % 7.2) > 3.6 ? 1 : 0) : (introAt && now > introAt && now < introAt + 2000 ? 1 : 0);
      if (g !== goal) { goal = g; card.classList.toggle("is-order", !!g); }
      h += (goal - h) * (1 - Math.exp(-dt * 3));
      if (Math.abs(goal - h) < .002) h = goal;
      draw(dt);
      if (visible && !reduce) raf = requestAnimationFrame(frame); else { raf = 0; lastT = 0; }
    }
    function size() {
      var dpr = Math.min(1.5, window.devicePixelRatio || 1), w = canvas.clientWidth, hh = canvas.clientHeight;
      if (!w || !hh || (w === W && hh === H)) return;
      W = w; H = hh; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }
    if (fine) {
      card.addEventListener("pointerenter", function () {
        over = true;
        if (reduce) { h = goal = 1; card.classList.add("is-order"); draw(0); }
        else if (!raf && visible) raf = requestAnimationFrame(frame);
      });
      card.addEventListener("pointerleave", function () {
        over = false; mx = my = -999;
        if (reduce) { h = goal = 0; card.classList.remove("is-order"); draw(0); }
      });
      card.addEventListener("pointermove", function (e) { var r = canvas.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
    }
    size(); draw(0);
    window.addEventListener("resize", function () { size(); if (!raf) draw(0); });
    if (io) new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (!visible) return;
      if (fine && !introAt && !reduce) introAt = performance.now() + 500 + idx * 420; // mostra uma vez a organização, cartão a cartão
      if (!raf && !reduce) raf = requestAnimationFrame(frame);
    }).observe(canvas);
    else { visible = true; if (!reduce) raf = requestAnimationFrame(frame); }
  }
  $$("canvas[data-field]").forEach(function (c, i) { Field(c, i); });

  /* ---------- pilares: fios do encaixe ---------- */
  var pillars = $("[data-assemble]"), qw = $("[data-quadwires]");
  if (qw) {
    qw.setAttribute("viewBox", "0 0 100 100"); qw.setAttribute("preserveAspectRatio", "none");
    var d = ["M50 50 H0", "M50 50 H100", "M50 50 V0", "M50 50 V100"], html = "";
    d.forEach(function (p, i) { html += '<path class="wb" d="' + p + '"/><path class="wp' + (i % 2 ? " late" : "") + '" d="' + p + '" pathLength="100"/>'; });
    qw.innerHTML = html;
  }

  /* ---------- contorno com recorte no canto (Lando Norris) ----------
   * O recorte do canto inferior direito acompanha o tamanho do rótulo,
   * então o desenho é refeito quando o card muda de tamanho. */
  function roundPoly(P, R) {
    var n = P.length, d = "";
    for (var i = 0; i < n; i++) {
      var p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n];
      var ax = p0[0] - p1[0], ay = p0[1] - p1[1], la = Math.sqrt(ax * ax + ay * ay) || 1;
      var bx = p2[0] - p1[0], by = p2[1] - p1[1], lb = Math.sqrt(bx * bx + by * by) || 1;
      var r = Math.min(R[i], la / 2, lb / 2);
      d += (i ? "L" : "M") + (p1[0] + ax / la * r).toFixed(1) + " " + (p1[1] + ay / la * r).toFixed(1) +
        "Q" + p1[0].toFixed(1) + " " + p1[1].toFixed(1) + " " + (p1[0] + bx / lb * r).toFixed(1) + " " + (p1[1] + by / lb * r).toFixed(1);
    }
    return d + "Z";
  }
  // mesmo contorno, recuado g px para dentro (recorte da foto)
  function insetPoly(P, g) {
    var n = P.length, out = [];
    function line(a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy) || 1; return { x: a[0] - dy / l * g, y: a[1] + dx / l * g, dx: dx, dy: dy }; }
    for (var i = 0; i < n; i++) {
      var A = line(P[(i - 1 + n) % n], P[i]), B = line(P[i], P[(i + 1) % n]), den = A.dx * B.dy - A.dy * B.dx;
      if (Math.abs(den) < 1e-6) { out.push([B.x, B.y]); continue; }
      var t = ((B.x - A.x) * B.dy - (B.y - A.y) * B.dx) / den;
      out.push([A.x + A.dx * t, A.y + A.dy * t]);
    }
    return out;
  }
  var frames = $$("[data-frame]").map(function (el) { return { el: el, svg: $(".nf", el), path: $(".nf path", el), lab: $(".nf__label", el), clip: $("[data-clip]", el), key: "" }; });
  function drawFrame(f) {
    var el = f.el, W = el.offsetWidth, H = el.offsetHeight;
    if (!W || !H || !f.path) return;
    // largura real do texto do rótulo (uma linha quebrada ainda ocupa a caixa inteira)
    var lw = 0, lh = f.lab ? f.lab.offsetHeight : 0;
    if (f.lab) {
      var box = el.getBoundingClientRect(), left = box.right, rg = document.createRange();
      rg.selectNodeContents(f.lab);
      var rs = rg.getClientRects();
      for (var i = 0; i < rs.length; i++) if (rs[i].width > 1) left = Math.min(left, rs[i].left);
      if (rg.detach) rg.detach();
      lw = Math.round(box.right - left);
    }
    var key = W + "x" + H + ":" + lw + "x" + lh; if (key === f.key) return; f.key = key;
    var s = 0.6, r = 14, P, R;
    if (f.lab) {
      var nh = Math.max(46, Math.round(lh + 24)), dg = Math.round(Math.min(38, nh * 0.7));
      var xn = Math.max(r * 2 + 8, W - lw - 16 - dg);
      el.style.setProperty("--nh", nh + "px"); el.style.setProperty("--lb", ((nh - lh) / 2).toFixed(1) + "px");
      P = [[s, s], [W - s, s], [W - s, H - nh], [xn + dg, H - nh], [xn, H - s], [s, H - s]];
      R = [r, r, r, 10, 10, r];
    } else { P = [[s, s], [W - s, s], [W - s, H - s], [s, H - s]]; R = [r, r, r, r]; }
    f.svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    f.path.setAttribute("d", roundPoly(P, R));
    if (f.clip) {
      var cp = "path('" + roundPoly(insetPoly(P, 9), R.map(function (v) { return Math.max(5, v - 5); })) + "')";
      f.clip.style.webkitClipPath = cp; f.clip.style.clipPath = cp;
    }
    el.classList.add("is-framed");
  }
  function drawFrames() { frames.forEach(drawFrame); }
  if (frames.length) {
    drawFrames();
    if ("ResizeObserver" in window) { var fro = new ResizeObserver(function (es) { es.forEach(function (e) { drawFrame(e.target._frame); }); }); frames.forEach(function (f) { f.el._frame = f; fro.observe(f.el); }); }
    else window.addEventListener("resize", drawFrames);
    window.addEventListener("load", drawFrames);
    if (document.fonts) {
      if (document.fonts.ready) document.fonts.ready.then(drawFrames);
      if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { frames.forEach(function (f) { f.key = ""; }); drawFrames(); });
    }
  }
  // carrossel da governança (telas estreitas): barra de progresso do arraste
  var gList = $("[data-gcards]"), gTrack = $("[data-gtrack]");
  if (gList && gTrack) {
    var gProg = function () { var sw = gList.scrollWidth, cw = gList.clientWidth, m = sw - cw; gTrack.style.transform = "scaleX(" + (m > 0 ? cw / sw + (1 - cw / sw) * gList.scrollLeft / m : 1).toFixed(3) + ")"; };
    gList.addEventListener("scroll", gProg, { passive: true }); window.addEventListener("resize", gProg); gProg();
  }

  /* =========================================================
     GLOBO REALISTA (WebGL) — imagens NASA Blue Marble / Black Marble
     ========================================================= */
  function Earth(root) {
    var cgl = $(".earth__gl", root), cfx = $(".earth__fx", root), fx = cfx.getContext("2d");
    var glow = null; // brilho pré-desenhado dos pontos (no lugar de shadowBlur, que é caro)
    var R0 = Math.PI / 180, RAD = 0.84;
    var view = { lon: -50 * R0, lat: -14 * R0 }, base = { lon: -50 * R0, lat: -14 * R0 };
    var off = { lon: 0, lat: 0 }, vel = 0, drag = null, t = 0, visible = false, raf = 0, S = 0, dpr = 1;
    var hub = { lat: -22.73 * R0, lon: -47.65 * R0 }; // Piracicaba
    var dests = [[-34.6, -58.4], [-33.45, -70.66], [-12.05, -77.04], [4.71, -74.07], [19.43, -99.13], [-34.9, -56.16], [-25.26, -57.58], [-16.5, -68.15], [-0.18, -78.47], [10.48, -66.9], [-15.79, -47.88], [-3.12, -60.02], [-8.05, -34.9], [38.72, -9.14]].map(function (p) { return { lat: p[0] * R0, lon: p[1] * R0 }; });
    var gl = null, prog = null, uni = {}, texReady = false, fallback = null;

    function sunDir() { return [-0.8, 0.26, 0.54]; }

    function proj(lat, lon, h) {
      var cp = Math.cos(view.lat), sp = Math.sin(view.lat), cl = Math.cos(lat), dl = lon - view.lon;
      var x = cl * Math.sin(dl), y = cp * Math.sin(lat) - sp * cl * Math.cos(dl), z = sp * Math.sin(lat) + cp * cl * Math.cos(dl);
      var Rp = RAD * S / 2; h = h || 1;
      return { x: S / 2 + x * h * Rp, y: S / 2 - y * h * Rp, z: z, vis: z > 0 || (x * x + y * y) * h * h > 1 };
    }
    function slerp(a, b, f) {
      var ax = Math.cos(a.lat) * Math.cos(a.lon), ay = Math.cos(a.lat) * Math.sin(a.lon), az = Math.sin(a.lat);
      var bx = Math.cos(b.lat) * Math.cos(b.lon), by = Math.cos(b.lat) * Math.sin(b.lon), bz = Math.sin(b.lat);
      var d = Math.acos(clamp(ax * bx + ay * by + az * bz, -1, 1)) || 1e-6, s = Math.sin(d);
      var k1 = Math.sin((1 - f) * d) / s, k2 = Math.sin(f * d) / s;
      var x = k1 * ax + k2 * bx, y = k1 * ay + k2 * by, z = k1 * az + k2 * bz;
      return { lat: Math.asin(clamp(z, -1, 1)), lon: Math.atan2(y, x), d: d };
    }

    var VS = "attribute vec2 aP; varying vec2 vP; void main(){ vP = aP; gl_Position = vec4(aP, 0.0, 1.0); }";
    var FS = [
      "precision highp float;",
      "uniform sampler2D uDay, uNight, uWater, uClouds;",
      "uniform vec2 uView; uniform float uTime, uRad, uPx; uniform vec3 uSun;",
      "varying vec2 vP;",
      "const float PI = 3.14159265;",
      "vec4 T(sampler2D s, vec2 uv, vec2 gx, vec2 gy){ return TEXGRAD; }",
      "void main(){",
      "  vec2 p = vP / uRad; float r = length(p);",
      "  vec3 sun = normalize(uSun); vec3 atmo = vec3(0.36, 0.66, 1.0);",
      "  float dd = max(r - 1.0, 0.0);",
      "  float glow = exp(-dd * 11.0) * 0.5 + exp(-dd * 40.0) * 0.5;",
      "  vec2 dir = r > 0.0 ? p / r : vec2(0.0);",
      "  float lit = 0.25 + 0.75 * clamp(dot(dir, normalize(sun.xy)) * 0.6 + 0.55, 0.0, 1.0);",
      "  float ha = glow * lit * smoothstep(1.55, 1.0, r) * 0.95;",
      "  vec4 halo = vec4(atmo * ha, ha);",
      "  if (r >= 1.0) { gl_FragColor = halo; return; }",
      "  float z = sqrt(1.0 - r * r); vec3 n = vec3(p, z);",
      "  float c0 = cos(uView.y), s0 = sin(uView.y);",
      "  float lat = asin(clamp(n.y * c0 + n.z * s0, -1.0, 1.0));",
      "  float lon = uView.x + atan(n.x, n.z * c0 - n.y * s0);",
      "  float u = lon / (2.0 * PI) + 0.5, v = 0.5 - lat / PI;",
      "  vec2 uvA = vec2(fract(u), v), uvB = vec2(fract(u + 0.5) - 0.5, v);",
      "  vec2 dxA = DFDX(uvA), dyA = DFDY(uvA), dxB = DFDX(uvB), dyB = DFDY(uvB);",
      "  vec2 gx = abs(dxA.x) < abs(dxB.x) ? dxA : dxB; vec2 gy = abs(dyA.x) < abs(dyB.x) ? dyA : dyB;",
      "  vec3 day = T(uDay, uvA, gx, gy).rgb;",
      "  vec3 night = T(uNight, uvA, gx, gy).rgb;",
      "  float water = T(uWater, uvA, gx, gy).r;",
      "  float cloud = T(uClouds, vec2(fract(u + uTime * 0.0035), v), gx, gy).r;",
      "  float ndl = dot(n, sun);",
      "  float dayAmt = smoothstep(-0.14, 0.24, ndl);",
      "  day = pow(day, vec3(1.08)); day = mix(day, day * vec3(0.84, 0.98, 1.1), 0.35);",
      "  vec3 col = day * (0.05 + 1.08 * clamp(ndl, 0.0, 1.0));",
      "  vec3 hv = normalize(sun + vec3(0.0, 0.0, 1.0));",
      "  col += vec3(0.85, 0.93, 1.0) * pow(max(dot(n, hv), 0.0), 70.0) * water * 0.65 * dayAmt;",
      "  vec3 lights = night * vec3(1.0, 0.8, 0.5) * 1.7;",
      "  col = mix(lights + day * 0.02, col, dayAmt);",
      "  float cl = smoothstep(0.18, 0.92, cloud) * 0.82;",
      "  col = mix(col, vec3(0.97, 0.99, 1.0) * (0.03 + 0.97 * clamp(ndl + 0.06, 0.0, 1.0)), cl * mix(0.12, 1.0, dayAmt));",
      "  float fres = pow(1.0 - z, 2.4);",
      "  col += atmo * fres * (0.18 + 0.82 * clamp(ndl + 0.35, 0.0, 1.0)) * 0.95;",
      "  col *= 1.0 - 0.18 * pow(1.0 - z, 6.0);",
      "  float e = smoothstep(1.0, 1.0 - uPx * 1.6, r);",
      "  gl_FragColor = vec4(col, 1.0) * e + halo * (1.0 - e);",
      "}"
    ].join("\n");

    function initGL() {
      var opts = { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false };
      var g2 = null;
      try { g2 = cgl.getContext("webgl2", opts); } catch (err) { g2 = null; }
      var g = g2;
      try { if (!g) g = cgl.getContext("webgl", opts) || cgl.getContext("experimental-webgl", opts); } catch (err) { g = null; }
      if (!g) return null;
      var fs, vs;
      if (g2) {
        vs = "#version 300 es\n" + VS.replace("attribute", "in").replace("varying", "out");
        fs = "#version 300 es\n" + FS.replace("varying vec2 vP;", "in vec2 vP; out vec4 fragColor;").replace(/gl_FragColor/g, "fragColor").replace("TEXGRAD", "textureGrad(s, uv, gx, gy)").replace(/DFDX/g, "dFdx").replace(/DFDY/g, "dFdy");
      } else {
        var deriv = g.getExtension("OES_standard_derivatives"), lod = g.getExtension("EXT_shader_texture_lod");
        var head = (deriv ? "#extension GL_OES_standard_derivatives : enable\n" : "") + (lod && deriv ? "#extension GL_EXT_shader_texture_lod : enable\n" : "");
        vs = VS;
        fs = head + FS.replace("TEXGRAD", lod && deriv ? "texture2DGradEXT(s, uv, gx, gy)" : "texture2D(s, uv)")
          .replace(/DFDX\((\w+)\)/g, deriv ? "dFdx($1)" : "vec2(0.0)").replace(/DFDY\((\w+)\)/g, deriv ? "dFdy($1)" : "vec2(0.0)");
      }
      function sh(type, src) { var s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) { throw new Error(g.getShaderInfoLog(s)); } return s; }
      var p = g.createProgram();
      g.attachShader(p, sh(g.VERTEX_SHADER, vs)); g.attachShader(p, sh(g.FRAGMENT_SHADER, fs)); g.linkProgram(p);
      if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p));
      g.useProgram(p);
      var buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, buf);
      g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
      var loc = g.getAttribLocation(p, "aP"); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
      ["uDay", "uNight", "uWater", "uClouds", "uView", "uTime", "uRad", "uPx", "uSun"].forEach(function (n) { uni[n] = g.getUniformLocation(p, n); });
      g.uniform1i(uni.uDay, 0); g.uniform1i(uni.uNight, 1); g.uniform1i(uni.uWater, 2); g.uniform1i(uni.uClouds, 3);
      gl = g; prog = p;
      // texturas provisórias de 1 pixel
      [[8, 29, 52], [0, 0, 0], [255, 255, 255], [0, 0, 0]].forEach(function (c, i) {
        var tx = g.createTexture(); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, tx);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([c[0], c[1], c[2], 255]));
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT);
      });
      return g;
    }

    function loadImg(src, cb, fail) {
      var im = new Image(); im.decoding = "async";
      if (!/^data:/.test(src)) im.crossOrigin = "anonymous";
      im.onload = function () { cb(im); };
      im.onerror = function () { var im2 = new Image(); im2.onload = function () { cb(im2); }; im2.onerror = fail || function () {}; im2.src = src; };
      im.src = src;
    }
    function upload(i, im) {
      var g = gl, tx = g.createTexture(), max = g.getParameter(g.MAX_TEXTURE_SIZE), src = im;
      if (im.width > max) { var c = document.createElement("canvas"); c.width = max; c.height = max / 2; c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); src = c; }
      g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, tx);
      g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); // pode falhar se a imagem vier de outro domínio
      g.generateMipmap(g.TEXTURE_2D);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      var an = g.getExtension("EXT_texture_filter_anisotropic") || g.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
      if (an) g.texParameterf(g.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, g.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    }

    // plano B sem WebGL: foto da Terra correndo dentro de uma esfera sombreada.
    // Um canvas que já tem WebGL não aceita contexto 2D, então o elemento é trocado por um novo.
    function useFallback(dayImg) {
      gl = null;
      var nc = document.createElement("canvas"); nc.className = cgl.className; nc.setAttribute("aria-hidden", "true");
      cgl.parentNode.replaceChild(nc, cgl); cgl = nc;
      var c2 = cgl.getContext("2d");
      if (!c2) return;
      fallback = { img: dayImg, ctx: c2 };
      dayOk = true;
      root.classList.add("is-ready", "is-fallback"); size(); if (!raf) frame();
    }

    function size() {
      S = root.clientWidth || 600;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5, 1650 / S); // o shader roda em cada pixel: 1,5x já mostra todo o detalhe da foto
      var px = Math.round(S * dpr);
      if (gl || fallback) { cgl.width = px; cgl.height = px; }
      cfx.width = px; cfx.height = px; fx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (gl) gl.viewport(0, 0, px, px);
      glow = { dot: sprite(12, 2.2, "63,214,139", dpr), hub: sprite(16, 4, "63,214,139", dpr) };
    }
    // halo desenhado uma vez: reproduz o shadowBlur (12 e 16 px de tela) de um ponto de raio rd
    function sprite(blur, rd, rgb, k) {
      var sd = blur / 2, sig = sd / k, r = sig * 3, peak = 1 - Math.exp(-(rd * k) * (rd * k) / (2 * sd * sd));
      var c = document.createElement("canvas"), n = Math.max(2, Math.ceil(r * 2 * k));
      c.width = c.height = n;
      var x = c.getContext("2d"), g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
      for (var i = 0; i <= 10; i++) { var d = i / 10 * r; g.addColorStop(i / 10, "rgba(" + rgb + "," + (peak * Math.exp(-d * d / (2 * sig * sig))).toFixed(4) + ")"); }
      x.fillStyle = g; x.fillRect(0, 0, n, n);
      return { c: c, r: r };
    }
    function glowAt(sp, x, y) { fx.drawImage(sp.c, x - sp.r, y - sp.r, sp.r * 2, sp.r * 2); }

    function drawFallback() {
      var c = fallback.ctx, img = fallback.img, W = cgl.width, Rp = RAD * W / 2, cx = W / 2;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, W);
      var halo = c.createRadialGradient(cx, cx, Rp * .96, cx, cx, Rp * 1.18); halo.addColorStop(0, "rgba(92,168,255,.45)"); halo.addColorStop(1, "rgba(92,168,255,0)");
      c.fillStyle = halo; c.beginPath(); c.arc(cx, cx, Rp * 1.18, 0, 6.2832); c.fill();
      c.save(); c.beginPath(); c.arc(cx, cx, Rp, 0, 6.2832); c.clip();
      var dw = Rp * 4.6, dh = dw / 2, x0 = cx - ((view.lon / (2 * Math.PI) + .5) * dw), y0 = clamp(cx - dh / 2 + view.lat / Math.PI * dh, cx + Rp - dh, cx - Rp);
      x0 = ((x0 % dw) + dw) % dw - dw;
      for (var x = x0; x < W; x += dw) c.drawImage(img, x, y0, dw, dh);
      var sh = c.createRadialGradient(cx - Rp * .35, cx - Rp * .2, Rp * .1, cx, cx, Rp);
      sh.addColorStop(0, "rgba(255,255,255,.06)"); sh.addColorStop(.6, "rgba(3,10,22,.15)"); sh.addColorStop(1, "rgba(3,10,22,.85)");
      c.fillStyle = sh; c.fillRect(0, 0, W, W); c.restore();
    }

    function drawArcs() {
      fx.clearRect(0, 0, S, S);
      var k, f, prev, pp, q, pulse;
      fx.lineWidth = 1.1;
      for (k = 0; k < dests.length; k++) {
        var a = hub, b = dests[k], dist = slerp(a, b, 0.5).d * 2, alt = 0.05 + 0.22 * Math.min(1, dist / 1.4);
        var p0 = proj(a.lat, a.lon, 1), p1 = proj(b.lat, b.lon, 1);
        var gr = fx.createLinearGradient(p0.x, p0.y, p1.x + 0.01, p1.y + 0.01);
        gr.addColorStop(0, "rgba(63,214,139,.18)"); gr.addColorStop(0.5, "rgba(63,214,139,.58)"); gr.addColorStop(1, "rgba(63,214,139,.18)");
        fx.strokeStyle = gr; fx.beginPath(); prev = null;
        for (f = 0; f <= 1.0001; f += 0.025) {
          q = slerp(a, b, f); pp = proj(q.lat, q.lon, 1 + alt * Math.sin(Math.PI * f));
          if (pp.vis) { if (prev && prev.vis) fx.lineTo(pp.x, pp.y); else fx.moveTo(pp.x, pp.y); }
          prev = pp;
        }
        fx.stroke();
        pulse = (t * 0.22 + k * 0.137) % 1;
        q = slerp(a, b, pulse); pp = proj(q.lat, q.lon, 1 + alt * Math.sin(Math.PI * pulse));
        if (pp.vis) { glowAt(glow.dot, pp.x, pp.y); fx.fillStyle = "#d9ffea"; fx.beginPath(); fx.arc(pp.x, pp.y, 2.2, 0, 6.2832); fx.fill(); }
        var e = proj(b.lat, b.lon, 1);
        if (e.z > 0) {
          var ring = (t * 0.6 + k * 0.29) % 1;
          fx.strokeStyle = "rgba(63,214,139," + (0.7 * (1 - ring)).toFixed(3) + ")"; fx.beginPath(); fx.arc(e.x, e.y, 3 + ring * 9, 0, 6.2832); fx.stroke();
          fx.fillStyle = "#3fd68b"; fx.beginPath(); fx.arc(e.x, e.y, 2.4, 0, 6.2832); fx.fill();
        }
      }
      var hp = proj(hub.lat, hub.lon, 1);
      if (hp.z > 0) {
        var pr = (t * 0.7) % 1;
        fx.strokeStyle = "rgba(255,255,255," + (0.85 * (1 - pr)).toFixed(3) + ")"; fx.lineWidth = 1.4; fx.beginPath(); fx.arc(hp.x, hp.y, 5 + pr * 18, 0, 6.2832); fx.stroke();
        glowAt(glow.hub, hp.x, hp.y); fx.fillStyle = "#fff"; fx.beginPath(); fx.arc(hp.x, hp.y, 4, 0, 6.2832); fx.fill();
      }
    }

    function frame() {
      t += 0.016;
      if (!drag) {
        off.lon += vel; vel *= 0.94;
        off.lon *= 0.985; off.lat *= 0.96;
      }
      view.lon = base.lon + off.lon + (reduce ? 0 : Math.sin(t * 0.08) * 0.38);
      view.lat = clamp(base.lat + off.lat, -1.1, 1.1);
      if (gl) {
        gl.uniform2f(uni.uView, view.lon, view.lat);
        gl.uniform1f(uni.uTime, t); gl.uniform1f(uni.uRad, RAD); gl.uniform1f(uni.uPx, 2 / (cgl.width * RAD));
        var s = sunDir(); gl.uniform3f(uni.uSun, s[0], s[1], s[2]);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      } else if (fallback) drawFallback();
      drawArcs();
      if (visible && !reduce) raf = requestAnimationFrame(frame); else raf = 0;
    }

    try { initGL(); } catch (err) { gl = null; }
    size();
    var dayOk = false, started = false;
    function loadTextures(src) {
      loadImg(src.dia, function (im) {
        if (!gl) return useFallback(im);
        try { upload(0, im); dayOk = true; root.classList.add("is-ready"); if (!raf) frame(); }
        catch (err) { useFallback(im); }
      });
      if (gl) {
        loadImg(src.noite, function (im) { if (gl) try { upload(1, im); } catch (err) {} });
        loadImg(src.agua, function (im) { if (gl) try { upload(2, im); } catch (err) {} });
        loadImg(src.nuvens, function (im) { if (gl) try { upload(3, im); } catch (err) {} });
      }
    }
    function start() {
      if (started) return; started = true;
      var dir = "site/img/globo/";
      if (location.protocol === "file:") {
        // aberto direto do computador: o navegador não deixa o WebGL usar imagens soltas,
        // então as mesmas fotos vêm embutidas num script
        var sc = document.createElement("script"); sc.src = "site/js/globo-texturas.js";
        sc.onload = function () { if (window.CIEQ_GLOBO) loadTextures(window.CIEQ_GLOBO); };
        document.head.appendChild(sc);
      } else loadTextures({ dia: dir + "terra-dia.webp", noite: dir + "terra-noite.webp", agua: dir + "terra-agua.webp", nuvens: dir + "nuvens.webp" });
    }
    if (io) new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { o.disconnect(); start(); } }, { rootMargin: "1600px 0px" }).observe(root);
    else start();
    window.addEventListener("resize", function () { size(); if (!raf) frame(); });
    if (io) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible && !raf && !reduce && (dayOk || fallback)) raf = requestAnimationFrame(frame); }).observe(root);
    else visible = true;

    // arrastar para girar
    root.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse" && e.button !== 0) return; drag = { x: e.clientX, y: e.clientY, lon: off.lon, lat: off.lat, last: e.clientX }; vel = 0; });
    window.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y, Rp = RAD * S / 2;
      if (e.pointerType !== "mouse" && Math.abs(dy) > Math.abs(dx) * 1.2 && Math.abs(dx) < 10) return;
      off.lon = drag.lon - dx / Rp; off.lat = clamp(drag.lat + dy / Rp * 0.7, -0.9, 0.9);
      vel = -(e.clientX - drag.last) / Rp * 0.9; drag.last = e.clientX;
      if (!raf) frame();
    });
    window.addEventListener("pointerup", function () { drag = null; });
    window.addEventListener("pointercancel", function () { drag = null; });
  }
  var earthEl = $("[data-earth]");
  if (earthEl) Earth(earthEl);

  /* =========================================================
     ROLAGEM: topo, progresso, abertura, painéis, percurso…
     Cada quadro lê todas as medidas primeiro e só depois escreve
     (ler depois de escrever obriga o navegador a recalcular a página).
     ========================================================= */
  var topbar = $("[data-topbar]"), bar = $("[data-progress]"), totop = $("[data-totop]");
  var journey = $("[data-journey]"), steps = $$("[data-steps] .step"), jbar = $("[data-jbar]"), jnum = $("[data-jnum]");
  var impact = $("[data-impact]"), mtitle = $("[data-masktitle]");
  var darkZones = $$(".dark, .sheet, .closing, .footer");
  var navLinks = $$(".topnav a"), sections = navLinks.map(function (a) { return $(a.getAttribute("href")); });
  var lastY = window.scrollY, wasNarrow = null, scrollDirty = true, lastKey = "";
  var rect = function (el) { return el.getBoundingClientRect(); };

  // fase de leitura
  function readScroll(y) {
    var m = { y: y, h: document.documentElement.scrollHeight - vh, nr: narrow() };
    var probe = 40; m.dark = false;
    for (var i = 0; i < darkZones.length; i++) { var r = rect(darkZones[i]); if (r.top <= probe && r.bottom > probe) { m.dark = true; break; } }
    m.cur = 0; sections.forEach(function (s, i) { if (s && rect(s).top < vh * .4) m.cur = i; });
    if (hero) m.hr = rect(hero);
    if (pillars) m.pr = rect(pillars);
    if (journey) m.jr = rect(journey);
    if (impact) m.ir = rect(impact);
    m.topo = topoLayers.map(function (t) { return rect(t.sec); });
    m.scrub = scrubs.map(function (s) { return rect(s.el); });
    return m;
  }

  // fase de escrita
  function writeScroll(m) {
    var y = m.y, h = m.h, dy = y - lastY, nr = m.nr; lastY = y;
    if (bar) bar.style.transform = "scaleX(" + (h > 0 ? y / h : 0).toFixed(4) + ")";
    var inJ = m.jr && m.jr.top < 0 && m.jr.bottom > vh, inP = m.pr && m.pr.top < 0 && m.pr.bottom > vh;
    topbar.classList.toggle("is-solid", y > 30);
    if (!menuOpen) topbar.classList.toggle("is-hidden", dy > 4 && y > vh * .9 && !inJ && !inP);
    if (dy < -2) topbar.classList.remove("is-hidden");
    topbar.classList.toggle("is-dark", m.dark);
    if (totop) totop.classList.toggle("is-on", y > vh * 1.2);
    var key = String(m.cur);
    if (key !== lastKey) { lastKey = key; navLinks.forEach(function (a, i) { a.classList.toggle("is-active", i === m.cur); }); }

    if (nr !== wasNarrow) {
      wasNarrow = nr;
      [heroMedia, heroContent, heroStrip].forEach(function (el) { if (el) { el.style.transform = ""; el.style.opacity = ""; } });
    }
    if (reduce) return;

    // abertura fixada: a foto se aproxima, a névoa sobe, o texto se afasta
    if (hero && !nr) {
      var hr = m.hr, hp = clamp(-hr.top / Math.max(1, hr.height - vh), 0, 1);
      if (hr.bottom > 0) {
        heroMedia.style.transform = "translate3d(0," + (-hp * 4).toFixed(2) + "%,0) scale(" + (1 + hp * 0.13).toFixed(4) + ")";
        fog.style.setProperty("--fog", (0.35 + 0.65 * hp).toFixed(3));
        fog.style.setProperty("--fogy", (18 - 50 * hp).toFixed(2) + "%");
        heroContent.style.transform = hp ? "translate3d(0," + (-hp * 90).toFixed(1) + "px,0)" : "";
        heroContent.style.opacity = (1 - clamp((hp - 0.2) / 0.6, 0, 1)).toFixed(3);
        heroStrip.style.transform = hp ? "translate3d(0," + (hp * 110).toFixed(1) + "%,0)" : "";
      }
    } else if (hero && nr && fog) {
      fog.style.setProperty("--fog", clamp(0.35 - m.hr.top / vh, 0.35, 1).toFixed(3));
    }
    // relevo topográfico com leve paralaxe (só a camada do relevo se move)
    topoLayers.forEach(function (t, i) {
      var r = m.topo[i]; if (r.bottom <= 0 || r.top >= vh) return;
      var v = (r.top * -0.12).toFixed(1);
      if (v !== t.y) { t.y = v; t.layer.style.transform = "translate3d(0," + v + "px,0)"; }
    });
    // pilares: as peças se encaixam
    if (pillars && !nr) {
      var pr = m.pr, pp = clamp(-pr.top / Math.max(1, pr.height - vh) / 0.7, 0, 1);
      pp = 1 - Math.pow(1 - pp, 3);
      if (pr.bottom > -vh && pr.top < vh * 2) pillars.style.setProperty("--p", pp.toFixed(4));
    } else if (pillars) pillars.style.setProperty("--p", "1");
    // percurso fixado
    if (journey && !nr) {
      var jr = m.jr, jp = clamp(-jr.top / (jr.height - vh), 0, 1);
      var idx = Math.min(steps.length - 1, Math.floor(jp * steps.length * 0.999));
      if (idx !== journey._idx) {
        journey._idx = idx;
        steps.forEach(function (s, i) { s.classList.toggle("is-on", i <= idx); s.classList.toggle("is-current", i === idx); });
        if (jnum) jnum.textContent = "0" + (idx + 1);
      }
      if (jbar) jbar.style.transform = "scaleX(" + ((idx + 1) / steps.length * Math.min(1, jp * 1.1 + .05)).toFixed(3) + ")";
    }
    // título do impacto com a foto dentro
    if (impact && mtitle) {
      var ir = m.ir;
      if (ir.top < vh * 1.2 && ir.bottom > -vh * .2) mtitle.style.setProperty("--py", (20 + clamp(1 - ir.top / vh, 0, 1.4) * 50).toFixed(1) + "%");
    }
    // texto que acende
    scrubs.forEach(function (s, i) {
      var r = m.scrub[i];
      var p = clamp((vh * 0.9 - r.top) / (r.height + vh * 0.3), 0, 1);
      var n = Math.round(p * s.words.length);
      if (n !== s.n) { s.n = n; s.words.forEach(function (w, j) { w.classList.toggle("on", j < n); }); }
    });
  }
  window.addEventListener("scroll", function () { scrollDirty = true; if (!smooth.running) { smooth.cur = smooth.target = window.scrollY; } }, { passive: true });
  window.addEventListener("resize", function () { scrollDirty = true; });
  window.addEventListener("load", function () { scrollDirty = true; });

  // animações contínuas (névoa, pulso do botão, núcleo dos pilares…) param fora da tela
  if (io) $$(".hero, .sector, .pillars, .gov").forEach(function (sec) {
    new IntersectionObserver(function (es) { sec.classList.toggle("anim-off", !es[0].isIntersecting); }, { rootMargin: "100px" }).observe(sec);
  });

  /* ---------- relógio único ---------- */
  (function tick() {
    if (smooth.running && !menuOpen) smoothStep();
    var y = window.scrollY;
    var doScroll = scrollDirty || y !== lastY; scrollDirty = false;
    var doLive = liveOn && (mouse.moved || doScroll || liveHot); mouse.moved = false;
    // 1) leituras
    var ms = doScroll ? readScroll(y) : null;
    var ml = doLive ? readLive() : null;
    // 2) escritas
    if (ms) writeScroll(ms);
    if (ml) writeLive(ml);
    requestAnimationFrame(tick);
  })();
})();
