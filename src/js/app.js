/* =========================================================
   Preguntas test y de desarrollo de Sostenibilidad — App
   ========================================================= */
(function(){
"use strict";

/* ---------- Datos ---------- */
const TEMARIO = window.TEMARIO;
const QT = window.PREGUNTAS_TEMARIO.map(q => Object.assign({src:"T"}, q));
const QI = window.PREGUNTAS_IA.map(q => Object.assign({src:"I"}, q));
const ALLQ = QT.concat(QI);
const QBYID = Object.fromEntries(ALLQ.map(q => [q.id, q]));
const DEV = window.DESARROLLO;
const UFS = [1,2,3,4,5,6];
const LET = ["a","b","c","d"];
const ufInfo = uf => TEMARIO.find(t => t.uf === uf);
const ufLabel = uf => `UF${uf}. ${ufInfo(uf).titulo}`;

/* ---------- Contenidos de examen (propuestos por la profesora) ---------- */
const EXI = window.EXAMEN_INFO;
const EXC = [];
window.EXAMEN.forEach(u => u.contenidos.forEach(c => EXC.push(Object.assign({uf:u.uf}, c))));
const EXQ = {}, EXD = {}, EXS = {};
EXC.forEach(c => {
  c.test.forEach(id => (EXQ[id] = EXQ[id] || []).includes(c.titulo) || EXQ[id].push(c.titulo));
  c.dev.forEach(id => (EXD[id] = EXD[id] || []).includes(c.titulo) || EXD[id].push(c.titulo));
  c.slides.forEach(k => { const key = c.uf + ":" + k; (EXS[key] = EXS[key] || []).push(c.titulo); });
});
const EXTIPO = {"test":"Tipo test", "probablemente test":"Probablemente test", "desarrollo":"Desarrollo", "":"Teoría"};
function exBadge(titles){
  return titles && titles.length ? `<span class="badge ex" title="Contenido de examen: ${esc(titles.join(" · "))}">⭐ Pregunta de examen</span>` : "";
}

/* ---------- Recursos (en el HTML compilado van incrustados en window.ASSETS) ---------- */
const pad2 = n => String(n).padStart(2, "0");
function slideSrc(uf, k){
  const key = `uf${uf}_${pad2(k)}`;
  return (window.ASSETS && window.ASSETS.slides && window.ASSETS.slides[key]) || `assets/slides/${key}.webp`;
}
function imgSrc(name){
  return (window.ASSETS && window.ASSETS.img && window.ASSETS.img[name]) || `assets/img/${name}.png`;
}

/* ---------- Utilidades ---------- */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = (n, d=2) => Number(n).toFixed(d).replace(".", ",").replace(/,00$/, "").replace(/(,\d)0$/, "$1");
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
function shuffle(a){ a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ\s]/g, " ").replace(/\s+/g, " ").trim();
function hasTerm(text, alt){
  const a = norm(alt); if (!a) return false;
  if (a.length <= 3) return new RegExp(`(^| )${a}( |$)`).test(text);
  return text.includes(a);
}
function secsToStr(s){ s = Math.max(0, Math.round(s)); const m = Math.floor(s/60), r = s % 60; return `${pad2(m)}:${pad2(r)}`; }
function dateStr(t){ const d = new Date(t); return d.toLocaleDateString("es-ES", {day:"2-digit", month:"2-digit"}) + " " + d.toLocaleTimeString("es-ES", {hour:"2-digit", minute:"2-digit"}); }

/* ---------- Persistencia ---------- */
const KEY = "sasp_sostenibilidad_v1";
let DB;
function load(){
  try { DB = JSON.parse(localStorage.getItem(KEY)) || {}; } catch(e){ DB = {}; }
  DB.history = DB.history || []; DB.qstats = DB.qstats || {}; DB.dev = DB.dev || {};
  DB.cfg = DB.cfg || {src:"T", ufs:[1,2,3,4,5,6], n:"all", shuffle:true};
}
function save(){ try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch(e){ console.warn("No se pudo guardar", e); } }
load();

/* ---------- Navegación ---------- */
let VIEW = "home", TIMER = null, TEST = null, VIEWING = null;
const app = $("#app");
function go(view, arg){
  if (VIEW === "test" && view !== "test" && TEST && !TEST.done){
    return confirmBox("¿Salir del test?", "Perderás las respuestas de este intento. Si quieres guardarlas, pulsa «Finalizar test».", "Salir sin guardar", () => { TEST = null; go(view, arg); });
  }
  clearInterval(TIMER); TIMER = null;
  document.body.classList.remove("noscroll");
  VIEW = view;
  $$(".topnav button").forEach(b => b.classList.toggle("active", b.dataset.go === view));
  window.scrollTo({top:0, behavior:"instant"});
  ({home:renderHome, test:renderTest, results:renderResults, dashboard:renderDashboard, desarrollo:renderDesarrollo, temario:renderTemario, examen:renderExamen})[view](arg);
}
document.addEventListener("click", e => {
  const g = e.target.closest("[data-go]");
  if (g){ e.preventDefault(); go(g.dataset.go, g.dataset.arg ? JSON.parse(g.dataset.arg) : undefined); }
});

/* ---------- Modal ---------- */
function modal(html, wide){ const b = $("#modal-box"); b.innerHTML = html; b.classList.toggle("wide", !!wide); $("#modal").classList.remove("hidden"); }
function closeModal(){ $("#modal").classList.add("hidden"); }
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") closeModal(); });
function confirmBox(title, text, okLabel, onOk, cancelLabel){
  modal(`<h3>${title}</h3><p class="muted">${text}</p><div class="row" style="justify-content:flex-end;margin-top:16px">
    <button class="btn ghost" id="m-cancel">${cancelLabel || "Cancelar"}</button><button class="btn primary" id="m-ok">${okLabel}</button></div>`);
  $("#m-cancel").onclick = closeModal;
  $("#m-ok").onclick = () => { closeModal(); onOk(); };
}

/* ---------- Selección de preguntas ---------- */
function pool(src, ufs){
  const base = src === "T" ? QT : src === "I" ? QI : ALLQ;
  return base.filter(q => ufs.includes(q.uf));
}
function failedPool(){
  return ALLQ.filter(q => { const s = DB.qstats[q.id]; return s && (s.last === "w" || s.last === "b" || s.w > s.c); });
}

/* =========================================================
   INSTALAR COMO APP (móvil y ordenador)
   ========================================================= */
const APP_URL = "https://davidgabsan.github.io/preguntas-sostenibilidad/";
const IS_WEB = /^https?:$/.test(location.protocol);
const IS_STANDALONE = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
const UA = navigator.userAgent;
const IS_IOS = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const IS_ANDROID = /Android/.test(UA);
const IS_MOBILE = IS_IOS || IS_ANDROID;
let INSTALL_EVT = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); INSTALL_EVT = e; });
window.addEventListener("appinstalled", () => { INSTALL_EVT = null; closeModal(); });
function installHelp(){
  const urlBox = `<div class="urlbox"><span style="flex:1">🔗 <b>${APP_URL}</b></span><button class="btn sm" id="i-copy">Copiar</button></div>`;
  let body = "";
  if (IS_STANDALONE) body = `<p>✔ Ya estás usando la <b>app instalada</b>. ¡Todo listo!</p>`;
  else if (IS_IOS) body = `
    ${IS_WEB ? "" : `<p class="muted">Primero abre este enlace en <b>Safari</b>:</p>${urlBox}`}
    <ol class="steps">
      <li><span>Abre la web en <b>Safari</b> (en iOS 16.4 o posterior también vale Chrome).</span></li>
      <li><span>Pulsa el botón <b>Compartir</b> <span class="kbd">⬆︎</span> (abajo en iPhone, arriba en iPad).</span></li>
      <li><span>Baja y elige <b>«Añadir a pantalla de inicio»</b>.</span></li>
      <li><span>Pulsa <b>«Añadir»</b>. Aparecerá el icono 🌿 en tu pantalla de inicio.</span></li>
    </ol>`;
  else if (IS_ANDROID) body = `
    ${IS_WEB ? "" : `<p class="muted">Primero abre este enlace en <b>Chrome</b>:</p>${urlBox}`}
    ${INSTALL_EVT ? `<p><button class="btn primary big" id="i-now">📲 Instalar ahora</button></p>` : ""}
    <ol class="steps">
      <li><span>Abre la web en <b>Chrome</b>.</span></li>
      <li><span>Pulsa el menú <span class="kbd">⋮</span> (arriba a la derecha).</span></li>
      <li><span>Elige <b>«Instalar aplicación»</b> o <b>«Añadir a pantalla de inicio»</b>.</span></li>
    </ol>`;
  else body = `
    <p>Escanea el código con la cámara del móvil para abrir la app y luego sigue los pasos para añadirla a la pantalla de inicio:</p>
    <div class="qrbox">${window.APP_QR || ""}<div class="small muted"><b>iPhone:</b> Safari → Compartir ⬆︎ → «Añadir a pantalla de inicio».<br><br><b>Android:</b> Chrome → menú ⋮ → «Instalar aplicación».</div></div>
    ${INSTALL_EVT ? `<p style="margin-top:14px"><button class="btn primary" id="i-now">💻 Instalar también en este ordenador</button></p>` : `<p class="small muted" style="margin-top:12px">En el ordenador, Chrome y Edge muestran un icono de instalar en la barra de direcciones.</p>`}`;
  modal(`<h3>📲 Instalar la app en el móvil</h3>
    <p class="muted small" style="margin-top:0">Funciona como una app normal: icono propio, pantalla completa y <b>sin internet</b> después de abrirla una vez. Gratis y sin tiendas.</p>
    ${body}
    ${(IS_IOS || IS_ANDROID) && IS_WEB ? urlBox : ""}${!IS_MOBILE && !IS_STANDALONE ? urlBox : ""}
    <p class="small muted" style="margin-bottom:0">Tus resultados se guardan solo en tu dispositivo. Si cambias de navegador o a la app instalada, puedes pasarlos con Exportar/Importar en el dashboard.</p>
    <div class="row" style="justify-content:flex-end;margin-top:14px">
      ${IS_WEB ? `<a class="btn ghost sm" href="Preguntas_Sostenibilidad.html" download>⬇️ Descargar versión archivo</a>` : ""}
      <button class="btn primary" id="i-ok">Entendido</button></div>`);
  $("#i-ok").onclick = closeModal;
  const cp = $("#i-copy"); if (cp) cp.onclick = () => { (navigator.clipboard ? navigator.clipboard.writeText(APP_URL) : Promise.reject()).then(() => cp.textContent = "¡Copiado!", () => prompt("Copia el enlace:", APP_URL)); };
  const nw = $("#i-now"); if (nw) nw.onclick = async () => { INSTALL_EVT.prompt(); await INSTALL_EVT.userChoice.catch(() => {}); INSTALL_EVT = null; closeModal(); };
}

