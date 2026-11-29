/* Ruta Neta — gráficos propios en SVG/HTML, sin librerías.
   Reglas: barras finas (máx. 24 px) con punta redondeada de 4 px y base recta, líneas de 2 px,
   rejilla de 1 px discreta, una etiqueta directa (el máximo) y el resto en el tooltip y en la
   tabla gemela. Los colores salen de variables CSS del tema. */
(function (root) {
  'use strict';
  const RN = root.RN = root.RN || {};
  const U = RN.util;
  const CH = {};
  const TIPOS = {};
  const observados = new Set();
  let tipEl = null, tipTimer = null;

  // ---------- Tooltip único ----------
  function tip() { if (!tipEl) tipEl = document.getElementById('tip'); return tipEl; }
  function mostrarTip(x, y, lineas) {
    const t = tip();
    if (!t || !lineas || !lineas.length) return;
    clearTimeout(tipTimer);
    t.textContent = '';
    lineas.forEach((l, i) => {
      const row = document.createElement('div');
      const obj = typeof l === 'object' && l !== null ? l : { v: String(l) };
      row.className = obj.k ? 'tip-row' : i === 0 ? 'tip-v' : 'tip-l';
      if (obj.k) {
        const key = document.createElement('span'); key.className = 'tip-key ' + obj.k; row.appendChild(key);
        const b = document.createElement('b'); b.textContent = obj.v; row.appendChild(b);
        if (obj.n) { const s = document.createElement('span'); s.className = 'tip-n'; s.textContent = obj.n; row.appendChild(s); }
      } else row.textContent = obj.v;
      t.appendChild(row);
    });
    t.hidden = false;
    const r = t.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    let left = x + 14, top = y - r.height - 12;
    if (left + r.width > vw - 8) left = x - r.width - 14;
    if (left < 8) left = 8;
    if (top < 8) top = y + 18;
    if (top + r.height > vh - 8) top = vh - r.height - 8;
    t.style.left = left + 'px'; t.style.top = top + 'px';
  }
  function ocultarTip(demora) {
    clearTimeout(tipTimer);
    if (demora) tipTimer = setTimeout(() => { const t = tip(); if (t) t.hidden = true; }, demora);
    else { const t = tip(); if (t) t.hidden = true; }
  }
  CH.ocultarTip = () => ocultarTip(0);

  function marcar(el, i) {
    el.querySelectorAll('.on[data-m]').forEach(n => n.classList.remove('on'));
    if (i != null) el.querySelectorAll('[data-m="' + i + '"]').forEach(n => n.classList.add('on'));
  }
  function enlazar(el) {
    if (el._enlazado) return;
    el._enlazado = true;
    const marca = e => e.target && e.target.closest ? e.target.closest('[data-i]') : null;
    const mover = e => {
      if (el._spec && el._spec.tipo === 'linea') return;
      const m = marca(e);
      if (!m || !el.contains(m) || !el._tips) { marcar(el, null); ocultarTip(e.pointerType === 'touch' ? 2200 : 0); return; }
      const i = +m.dataset.i;
      marcar(el, i);
      mostrarTip(e.clientX, e.clientY, el._tips[i]);
    };
    el.addEventListener('pointermove', mover);
    el.addEventListener('pointerdown', mover);
    el.addEventListener('pointerleave', e => { if (el._spec && el._spec.tipo === 'linea') return; marcar(el, null); ocultarTip(e.pointerType === 'touch' ? 2200 : 0); });
    el.addEventListener('focusin', e => {
      const m = marca(e);
      if (!m || !el._tips) return;
      const r = m.getBoundingClientRect();
      marcar(el, +m.dataset.i);
      mostrarTip(r.left + r.width / 2, r.top, el._tips[+m.dataset.i]);
    });
    el.addEventListener('focusout', () => { marcar(el, null); ocultarTip(0); });
  }

  // ---------- Montaje y redimensionado ----------
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(entradas => {
    for (const e of entradas) {
      const el = e.target;
      const w = Math.round(e.contentRect.width);
      if (el._spec && w > 0 && Math.abs(w - (el._w || 0)) > 6 && !el._pend) {
        el._pend = true;
        requestAnimationFrame(() => { el._pend = false; if (el.isConnected) dibujar(el); });
      }
    }
  }) : null;
  function dibujar(el) {
    el._w = Math.round(el.clientWidth);
    try { TIPOS[el._spec.tipo](el, el._spec.opts); }
    catch (e) { console.error(e); el.innerHTML = '<p class="muted small">No se pudo dibujar el gráfico.</p>'; }
  }
  CH.montar = function (el, tipo, opts) {
    if (!el) return;
    el._spec = { tipo, opts };
    dibujar(el);
    enlazar(el);
    if (ro) {
      observados.forEach(n => { if (!n.isConnected) { ro.unobserve(n); observados.delete(n); } });
      if (!observados.has(el)) { ro.observe(el); observados.add(el); }
    }
  };

  const ancho = el => Math.max(240, Math.round(el.clientWidth || (el.parentNode && el.parentNode.clientWidth) || 320));
  const esc = U.esc;
  const f1 = n => (Math.round(n * 10) / 10).toString();

  function pathBarra(x, y0, w, yv, r) {
    if (yv <= y0) { // hacia arriba: punta redondeada arriba, base recta
      r = Math.min(r, w / 2, y0 - yv);
      return 'M' + f1(x) + ' ' + f1(y0) + 'V' + f1(yv + r) + 'Q' + f1(x) + ' ' + f1(yv) + ' ' + f1(x + r) + ' ' + f1(yv) +
        'H' + f1(x + w - r) + 'Q' + f1(x + w) + ' ' + f1(yv) + ' ' + f1(x + w) + ' ' + f1(yv + r) + 'V' + f1(y0) + 'Z';
    }
    r = Math.min(r, w / 2, yv - y0); // negativa: punta redondeada abajo
    return 'M' + f1(x) + ' ' + f1(y0) + 'V' + f1(yv - r) + 'Q' + f1(x) + ' ' + f1(yv) + ' ' + f1(x + r) + ' ' + f1(yv) +
      'H' + f1(x + w - r) + 'Q' + f1(x + w) + ' ' + f1(yv) + ' ' + f1(x + w) + ' ' + f1(yv - r) + 'V' + f1(y0) + 'Z';
  }
  function fmtEjeAuto(maxAbs) { return v => U.compactNum(v, maxAbs); }

  // ---------- Barras verticales ----------
  // o: { etiquetas, valores, fmt, fmtEje, tips, resaltar:[i], alto, mini, promedio, titulo, xCada }
  TIPOS.barras = function (el, o) {
    const W = ancho(el), H = o.alto || (o.mini ? 96 : 200);
    const n = o.valores.length;
    const vals = o.valores.map(v => (v == null || !isFinite(v)) ? null : v);
    const conDato = vals.filter(v => v != null);
    const max = Math.max(0, ...conDato), min = Math.min(0, ...conDato);
    const tk = U.ticks(min, max > min ? max : min + 1, o.mini ? 2 : 4);
    const fmtEje = o.fmtEje || fmtEjeAuto(Math.max(Math.abs(tk.lo), Math.abs(tk.hi)));
    const etY = tk.ticks.map(fmtEje);
    const padL = o.mini ? 2 : Math.max(26, Math.max(...etY.map(s => s.length)) * 6.3 + 10);
    const padR = 4, padT = o.mini ? 16 : 20, padB = o.mini ? 18 : 24;
    const pw = W - padL - padR, ph = H - padT - padB;
    const y = v => padT + ph - (v - tk.lo) / (tk.hi - tk.lo) * ph;
    const band = pw / Math.max(1, n);
    const bw = Math.max(2, Math.min(24, band - 2, band * 0.72));
    const hl = new Set(o.resaltar || []);
    const y0 = Math.round(y(0)) + 0.5;
    let s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(o.titulo || 'Gráfico de barras') + '">';
    if (!o.mini) {
      tk.ticks.forEach((v, i) => {
        const yy = Math.round(y(v)) + 0.5;
        if (v !== 0) s += '<line class="c-grid" x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy + '" y2="' + yy + '"/>';
        s += '<text class="c-tick" x="' + (padL - 6) + '" y="' + (yy + 3.5) + '" text-anchor="end">' + esc(etY[i]) + '</text>';
      });
    }
    s += '<line class="c-axis" x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y0 + '" y2="' + y0 + '"/>';
    let iMax = -1;
    vals.forEach((v, i) => { if (v != null && v > 0 && (iMax < 0 || v > vals[iMax])) iMax = i; });
    vals.forEach((v, i) => {
      const cx = padL + band * i + band / 2;
      if (v != null && Math.abs(y(v) - y(0)) >= 0.5) {
        const cls = hl.size ? (hl.has(i) ? ' hl' : ' dim') : '';
        s += '<path class="c-bar' + cls + '" data-m="' + i + '" d="' + pathBarra(cx - bw / 2, y(0), bw, y(v), 4) + '"/>';
      }
      s += '<rect class="c-hit" data-i="' + i + '" x="' + f1(padL + band * i) + '" y="' + padT + '" width="' + f1(band) + '" height="' + ph + '"/>';
    });
    if (o.promedio != null && isFinite(o.promedio) && o.promedio > tk.lo && o.promedio < tk.hi && !o.mini) {
      const yp = Math.round(y(o.promedio)) + 0.5;
      s += '<line class="c-ref" x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yp + '" y2="' + yp + '"/>';
      s += '<text class="c-ref-t" x="' + (W - padR) + '" y="' + (yp - 4) + '" text-anchor="end">prom. ' + esc((o.fmtCorto || o.fmt)(o.promedio)) + '</text>';
    }
    if (iMax >= 0 && o.etiquetaMax !== false) {
      const cx = padL + band * iMax + band / 2;
      const txt = (o.fmtCorto || o.fmt)(vals[iMax]);
      const tw = txt.length * 6.4;
      let anchor = 'middle', tx = cx;
      if (cx - tw / 2 < padL) { anchor = 'start'; tx = Math.max(padL, cx - bw / 2); }
      else if (cx + tw / 2 > W - padR) { anchor = 'end'; tx = Math.min(W - padR, cx + bw / 2); }
      s += '<text class="c-val" x="' + f1(tx) + '" y="' + f1(y(vals[iMax]) - 6) + '" text-anchor="' + anchor + '">' + esc(txt) + '</text>';
    }
    const cada = o.xCada || Math.max(1, Math.ceil(n / Math.max(1, Math.floor(pw / (o.mini ? 18 : 30)))));
    (o.etiquetas || []).forEach((l, i) => {
      if (i % cada) return;
      s += '<text class="c-tick" x="' + f1(padL + band * i + band / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(l) + '</text>';
    });
    el.innerHTML = s + '</svg>';
    el._tips = o.tips || vals.map((v, i) => [o.fmt(v), (o.etiquetas || [])[i]]);
  };

  // ---------- Mapa de calor día × hora ----------
  // o: { filas:[7 etiquetas], valores:[[24]], fmt, tips(r,c) -> [lineas], titulo }
  TIPOS.calor = function (el, o) {
    const W = ancho(el);
    const padL = 34, padT = 18, padR = 2, padB = 2;
    const cw = (W - padL - padR) / 24;
    const ch = U.clamp(cw * 1.05, 15, 24);
    const H = Math.round(padT + ch * o.valores.length + padB);
    let max = 0;
    o.valores.forEach(f => f.forEach(v => { if (v != null && v > max) max = v; }));
    let s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(o.titulo || 'Mapa de calor') + '">';
    for (let c = 0; c < 24; c += 3) s += '<text class="c-tick" x="' + f1(padL + cw * c + cw / 2) + '" y="11" text-anchor="middle">' + esc(U.horaEje(c)) + '</text>';
    const tips = [];
    o.valores.forEach((fila, r) => {
      s += '<text class="c-tick" x="' + (padL - 6) + '" y="' + f1(padT + ch * r + ch / 2 + 3.5) + '" text-anchor="end">' + esc(o.filas[r]) + '</text>';
      fila.forEach((v, c) => {
        const i = r * 24 + c;
        const x = padL + cw * c + 1, yy = padT + ch * r + 1, w = Math.max(1, cw - 2), h = Math.max(1, ch - 2);
        if (v == null || max === 0) s += '<rect class="c-empty" data-i="' + i + '" x="' + f1(x) + '" y="' + f1(yy) + '" width="' + f1(w) + '" height="' + f1(h) + '" rx="2"/>';
        else s += '<rect class="c-cell" data-m="' + i + '" data-i="' + i + '" x="' + f1(x) + '" y="' + f1(yy) + '" width="' + f1(w) + '" height="' + f1(h) + '" rx="2" fill-opacity="' + (0.14 + 0.86 * v / max).toFixed(3) + '"/>';
        tips[i] = o.tips ? o.tips(r, c, v) : [v == null ? 'Sin datos' : o.fmt(v), o.filas[r] + ' · ' + U.franja(c, c + 1)];
      });
    });
    el.innerHTML = s + '</svg>' + (max > 0 ? CH.leyendaCalor(o.minTxt || '0', o.fmt(max)) : '');
    el._tips = tips;
  };
  CH.leyendaCalor = (minTxt, maxTxt) => '<div class="heat-legend"><span>' + esc(minTxt) + '</span><i class="heat-ramp" aria-hidden="true"></i><span>' + esc(maxTxt) + '</span></div>';

  // ---------- Líneas (tendencia) ----------
  // o: { etiquetas, series:[{nombre, valores, k:'l1'|'l2', area}], fmt, fmtEje, alto, titulo }
  TIPOS.linea = function (el, o) {
    const W = ancho(el), H = o.alto || 200;
    const n = o.etiquetas.length;
    const todos = [];
    o.series.forEach(se => se.valores.forEach(v => { if (v != null && isFinite(v)) todos.push(v); }));
    const max = Math.max(0, ...todos), min = Math.min(0, ...todos);
    const tk = U.ticks(min, max > min ? max : min + 1, 4);
    const fmtEje = o.fmtEje || fmtEjeAuto(Math.max(Math.abs(tk.lo), Math.abs(tk.hi)));
    const etY = tk.ticks.map(fmtEje);
    const padL = Math.max(26, Math.max(...etY.map(s => s.length)) * 6.3 + 10), padR = 12, padT = 22, padB = 24;
    const pw = W - padL - padR, ph = H - padT - padB;
    const x = i => padL + (n <= 1 ? pw / 2 : pw * i / (n - 1));
    const y = v => padT + ph - (v - tk.lo) / (tk.hi - tk.lo) * ph;
    let s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(o.titulo || 'Gráfico de línea') + '">';
    tk.ticks.forEach((v, i) => {
      const yy = Math.round(y(v)) + 0.5;
      s += '<line class="' + (v === 0 ? 'c-axis' : 'c-grid') + '" x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy + '" y2="' + yy + '"/>';
      s += '<text class="c-tick" x="' + (padL - 6) + '" y="' + (yy + 3.5) + '" text-anchor="end">' + esc(etY[i]) + '</text>';
    });
    o.series.forEach(se => {
      let d = '', abierto = false, area = '', ini = null, ult = null;
      se.valores.forEach((v, i) => {
        if (v == null || !isFinite(v)) {
          if (se.area && ini != null && ult != null) area += 'L' + f1(x(ult)) + ' ' + f1(y(0)) + 'L' + f1(x(ini)) + ' ' + f1(y(0)) + 'Z';
          abierto = false; ini = null; return;
        }
        d += (abierto ? 'L' : 'M') + f1(x(i)) + ' ' + f1(y(v));
        if (se.area) area += (ini == null ? 'M' + f1(x(i)) + ' ' + f1(y(0)) + 'L' : 'L') + f1(x(i)) + ' ' + f1(y(v));
        if (ini == null) ini = i;
        ult = i; abierto = true;
      });
      if (se.area && ini != null && ult != null) area += 'L' + f1(x(ult)) + ' ' + f1(y(0)) + 'Z';
      if (se.area && area) s += '<path class="c-area ' + se.k + '" d="' + area + '"/>';
      if (d) s += '<path class="c-line ' + se.k + '" d="' + d + '"/>';
    });
    const p = o.series[0];
    let iu = -1;
    p.valores.forEach((v, i) => { if (v != null && isFinite(v)) iu = i; });
    if (iu >= 0) {
      s += '<circle class="c-dot ' + p.k + '" cx="' + f1(x(iu)) + '" cy="' + f1(y(p.valores[iu])) + '" r="4"/>';
      const txt = (o.fmtCorto || o.fmt)(p.valores[iu]);
      s += '<text class="c-val" x="' + f1(Math.min(W - padR, x(iu))) + '" y="' + f1(y(p.valores[iu]) - 9) + '" text-anchor="end">' + esc(txt) + '</text>';
    }
    const cada = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(pw / 44))));
    o.etiquetas.forEach((l, i) => {
      if (i % cada && i !== n - 1) return;
      if (i !== n - 1 && n - 1 - i < cada && (n - 1) % cada) return;
      s += '<text class="c-tick" x="' + f1(x(i)) + '" y="' + (H - 6) + '" text-anchor="' + (i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle') + '">' + esc(l) + '</text>';
    });
    s += '<line class="c-cross" x1="0" x2="0" y1="' + padT + '" y2="' + (padT + ph) + '" visibility="hidden"/>';
    s += '<rect class="c-over" x="' + padL + '" y="' + padT + '" width="' + pw + '" height="' + ph + '" tabindex="0" aria-label="Recorrer valores con las flechas"/>';
    el.innerHTML = s + '</svg>';
    const svg = el.querySelector('svg'), cross = el.querySelector('.c-cross'), over = el.querySelector('.c-over');
    let actual = null;
    const lineas = i => o.series.map(se => ({ k: se.k, v: o.fmt(se.valores[i]), n: se.nombre })).concat([{ v: o.etiquetasLargas ? o.etiquetasLargas[i] : o.etiquetas[i] }]);
    const ir = (i, cx, cy) => {
      i = U.clamp(i, 0, n - 1); actual = i;
      cross.setAttribute('x1', f1(x(i))); cross.setAttribute('x2', f1(x(i))); cross.setAttribute('visibility', 'visible');
      const r = svg.getBoundingClientRect();
      mostrarTip(cx != null ? cx : r.left + x(i) * r.width / W, cy != null ? cy : r.top + padT, lineas(i));
    };
    const mover = e => {
      const r = svg.getBoundingClientRect();
      const px = (e.clientX - r.left) * W / r.width;
      ir(Math.round((px - padL) / (pw || 1) * (n - 1)), e.clientX, e.clientY);
    };
    over.addEventListener('pointermove', mover);
    over.addEventListener('pointerdown', mover);
    over.addEventListener('pointerleave', e => { cross.setAttribute('visibility', 'hidden'); ocultarTip(e.pointerType === 'touch' ? 2200 : 0); });
    over.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); ir((actual == null ? n - 1 : actual) + (e.key === 'ArrowRight' ? 1 : -1)); }
    });
    over.addEventListener('focus', () => ir(actual == null ? n - 1 : actual));
    over.addEventListener('blur', () => { cross.setAttribute('visibility', 'hidden'); ocultarTip(0); });
  };

  // ---------- Barra segmentada (parte de un todo) ----------
  // o: { partes:[{nombre, valor, k:'c1'…}], fmt, titulo }
  TIPOS.segmentos = function (el, o) {
    const partes = o.partes.filter(p => p.valor > 0);
    const total = U.sum(partes, p => p.valor);
    if (!(total > 0)) { el.innerHTML = '<p class="muted small">Sin datos en este período.</p>'; el._tips = []; return; }
    const W = ancho(el);
    let html = '<div class="segbar" role="img" aria-label="' + esc(o.titulo || '') + ': ' + esc(partes.map(p => p.nombre + ' ' + U.pct(p.valor / total)).join(', ')) + '">';
    const tips = [];
    partes.forEach((p, i) => {
      const f = p.valor / total, txt = U.pct(f);
      const cabe = f * W - 2 > txt.length * 7.6 + 14;
      html += '<div class="seg ' + p.k + '" data-i="' + i + '" data-m="' + i + '" style="flex-grow:' + f.toFixed(5) + '" tabindex="0">' + (cabe ? '<span>' + esc(txt) + '</span>' : '') + '</div>';
      tips[i] = [o.fmt(p.valor), p.nombre + ' · ' + txt + ' del total'];
    });
    html += '</div><div class="legend">' + partes.map(p => '<span class="lg"><i class="sw ' + p.k + '"></i>' + esc(p.nombre) + ' <b>' + esc(o.fmt(p.valor)) + '</b></span>').join('') + '</div>';
    el.innerHTML = html;
    el._tips = tips;
  };

  // ---------- Ranking horizontal ----------
  // o: { items:[{nombre, valor, sub, hl}], fmt, tips }
  TIPOS.ranking = function (el, o) {
    const items = o.items || [];
    if (!items.length) { el.innerHTML = '<p class="muted small">Sin datos en este período.</p>'; el._tips = []; return; }
    const max = Math.max(...items.map(i => Math.abs(i.valor || 0)), 0) || 1;
    const usarHl = items.some(i => i.hl);
    el.innerHTML = '<div class="rank">' + items.map((it, i) =>
      '<div class="rank-row" data-i="' + i + '" data-m="' + i + '" tabindex="0"><div class="rank-name">' + esc(it.nombre) + (it.sub ? '<small>' + esc(it.sub) + '</small>' : '') + '</div>' +
      '<div class="rank-track"><div class="rank-bar' + (usarHl ? (it.hl ? ' hl' : ' dim') : '') + '" style="width:' + Math.max(1.5, Math.abs(it.valor || 0) / max * 100).toFixed(2) + '%"></div></div>' +
      '<div class="rank-val">' + esc(o.fmt(it.valor)) + '</div></div>').join('') + '</div>';
    el._tips = o.tips || items.map(it => [o.fmt(it.valor), it.nombre + (it.sub ? ' · ' + it.sub : '')]);
  };

  // ---------- Piezas pequeñas (devuelven texto) ----------
  CH.anillo = function (p, size, grosor) {
    size = size || 64; grosor = grosor || 7;
    const r = (size - grosor) / 2, c = 2 * Math.PI * r, f = U.clamp(p || 0, 0, 1), m = size / 2;
    return '<svg class="ring" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true">' +
      '<circle class="ring-track" cx="' + m + '" cy="' + m + '" r="' + r + '" stroke-width="' + grosor + '"/>' +
      (f > 0 ? '<circle class="ring-fill" cx="' + m + '" cy="' + m + '" r="' + r + '" stroke-width="' + grosor + '" stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + (c * (1 - f)).toFixed(2) + '" transform="rotate(-90 ' + m + ' ' + m + ')"/>' : '') +
      '</svg>';
  };
  CH.spark = function (vals, w, h) {
    w = w || 96; h = h || 28;
    const v = vals.map(x => (x == null || !isFinite(x)) ? 0 : x);
    if (v.length < 2) return '';
    const max = Math.max(...v), min = Math.min(0, ...v), rg = max - min || 1;
    const px = i => 2 + (w - 6) * i / (v.length - 1), py = x => h - 3 - (x - min) / rg * (h - 7);
    const pts = v.map((x, i) => f1(px(i)) + ',' + f1(py(x))).join(' ');
    const u = v.length - 1;
    return '<svg class="spark" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true"><polyline points="' + pts + '"/><circle cx="' + f1(px(u)) + '" cy="' + f1(py(v[u])) + '" r="3"/></svg>';
  };
  // Barra de progreso de una meta
  CH.meta = function (p) {
    const f = U.clamp(p || 0, 0, 1);
    return '<div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round((p || 0) * 100) + '"><i style="width:' + (f * 100).toFixed(1) + '%"></i></div>';
  };

  RN.charts = Object.assign(CH, { TIPOS, mostrarTip });
})(typeof window !== 'undefined' ? window : globalThis);
