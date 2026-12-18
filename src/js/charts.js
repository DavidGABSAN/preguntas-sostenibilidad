/* Gráficas SVG ligeras sin dependencias (funcionan sin conexión). */
(function(){
  const NS = "http://www.w3.org/2000/svg";
  const C = { ok:"#0aac23", bad:"#dc3c3d", blank:"#b3bcb6", line:"#2e7d32", bar:"#3f9142", grid:"#e3ece1", axis:"#7b8b80", ink:"#1d2b22", ink2:"#4d5f53", surface:"#ffffff" };

  function el(tag, attrs, parent){
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function svg(w, h, label){
    const s = el("svg", {viewBox:`0 0 ${w} ${h}`, role:"img", "aria-label":label||"Gráfica"});
    return s;
  }
  function txt(parent, x, y, s, attrs){
    const t = el("text", Object.assign({x, y, fill:C.ink2, "font-size":12}, attrs||{}), parent);
    t.textContent = s; return t;
  }
  /* Barra con extremo de datos redondeado (4px) y anclada a la línea base. */
  function hbarPath(x, y, w, h, r){
    r = Math.min(r, w, h/2);
    if (w <= 0) return "";
    return `M${x},${y} H${x+w-r} Q${x+w},${y} ${x+w},${y+r} V${y+h-r} Q${x+w},${y+h} ${x+w-r},${y+h} H${x} Z`;
  }

  /* Tooltip global */
  const tip = () => document.getElementById("tooltip");
  document.addEventListener("mousemove", e => {
    const t = e.target.closest && e.target.closest("[data-tip]");
    const tt = tip(); if (!tt) return;
    if (!t){ tt.classList.add("hidden"); return; }
    tt.innerHTML = t.getAttribute("data-tip");
    tt.classList.remove("hidden");
    const pad = 14, w = tt.offsetWidth, h = tt.offsetHeight;
    let x = e.clientX + pad, y = e.clientY + pad;
    if (x + w > window.innerWidth - 8) x = e.clientX - w - pad;
    if (y + h > window.innerHeight - 8) y = e.clientY - h - pad;
    tt.style.left = x + "px"; tt.style.top = y + "px";
  });

  /* Línea: evolución de la nota (0–10). pts: [{label, value, tip}] */
  function line(container, pts, opt){
    opt = opt || {};
    const W = Math.max(300, Math.round(container.clientWidth || 680)), H = W < 500 ? 220 : 250, L = 36, R = 16, T = 14, B = 30, max = opt.max || 10;
    const s = svg(W, H, opt.aria || "Evolución de la nota");
    const iw = W - L - R, ih = H - T - B;
    const y = v => T + ih - (v / max) * ih;
    const n = pts.length;
    const x = i => n === 1 ? L + iw/2 : L + (i * iw) / (n - 1);
    [0, 2.5, 5, 7.5, 10].forEach(v => {
      el("line", {x1:L, x2:W-R, y1:y(v), y2:y(v), stroke: v===5 ? "#c9d6c6" : C.grid, "stroke-width":1, "stroke-dasharray": v===5 ? "4 4" : ""}, s);
      txt(s, L-8, y(v)+4, String(v).replace(".", ","), {"text-anchor":"end", fill:C.axis, "font-size":11});
    });
    txt(s, W-R, y(5)-5, "aprobado", {"text-anchor":"end", fill:C.axis, "font-size":10.5});
    const step = Math.max(1, Math.ceil(n / 10));
    pts.forEach((p, i) => { if (i % step === 0 || i === n-1) txt(s, x(i), H-10, p.label, {"text-anchor":"middle", fill:C.axis, "font-size":11}); });
    if (n > 1){
      const area = `M${x(0)},${y(0)} ` + pts.map((p,i)=>`L${x(i)},${y(p.value)}`).join(" ") + ` L${x(n-1)},${y(0)} Z`;
      el("path", {d:area, fill:"rgba(46,125,50,.08)"}, s);
      el("path", {d:"M" + pts.map((p,i)=>`${x(i)},${y(p.value)}`).join(" L"), fill:"none", stroke:C.line, "stroke-width":2, "stroke-linejoin":"round", "stroke-linecap":"round"}, s);
    }
    pts.forEach((p, i) => {
      el("circle", {cx:x(i), cy:y(p.value), r:4.5, fill:C.line, stroke:C.surface, "stroke-width":2}, s);
      el("circle", {cx:x(i), cy:y(p.value), r:13, fill:"transparent", "data-tip":p.tip||""}, s);
    });
    if (n){ const lp = pts[n-1]; txt(s, x(n-1), y(lp.value)-11, String(lp.value.toFixed(1)).replace(".", ","), {"text-anchor":"middle", fill:C.ink, "font-size":12, "font-weight":700}); }
    container.innerHTML = ""; container.appendChild(s);
  }

  /* Barras horizontales (un solo color, magnitud 0–100). rows: [{label, value|null, tip}] */
  function barsH(container, rows, opt){
    opt = opt || {};
    const W = Math.max(300, Math.round(container.clientWidth || 680)), rowH = 36, L = (W < 480 && rows.every(r => r.short)) ? 64 : Math.round(Math.min(210, W * 0.42)), R = 48, T = 6;
    const H = T + rows.length * rowH + 22;
    const s = svg(W, H, opt.aria || "Porcentaje por tema");
    const iw = W - L - R, max = opt.max || 100;
    [0, 25, 50, 75, 100].forEach(v => {
      const xx = L + (v / max) * iw;
      el("line", {x1:xx, x2:xx, y1:T, y2:H-20, stroke:C.grid}, s);
      txt(s, xx, H-6, v + "%", {"text-anchor":"middle", fill:C.axis, "font-size":10.5});
    });
    rows.forEach((r, i) => {
      const yy = T + i * rowH, bh = 16, by = yy + (rowH - bh) / 2;
      txt(s, L - 10, by + 12, (W < 480 && r.short) ? r.short : r.label, {"text-anchor":"end", fill:C.ink, "font-size":12.5});
      const g = el("g", {"data-tip": r.tip || ""}, s);
      el("rect", {x:L-4, y:yy+2, width:iw+R, height:rowH-4, fill:"transparent"}, g);
      if (r.value == null){ txt(g, L + 6, by + 12, "sin datos", {fill:C.axis, "font-size":11.5, "font-style":"italic"}); return; }
      const w = Math.max(2, (r.value / max) * iw);
      el("path", {d:hbarPath(L, by, w, bh, 4), fill: r.color || C.bar}, g);
      txt(g, L + w + 6, by + 12, Math.round(r.value) + "%", {fill:C.ink, "font-size":12, "font-weight":700});
    });
    container.innerHTML = ""; container.appendChild(s);
  }

  /* Barras apiladas 100% (aciertos / fallos / en blanco). rows: [{label, c, w, b}] */
  function stack(container, rows, opt){
    opt = opt || {};
    const W = Math.max(300, Math.round(container.clientWidth || 680)), rowH = 36, L = (W < 480 && rows.every(r => r.short)) ? 64 : Math.round(Math.min(210, W * 0.42)), R = 6, T = 6;
    const H = T + rows.length * rowH + 6;
    const s = svg(W, H, opt.aria || "Aciertos, fallos y en blanco");
    const iw = W - L - R;
    rows.forEach((r, i) => {
      const yy = T + i * rowH, bh = 18, by = yy + (rowH - bh) / 2;
      txt(s, L - 10, by + 13, (W < 480 && r.short) ? r.short : r.label, {"text-anchor":"end", fill:C.ink, "font-size":12.5});
      const tot = r.c + r.w + r.b;
      if (!tot){ txt(s, L + 6, by + 13, "sin datos", {fill:C.axis, "font-size":11.5, "font-style":"italic"}); return; }
      const parts = [["c", C.ok, "Aciertos"], ["w", C.bad, "Fallos"], ["b", C.blank, "En blanco"]].filter(p => r[p[0]] > 0);
      let xx = L; const gap = 2;
      const avail = iw - gap * (parts.length - 1);
      parts.forEach((p, k) => {
        const w = (r[p[0]] / tot) * avail;
        const last = k === parts.length - 1;
        const d = last ? hbarPath(xx, by, w, bh, 4) : `M${xx},${by} h${w} v${bh} h${-w} Z`;
        el("path", {d, fill:p[1], "data-tip":`<b>${r.label}</b><br>${p[2]}: ${r[p[0]]} (${Math.round(r[p[0]]/tot*100)}%)`}, s);
        if (w > 34) txt(s, xx + w/2, by + 13, Math.round(r[p[0]]/tot*100) + "%", {"text-anchor":"middle", fill: p[0]==="b" ? C.ink : "#fff", "font-size":11, "font-weight":700, "pointer-events":"none"});
        xx += w + gap;
      });
    });
    container.innerHTML = ""; container.appendChild(s);
  }

  /* Donut: [{label, value, color}] */
  function donut(container, parts, opt){
    opt = opt || {};
    const S = 180, r = 70, sw = 22, cx = S/2, cy = S/2;
    const s = svg(S, S, opt.aria || "Distribución");
    const tot = parts.reduce((a, p) => a + p.value, 0) || 1;
    let a0 = -Math.PI / 2;
    el("circle", {cx, cy, r, fill:"none", stroke:"rgba(255,255,255,.15)", "stroke-width":sw}, s);
    parts.forEach(p => {
      if (!p.value) return;
      const frac = p.value / tot;
      const a1 = a0 + frac * Math.PI * 2 - (frac < 1 ? 0.03 : 0);
      const large = (a1 - a0) > Math.PI ? 1 : 0;
      const d = frac >= 0.999
        ? `M${cx},${cy-r} A${r},${r} 0 1 1 ${cx-0.01},${cy-r}`
        : `M${cx + r*Math.cos(a0)},${cy + r*Math.sin(a0)} A${r},${r} 0 ${large} 1 ${cx + r*Math.cos(a1)},${cy + r*Math.sin(a1)}`;
      el("path", {d, fill:"none", stroke:p.color, "stroke-width":sw, "data-tip":`<b>${p.label}</b>: ${p.value} (${Math.round(frac*100)}%)`}, s);
      a0 += frac * Math.PI * 2;
    });
    if (opt.center){ const t = txt(s, cx, cy + 7, opt.center, {"text-anchor":"middle", fill:opt.centerColor || "#fff", "font-size":22, "font-weight":800}); }
    container.innerHTML = ""; container.appendChild(s);
  }

  window.Charts = { line, barsH, stack, donut, COLORS:C };
})();