/* =========================================================
   INICIO
   ========================================================= */
function mastery(uf){
  const qs = ALLQ.filter(q => q.uf === uf);
  let ok = 0; qs.forEach(q => { const s = DB.qstats[q.id]; if (s && s.last === "c") ok++; });
  return pct(ok, qs.length);
}
function renderHome(){
  const cfg = DB.cfg;
  const nT = QT.length, nI = QI.length, nD = DEV.length;
  const fails = failedPool().length;
  const showBar = IS_MOBILE && !IS_STANDALONE && !cfg.hideInstall;
  app.innerHTML = `
  ${showBar ? `<div class="installbar"><span class="ib-ico">📲</span><div style="flex:1"><b>Instala esta app en tu móvil</b><div class="small muted">Icono propio y funciona sin internet.</div></div><button class="btn sm primary" id="ib-how">Cómo</button><button class="btn sm ghost" id="ib-x" title="Ocultar">✕</button></div>` : ""}
  <section class="hero">
    <div class="deco">🌳</div>
    <h1>Preguntas test y de desarrollo de Sostenibilidad</h1>
    <p>Practica con preguntas tipo test de las 6 unidades formativas, preguntas extra generadas siguiendo el temario, preguntas de desarrollo y repaso con diapositivas de resumen.</p>
    <div class="hero-stats">
      <div class="hero-stat"><b>${nT}</b><span>test del temario</span></div>
      <div class="hero-stat"><b>${nI}</b><span>test generadas por IA</span></div>
      <div class="hero-stat"><b>${nD}</b><span>de desarrollo</span></div>
      <div class="hero-stat"><b>${DB.history.length}</b><span>tests realizados</span></div>
    </div>
    <div class="hero-actions">
      <button class="btn exam-cta" data-go="examen">⭐ Contenidos de examen propuestos por la profesora</button>
      ${IS_STANDALONE ? "" : `<button class="btn" id="h-install">📲 Instalar en el móvil</button>`}
      <button class="btn" data-go="dashboard">📊 Dashboard y estadísticas</button>
      <button class="btn" data-go="desarrollo">✍️ Preguntas de desarrollo</button>
      <button class="btn" data-go="temario">📚 Temario y diapositivas</button>
    </div>
  </section>

  <h2 class="h-sec" style="margin-top:26px">⚡ Empieza rápido</h2>
  <div class="grid g4">
    <button class="quick" data-quick="T"><span class="q-ico">📘</span><b>Todas las preguntas del temario</b><span>${nT} preguntas clave de las UF1–UF6.</span></button>
    <button class="quick" data-quick="A"><span class="q-ico">🌱</span><b>Temario + generadas por IA</b><span>${nT + nI} preguntas de todas las unidades.</span></button>
    <button class="quick" data-quick="I"><span class="q-ico">🤖</span><b>Otras preguntas generadas por la IA</b><span>${nI} preguntas nuevas siguiendo el temario.</span></button>
    <button class="quick" data-quick="S"><span class="q-ico">⏱️</span><b>Simulacro de 30 al azar</b><span>Mezcla de temario e IA de todas las UF.</span></button>
    <button class="quick" data-quick="F" ${fails ? "" : "disabled style='opacity:.55'"}><span class="q-ico">🔁</span><b>Repasar mis fallos</b><span>${fails ? fails + " preguntas falladas o en blanco la última vez." : "Aún no tienes fallos registrados."}</span></button>
  </div>

  <h2 class="h-sec" style="margin-top:28px">🧩 Practicar por módulos <small>Elige unidad y tipo de preguntas</small></h2>
  <div class="grid g3">
    ${TEMARIO.map(t => {
      const a = QT.filter(q => q.uf === t.uf).length, b = QI.filter(q => q.uf === t.uf).length, m = mastery(t.uf);
      return `<div class="uf-tile">
        <h4><span class="ico">${t.icono}</span><span>UF${t.uf}. ${esc(t.titulo)}</span></h4>
        <div class="meta">Dominio actual: <b>${m}%</b> de sus ${a + b} preguntas acertadas la última vez</div>
        <div class="meter"><i style="width:${m}%"></i></div>
        <div class="row">
          <button class="btn sm" data-uf="${t.uf}" data-src="T" title="Preguntas clave del temario">📘 Temario (${a})</button>
          <button class="btn sm" data-uf="${t.uf}" data-src="I" title="Generadas por IA">🤖 IA (${b})</button>
        </div>
        <div class="row">
          <button class="btn sm primary" data-uf="${t.uf}" data-src="A">🌱 Todo (${a + b})</button>
          <button class="btn sm ghost" data-slides="${t.uf}">📚 Diapositivas</button>
        </div>
      </div>`;}).join("")}
  </div>

  <section class="card" style="margin-top:28px">
    <h2 class="h-sec">⚙️ Configura tu test</h2>
    <div class="cfg-block"><div class="lbl">Origen de las preguntas</div>
      <div class="seg" id="cfg-src">
        <button data-v="T">📘 Solo temario</button>
        <button data-v="I">🤖 Otras preguntas generadas por la IA</button>
        <button data-v="A">🌱 Temario + IA</button>
      </div>
    </div>
    <div class="cfg-block"><div class="lbl">Unidades formativas</div>
      <div class="row" id="cfg-ufs">
        ${UFS.map(u => `<button class="chip" data-v="${u}">UF${u} <small id="cnt-${u}"></small></button>`).join("")}
        <button class="btn sm ghost" id="cfg-all">Todas</button><button class="btn sm ghost" id="cfg-none">Ninguna</button>
      </div>
    </div>
    <div class="cfg-block row">
      <div><div class="lbl" style="font-weight:700;font-size:13px;text-transform:uppercase;letter-spacing:.6px;color:var(--g700);margin-bottom:8px">Nº de preguntas</div>
        <select id="cfg-n"><option value="all">Todas las disponibles</option><option value="10">10</option><option value="20">20</option><option value="30">30</option><option value="40">40</option><option value="50">50</option></select>
      </div>
      <label class="check" style="margin-top:26px"><input type="checkbox" id="cfg-shuffle"> Barajar el orden de las preguntas</label>
    </div>
    <div class="row" style="margin-top:6px">
      <span class="muted" id="cfg-summary"></span><span class="spacer"></span>
      <button class="btn primary big" id="cfg-start">▶ Comenzar test</button>
    </div>
    <p class="muted small" style="margin:12px 0 0">Puntuación: correcta <b>+1</b> · incorrecta <b>−0,25</b> · en blanco <b>0</b>. Las preguntas del temario mantienen su texto y orden de respuestas originales; en las de IA se barajan las opciones.</p>
  </section>`;

  // quick
  const hi = $("#h-install"); if (hi) hi.onclick = installHelp;
  const ibh = $("#ib-how"); if (ibh) ibh.onclick = installHelp;
  const ibx = $("#ib-x"); if (ibx) ibx.onclick = () => { DB.cfg.hideInstall = true; save(); ibx.closest(".installbar").remove(); };
  $$("[data-quick]").forEach(b => b.onclick = () => {
    const k = b.dataset.quick;
    if (k === "T") startTest({src:"T", ufs:UFS, n:"all", shuffle:DB.cfg.shuffle, label:"Todo el temario"});
    if (k === "A") startTest({src:"A", ufs:UFS, n:"all", shuffle:DB.cfg.shuffle, label:"Temario + IA"});
    if (k === "I") startTest({src:"I", ufs:UFS, n:"all", shuffle:DB.cfg.shuffle, label:"Solo IA"});
    if (k === "S") startTest({src:"A", ufs:UFS, n:30, shuffle:true, label:"Simulacro 30"});
    if (k === "F" && failedPool().length) startTest({custom:failedPool(), shuffle:true, label:"Repaso de fallos"});
  });
  $$("[data-uf][data-src]").forEach(b => b.onclick = () => {
    const uf = +b.dataset.uf, src = b.dataset.src;
    startTest({src, ufs:[uf], n:"all", shuffle:DB.cfg.shuffle, label:`UF${uf} · ${src==="T"?"Temario":src==="I"?"IA":"Temario + IA"}`});
  });
  $$("[data-slides]").forEach(b => b.onclick = () => go("temario", {uf:+b.dataset.slides, k:1}));

  // config
  const upd = () => {
    $$("#cfg-src button").forEach(b => b.classList.toggle("on", b.dataset.v === cfg.src));
    $$("#cfg-ufs .chip").forEach(b => {
      const u = +b.dataset.v; b.classList.toggle("on", cfg.ufs.includes(u));
      $("#cnt-" + u).textContent = `(${pool(cfg.src, [u]).length})`;
    });
    $("#cfg-n").value = String(cfg.n); $("#cfg-shuffle").checked = cfg.shuffle;
    const av = pool(cfg.src, cfg.ufs).length, n = cfg.n === "all" ? av : Math.min(+cfg.n, av);
    $("#cfg-summary").innerHTML = av ? `Se lanzarán <b>${n}</b> de ${av} preguntas disponibles.` : "Selecciona al menos una unidad.";
    $("#cfg-start").disabled = !av; save();
  };
  $$("#cfg-src button").forEach(b => b.onclick = () => { cfg.src = b.dataset.v; upd(); });
  $$("#cfg-ufs .chip").forEach(b => b.onclick = () => {
    const u = +b.dataset.v; cfg.ufs = cfg.ufs.includes(u) ? cfg.ufs.filter(x => x !== u) : cfg.ufs.concat(u).sort(); upd(); });
  $("#cfg-all").onclick = () => { cfg.ufs = UFS.slice(); upd(); };
  $("#cfg-none").onclick = () => { cfg.ufs = []; upd(); };
  $("#cfg-n").onchange = e => { cfg.n = e.target.value === "all" ? "all" : +e.target.value; upd(); };
  $("#cfg-shuffle").onchange = e => { cfg.shuffle = e.target.checked; upd(); };
  $("#cfg-start").onclick = () => {
    const srcL = {T:"Temario", I:"IA", A:"Temario + IA"}[cfg.src];
    const ufL = cfg.ufs.length === 6 ? "Todas las UF" : cfg.ufs.map(u => "UF" + u).join(", ");
    startTest({src:cfg.src, ufs:cfg.ufs.slice(), n:cfg.n, shuffle:cfg.shuffle, label:`${srcL} · ${ufL}`});
  };
  upd();
}

