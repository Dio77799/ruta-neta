/* Ruta Neta — piezas de interfaz: hojas (bottom sheets), avisos flotantes, confirmaciones,
   chips, controles segmentados, selector de rango y filtros. */
(function (root) {
  'use strict';
  const RN = root.RN;
  const U = RN.util;
  const ui = RN.ui = {};
  const esc = U.esc;

  ui.$ = (s, el) => (el || document).querySelector(s);
  ui.$$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  ui.icon = (n, cls) => '<svg class="i' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>';

  // ---------- Hojas ----------
  const pila = [];
  let ignorarPop = false;
  ui.sheet = function (o) {
    const cont = document.getElementById('sheets');
    const wrap = document.createElement('div');
    wrap.className = 'sheet-wrap';
    const id = 's' + U.uid();
    wrap.innerHTML = '<div class="sheet-backdrop" data-close></div>' +
      '<section class="sheet' + (o.clase ? ' ' + o.clase : '') + '" role="dialog" aria-modal="true" aria-labelledby="' + id + '-t" tabindex="-1">' +
      '<div class="sheet-grip" aria-hidden="true"></div>' +
      '<header class="sheet-head"><h2 id="' + id + '-t">' + esc(o.titulo) + '</h2><button type="button" class="icon-btn" data-close aria-label="Cerrar">' + ui.icon('x') + '</button></header>' +
      '<div class="sheet-body">' + (o.cuerpo || '') + '</div>' + (o.pie ? '<footer class="sheet-foot">' + o.pie + '</footer>' : '') + '</section>';
    cont.appendChild(wrap);
    const previo = document.activeElement;
    const api = { el: wrap.querySelector('.sheet'), body: wrap.querySelector('.sheet-body'), wrap, cerrado: false };
    api.close = function (res, sinHistorial) {
      if (api.cerrado) return;
      api.cerrado = true;
      wrap.classList.remove('open');
      setTimeout(() => wrap.remove(), 230);
      const i = pila.indexOf(api);
      if (i >= 0) pila.splice(i, 1);
      document.removeEventListener('keydown', alTeclado);
      if (!sinHistorial && history.state && history.state.rnHoja === id) { ignorarPop = true; history.back(); }
      if (!pila.length) document.body.classList.remove('con-hoja');
      if (o.alCerrar) o.alCerrar(res);
      if (previo && previo.focus && document.contains(previo)) previo.focus({ preventScroll: true });
    };
    const alTeclado = e => { if (e.key === 'Escape' && pila[pila.length - 1] === api) api.close(); };
    document.addEventListener('keydown', alTeclado);
    wrap.addEventListener('click', e => { if (e.target.closest('[data-close]')) api.close(); });
    pila.push(api);
    document.body.classList.add('con-hoja');
    try { history.pushState({ rnHoja: id }, ''); } catch (e) { /* file:// en algunos navegadores */ }
    void wrap.offsetWidth; // fuerza el estilo inicial para que la transición de entrada se vea
    wrap.classList.add('open');
    if (o.alMontar) o.alMontar(api);
    setTimeout(() => { const f = api.el.querySelector('[autofocus]'); (f || api.el).focus({ preventScroll: true }); }, 80);
    return api;
  };
  ui.cerrarHojas = function (sinHistorial) { pila.slice().reverse().forEach(h => h.close(undefined, sinHistorial)); };
  ui.hayHojas = () => pila.length > 0;
  root.addEventListener('popstate', () => {
    if (ignorarPop) { ignorarPop = false; return; }
    const ultima = pila[pila.length - 1];
    if (ultima) ultima.close(undefined, true);
  });
  // Navegar desde dentro de una hoja sin pelear con el historial.
  ui.navegar = function (hash) {
    if (pila.length) {
      const top = history.state && history.state.rnHoja;
      ui.cerrarHojas(true);
      if (top) { history.replaceState(null, '', hash); RN.app.render(); return; }
    }
    if (location.hash === hash) RN.app.render(); else location.hash = hash;
  };

  // ---------- Avisos flotantes ----------
  ui.toast = function (msg, o) {
    o = o || {};
    const cont = document.getElementById('toasts');
    const el = document.createElement('div');
    el.className = 'toast' + (o.tipo ? ' ' + o.tipo : '');
    el.setAttribute('role', 'status');
    el.innerHTML = '<span>' + esc(msg) + '</span>' + (o.accion ? '<button type="button" class="toast-btn">' + esc(o.accion) + '</button>' : '');
    cont.appendChild(el);
    void el.offsetWidth;
    el.classList.add('show');
    const cerrar = () => { el.classList.remove('show'); setTimeout(() => el.remove(), 260); };
    const t = setTimeout(cerrar, o.ms || (o.accion ? 6000 : 3200));
    if (o.accion) el.querySelector('button').onclick = () => { clearTimeout(t); cerrar(); if (o.alAccion) o.alAccion(); };
  };

  ui.confirmar = function (titulo, texto, o) {
    o = o || {};
    return new Promise(res => {
      let r = false;
      ui.sheet({
        titulo, clase: 'sheet-sm',
        cuerpo: '<p class="lead-muted">' + esc(texto) + '</p>',
        pie: '<button type="button" class="btn ghost" data-close>' + esc(o.cancelar || 'Cancelar') + '</button><button type="button" class="btn ' + (o.peligro ? 'danger' : 'primary') + '" data-ok>' + esc(o.ok || 'Aceptar') + '</button>',
        alMontar: h => { h.el.querySelector('[data-ok]').onclick = () => { r = true; h.close(); }; },
        alCerrar: () => res(r)
      });
    });
  };

  // ---------- Chips ----------
  // opciones: texto o {v, l, i}. multi: varias a la vez. opcional: se puede quitar la marca.
  ui.chips = function (nombre, opciones, sel, o) {
    o = o || {};
    const lista = opciones.map(x => typeof x === 'string' ? { v: x, l: x } : x);
    return '<div class="chips' + (o.clase ? ' ' + o.clase : '') + '" role="group" data-chips="' + esc(nombre) + '" data-multi="' + (o.multi ? 1 : 0) + '" data-opcional="' + (o.opcional || o.multi ? 1 : 0) + '">' +
      lista.map(x => {
        const on = o.multi ? (sel || []).includes(x.v) : sel === x.v;
        return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-v="' + esc(x.v) + '" aria-pressed="' + on + '">' + (x.i ? ui.icon(x.i) : '') + '<span>' + esc(x.l) + '</span></button>';
      }).join('') + '</div>';
  };
  ui.valorChips = function (el, nombre) {
    const g = el.querySelector('[data-chips="' + nombre + '"]');
    if (!g) return null;
    const on = ui.$$('.chip.on', g).map(b => b.dataset.v);
    return g.dataset.multi === '1' ? on : (on[0] || '');
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('.chips .chip');
    if (!b) return;
    const g = b.closest('.chips');
    const multi = g.dataset.multi === '1', opcional = g.dataset.opcional === '1';
    if (multi) b.classList.toggle('on');
    else {
      const estaba = b.classList.contains('on');
      ui.$$('.chip', g).forEach(x => { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
      if (!(estaba && opcional)) b.classList.add('on');
    }
    b.setAttribute('aria-pressed', b.classList.contains('on'));
    g.dispatchEvent(new CustomEvent('cambio', { bubbles: true, detail: { nombre: g.dataset.chips } }));
  });

  // ---------- Control segmentado ----------
  ui.seg = function (nombre, opciones, valor, o) {
    o = o || {};
    return '<div class="seg-ctl' + (o.clase ? ' ' + o.clase : '') + '" role="tablist" data-seg="' + esc(nombre) + '">' + opciones.map(x =>
      '<button type="button" role="tab" aria-selected="' + (x.v === valor) + '" class="' + (x.v === valor ? 'on' : '') + '" data-v="' + esc(x.v) + '"' + (x.t ? ' title="' + esc(x.t) + '" aria-label="' + esc(x.t) + '"' : '') + '>' +
      (x.i ? ui.icon(x.i) : '') + (x.l ? '<span>' + esc(x.l) + '</span>' : '') + '</button>').join('') + '</div>';
  };

  // ---------- Piezas ----------
  ui.stat = function (etiqueta, valor, o) {
    o = o || {};
    let delta = '';
    if (o.delta != null && isFinite(o.delta)) {
      const sube = o.delta >= 0;
      const bueno = o.bueno == null ? null : (o.bueno ? sube : !sube);
      delta = '<span class="delta ' + (bueno == null ? 'neutral' : bueno ? 'up' : 'down') + '">' + ui.icon(sube ? 'arrow-up' : 'arrow-down', 'xs') + U.signedPct(o.delta) + (o.vs ? ' <span class="vs">' + esc(o.vs) + '</span>' : '') + '</span>';
    }
    return '<div class="stat' + (o.clase ? ' ' + o.clase : '') + '"><span class="lbl">' + esc(etiqueta) + '</span><span class="val">' + esc(valor) + '</span>' + delta + (o.sub ? '<span class="sub">' + esc(o.sub) + '</span>' : '') + '</div>';
  };
  ui.vacio = function (icono, titulo, texto, botones) {
    return '<div class="empty">' + ui.icon(icono, 'xl') + '<h3>' + esc(titulo) + '</h3>' + (texto ? '<p>' + esc(texto) + '</p>' : '') + (botones ? '<div class="empty-actions">' + botones + '</div>' : '') + '</div>';
  };
  ui.tablaGemela = function (cabeceras, filas) {
    return '<div class="tbl-wrap twin"><table class="tbl"><thead><tr>' + cabeceras.map((c, i) => '<th' + (i ? ' class="n"' : '') + '>' + esc(c) + '</th>').join('') + '</tr></thead><tbody>' +
      filas.map(f => '<tr>' + f.map((v, i) => '<td' + (i ? ' class="n"' : '') + '>' + esc(v) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  };

  // ---------- Selector de rango ----------
  // cfg: { preset, from, to }  cb({preset, from, to})
  ui.hojaRango = function (cfg, cb) {
    const ext = RN.store.extremosFechas();
    const filas = U.PRESETS.map(p => {
      const r = U.presetRango(p.id, U.hoy(), ext);
      const on = cfg.preset === p.id;
      return '<button type="button" class="opt' + (on ? ' on' : '') + '" data-p="' + p.id + '"><span class="opt-t">' + esc(p.label) + '</span><small>' + esc(U.rango(r.from, r.to)) + '</small>' + (on ? ui.icon('check', 'chk') : '') + '</button>';
    }).join('');
    ui.sheet({
      titulo: 'Rango de fechas',
      cuerpo: '<div class="opts">' + filas + '</div><div class="custom-range"><p class="lbl">Personalizado</p><div class="row2">' +
        '<label class="field"><span>Desde</span><input type="date" name="from" value="' + esc(cfg.from || '') + '"></label>' +
        '<label class="field"><span>Hasta</span><input type="date" name="to" value="' + esc(cfg.to || '') + '"></label></div>' +
        '<p class="err" hidden></p><button type="button" class="btn primary wide" data-aplicar>Aplicar rango</button></div>',
      alMontar: h => {
        h.body.addEventListener('click', e => {
          const p = e.target.closest('[data-p]');
          if (p) { const r = U.presetRango(p.dataset.p, U.hoy(), ext); h.close(); cb({ preset: p.dataset.p, from: r.from, to: r.to }); return; }
          if (e.target.closest('[data-aplicar]')) {
            const from = h.body.querySelector('[name=from]').value, to = h.body.querySelector('[name=to]').value;
            const err = h.body.querySelector('.err');
            if (!U.esFecha(from) || !U.esFecha(to)) { err.textContent = 'Elige las dos fechas.'; err.hidden = false; return; }
            if (from > to) { err.textContent = 'La fecha «Desde» va antes que «Hasta».'; err.hidden = false; return; }
            h.close(); cb({ preset: 'custom', from, to });
          }
        });
      }
    });
  };
  ui.etiquetaRango = function (cfg) {
    const p = U.PRESETS.find(x => x.id === cfg.preset);
    return p ? p.label : U.rango(cfg.from, cfg.to);
  };

  // ---------- Filtros ----------
  // tipo 'turnos' o 'gastos'. cb(nuevosFiltros)
  ui.hojaFiltros = function (f, tipo, cb) {
    const A = RN.store.get().ajustes;
    let cuerpo;
    if (tipo === 'gastos') {
      cuerpo = '<div class="field"><span>Categorías</span>' + ui.chips('categorias', A.categorias.map(c => ({ v: c.id, l: c.nombre, i: c.icono })), f.categorias, { multi: true }) + '</div>' +
        '<label class="field"><span>Buscar en notas</span><input type="search" name="texto" value="' + esc(f.texto || '') + '" placeholder="Ej. aceite, llantas"></label>';
    } else {
      const usados = RN.store.get().turnos;
      const unir = (base, campo) => Array.from(new Set(base.concat(usados.map(t => t[campo]).filter(Boolean))));
      cuerpo = '<div class="field"><span>Plataforma</span>' + ui.chips('plataformas', unir(A.plataformas, 'plataforma'), f.plataformas, { multi: true }) + '</div>' +
        '<div class="field"><span>Tipo de ruta</span>' + ui.chips('tiposRuta', unir(A.tiposRuta, 'tipoRuta'), f.tiposRuta, { multi: true }) + '</div>' +
        '<div class="field"><span>Tráfico</span>' + ui.chips('trafico', [{ v: 'bajo', l: 'Bajo' }, { v: 'medio', l: 'Medio' }, { v: 'alto', l: 'Alto' }], f.trafico, { multi: true }) + '</div>' +
        '<div class="field"><span>Rango de ganancia por registro (bruto, ' + esc(U.config.moneda) + ')</span><div class="row2">' +
        '<input type="number" inputmode="decimal" name="min" min="0" step="any" placeholder="Desde" value="' + esc(f.min) + '" aria-label="Ganancia desde">' +
        '<input type="number" inputmode="decimal" name="max" min="0" step="any" placeholder="Hasta" value="' + esc(f.max) + '" aria-label="Ganancia hasta"></div></div>' +
        '<label class="field"><span>Buscar (zona, nota, plataforma, ruta)</span><input type="search" name="texto" value="' + esc(f.texto || '') + '" placeholder="Ej. aeropuerto"></label>' +
        '<p class="hint">' + ui.icon('info', 'xs') + ' Con filtros, los gastos de cada día se reparten según los km de los turnos que cumplen el filtro, para que el neto siga siendo justo.</p>';
    }
    ui.sheet({
      titulo: 'Filtros', cuerpo,
      pie: '<button type="button" class="btn ghost" data-limpiar>Limpiar</button><button type="button" class="btn primary" data-aplicar>Aplicar</button>',
      alMontar: h => {
        h.el.querySelector('[data-limpiar]').onclick = () => { h.close(); cb({ plataformas: [], tiposRuta: [], trafico: [], categorias: [], min: '', max: '', texto: '' }); };
        h.el.querySelector('[data-aplicar]').onclick = () => {
          const b = h.body, val = n => { const x = b.querySelector('[name=' + n + ']'); return x ? x.value.trim() : ''; };
          h.close();
          cb({
            plataformas: ui.valorChips(b, 'plataformas') || [], tiposRuta: ui.valorChips(b, 'tiposRuta') || [], trafico: ui.valorChips(b, 'trafico') || [],
            categorias: ui.valorChips(b, 'categorias') || [], min: val('min'), max: val('max'), texto: val('texto')
          });
        };
      }
    });
  };
  ui.contarFiltros = f => (f.plataformas || []).length + (f.tiposRuta || []).length + (f.trafico || []).length + (f.categorias || []).length +
    (f.min !== '' && f.min != null ? 1 : 0) + (f.max !== '' && f.max != null ? 1 : 0) + (f.texto ? 1 : 0);

  // Lee los campos de un formulario a un objeto plano.
  ui.leerForm = function (form) {
    const o = {};
    ui.$$('input[name], select[name], textarea[name]', form).forEach(x => {
      if (x.type === 'checkbox') o[x.name] = x.checked;
      else if (x.type === 'radio') { if (x.checked) o[x.name] = x.value; }
      else o[x.name] = x.value;
    });
    ui.$$('[data-chips]', form).forEach(g => { o[g.dataset.chips] = ui.valorChips(form, g.dataset.chips); });
    return o;
  };

  // Descarga o comparte un archivo (en el teléfono abre el menú de compartir si existe).
  ui.entregarArchivo = async function (bytes, nombre, tipo, compartir) {
    const blob = new Blob([bytes], { type: tipo });
    if (compartir && navigator.canShare) {
      try {
        const file = new File([blob], nombre, { type: tipo });
        if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: nombre }); return 'compartido'; }
      } catch (e) { if (e && e.name === 'AbortError') return 'cancelado'; }
    }
    U.descargar(blob, nombre, tipo);
    return 'descargado';
  };
})(typeof window !== 'undefined' ? window : globalThis);
