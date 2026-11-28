/* Área restrita do workshop: só usuários logados com a conta CIEQ e role "ADM".
 * Fala com o mesmo back-end da plataforma (API_URL em config.js), pelo cookie de sessão.
 *   GET  /auth/session             quem está logado (401 = ninguém)
 *   POST /auth/login | /auth/logout
 *   GET  /workshop/registrations   lista (403 para quem não é ADM)
 * A proteção de verdade é do back-end: esta página só decide o que mostrar. */
(function () {
  "use strict";

  var C = window.WS_CONFIG || {};
  var API = String(C.API_URL || "").replace(/\/+$/, "");
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var all = [];
  var justLoggedIn = false;

  function api(path, opts) {
    opts = opts || {};
    return fetch(API + path, {
      method: opts.method || "GET",
      credentials: "include",
      headers: opts.body ? { "Content-Type": "application/json" } : undefined,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = null;
        try { j = t ? JSON.parse(t) : null; } catch (e) { /* resposta sem JSON */ }
        return { status: r.status, ok: r.ok, data: j };
      });
    });
  }

  function show(view) {
    $$("[data-view]").forEach(function (el) { el.hidden = el.getAttribute("data-view") !== view; });
  }

  function connError(err) {
    $("[data-error-text]").textContent = "Confira se a API do CIEQ está no ar em " + (API || "(API_URL vazio em config.js)") + ".";
    show("error");
    if (err) console.error(err);
  }

  /* ---------- sessão ---------- */
  function start() {
    show("loading");
    api("/auth/session").then(function (res) {
      if (res.status === 401 || res.status === 403) { showLogin(); return; }
      if (!res.ok || !res.data) { connError(); return; }
      enter(res.data);
    }).catch(connError);
  }

  function showLogin() {
    $("[data-user]").hidden = true;
    show("login");
    var f = $("[data-login]");
    setTimeout(function () { f.elements.email.focus(); }, 0);
  }

  function enter(user) {
    $("[data-user]").hidden = false;
    $("[data-user-name]").textContent = user.name || user.email || "";
    if (user.role !== "ADM") { show("denied"); return; }
    load();
  }

  $("[data-login]").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.currentTarget, btn = $("[data-login-submit]"), out = $("[data-login-error]");
    var email = f.elements.email.value.trim(), password = f.elements.password.value;
    out.textContent = "";
    if (!email || !password) { out.textContent = "Informe e-mail e senha."; return; }
    btn.setAttribute("aria-busy", "true");
    api("/auth/login", { method: "POST", body: { email: email, password: password } }).then(function (res) {
      if (!res.ok) { out.textContent = (res.data && res.data.message) || "Não foi possível entrar."; return; }
      f.elements.password.value = "";
      justLoggedIn = true;
      enter(res.data);
    }).catch(function () { out.textContent = "Sem conexão com o servidor do CIEQ."; })
      .then(function () { btn.removeAttribute("aria-busy"); });
  });

  $$("[data-logout]").forEach(function (b) {
    b.addEventListener("click", function () {
      api("/auth/logout", { method: "POST" }).catch(function () {}).then(function () {
        all = [];
        $("[data-rows]").textContent = "";
        $("[data-login]").reset();
        $("[data-login-error]").textContent = "";
        showLogin();
      });
    });
  });

  $("[data-retry]").addEventListener("click", start);

  /* ---------- lista ---------- */
  function load() {
    show("loading");
    var afterLogin = justLoggedIn; justLoggedIn = false;
    api("/workshop/registrations").then(function (res) {
      // logo depois de um login aceito, 401/403 aqui = o navegador não guardou o cookie de sessão
      if (afterLogin && (res.status === 401 || res.status === 403)) {
        showLogin();
        $("[data-login-error]").textContent = "Login aceito, mas o navegador não guardou a sessão. A página e a API precisam estar no mesmo site (ex.: as duas em localhost, ou as duas em 127.0.0.1).";
        return;
      }
      if (res.status === 401) { showLogin(); return; }
      if (res.status === 403) { show("denied"); return; }
      if (!res.ok || !Array.isArray(res.data)) { connError(); return; }
      all = res.data;
      stats();
      render();
      show("list");
    }).catch(connError);
  }

  $("[data-reload]").addEventListener("click", load);

  var dateFmt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });
  function fmtDate(iso) { if (!iso) return ""; var d = new Date(iso); return isNaN(d) ? "" : dateFmt.format(d); }

  function stats() {
    $("[data-total]").textContent = all.length.toLocaleString("pt-BR");
    var dayAgo = Date.now() - 864e5;
    $("[data-today]").textContent = all.filter(function (r) { return new Date(r.createdAt).getTime() >= dayAgo; }).length.toLocaleString("pt-BR");
    var by = {};
    all.forEach(function (r) { var k = r.utmSource || "direto"; by[k] = (by[k] || 0) + 1; });
    var top = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; }).slice(0, 4);
    $("[data-sources]").textContent = top.length ? top.map(function (k) { return k + " (" + by[k] + ")"; }).join(" · ") : "—";
  }

  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }

  function filtered() {
    var q = norm($("[data-search]").value.trim());
    if (!q) return all;
    var qd = q.replace(/\D/g, "");
    return all.filter(function (r) {
      return norm(r.name).indexOf(q) > -1 || norm(r.email).indexOf(q) > -1 || norm(r.social).indexOf(q) > -1 ||
        (qd.length >= 3 && String(r.phone || "").replace(/\D/g, "").indexOf(qd) > -1);
    });
  }

  function waLink(phone) {
    var d = String(phone || "").replace(/\D/g, "");
    if (d.length < 10) return null;
    if (d.length <= 11) d = "55" + d; // número nacional: acrescenta o código do Brasil
    return "https://wa.me/" + d;
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  var WA_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8 0-1.4.7-2 1-2.3.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.1.1.7-.1 1.3z"/></svg>';

  function render() {
    var rows = filtered(), body = $("[data-rows]");
    body.textContent = "";
    var frag = document.createDocumentFragment();
    rows.forEach(function (r) {
      var tr = document.createElement("tr");
      tr.appendChild(el("td", "num", String(all.length - all.indexOf(r))));
      tr.appendChild(el("td", "nowrap", fmtDate(r.createdAt)));
      tr.appendChild(el("td", "name", r.name));

      var tdMail = el("td");
      var a = el("a", null, r.email); a.href = "mailto:" + r.email; tdMail.appendChild(a);
      tr.appendChild(tdMail);

      var tdTel = el("td", "nowrap"), wa = waLink(r.phone);
      if (wa) {
        var w = el("a", "wa"); w.href = wa; w.target = "_blank"; w.rel = "noopener";
        w.innerHTML = WA_ICON; w.appendChild(document.createTextNode(r.phone));
        w.title = "Abrir conversa no WhatsApp";
        tdTel.appendChild(w);
      } else tdTel.textContent = r.phone || "";
      tr.appendChild(tdTel);

      tr.appendChild(r.social ? el("td", null, r.social) : el("td", "dash", "—"));

      var tdSrc = el("td");
      if (r.utmSource) {
        tdSrc.appendChild(el("span", "tag", r.utmSource));
        if (r.utmCampaign) tdSrc.appendChild(document.createTextNode(" " + r.utmCampaign));
      } else { tdSrc.className = "dash"; tdSrc.textContent = "direto"; }
      tr.appendChild(tdSrc);

      tr.appendChild(el("td", "num", String(r.submissions || 1)));
      frag.appendChild(tr);
    });
    body.appendChild(frag);
    $("[data-empty]").hidden = rows.length > 0;
    $("[data-count]").textContent = rows.length === all.length
      ? "Mostrando todas as " + all.length.toLocaleString("pt-BR") + " inscrições, das mais recentes para as mais antigas."
      : rows.length.toLocaleString("pt-BR") + " de " + all.length.toLocaleString("pt-BR") + " inscrições.";
  }

  var t;
  $("[data-search]").addEventListener("input", function () { clearTimeout(t); t = setTimeout(render, 120); });

  /* ---------- planilha (CSV que abre direto no Excel, com acentos) ---------- */
  $("[data-csv]").addEventListener("click", function () {
    var cols = [
      ["Nº", function (r) { return all.length - all.indexOf(r); }],
      ["Inscrito em", function (r) { return fmtDate(r.createdAt); }],
      ["Nome", "name"], ["E-mail", "email"], ["Telefone / WhatsApp", "phone"], ["Redes sociais", "social"],
      ["Origem (utm_source)", "utmSource"], ["Mídia (utm_medium)", "utmMedium"], ["Campanha", "utmCampaign"], ["Conteúdo", "utmContent"],
      ["Página de origem", "referrer"], ["Envios", "submissions"],
      ["Última atualização", function (r) { return fmtDate(r.updatedAt); }]
    ];
    function cell(v) {
      v = v == null ? "" : String(v);
      if (/^[=+\-@\t\r]/.test(v) && !/^@[\w.]+$/.test(v)) v = "'" + v; // evita fórmulas no Excel (mantém @perfil)
      return /[";\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
    }
    var lines = [cols.map(function (c) { return cell(c[0]); }).join(";")];
    filtered().forEach(function (r) {
      lines.push(cols.map(function (c) { return cell(typeof c[1] === "function" ? c[1](r) : r[c[1]]); }).join(";"));
    });
    var blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    var d = new Date(), pad = function (n) { return String(n).padStart(2, "0"); };
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "inscricoes-workshop-" + d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "-" + pad(d.getHours()) + pad(d.getMinutes()) + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });

  start();
})();