/* =========================================================
   TEST
   ========================================================= */
function startTest(cfg){
  let qs = cfg.custom ? cfg.custom.slice() : pool(cfg.src, cfg.ufs);
  if (cfg.shuffle) qs = shuffle(qs);
  else qs.sort((a, b) => a.uf - b.uf || (a.src === b.src ? 0 : a.src === "T" ? -1 : 1));
  if (cfg.n !== "all" && cfg.n) qs = (cfg.shuffle ? qs : shuffle(qs)).slice(0, +cfg.n);
  if (!qs.length) return;
  TEST = {
    label: cfg.label || "Test", cfg,
    items: qs.map(q => ({id:q.id, order: q.src === "I" ? shuffle([0,1,2,3]) : [0,1,2,3]})),
    ans: qs.map(() => null), idx: 0, start: Date.now(), done:false
  };
  go("test");
}
function renderTest(){
  if (!TEST){ return go("home"); }
  const t = TEST, it = t.items[t.idx], q = QBYID[it.id], N = t.items.length;
  const answered = t.ans.filter(a => a !== null).length;
  const origin = q.src === "T"
    ? `<span class="badge">📘 Temario UF${q.uf}</span>`
    : `<span class="badge ia">🤖 Generada por IA</span>`;
  app.innerHTML = `
  <div class="test-head">
    <button class="btn ghost sm" id="t-exit">✕ Salir</button>
    <b style="color:var(--g900)">${esc(t.label)}</b>
    <div class="progress" title="${answered} de ${N} respondidas"><i style="width:${pct(answered, N)}%"></i></div>
    <span class="timer" id="t-timer">00:00</span>
    <button class="btn primary sm" id="t-finish">✔ Finalizar test</button>
  </div>
  <section class="card qcard">
    <div class="qmeta"><span class="badge uf">UF${q.uf}</span>${origin}${exBadge(EXQ[q.id])}<span class="spacer"></span><span class="muted small">Pregunta <b>${t.idx + 1}</b> de ${N} · ${answered} respondidas</span></div>
    <p class="qtext">${esc(q.q)}</p>
    ${q.img ? `<img class="qimg" src="${imgSrc(q.img)}" alt="Etiqueta">` : ""}
    <div class="opts">
      ${it.order.map((oi, k) => `<button class="opt ${t.ans[t.idx] === oi ? "sel" : ""}" data-oi="${oi}"><span class="L">${LET[k]}</span><span>${esc(q.o[oi])}</span></button>`).join("")}
    </div>
    <div class="hint">Pulsa una opción para marcarla; pulsa otra vez para dejarla en blanco. Teclado: <b>A–D</b> o <b>1–4</b> para responder, <b>← →</b> para moverte.</div>
    <div class="test-nav">
      <button class="btn" id="t-prev" ${t.idx === 0 ? "disabled" : ""}>← Anterior</button>
      <button class="btn ghost" id="t-clear" ${t.ans[t.idx] === null ? "disabled" : ""}>Dejar en blanco</button>
      <span class="spacer"></span>
      ${t.idx < N - 1 ? `<button class="btn primary" id="t-next">Siguiente →</button>` : `<button class="btn primary" id="t-finish2">✔ Terminar y corregir</button>`}
    </div>
    <div class="palette">${t.items.map((x, i) => `<button class="${t.ans[i] !== null ? "ans" : ""} ${i === t.idx ? "cur" : ""}" data-i="${i}" title="Pregunta ${i+1}">${i + 1}</button>`).join("")}</div>
  </section>`;
  const tick = () => { const e = $("#t-timer"); if (e) e.textContent = secsToStr((Date.now() - t.start) / 1000); };
  tick(); clearInterval(TIMER); TIMER = setInterval(tick, 1000);
  $$(".opt").forEach(b => b.onclick = () => choose(+b.dataset.oi));
  $("#t-prev").onclick = () => move(-1);
  const nx = $("#t-next"); if (nx) nx.onclick = () => move(1);
  $("#t-clear").onclick = () => { t.ans[t.idx] = null; renderTest(); };
  $$(".palette button").forEach(b => b.onclick = () => { t.idx = +b.dataset.i; renderTest(); });
  $("#t-exit").onclick = () => go("home");
  $("#t-finish").onclick = askFinish;
  const f2 = $("#t-finish2"); if (f2) f2.onclick = askFinish;
}
function choose(oi){
  const t = TEST; t.ans[t.idx] = t.ans[t.idx] === oi ? null : oi;
  renderTest();
}
function move(d){ const t = TEST; const n = t.idx + d; if (n >= 0 && n < t.items.length){ t.idx = n; renderTest(); } }
function askFinish(){
  const blanks = TEST.ans.filter(a => a === null).length;
  const txt = blanks ? `Tienes <b>${blanks}</b> pregunta(s) en blanco (no suman ni restan).` : "Has respondido todas las preguntas.";
  confirmBox("¿Finalizar y corregir?", txt + " Las incorrectas restan 0,25.", "Corregir test", finishTest, "Seguir respondiendo");
}
function finishTest(){
  const t = TEST; t.done = true; clearInterval(TIMER);
  let c = 0, w = 0, b = 0;
  const items = t.items.map((it, i) => {
    const q = QBYID[it.id], a = t.ans[i];
    const res = a === null ? "b" : a === q.a ? "c" : "w";
    if (res === "c") c++; else if (res === "w") w++; else b++;
    const s = DB.qstats[q.id] || {c:0, w:0, b:0};
    s[res]++; s.last = res; s.t = Date.now(); DB.qstats[q.id] = s;
    return {id:q.id, uf:q.uf, src:q.src, a, r:res, o:it.order};
  });
  const n = items.length, score = c - w * 0.25, nota = Math.max(0, score) / n * 10;
  const entry = {id:Date.now(), date:Date.now(), label:t.label, n, c, w, b, score, nota, secs:Math.round((Date.now() - t.start)/1000), items};
  DB.history.push(entry);
  if (DB.history.length > 300) DB.history = DB.history.slice(-300);
  save(); TEST = null;
  go("results", entry.id);
}

/* =========================================================
   RESULTADOS
   ========================================================= */
