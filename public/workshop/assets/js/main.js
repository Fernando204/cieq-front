/* Workshop Mercado Equestre 2026 | CIEQ — interações */
(function () {
  "use strict";
  var C = window.WS_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- configuração: data, horário, ESALQ ---------- */
  function fill(sel, val) {
    $$(sel).forEach(function (el) {
      if (val && String(val).trim()) { el.textContent = val; el.classList.remove("is-pending"); }
      else { el.textContent = "A confirmar"; el.classList.add("is-pending"); }
    });
  }
  fill("[data-event-date]", C.DATA_TEXTO);
  fill("[data-event-time]", C.HORARIO_TEXTO);
  if (C.MOSTRAR_ESALQ === false) $$("[data-esalq]").forEach(function (el) { el.hidden = true; });
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- comunidade de destino: WhatsApp ou Instagram ---------- */
  var IG = C.COMUNIDADE === "instagram";
  var ABRINDO = IG ? "Abrindo a comunidade" : "Abrindo o grupo";
  var COM = IG
    ? { nome: "a comunidade oficial do CIEQ no Instagram", botao: "Entrar na comunidade do Instagram",
        nota: "Após concluir sua inscrição, você será direcionado à <strong>comunidade oficial do CIEQ no Instagram</strong>, onde receberá as informações e orientações para participar do workshop.",
        feito: "Agora entre na comunidade oficial do CIEQ no Instagram para receber o link e as orientações do workshop." }
    : { nome: "o grupo oficial do WhatsApp do CIEQ", botao: "Entrar no grupo do WhatsApp" };
  if (IG) {
    var waNote = $(".wa-note span"); if (waNote) waNote.innerHTML = COM.nota;
    var dt = $("[data-done-text]"); if (dt) dt.textContent = COM.feito;
    var wl = $("[data-wa-link]");
    if (wl) {
      wl.classList.remove("btn--wa"); wl.classList.add("btn--ig");
      wl.querySelector("span").textContent = COM.botao;
      wl.querySelector("svg").outerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" class="wa-ic"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.4" cy="6.6" r="1.3" fill="currentColor"/></svg>';
    }
    var tel = $('label[for="f-telefone"]'); if (tel) tel.textContent = "Telefone / WhatsApp";
  }

  /* ---------- contagem regressiva ---------- */
  var cd = $("[data-countdown]");
  if (cd && C.INICIO_ISO) {
    var target = new Date(C.INICIO_ISO).getTime();
    if (!isNaN(target) && target > Date.now()) {
      cd.hidden = false;
      var pad = function (n) { return (n < 10 ? "0" : "") + n; };
      var tick = function () {
        var t = Math.max(0, target - Date.now()) / 1000;
        $("[data-cd=d]", cd).textContent = pad(Math.floor(t / 86400));
        $("[data-cd=h]", cd).textContent = pad(Math.floor(t % 86400 / 3600));
        $("[data-cd=m]", cd).textContent = pad(Math.floor(t % 3600 / 60));
        $("[data-cd=s]", cd).textContent = pad(Math.floor(t % 60));
        if (t <= 0) cd.hidden = true;
      };
      tick(); setInterval(tick, 1000);
    }
  }

  /* ---------- barra superior e progresso ---------- */
  var topbar = $("[data-topbar]"), bar = $("[data-progress]"), dock = $("[data-dock]");
  var signup = $("#inscricao");
  var heroCta = $(".hero__actions");
  var ticking = false;
  function onScroll() {
    var y = window.scrollY, h = document.documentElement.scrollHeight - window.innerHeight;
    topbar.classList.toggle("is-solid", y > 40);
    if (bar) bar.style.transform = "scaleX(" + (h > 0 ? y / h : 0) + ")";
    if (dock && signup) {
      var r = signup.getBoundingClientRect();
      var inForm = r.top < window.innerHeight * 0.85 && r.bottom > 0;
      var ha = heroCta ? heroCta.getBoundingClientRect() : null;
      var ctaVisible = ha && ha.top < window.innerHeight && ha.bottom > 0;
      dock.classList.toggle("is-on", !ctaVisible && !inForm);
    }
    if (!reduce) parallax(y);
    ticking = false;
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  /* ---------- paralaxe ---------- */
  var ghost = $("[data-ghost]"), slowImg = $("[data-parallax-slow]");
  function parallax(y) {
    if (ghost && y < window.innerHeight * 1.4) ghost.style.transform = "translate3d(0," + (y * 0.25) + "px,0)";
    if (slowImg) {
      var box = slowImg.parentNode.parentNode.getBoundingClientRect();
      if (box.bottom > 0 && box.top < window.innerHeight) {
        var p = (box.top + box.height / 2 - window.innerHeight / 2) / window.innerHeight;
        slowImg.parentNode.style.transform = "translate3d(0," + (p * -90) + "px,0)";
      }
    }
  }
  onScroll();

  /* ---------- molas: o mouse define o alvo, a mola leva até lá ----------
   * Ligar o efeito direto à posição do mouse parece mecânico; com mola o
   * movimento ganha inércia e pode ser interrompido no meio sem saltos. */
  var springs = [], raf = 0, last = 0;
  function Spring(apply, k, damp) {
    var sp = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, k: k || 170, d: damp || 22, apply: apply };
    sp.to = function (x, y) { sp.tx = x; sp.ty = y; if (!raf) raf = requestAnimationFrame(loop); };
    springs.push(sp); return sp;
  }
  function loop(t) {
    var dt = Math.min(0.032, last ? (t - last) / 1000 : 0.016); last = t;
    var moving = false;
    springs.forEach(function (sp) {
      if (sp.x === sp.tx && sp.y === sp.ty && !sp.vx && !sp.vy) return;
      var ax = sp.k * (sp.tx - sp.x) - sp.d * sp.vx, ay = sp.k * (sp.ty - sp.y) - sp.d * sp.vy;
      sp.vx += ax * dt; sp.vy += ay * dt; sp.x += sp.vx * dt; sp.y += sp.vy * dt;
      if (Math.abs(sp.tx - sp.x) > 0.001 || Math.abs(sp.ty - sp.y) > 0.001 || Math.abs(sp.vx) > 0.001 || Math.abs(sp.vy) > 0.001) moving = true;
      else { sp.x = sp.tx; sp.y = sp.ty; sp.vx = sp.vy = 0; }
      sp.apply(sp.x, sp.y);
    });
    if (moving) raf = requestAnimationFrame(loop); else { raf = 0; last = 0; }
  }

  /* ---------- abertura: cavalo, cartão do evento e assinatura seguem o mouse ---------- */
  var hero = $("[data-hero]");
  var ghostImg = ghost ? ghost.querySelector("img") : null;
  var eventCard = $("[data-event]");
  // a entrada da abertura é uma animação CSS; ao terminar, libera o transform para os efeitos de mouse
  $$(".hero .reveal").forEach(function (el) {
    el.addEventListener("animationend", function (e) { if (e.target === el) el.classList.add("is-in"); });
  });
  if (hero && finePointer && !reduce) {
    var drift = Spring(function (x, y) { if (ghostImg) ghostImg.style.translate = x + "px " + y + "px"; }, 50, 14);
    var cardTilt = eventCard ? Spring(function (x, y) {
      eventCard.style.transform = "perspective(1400px) rotateY(" + (x * 5) + "deg) rotateX(" + (y * -5) + "deg)";
    }, 120, 18) : null;
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      var dx = e.clientX / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5;
      drift.to(dx * -46, dy * -30);
    });
    hero.addEventListener("pointerleave", function () { drift.to(0, 0); });
    if (eventCard) {
      eventCard.addEventListener("pointermove", function (e) {
        if (!eventCard.classList.contains("is-in")) return;
        var r = eventCard.getBoundingClientRect();
        cardTilt.to((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
        eventCard.style.setProperty("--gx", (e.clientX - r.left) + "px");
        eventCard.style.setProperty("--gy", (e.clientY - r.top) + "px");
      });
      eventCard.addEventListener("pointerleave", function () { cardTilt.to(0, 0); });
    }
  }

  /* ---------- capa do estudo: o livro gira com o mouse e o brilho corre pela capa ---------- */
  var cover = $("[data-cover]");
  if (cover && finePointer && !reduce) {
    var book = cover.querySelector(".cover__book");
    var bs = Spring(function (x, y) {
      book.style.transform = "rotateY(" + (-16 + x * 30) + "deg) rotateX(" + (4 - y * 16) + "deg) translateZ(" + (Math.abs(x) + Math.abs(y)) * 30 + "px)";
      book.style.setProperty("--gloss", (100 - (x + 0.5) * 100) + "%");
    }, 140, 16);
    var area = eventCard || cover;
    area.addEventListener("pointermove", function (e) {
      var r = cover.getBoundingClientRect();
      var x = Math.max(-0.6, Math.min(0.6, (e.clientX - (r.left + r.width / 2)) / (r.width * 1.6)));
      var y = Math.max(-0.6, Math.min(0.6, (e.clientY - (r.top + r.height / 2)) / (r.height * 1.6)));
      bs.to(x, y);
    });
    area.addEventListener("pointerleave", function () { bs.to(0, 0); });
  }

  /* ---------- foto do propósito acompanha o mouse ---------- */
  var follow = $("[data-follow]");
  if (follow && finePointer && !reduce) {
    var fImg = follow.querySelector("img"), sec = follow.parentNode;
    var fs = Spring(function (x, y) { fImg.style.translate = x + "px " + y + "px"; }, 50, 14);
    sec.addEventListener("pointermove", function (e) {
      var r = sec.getBoundingClientRect();
      fs.to(((e.clientX - r.left) / r.width - 0.5) * -40, ((e.clientY - r.top) / r.height - 0.5) * -30);
    });
    sec.addEventListener("pointerleave", function () { fs.to(0, 0); });
  }

  /* ---------- revelação ao rolar ---------- */
  var reveals = $$(".reveal, .chain, .question__title").filter(function (el) { return !el.closest(".hero"); });
  // escalona os itens irmãos
  $$(".pillars, .team, .signup__copy").forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (el, i) { if (el.classList.contains("reveal")) el.style.setProperty("--d", (i * 60) + "ms"); });
  });
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }

  if (finePointer && !reduce) {
    /* ---------- botões magnéticos (usam "translate", então o :active continua funcionando) ---------- */
    $$("[data-magnetic]").forEach(function (btn) {
      var m = Spring(function (x, y) { btn.style.translate = x + "px " + y + "px"; }, 260, 20);
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        m.to((e.clientX - r.left - r.width / 2) * 0.16, (e.clientY - r.top - r.height / 2) * 0.28);
      });
      btn.addEventListener("pointerleave", function () { m.to(0, 0); });
    });

    /* ---------- fotos da equipe: inclinam e vêm para a frente ---------- */
    $$("[data-tilt]").forEach(function (card) {
      var img = card.querySelector("img"), lift = 0;
      function paint(x, y) {
        card.style.transform = "perspective(1100px) rotateY(" + (x * 12) + "deg) rotateX(" + (y * -10) + "deg) translateZ(" + (lift * 40) + "px) scale(" + (1 + lift * 0.03) + ")";
        if (img) img.style.translate = (x * -14) + "px " + (y * -14) + "px";
      }
      var tilt = Spring(paint, 150, 18);
      var up = Spring(function (z) { lift = z; paint(tilt.x, tilt.y); }, 200, 24);
      card.addEventListener("pointerenter", function () { card.style.transition = "box-shadow 400ms cubic-bezier(.23,1,.32,1)"; up.to(1, 0); });
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        tilt.to((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
      });
      card.addEventListener("pointerleave", function () { tilt.to(0, 0); up.to(0, 0); });
    });

    /* ---------- assinatura ESALQ + CIEQ: inclinação suave ---------- */
    $$("[data-tilt-soft]").forEach(function (el) {
      var t = Spring(function (x, y) { el.style.transform = "perspective(900px) rotateY(" + (x * 6) + "deg) rotateX(" + (y * -6) + "deg)"; }, 140, 18);
      el.addEventListener("pointerenter", function () { el.style.transition = "none"; });
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        t.to((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
      });
      el.addEventListener("pointerleave", function () { t.to(0, 0); });
    });

    /* ---------- reflexo que segue o mouse no cartão de inscrição ---------- */
    $$("[data-glow]").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--gx", (e.clientX - r.left) + "px");
        el.style.setProperty("--gy", (e.clientY - r.top) + "px");
      });
    });
  }

  /* ---------- máscara de telefone ---------- */
  var phone = $("[data-phone]");
  if (phone) phone.addEventListener("input", function () {
    var d = phone.value.replace(/\D/g, "");
    if (d.length > 2 && d.slice(0, 2) === "55" && d.length > 11) d = d.slice(2);
    d = d.slice(0, 11);
    var out = d;
    if (d.length > 2) out = "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length > 7) out = "(" + d.slice(0, 2) + ") " + d.slice(2, d.length === 11 ? 7 : 6) + "-" + d.slice(d.length === 11 ? 7 : 6);
    phone.value = out;
  });

  /* ---------- formulário ---------- */
  var form = $("[data-form]"), done = $("[data-done]"), status = $("[data-status]"), submit = $("[data-submit]");
  if (!form) return;

  function setErr(name, msg) {
    var input = form.elements[name], p = $("#f-" + (name === "consentimento" ? "consent" : name) + "-err");
    if (input && input.type !== "checkbox") input.setAttribute("aria-invalid", msg ? "true" : "false");
    if (input && msg) input.setAttribute("aria-describedby", p.id); else if (input) input.removeAttribute("aria-describedby");
    if (p) p.textContent = msg || "";
  }
  function validate() {
    var ok = true, first = null;
    var v = function (n) { return (form.elements[n].value || "").trim(); };
    var rules = [
      ["nome", v("nome").length < 3 || v("nome").indexOf(" ") < 0 ? "Informe seu nome completo." : ""],
      ["email", !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v("email")) ? "Informe um e-mail válido." : ""],
      ["telefone", v("telefone").replace(/\D/g, "").length < 10 ? "Informe um telefone com DDD." : ""],
      ["consentimento", !form.elements.consentimento.checked ? "Para concluir, marque a autorização." : ""]
    ];
    rules.forEach(function (r) { setErr(r[0], r[1]); if (r[1]) { ok = false; if (!first) first = form.elements[r[0]]; } });
    if (first) first.focus();
    return ok;
  }
  ["nome", "email", "telefone"].forEach(function (n) {
    form.elements[n].addEventListener("blur", function () { if (form.elements[n].getAttribute("aria-invalid") === "true") validate(); });
  });

  function showDone(waUrl) {
    form.hidden = true; done.hidden = false; form.parentNode.classList.add("is-done");
    var link = $("[data-wa-link]"), auto = $("[data-done-auto]");
    if (waUrl) {
      link.href = waUrl;
      var s = parseInt(C.REDIRECIONAR_EM, 10); if (isNaN(s)) s = 4;
      if (s > 0) {
        auto.textContent = ABRINDO + " em " + s + " s…";
        var t = setInterval(function () {
          s -= 1;
          if (s <= 0) { clearInterval(t); auto.textContent = "Se o WhatsApp não abriu, toque no botão acima."; window.location.href = waUrl; }
          else auto.textContent = ABRINDO + " em " + s + " s…";
        }, 1000);
      }
    } else {
      link.hidden = true;
      $("[data-done-text]").textContent = "Sua inscrição foi registrada. Em breve você receberá o convite para " + COM.nome + ".";
    }
    done.focus();
    done.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    status.textContent = "";
    if (!validate()) return;
    var data = {};
    ["nome", "email", "telefone", "social", "site"].forEach(function (n) { data[n] = (form.elements[n].value || "").trim(); });
    data.consentimento = form.elements.consentimento.checked;
    var qs = new URLSearchParams(window.location.search);
    ["utm_source", "utm_medium", "utm_campaign", "utm_content"].forEach(function (k) { if (qs.get(k)) data[k] = qs.get(k); });
    data.origem = document.referrer || "";

    submit.classList.add("is-loading"); submit.setAttribute("aria-busy", "true");
    if (C.MODO_PREVIA) {
      // versão de demonstração: mostra o fluxo completo sem gravar nada
      setTimeout(function () {
        submit.classList.remove("is-loading"); submit.removeAttribute("aria-busy");
        C.REDIRECIONAR_EM = 0;
        showDone("#");
        $("[data-done-auto]").textContent = "Prévia: nesta versão de demonstração nada é gravado e o botão não abre o WhatsApp.";
      }, 700);
      return;
    }
    // back-end do CIEQ: POST /workshop/registrations. Erros vêm como { message, fields: { campo: mensagem } }
    fetch(String(C.API_URL || "").replace(/\/+$/, "") + "/workshop/registrations", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data)
    }).then(function (r) {
      return r.json().catch(function () { throw new Error("resposta"); }).then(function (j) {
        if (!r.ok || !j.ok) {
          var campo = j.fields ? Object.keys(j.fields)[0] : null;
          var er = new Error((campo && j.fields[campo]) || j.message || "falha"); er.campo = campo; er.status = r.status; throw er;
        }
        return j;
      });
    }).then(function (j) {
      showDone(j.link || "");
    }).catch(function (err) {
      if (err && err.campo && form.elements[err.campo]) { setErr(err.campo, err.message); form.elements[err.campo].focus(); }
      else if (err && err.status === 429) status.textContent = err.message;
      else if (err && err.message === "resposta") status.textContent = "A inscrição ainda não está ativa: confira API_URL em assets/js/config.js (veja LEIA-ME).";
      else status.textContent = "Não conseguimos registrar agora. Verifique a conexão e tente de novo.";
    }).then(function () {
      submit.classList.remove("is-loading"); submit.removeAttribute("aria-busy");
    });
  });
})();