let RFILTER = "all";
function renderResults(id){
  const e = DB.history.find(h => h.id === id) || DB.history[DB.history.length - 1];
  if (!e) return go("home");
  VIEWING = e.id;
  const msg = e.nota >= 9 ? "¡Sobresaliente! 🌟" : e.nota >= 7 ? "¡Muy bien! 🌿" : e.nota >= 5 ? "Aprobado, ¡sigue así! 🌱" : "Toca repasar un poco más 💪";
  const byUf = UFS.map(u => { const it = e.items.filter(x => x.uf === u); return {u, n:it.length, c:it.filter(x=>x.r==="c").length, w:it.filter(x=>x.r==="w").length, b:it.filter(x=>x.r==="b").length}; }).filter(x => x.n);
  app.innerHTML = `
  <section class="res-wrap">
    <div class="res-hero">
      <div class="nota" style="--p:${e.nota * 10}"><div><b>${fmt(e.nota, 2)}</b><span>nota sobre 10</span></div></div>
      <div>
        <h2>${msg}</h2>
        <div style="opacity:.9">${esc(e.label)} · ${dateStr(e.date)} · ${secsToStr(e.secs)} min</div>
        <div class="kpis">
          <div class="kpi ok"><b>✔ ${e.c}</b><span>aciertos (+${e.c})</span></div>
          <div class="kpi bad"><b>✘ ${e.w}</b><span>fallos (−${fmt(e.w * 0.25)})</span></div>
          <div class="kpi"><b>○ ${e.b}</b><span>en blanco (0)</span></div>
          <div class="kpi"><b>${fmt(e.score)}</b><span>puntos de ${e.n}</span></div>
          <div class="kpi"><b>${pct(e.c, e.n)}%</b><span>de acierto</span></div>
          ${e.n === EXI.test ? `<div class="kpi"><b>${fmt(Math.max(0, e.c * EXI.testPts / EXI.test - e.w * EXI.penal))}</b><span>de ${EXI.testPts} pts con baremo de examen</span></div>` : ""}
        </div>
        <div class="row" style="margin-top:16px">
          <button class="btn" data-go="home">🏠 Menú inicial</button>
          <button class="btn" data-go="dashboard">📊 Ver dashboard</button>
          ${e.w + e.b ? `<button class="btn" id="r-retry">🔁 Repetir falladas y en blanco (${e.w + e.b})</button>` : ""}
          <button class="btn" id="r-again">↻ Repetir este test</button>
        </div>
      </div>
    </div>
  </section>

  <div class="grid g2" style="margin-top:18px">
    <section class="card">
      <h3 class="h-sec">Resultado del test</h3>
      <div class="row" style="align-items:center;gap:20px">
        <div class="chart" id="r-donut" style="width:170px"></div>
        <div class="legend" style="flex-direction:column;gap:8px">
          <span><i style="background:${Charts.COLORS.ok}"></i>Aciertos: <b>${e.c}</b></span>
          <span><i style="background:${Charts.COLORS.bad}"></i>Fallos: <b>${e.w}</b></span>
          <span><i style="background:${Charts.COLORS.blank}"></i>En blanco: <b>${e.b}</b></span>
        </div>
      </div>
    </section>
    <section class="card">
      <h3 class="h-sec">Por unidad en este test</h3>
      <table class="data"><thead><tr><th>Unidad</th><th class="num">✔</th><th class="num">✘</th><th class="num">○</th><th class="num">Nota</th></tr></thead>
      <tbody>${byUf.map(r => `<tr><td>UF${r.u}. ${esc(ufInfo(r.u).titulo)}</td><td class="num">${r.c}</td><td class="num">${r.w}</td><td class="num">${r.b}</td><td class="num"><b>${fmt(Math.max(0, r.c - r.w*0.25)/r.n*10, 1)}</b></td></tr>`).join("")}</tbody></table>
    </section>
  </div>

  <section class="card" style="margin-top:18px">
    <h3 class="h-sec">🔍 Revisión de preguntas <small>Verde: acertadas · Rojo: falladas (tu respuesta y la correcta) · Gris: en blanco (con la respuesta correcta para estudiar)</small></h3>
    <div class="filters" id="r-filters">
      <button class="chip" data-f="all">Todas (${e.n})</button>
      <button class="chip" data-f="c">✔ Acertadas (${e.c})</button>
      <button class="chip" data-f="w">✘ Falladas (${e.w})</button>
      <button class="chip" data-f="b">○ En blanco (${e.b})</button>
      <span class="spacer"></span>
      <label class="check small"><input type="checkbox" id="r-expl" checked> Mostrar explicaciones</label>
    </div>
    <div id="r-list"></div>
  </section>`;
  Charts.donut($("#r-donut"), [{label:"Aciertos", value:e.c, color:Charts.COLORS.ok},{label:"Fallos", value:e.w, color:Charts.COLORS.bad},{label:"En blanco", value:e.b, color:Charts.COLORS.blank}], {center:pct(e.c, e.n) + "%", centerColor:"#1d2b22"});
  const drawList = () => {
    $$("#r-filters .chip").forEach(b => b.classList.toggle("on", b.dataset.f === RFILTER));
    const showE = $("#r-expl").checked;
    const its = e.items.filter(x => RFILTER === "all" || x.r === RFILTER);
    $("#r-list").innerHTML = its.length ? its.map(x => reviewCard(x, e.items.indexOf(x) + 1, showE)).join("") : `<p class="muted">No hay preguntas en este filtro.</p>`;
    $$("#r-list [data-slide]").forEach(b => b.onclick = () => { const [u, k] = b.dataset.slide.split(":"); go("temario", {uf:+u, k:+k}); });
  };
  $$("#r-filters .chip").forEach(b => b.onclick = () => { RFILTER = b.dataset.f; drawList(); });
  $("#r-expl").onchange = drawList;
  RFILTER = "all"; drawList();
  const r1 = $("#r-retry"); if (r1) r1.onclick = () => startTest({custom:e.items.filter(x => x.r !== "c").map(x => QBYID[x.id]).filter(Boolean), shuffle:true, label:"Repetir falladas"});
  $("#r-again").onclick = () => startTest({custom:e.items.map(x => QBYID[x.id]).filter(Boolean), shuffle:true, label:e.label});
}
function reviewCard(x, num, showE){
  const q = QBYID[x.id]; if (!q) return "";
  const order = x.o || [0,1,2,3];
  const head = x.r === "c" ? `<span class="status-ico" style="color:var(--ok-ink)">✔ Acertada</span>` : x.r === "w" ? `<span class="status-ico" style="color:var(--bad-ink)">✘ Fallada</span>` : `<span class="status-ico" style="color:var(--ink2)">○ En blanco</span>`;
  const opts = order.map((oi, k) => {
    let cls = "", tag = "";
    if (oi === q.a){ cls = "right"; tag = `<span class="tag t-ok">${x.r === "c" ? "Tu respuesta ✔" : "Correcta"}</span>`; }
    else if (oi === x.a){ cls = "wrong"; tag = `<span class="tag t-bad">Tu respuesta ✘</span>`; }
    return `<div class="ro ${cls}"><span class="L">${LET[k]})</span><span>${esc(q.o[oi])}</span>${tag}</div>`;
  }).join("");
  const origin = q.src === "T" ? `<span class="badge">📘 Temario UF${q.uf}</span>` : `<span class="badge ia">🤖 IA</span>`;
  return `<div class="rev ${x.r}">
    <div class="row"><b>${num}.</b> ${head}<span class="badge uf">UF${q.uf}</span>${origin}${exBadge(EXQ[q.id])}</div>
    <div class="rq">${esc(q.q)}</div>
    ${q.img ? `<img class="qimg" src="${imgSrc(q.img)}" alt="Etiqueta" style="max-height:80px">` : ""}
    ${opts}
    ${showE ? `<div class="expl">💡 <b>Explicación:</b> ${esc(q.e)} ${q.s ? `· <button class="linkbtn" data-slide="${q.uf}:${q.s}">Ver diapositiva ${q.s} de la UF${q.uf}</button>` : ""}</div>` : ""}
  </div>`;
}

/* =========================================================
   DASHBOARD
   ========================================================= */
function aggregate(){
  const H = DB.history;
  const uf = {}; UFS.forEach(u => uf[u] = {c:0, w:0, b:0, seen:new Set(), total:ALLQ.filter(q => q.uf === u).length});
  const src = {T:{c:0,w:0,b:0}, I:{c:0,w:0,b:0}};
  H.forEach(h => h.items.forEach(x => {
    if (!uf[x.uf]) return;
    uf[x.uf][x.r]++; uf[x.uf].seen.add(x.id);
    if (src[x.src]) src[x.src][x.r]++;
  }));
  return {H, uf, src};
}
function accOf(o){ const n = o.c + o.w + o.b; return n ? o.c / n * 100 : null; }
function notaOf(o){ const n = o.c + o.w + o.b; return n ? Math.max(0, o.c - o.w * .25) / n * 10 : null; }

function recommendations(A){
  const recs = [];
  const H = A.H;
  if (!H.length){
    recs.push({i:"🌱", t:"Empieza por el temario", p:"Haz primero «Todas las preguntas del temario»: cubren los conceptos clave de cada unidad y son las que más se parecen al examen.", btn:{l:"Empezar", f:() => startTest({src:"T", ufs:UFS, n:"all", shuffle:true, label:"Todo el temario"})}});
    return recs;
  }
  const rows = UFS.map(u => ({u, acc:accOf(A.uf[u]), n:A.uf[u].c + A.uf[u].w + A.uf[u].b, cov:pct(A.uf[u].seen.size, A.uf[u].total), b:A.uf[u].b, w:A.uf[u].w}));
  const practiced = rows.filter(r => r.n >= 4).sort((a, b) => a.acc - b.acc);
  if (practiced.length){
    const worst = practiced[0];
    if (worst.acc < 85){
      const failedIds = Object.keys(DB.qstats).filter(id => QBYID[id] && QBYID[id].uf === worst.u && DB.qstats[id].last !== "c");
      const topics = failedIds.slice(0, 3).map(id => { const t = QBYID[id].e.split(/[.:;(]/)[0].trim(); return "«" + (t.length > 80 ? t.slice(0, 78).replace(/\s+\S*$/, "") + "…" : t) + "»"; });
      recs.push({i:"🎯", t:`Céntrate en la UF${worst.u}: ${ufInfo(worst.u).titulo}`, p:`Es tu unidad más floja (${Math.round(worst.acc)}% de acierto). ${topics.length ? "Repasa especialmente: " + topics.join(", ") + "." : ""}`,
        btn:{l:`Practicar UF${worst.u}`, f:() => startTest({src:"A", ufs:[worst.u], n:"all", shuffle:true, label:`Refuerzo UF${worst.u}`})}, btn2:{l:"Ver diapositivas", f:() => go("temario", {uf:worst.u, k:1})}});
    }
    const best = practiced[practiced.length - 1];
    if (best.acc >= 80) recs.push({i:"🏆", t:`Tu punto fuerte: UF${best.u}`, p:`Llevas un ${Math.round(best.acc)}% de acierto en «${ufInfo(best.u).titulo}». Mantén el repaso con preguntas de IA para afianzarla.`});
  }
  const notSeen = rows.filter(r => r.cov < 50);
  if (notSeen.length){
    recs.push({i:"🧭", t:"Unidades poco practicadas", p:`Has visto menos de la mitad de las preguntas de: ${notSeen.map(r => `UF${r.u} (${r.cov}%)`).join(", ")}. Haz un test de esas unidades para tener una visión completa.`,
      btn:{l:"Practicarlas", f:() => startTest({src:"A", ufs:notSeen.map(r => r.u), n:"all", shuffle:true, label:"Unidades pendientes"})}});
  }
  const tot = {c:0,w:0,b:0}; rows.forEach(r => { tot.c += A.uf[r.u].c; tot.w += A.uf[r.u].w; tot.b += A.uf[r.u].b; });
  const n = tot.c + tot.w + tot.b;
  if (n && tot.b / n > 0.15) recs.push({i:"🤔", t:"Dejas muchas preguntas en blanco", p:`Un ${pct(tot.b, n)}% de tus respuestas están en blanco. Con −0,25 por fallo, contestar al azar entre 4 opciones ya tiene esperanza positiva (+0,06), y si descartas una opción sube a +0,17. Responde siempre que puedas descartar al menos una.`});
  if (n && tot.w / n > 0.3) recs.push({i:"⚠️", t:"Muchos fallos", p:`Un ${pct(tot.w, n)}% de tus respuestas son fallos. Lee las explicaciones de la revisión y vuelve a la diapositiva enlazada antes de repetir.`});
  const accT = accOf(A.src.T), accI = accOf(A.src.I);
  if (accT !== null && accT < 85) recs.push({i:"📘", t:"Domina primero las preguntas del temario", p:`En las preguntas del temario llevas un ${Math.round(accT)}% de acierto. Son las más probables en el examen: repítelas hasta superar el 90%.`, btn:{l:"Test del temario", f:() => startTest({src:"T", ufs:UFS, n:"all", shuffle:true, label:"Todo el temario"})}});
  if (accT !== null && accI !== null && accT - accI > 15) recs.push({i:"🤖", t:"Amplía con las preguntas de IA", p:`Aciertas ${Math.round(accT)}% del temario pero solo ${Math.round(accI)}% de las de IA: puede que estés memorizando respuestas. Las de IA comprueban que entiendes los conceptos.`, btn:{l:"Test de IA", f:() => startTest({src:"I", ufs:UFS, n:"all", shuffle:true, label:"Solo IA"})}});
  if (H.length >= 4){
    const last = H.slice(-3).reduce((a, h) => a + h.nota, 0) / 3, prev = H.slice(-6, -3).reduce((a, h) => a + h.nota, 0) / Math.max(1, H.slice(-6, -3).length);
    if (last - prev >= 0.5) recs.push({i:"📈", t:"¡Vas mejorando!", p:`Tu nota media en los últimos 3 tests (${fmt(last,1)}) supera la de los anteriores (${fmt(prev,1)}).`});
    else if (prev - last >= 0.5) recs.push({i:"📉", t:"Tu nota ha bajado", p:`Media últimos 3 tests: ${fmt(last,1)} frente a ${fmt(prev,1)}. Repasa las diapositivas de las unidades falladas antes de seguir.`});
  }
  const fails = failedPool().length;
  if (fails) recs.push({i:"🔁", t:`Tienes ${fails} preguntas pendientes`, p:"Son las que fallaste o dejaste en blanco la última vez que salieron.", btn:{l:"Repasar fallos", f:() => startTest({custom:failedPool(), shuffle:true, label:"Repaso de fallos"})}});
  const devEv = Object.values(DB.dev).filter(d => d.s !== undefined);
  const devNo = devEv.filter(d => d.s === 0).length;
  if (devEv.length < DEV.length / 2) recs.push({i:"✍️", t:"Practica las preguntas de desarrollo", p:`Has autoevaluado ${devEv.length} de ${DEV.length}. El examen incluye preguntas de desarrollo: escríbelas y compáralas con la respuesta modelo.`, btn:{l:"Ir a desarrollo", f:() => go("desarrollo")}});
  else if (devNo) recs.push({i:"✍️", t:`${devNo} preguntas de desarrollo marcadas como «No la sé»`, p:"Vuelve a ellas en la sección de desarrollo filtrando por «No la sé».", btn:{l:"Ir a desarrollo", f:() => { DEVF.self = "0"; go("desarrollo"); }}});
  return recs;
}

function renderDashboard(){
  const A = aggregate(), H = A.H;
  const tot = {c:0,w:0,b:0}; UFS.forEach(u => { tot.c += A.uf[u].c; tot.w += A.uf[u].w; tot.b += A.uf[u].b; });
  const n = tot.c + tot.w + tot.b;
  const avg = H.length ? H.reduce((a, h) => a + h.nota, 0) / H.length : 0;
  const best = H.length ? Math.max(...H.map(h => h.nota)) : 0;
  const seen = new Set(); H.forEach(h => h.items.forEach(x => seen.add(x.id)));
  const recs = recommendations(A);
  app.innerHTML = `
  <div class="row" style="margin-bottom:16px">
    <h1 class="h-sec" style="margin:0;font-size:26px">📊 Dashboard de rendimiento</h1>
    <span class="spacer"></span>
    <button class="btn primary" data-go="home">← Volver al menú inicial</button>
  </div>
  ${!H.length ? `<section class="card empty"><div class="e-ico">🌱</div><h3>Aún no hay estadísticas</h3><p>Haz tu primer test y aquí verás tu evolución, tus notas por unidad y recomendaciones de estudio.</p><button class="btn primary" data-go="home">Configurar un test</button></section>` : `
  <div class="tiles">
    <div class="tile"><div class="v">${H.length}</div><div class="l">tests realizados</div></div>
    <div class="tile"><div class="v">${fmt(avg, 2)}</div><div class="l">nota media (sobre 10)</div></div>
    <div class="tile"><div class="v">${fmt(best, 2)}</div><div class="l">mejor nota</div></div>
    <div class="tile"><div class="v">${pct(tot.c, n)}%</div><div class="l">aciertos de ${n} respuestas</div></div>
    <div class="tile"><div class="v">${pct(seen.size, ALLQ.length)}%</div><div class="l">preguntas vistas (${seen.size}/${ALLQ.length})</div></div>
  </div>

  <section class="card" style="margin-top:18px">
    <h3 class="h-sec">💡 Recomendaciones y consejos</h3>
    <div id="d-recos"></div>
  </section>

  <section class="card">
    <h3 class="h-sec">📈 Evolución de la nota <small>Últimos ${Math.min(30, H.length)} tests · pasa el ratón por los puntos</small></h3>
    <div class="chart" id="d-line"></div>
  </section>

  <div class="grid g2" style="margin-top:18px">
    <section class="card">
      <h3 class="h-sec">🎯 % de acierto por unidad</h3>
      <div class="chart" id="d-acc"></div>
      <p class="muted small" style="margin:6px 0 0">Nota media por unidad (con penalización): ${UFS.map(u => { const v = notaOf(A.uf[u]); return `UF${u} <b>${v === null ? "–" : fmt(v, 1)}</b>`; }).join(" · ")}</p>
    </section>
    <section class="card">
      <h3 class="h-sec">🧮 Aciertos, fallos y en blanco por unidad</h3>
      <div class="legend"><span><i style="background:${Charts.COLORS.ok}"></i>Aciertos</span><span><i style="background:${Charts.COLORS.bad}"></i>Fallos</span><span><i style="background:${Charts.COLORS.blank}"></i>En blanco</span></div>
      <div class="chart" id="d-stack"></div>
    </section>
  </div>

  <div class="grid g2" style="margin-top:18px">
    <section class="card">
      <h3 class="h-sec">📘 Temario vs 🤖 IA</h3>
      <div class="chart" id="d-src"></div>
      <h3 class="h-sec" style="margin-top:16px">🗺️ Cobertura del banco de preguntas</h3>
      <div class="chart" id="d-cov"></div>
    </section>
    <section class="card">
      <h3 class="h-sec">❌ Preguntas que más fallas</h3>
      <div id="d-fails"></div>
    </section>
  </div>

  <section class="card">
    <h3 class="h-sec">🗂️ Historial de tests</h3>
    <div style="overflow-x:auto"><table class="data"><thead><tr><th>Fecha</th><th>Test</th><th class="num">Preg.</th><th class="num">✔</th><th class="num">✘</th><th class="num">○</th><th class="num">Puntos</th><th class="num">Nota</th><th></th></tr></thead>
    <tbody>${H.slice().reverse().slice(0, 40).map(h => `<tr><td>${dateStr(h.date)}</td><td>${esc(h.label)}</td><td class="num">${h.n}</td><td class="num">${h.c}</td><td class="num">${h.w}</td><td class="num">${h.b}</td><td class="num">${fmt(h.score)}</td><td class="num"><b>${fmt(h.nota, 2)}</b></td><td><button class="btn sm" data-view="${h.id}">Revisar</button></td></tr>`).join("")}</tbody></table></div>
    <details class="tv"><summary>Ver datos por unidad en tabla</summary>
      <table class="data" style="margin-top:8px"><thead><tr><th>Unidad</th><th class="num">Respuestas</th><th class="num">Aciertos</th><th class="num">Fallos</th><th class="num">En blanco</th><th class="num">% acierto</th><th class="num">Cobertura</th></tr></thead>
      <tbody>${UFS.map(u => { const o = A.uf[u], t = o.c + o.w + o.b; return `<tr><td>${esc(ufLabel(u))}</td><td class="num">${t}</td><td class="num">${o.c}</td><td class="num">${o.w}</td><td class="num">${o.b}</td><td class="num">${t ? pct(o.c, t) + "%" : "–"}</td><td class="num">${pct(o.seen.size, o.total)}%</td></tr>`; }).join("")}</tbody></table>
    </details>
  </section>`}

  <section class="card">
    <h3 class="h-sec">🧰 Gestión de datos</h3>
    <p class="muted small">Las estadísticas se guardan en este navegador. Puedes exportarlas para llevarlas a otro ordenador o borrarlas para empezar de cero.</p>
    <div class="row">
      <button class="btn" id="d-export">⬇ Exportar estadísticas</button>
      <label class="btn" style="cursor:pointer">⬆ Importar<input type="file" id="d-import" accept=".json" hidden></label>
      <span class="spacer"></span>
      <button class="btn danger" id="d-reset">🗑 Borrar todas las estadísticas</button>
    </div>
  </section>`;

  if (H.length){
    // recomendaciones
    $("#d-recos").innerHTML = recs.map((r, i) => `<div class="reco"><span class="ri">${r.i}</span><div><b>${esc(r.t)}</b><p>${r.p}</p>
      ${r.btn ? `<button class="btn sm primary" data-rb="${i}">${r.btn.l}</button>` : ""} ${r.btn2 ? `<button class="btn sm ghost" data-rb2="${i}">${r.btn2.l}</button>` : ""}</div></div>`).join("");
    $$("[data-rb]").forEach(b => b.onclick = () => recs[+b.dataset.rb].btn.f());
    $$("[data-rb2]").forEach(b => b.onclick = () => recs[+b.dataset.rb2].btn2.f());
    // línea
    const last = H.slice(-30);
    Charts.line($("#d-line"), last.map((h, i) => ({label:"#" + (H.length - last.length + i + 1), value:h.nota,
      tip:`<b>Test #${H.length - last.length + i + 1}</b> · ${dateStr(h.date)}<br>${esc(h.label)}<br>Nota: <b>${fmt(h.nota, 2)}</b> · ✔${h.c} ✘${h.w} ○${h.b}`})));
    // barras acierto
    Charts.barsH($("#d-acc"), UFS.map(u => { const o = A.uf[u], t = o.c + o.w + o.b; return {label:`UF${u} · ${ufInfo(u).titulo.slice(0, 22)}${ufInfo(u).titulo.length > 22 ? "…" : ""}`, value:t ? o.c / t * 100 : null, tip:`<b>${esc(ufLabel(u))}</b><br>${o.c} aciertos de ${t} respuestas`}; }));
    Charts.stack($("#d-stack"), UFS.map(u => ({label:`UF${u} · ${ufInfo(u).titulo.slice(0, 22)}${ufInfo(u).titulo.length > 22 ? "…" : ""}`, c:A.uf[u].c, w:A.uf[u].w, b:A.uf[u].b})));
    const sT = A.src.T, sI = A.src.I;
    Charts.barsH($("#d-src"), [
      {label:"Preguntas del temario", value:accOf(sT), tip:`<b>Temario</b><br>✔${sT.c} ✘${sT.w} ○${sT.b}`},
      {label:"Generadas por IA", value:accOf(sI), tip:`<b>IA</b><br>✔${sI.c} ✘${sI.w} ○${sI.b}`}], {aria:"Acierto temario frente a IA"});
    Charts.barsH($("#d-cov"), UFS.map(u => ({label:`UF${u} vistas`, value:pct(A.uf[u].seen.size, A.uf[u].total), color:"#8bb84a", tip:`<b>UF${u}</b><br>${A.uf[u].seen.size} de ${A.uf[u].total} preguntas vistas al menos una vez`})), {aria:"Cobertura por unidad"});
    // más falladas
    const worst = Object.entries(DB.qstats).filter(([id, s]) => QBYID[id] && s.w > 0).sort((a, b) => (b[1].w - b[1].c) - (a[1].w - a[1].c) || b[1].w - a[1].w).slice(0, 8);
    $("#d-fails").innerHTML = worst.length ? worst.map(([id, s]) => { const q = QBYID[id]; return `<div class="failq"><span class="badge uf">UF${q.uf}</span> <span class="badge ${q.src === "I" ? "ia" : ""}">${q.src === "T" ? "Temario" : "IA"}</span> <b style="font-size:12px">✘${s.w} ✔${s.c}</b><div style="margin:4px 0">${esc(q.q)}</div><div class="ok">✔ ${esc(q.o[q.a])}</div></div>`; }).join("") : `<p class="muted">¡Todavía no has fallado ninguna pregunta! 🎉</p>`;
    $$("[data-view]").forEach(b => b.onclick = () => go("results", +b.dataset.view));
  }
  $("#d-export").onclick = () => {
    const blob = new Blob([JSON.stringify(DB, null, 1)], {type:"application/json"});
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "estadisticas_sostenibilidad.json"; a.click();
  };
  $("#d-import").onchange = ev => {
    const f = ev.target.files[0]; if (!f) return;
    const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); if (!d.history) throw 0; localStorage.setItem(KEY, JSON.stringify(d)); load(); go("dashboard"); } catch(e){ modal(`<h3>Archivo no válido</h3><p class="muted">No parece un archivo de estadísticas exportado desde esta app.</p><div class="row" style="justify-content:flex-end"><button class="btn primary" onclick="document.getElementById('modal').classList.add('hidden')">Vale</button></div>`); } };
    r.readAsText(f);
  };
  $("#d-reset").onclick = () => confirmBox("¿Borrar todas las estadísticas?", "Se eliminarán el historial de tests, los fallos registrados y tus respuestas de desarrollo. No se puede deshacer.", "Borrar todo", () => { localStorage.removeItem(KEY); load(); go("dashboard"); });
}

/* =========================================================
   DESARROLLO
   ========================================================= */
const DEVF = {grupo:"examen", uf:0, self:"all", q:""};
function devState(id){ return DB.dev[id] || (DB.dev[id] = {}); }
function renderDesarrollo(){
  const evals = Object.values(DB.dev).filter(d => d.s !== undefined);
  const cnt = s => evals.filter(d => d.s === s).length;
  app.innerHTML = `
  <div class="row" style="margin-bottom:14px">
    <h1 class="h-sec" style="margin:0;font-size:26px">✍️ Preguntas de desarrollo</h1><span class="spacer"></span>
    <button class="btn" data-go="home">← Menú inicial</button>
  </div>
  <section class="card">
    <p style="margin-top:0">Escribe tu respuesta y pulsa <b>Corregir</b>. La app busca los <b>conceptos clave</b> de la respuesta modelo y te da un porcentaje orientativo; en las de <b>rellenar huecos</b> y <b>fases</b> la corrección es exacta. Después compara con la respuesta modelo y <b>autoevalúate</b>: tus marcas se guardan y aparecen en el dashboard.</p>
    <div class="row" style="margin-bottom:10px">
      <div class="seg" id="dv-g">
        <button data-v="examen">🎓 Temas de examen</button>
        <button data-v="cuestionario">📝 Repaso por unidad</button>
        <button data-v="all">Todas</button>
      </div>
    </div>
    <div class="row">
      <select id="dv-uf"><option value="0">Todas las unidades</option>${UFS.map(u => `<option value="${u}">${esc(ufLabel(u))}</option>`).join("")}</select>
      <select id="dv-self"><option value="all">Cualquier autoevaluación</option><option value="none">Sin autoevaluar</option><option value="2">✔ La sé</option><option value="1">~ Regular</option><option value="0">✘ No la sé</option></select>
      <input type="text" id="dv-q" placeholder="Buscar…" style="flex:1;min-width:160px">
      <span class="muted small">✔ ${cnt(2)} · ~ ${cnt(1)} · ✘ ${cnt(0)} de ${DEV.length}</span>
    </div>
  </section>
  <div id="dv-list" style="margin-top:16px"></div>`;
  $$("#dv-g button").forEach(b => { b.classList.toggle("on", b.dataset.v === DEVF.grupo); b.onclick = () => { DEVF.grupo = b.dataset.v; renderDesarrollo(); }; });
  $("#dv-uf").value = DEVF.uf; $("#dv-self").value = DEVF.self; $("#dv-q").value = DEVF.q;
  $("#dv-uf").onchange = e => { DEVF.uf = +e.target.value; drawDev(); };
  $("#dv-self").onchange = e => { DEVF.self = e.target.value; drawDev(); };
  $("#dv-q").oninput = e => { DEVF.q = e.target.value; drawDev(); };
  drawDev();
}
function drawDev(){
  const qn = norm(DEVF.q);
  const list = DEV.filter(d => (DEVF.grupo === "all" || d.grupo === DEVF.grupo) && (!DEVF.uf || d.uf === DEVF.uf)
    && (DEVF.self === "all" || (DEVF.self === "none" ? (DB.dev[d.id] || {}).s === undefined : String((DB.dev[d.id] || {}).s) === DEVF.self))
    && (!qn || norm(d.q + " " + (d.modelo || d.texto || "")).includes(qn)));
  $("#dv-list").innerHTML = list.length ? list.map(devCard).join("") : `<section class="card empty"><div class="e-ico">🔎</div><p>No hay preguntas con estos filtros.</p></section>`;
  list.forEach(bindDev);
}
function devCard(d){
  const st = DB.dev[d.id] || {};
  let body = "";
  if (d.tipo === "abierta") body = `<textarea id="ta-${d.id}" placeholder="Escribe aquí tu respuesta…">${esc(st.t || "")}</textarea>`;
  if (d.tipo === "huecos"){
    let k = 0;
    body = `<div class="huecos">${esc(d.texto).replace(/\{\{(.+?)\}\}/g, () => { const v = (st.v || [])[k] || ""; return `<input type="text" class="gap" data-k="${k++}" value="${esc(v)}" autocomplete="off">`; })}</div>`;
  }
  if (d.tipo === "lista") body = `<div class="listin">${d.items.map((it, k) => `<div class="li"><span>${k + 1}</span><input type="text" data-k="${k}" value="${esc((st.v || [])[k] || "")}" placeholder="Fase ${k + 1}" autocomplete="off"></div>`).join("")}</div>`;
  const tag = d.grupo === "examen" ? `<span class="badge">🎓 Desarrollo de examen · UF${d.uf}</span>` : `<span class="badge">📝 Repaso UF${d.uf}</span>`;
  return `<section class="card dev" id="dev-${d.id}">
    <div class="row"><span class="badge uf">UF${d.uf}</span>${tag}<span class="badge" style="background:#f3f6f2;color:var(--ink2)">${{abierta:"Respuesta abierta", huecos:"Rellenar huecos", lista:"Fases en orden"}[d.tipo]}</span>${exBadge(EXD[d.id])}</div>
    ${EXD[d.id] ? `<div class="exrel">⭐ Contenido de examen: ${esc(EXD[d.id].join(" · "))}</div>` : ""}
    <div class="dq">${esc(d.q)}</div>
    ${body}
    <div class="row" style="margin-top:10px">
      <button class="btn primary sm" data-act="check">✔ Corregir</button>
      <button class="btn sm" data-act="model">👁 Ver respuesta modelo</button>
      <button class="btn sm ghost" data-act="clear">Borrar</button>
    </div>
    <div class="out"></div>
  </section>`;
}
function bindDev(d){
  const card = $("#dev-" + d.id); if (!card) return;
  const st = devState(d.id);
  const out = $(".out", card);
  const ta = $("textarea", card);
  if (ta) ta.oninput = () => { st.t = ta.value; save(); };
  $$("input[data-k]", card).forEach(inp => inp.oninput = () => { st.v = $$("input[data-k]", card).map(i => i.value); save(); });
  const selfHtml = () => `<div class="selfev"><span class="small muted">¿Cómo la llevas?</span>
      <button class="s2 ${st.s === 2 ? "on" : ""}" data-s="2">✔ La sé</button><button class="s1 ${st.s === 1 ? "on" : ""}" data-s="1">~ Regular</button><button class="s0 ${st.s === 0 ? "on" : ""}" data-s="0">✘ No la sé</button></div>`;
  const modelHtml = () => d.tipo === "huecos" ? `<div class="model"><b>Respuesta:</b> ${esc(d.texto).replace(/\{\{(.+?)\}\}/g, (m, a) => `<b style="color:var(--ok-ink);text-decoration:underline">${esc(a.split("|")[0])}</b>`)}</div>` : `<div class="model"><b>Respuesta modelo:</b>\n${esc(d.modelo)}</div>`;
  const bindSelf = () => $$(".selfev button", out).forEach(b => b.onclick = () => { st.s = +b.dataset.s; st.ts = Date.now(); save(); $$(".selfev button", out).forEach(x => x.classList.toggle("on", x === b)); });
  const check = () => {
    let html = "";
    if (d.tipo === "abierta"){
      const text = norm(ta.value);
      if (!text){ out.innerHTML = `<div class="eval">✏️ Escribe primero tu respuesta.</div>`; return; }
      const found = d.claves.map(alts => alts.some(a => hasTerm(text, a)));
      const nf = found.filter(Boolean).length, need = d.min || d.claves.length;
      const score = Math.min(1, nf / need);
      st.sc = score; save();
      html = `<div class="eval"><b>Conceptos clave encontrados: ${nf} de ${d.claves.length}</b> ${need < d.claves.length ? `<span class="muted small">(se piden al menos ${need})</span>` : ""}
        <div class="scorebar"><i style="width:${score * 100}%;background:${score >= .8 ? "var(--ok)" : score >= .5 ? "var(--sun)" : "var(--bad)"}"></i></div>
        <div><b>${Math.round(score * 100)}%</b> · ${score >= .8 ? "¡Muy completa! 🌟" : score >= .5 ? "Bien, pero le faltan conceptos." : "Incompleta: revisa la respuesta modelo."}</div>
        <div style="margin-top:6px">${d.claves.map((alts, i) => `<span class="kw ${found[i] ? "y" : "n"}">${found[i] ? "✔" : "·"} ${esc(alts[0])}</span>`).join("")}</div>
        <div class="muted small" style="margin-top:6px">Corrección orientativa por palabras clave: valora también tú si la explicación es correcta.</div></div>`;
    } else {
      const inputs = $$("input[data-k]", card);
      let ok = 0;
      const answers = d.tipo === "huecos" ? (d.texto.match(/\{\{(.+?)\}\}/g) || []).map(m => m.slice(2, -2).split("|")) : d.items;
      inputs.forEach((inp, k) => {
        const v = norm(inp.value), alts = answers[k] || [];
        const good = v && alts.some(a => { const an = norm(a); return v === an || (an.length > 3 && v.includes(an)) || (v.length > 4 && an.includes(v)); });
        inp.classList.remove("ok", "ko"); inp.classList.add(good ? "ok" : "ko"); if (good) ok++;
      });
      const score = ok / inputs.length; st.sc = score; save();
      html = `<div class="eval"><b>${ok} de ${inputs.length} correctas</b><div class="scorebar"><i style="width:${score*100}%;background:${score === 1 ? "var(--ok)" : score >= .5 ? "var(--sun)" : "var(--bad)"}"></i></div>${score === 1 ? "¡Perfecto! 🌟" : "Revisa las casillas en rojo."}</div>`;
    }
    out.innerHTML = html + modelHtml() + selfHtml(); bindSelf();
  };
  $("[data-act=check]", card).onclick = check;
  $("[data-act=model]", card).onclick = () => { out.innerHTML = modelHtml() + selfHtml(); bindSelf(); };
  $("[data-act=clear]", card).onclick = () => { if (ta) ta.value = ""; $$("input[data-k]", card).forEach(i => { i.value = ""; i.classList.remove("ok", "ko"); }); st.t = ""; st.v = []; save(); out.innerHTML = ""; };
  if (st.s !== undefined) { out.innerHTML = selfHtml(); bindSelf(); }
}

/* =========================================================
   CONTENIDOS DE EXAMEN (propuestos por la profesora)
   ========================================================= */
const EXV = {tab:"teoria", uf:0, cont:null};
const exList = () => EXC.filter(c => !EXV.uf || c.uf === EXV.uf);
const uniq = a => Array.from(new Set(a));
const exQs = (cs, src) => uniq(cs.flatMap(c => c.test)).map(id => QBYID[id]).filter(q => q && (!src || q.src === src));
function exRev(){ return DB.cfg.exrev || (DB.cfg.exrev = {}); }
function tipoBadge(t){ return `<span class="badge tipo t-${(t || "teoria").replace(/\s+/g, "-")}">${EXTIPO[t]}</span>`; }
function exSlideModal(uf, k, list){
  const i = list.indexOf(k);
  const ex = EXS[uf + ":" + k];
  modal(`<div class="row" style="margin-bottom:8px"><b>UF${uf} · Diapositiva ${k}</b><span class="spacer"></span><button class="btn sm ghost" id="m-x">✕</button></div>
    ${ex ? `<div class="exrel" style="margin:0 0 8px">⭐ Contenido de examen: ${esc(ex.join(" · "))}</div>` : ""}
    <img class="lightimg" src="${slideSrc(uf, k)}" alt="Diapositiva ${k}">
    <div class="row" style="margin-top:10px">
      <button class="btn sm" id="m-p" ${i <= 0 ? "disabled" : ""}>‹ Anterior</button>
      <button class="btn sm" id="m-n" ${i >= list.length - 1 ? "disabled" : ""}>Siguiente ›</button>
      <span class="spacer"></span>
      <button class="btn sm primary" id="m-t">📚 Abrir en el temario</button></div>`, true);
  $("#m-x").onclick = closeModal;
  $("#m-p").onclick = () => exSlideModal(uf, list[i - 1], list);
  $("#m-n").onclick = () => exSlideModal(uf, list[i + 1], list);
  $("#m-t").onclick = () => { closeModal(); go("temario", {uf, k}); };
}
function renderExamen(arg){
  if (arg && arg.tab) EXV.tab = arg.tab;
  const R = exRev(), done = EXC.filter(c => R[c.id]).length;
  app.innerHTML = `
  <div class="row" style="margin-bottom:14px">
    <h1 class="h-sec" style="margin:0;font-size:26px">⭐ Contenidos de examen propuestos por la profesora</h1><span class="spacer"></span>
    <button class="btn" data-go="home">← Menú inicial</button>
  </div>
  <section class="card exintro">
    <div class="exinfo">
      <div><b>${EXI.test}</b><span>preguntas tipo test (${EXI.testPts} pts)</span></div>
      <div><b>−${fmt(EXI.penal)}</b><span>resta cada fallo</span></div>
      <div><b>${EXI.dev}</b><span>preguntas de desarrollo (${fmt(EXI.devPts)} cada una)</span></div>
      <div><b>${done}/${EXC.length}</b><span>contenidos repasados</span></div>
    </div>
    <p class="muted small" style="margin:12px 0 0">Estos son los contenidos que la profesora indicó como posibles preguntas de examen. En todo el resto de la app aparecen marcados con <span class="badge ex">⭐ Pregunta de examen</span> (preguntas test, de desarrollo y diapositivas del temario).</p>
    <div class="row" style="margin-top:14px">
      <div class="seg" id="ex-tab">
        <button data-v="teoria">📖 Repaso teórico</button>
        <button data-v="test">📝 Tests de examen</button>
        <button data-v="dev">✍️ Desarrollo de examen</button>
      </div>
    </div>
    <div class="row" style="margin-top:10px" id="ex-uf">
      <button class="chip" data-u="0">Todas</button>${UFS.map(u => `<button class="chip" data-u="${u}">UF${u}</button>`).join("")}
    </div>
  </section>
  <div id="ex-body" style="margin-top:16px"></div>`;
  $$("#ex-tab button").forEach(b => { b.classList.toggle("on", b.dataset.v === EXV.tab); b.onclick = () => { EXV.tab = b.dataset.v; EXV.cont = null; renderExamen(); }; });
  $$("#ex-uf .chip").forEach(b => { b.classList.toggle("on", +b.dataset.u === EXV.uf); b.onclick = () => { EXV.uf = +b.dataset.u; EXV.cont = null; renderExamen(); }; });
  ({teoria:exTeoria, test:exTests, dev:exDev})[EXV.tab]();
}
function exTeoria(){
  const R = exRev(), body = $("#ex-body");
  const ufs = EXV.uf ? [EXV.uf] : UFS;
  body.innerHTML = ufs.map(u => { const t = ufInfo(u); return `
    <h2 class="h-sec" style="margin-top:8px">${t.icono} UF${u}. ${esc(t.titulo)}</h2>
    <div class="grid g2 exgrid">${EXC.filter(c => c.uf === u).map(c => `
      <section class="card excard ${R[c.id] ? "done" : ""}" id="ex-${c.id}">
        <div class="row"><h3>${esc(c.titulo)}</h3><span class="spacer"></span>${tipoBadge(c.tipo)}</div>
        <div class="teo">${c.teoria}</div>
        <div class="exthumbs">${c.slides.map(k => `<img loading="lazy" src="${slideSrc(u, k)}" data-exs="${u}:${k}:${c.id}" alt="Diapositiva ${k}" title="Diapositiva ${k}">`).join("")}</div>
        <div class="row" style="margin-top:10px">
          ${c.test.length ? `<button class="btn sm primary" data-ext="${c.id}">📝 Test (${c.test.length})</button>` : ""}
          ${c.dev.length ? `<button class="btn sm" data-exd="${c.id}">✍️ Desarrollo (${c.dev.length})</button>` : ""}
          <span class="spacer"></span>
          <label class="revchk"><input type="checkbox" data-exr="${c.id}" ${R[c.id] ? "checked" : ""}> Repasado</label>
        </div>
      </section>`).join("")}</div>`; }).join("");
  bindExCommon(body);
  $$("[data-exs]", body).forEach(im => im.onclick = () => { const [u, k, id] = im.dataset.exs.split(":"); exSlideModal(+u, +k, EXC.find(c => c.id === id).slides); });
  $$("[data-exr]", body).forEach(ch => ch.onchange = () => { const R = exRev(); if (ch.checked) R[ch.dataset.exr] = Date.now(); else delete R[ch.dataset.exr]; save(); ch.closest(".excard").classList.toggle("done", ch.checked); });
}
function bindExCommon(root){
  $$("[data-ext]", root).forEach(b => b.onclick = () => { const c = EXC.find(x => x.id === b.dataset.ext); startTest({custom:exQs([c]), shuffle:true, label:`⭐ Examen · ${c.titulo}`}); });
  $$("[data-exd]", root).forEach(b => b.onclick = () => { EXV.tab = "dev"; EXV.cont = b.dataset.exd; renderExamen(); });
}
function exTests(){
  const cs = exList(), body = $("#ex-body");
  const all = exQs(cs), qt = exQs(cs, "T"), qi = exQs(cs, "I");
  const scope = EXV.uf ? `de la UF${EXV.uf}` : "de todas las UF";
  body.innerHTML = `
    <div class="grid g4">
      <button class="quick" data-exq="sim"><span class="q-ico">🎓</span><b>Simulacro tipo examen</b><span>${Math.min(EXI.test, all.length)} preguntas al azar ${scope}, solo de contenidos de examen.</span></button>
      <button class="quick" data-exq="all"><span class="q-ico">⭐</span><b>Todas las de examen</b><span>${all.length} preguntas ${scope}.</span></button>
      <button class="quick" data-exq="T"><span class="q-ico">📘</span><b>Solo preguntas del temario</b><span>${qt.length} preguntas clave ${scope}.</span></button>
      <button class="quick" data-exq="I"><span class="q-ico">🤖</span><b>Solo generadas por IA</b><span>${qi.length} preguntas ${scope}.</span></button>
    </div>
    <section class="card" style="margin-top:18px">
      <h3 class="h-sec">Test por contenido</h3>
      <div class="exlist">${cs.map(c => `<div class="exli"><span class="badge uf">UF${c.uf}</span><b>${esc(c.titulo)}</b>${tipoBadge(c.tipo)}<span class="spacer"></span>
        <span class="muted small">${c.test.length} preg.</span><button class="btn sm primary" data-ext="${c.id}">Empezar</button></div>`).join("")}</div>
    </section>`;
  const lab = EXV.uf ? ` · UF${EXV.uf}` : "";
  $$("[data-exq]", body).forEach(b => b.onclick = () => {
    const v = b.dataset.exq;
    if (v === "sim") startTest({custom:shuffle(all).slice(0, EXI.test), shuffle:true, label:`🎓 Simulacro de examen${lab}`});
    else startTest({custom:v === "all" ? all : v === "T" ? qt : qi, shuffle:true, label:`⭐ Contenidos de examen${v === "T" ? " (temario)" : v === "I" ? " (IA)" : ""}${lab}`});
  });
  bindExCommon(body);
}
function exDev(){
  const body = $("#ex-body");
  const cs = EXV.cont ? EXC.filter(c => c.id === EXV.cont) : exList();
  const ids = uniq(cs.flatMap(c => c.dev));
  const list = ids.map(id => DEV.find(d => d.id === id)).filter(Boolean).sort((a, b) => a.uf - b.uf);
  const cont = EXV.cont && EXC.find(c => c.id === EXV.cont);
  body.innerHTML = `
    ${cont ? `<div class="row" style="margin-bottom:12px"><span class="muted">Mostrando solo:</span><button class="chip on" id="ex-nocont">${esc(cont.titulo)} ✕</button></div>` : ""}
    <p class="muted small" style="margin:0 0 12px">${list.length} preguntas de desarrollo relacionadas con los contenidos de examen. En el examen habrá ${EXI.dev} preguntas de desarrollo de ${fmt(EXI.devPts)} puntos cada una.</p>
    ${list.length ? list.map(devCard).join("") : `<section class="card empty"><div class="e-ico">🔎</div><p>No hay preguntas de desarrollo para este filtro.</p></section>`}`;
  list.forEach(bindDev);
  const nc = $("#ex-nocont"); if (nc) nc.onclick = () => { EXV.cont = null; renderExamen(); };
}

/* =========================================================
   TEMARIO
   ========================================================= */
const TV = {uf:1, k:1, keys:true};
function renderTemario(arg){
  if (arg && arg.uf){ TV.uf = arg.uf; TV.k = arg.k || 1; }
  const t = ufInfo(TV.uf);
  app.innerHTML = `
  <div class="row" style="margin-bottom:14px">
    <h1 class="h-sec" style="margin:0;font-size:26px">📚 Temario y diapositivas</h1><span class="spacer"></span>
    <button class="btn" data-go="home">← Menú inicial</button>
  </div>
  <p class="muted small" style="margin:-6px 0 12px">Diapositivas de resumen elaboradas para esta app a partir del temario, centradas en lo que entra en el examen. Para el contenido completo, consulta el material oficial de la asignatura.</p>
  <div class="uftabs">${TEMARIO.map(x => `<button data-tuf="${x.uf}" class="${x.uf === TV.uf ? "on" : ""}"><span>${x.icono}</span><span>UF${x.uf}<br><small style="font-weight:500">${esc(x.titulo)}</small></span></button>`).join("")}</div>
  <section class="card">
    <div class="row"><h3 class="h-sec" style="margin:0">${t.icono} UF${t.uf}. ${esc(t.titulo)}</h3><span class="spacer"></span>
      <button class="btn sm" id="tv-keys">${TV.keys ? "Ocultar" : "Mostrar"} conceptos clave</button>
      <button class="btn sm primary" id="tv-test">📝 Test de esta UF</button></div>
    ${TV.keys ? `<ul class="keys" style="margin-top:12px">${t.claves.map(c => `<li>${c}</li>`).join("")}</ul>` : ""}
    <div class="apart"><span class="small muted" style="align-self:center">Ir a:</span>${t.apartados.map(a => `<button data-k="${a[1]}">${esc(a[0])}</button>`).join("")}</div>
    <div class="apart exap"><span class="small" style="align-self:center;font-weight:700;color:#8a5a00">⭐ De examen:</span>${EXC.filter(c => c.uf === t.uf).map(c => `<button data-k="${c.slides[0]}" title="${esc(EXTIPO[c.tipo])}">${esc(c.titulo)}</button>`).join("")}</div>
  </section>
  <section class="viewer" id="viewer" style="margin-top:18px">
    <div class="stage">
      <img class="slide" id="tv-img" alt="Diapositiva">
      <div class="exflag hidden" id="tv-ex"></div>
      <button class="navb p" id="tv-prev" title="Anterior (←)">‹</button>
      <button class="navb n" id="tv-next" title="Siguiente (→)">›</button>
    </div>
    <div class="vbar"><b id="tv-count"></b><span class="small exinfo-line" id="tv-exinfo"></span><span class="spacer"></span><span class="small vhint" style="opacity:.75">⭐ = contenido de examen · desliza o usa ← →</span>
      <button class="btn sm" id="tv-full">⛶ Pantalla completa</button></div>
    <div class="thumbs" id="tv-thumbs">${Array.from({length:t.slides}, (_, i) => `<img loading="lazy" data-k="${i + 1}" class="${EXS[t.uf + ":" + (i + 1)] ? "ex" : ""}" title="${EXS[t.uf + ":" + (i + 1)] ? "⭐ De examen: " + esc(EXS[t.uf + ":" + (i + 1)].join(" · ")) : "Diapositiva " + (i + 1)}" src="${slideSrc(t.uf, i + 1)}" alt="Miniatura ${i + 1}">`).join("")}</div>
  </section>`;
  $$("[data-tuf]").forEach(b => b.onclick = () => { TV.uf = +b.dataset.tuf; TV.k = 1; renderTemario(); });
  $$(".apart button").forEach(b => b.onclick = () => showSlide(+b.dataset.k));
  $$("#tv-thumbs img").forEach(b => b.onclick = () => showSlide(+b.dataset.k));
  $("#tv-prev").onclick = () => showSlide(TV.k - 1);
  $("#tv-next").onclick = () => showSlide(TV.k + 1);
  $("#tv-keys").onclick = () => { TV.keys = !TV.keys; renderTemario(); };
  $("#tv-test").onclick = () => startTest({src:"A", ufs:[TV.uf], n:"all", shuffle:true, label:`UF${TV.uf} · Temario + IA`});
  $("#tv-full").onclick = toggleFull;
  // Deslizar el dedo para pasar diapositivas (móvil y tablet)
  const stage = $("#viewer .stage"); let sx = null, sy = 0;
  stage.addEventListener("touchstart", e => { if (e.touches.length === 1){ sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, {passive:true});
  stage.addEventListener("touchend", e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) showSlide(TV.k + (dx < 0 ? 1 : -1)); }, {passive:true});
  showSlide(TV.k, true);
  if (arg && arg.k > 1) setTimeout(() => $("#viewer").scrollIntoView({behavior:"smooth"}), 50);
}
function isFull(){ return !!(document.fullscreenElement || document.webkitFullscreenElement) || !!$("#viewer.pfs"); }
function setFullLabel(){ const b = $("#tv-full"); if (b) b.textContent = isFull() ? "✕ Salir de pantalla completa" : "⛶ Pantalla completa"; }
function exitPseudoFull(){ const v = $("#viewer.pfs"); if (v) v.classList.remove("pfs"); document.body.classList.remove("noscroll"); setFullLabel(); }
function toggleFull(){
  const v = $("#viewer"); if (!v) return;
  if (document.fullscreenElement || document.webkitFullscreenElement){ (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
  if (v.classList.contains("pfs")) return exitPseudoFull();
  const pseudo = () => { v.classList.add("pfs"); document.body.classList.add("noscroll"); setFullLabel(); };
  const req = v.requestFullscreen || v.webkitRequestFullscreen;
  if (req && (document.fullscreenEnabled || document.webkitFullscreenEnabled)){
    let done = false; const fail = () => { if (!done){ done = true; pseudo(); } };
    try { const r = req.call(v); if (r && r.catch) r.catch(fail); } catch(e){ fail(); }
    setTimeout(() => { if (!(document.fullscreenElement || document.webkitFullscreenElement)) fail(); else done = true; }, 400);
  } else pseudo();
}
document.addEventListener("fullscreenchange", setFullLabel);
document.addEventListener("webkitfullscreenchange", setFullLabel);
function showSlide(k){
  const t = ufInfo(TV.uf);
  TV.k = Math.max(1, Math.min(t.slides, k));
  $("#tv-img").src = slideSrc(TV.uf, TV.k);
  $("#tv-count").textContent = `Diapositiva ${TV.k} de ${t.slides}`;
  const ex = EXS[TV.uf + ":" + TV.k], fl = $("#tv-ex");
  fl.classList.toggle("hidden", !ex);
  if (ex) fl.textContent = "⭐ Examen";
  $("#tv-exinfo").textContent = ex ? "⭐ De examen: " + ex.join(" · ") : "";
  $$("#tv-thumbs img").forEach(im => im.classList.toggle("on", +im.dataset.k === TV.k));
  const on = $("#tv-thumbs img.on"); if (on) on.scrollIntoView({block:"nearest", inline:"center", behavior:"smooth"});
}

/* ---------- Redibujar gráficas al cambiar el tamaño ---------- */
let RZ = null, LASTW = window.innerWidth;
window.addEventListener("resize", () => { clearTimeout(RZ); RZ = setTimeout(() => { if (VIEW === "dashboard" && Math.abs(window.innerWidth - LASTW) > 40){ LASTW = window.innerWidth; const y = window.scrollY; renderDashboard(); window.scrollTo(0, y); } }, 250); });

/* ---------- Teclado ---------- */
document.addEventListener("keydown", e => {
  if (!$("#modal").classList.contains("hidden")){ if (e.key === "Escape") closeModal(); return; }
  const tag = (e.target.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") return;
  if (VIEW === "test" && TEST){
    const k = e.key.toLowerCase();
    const map = {a:0, b:1, c:2, d:3, "1":0, "2":1, "3":2, "4":3};
    if (k in map){ const it = TEST.items[TEST.idx]; choose(it.order[map[k]]); }
    else if (e.key === "ArrowRight" || e.key === "Enter") move(1);
    else if (e.key === "ArrowLeft") move(-1);
  }
  if (VIEW === "temario"){
    if (e.key === "Escape" && $("#viewer.pfs")) exitPseudoFull();
    if (e.key === "ArrowRight") showSlide(TV.k + 1);
    if (e.key === "ArrowLeft") showSlide(TV.k - 1);
  }
});

if (window.APP_VERSION) $(".foot").insertAdjacentHTML("beforeend", `<div style="margin-top:4px;opacity:.8">Versión del ${esc(window.APP_VERSION)}</div>`);
if (IS_STANDALONE) document.documentElement.classList.add("standalone");
const TB = $(".topbar");
const setTbh = () => document.documentElement.style.setProperty("--tbh", TB.offsetHeight + "px");
setTbh(); window.addEventListener("resize", setTbh);
if (window.ResizeObserver) new ResizeObserver(setTbh).observe(TB);

go("home");
})();
