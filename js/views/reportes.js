/* Ruta Neta — Reportes semanal, mensual o de un rango: vista previa, PDF, compartir y CSV. */
(function (root) {
  'use strict';
  const RN = root.RN;
  const U = RN.util, S = RN.store, C = RN.calc, ui = RN.ui, CH = RN.charts, REP = RN.reporte;
  const esc = U.esc;
  const est = { tipo: 'semanal', ancla: null, preset: '30d', from: null, to: null };

  function rangoActual() {
    if (est.tipo === 'rango') {
      if (!est.from) { const r = U.presetRango(est.preset, U.hoy(), S.extremosFechas()); est.from = r.from; est.to = r.to; }
      return { from: est.from, to: est.to };
    }
    return REP.rangoDe(est.tipo, est.ancla || U.hoy());
  }

  function render(el, sub, params) {
    if (params && params.tipo && ['semanal', 'mensual'].includes(params.tipo)) {
      est.tipo = params.tipo;
      if (U.esFecha(params.f)) est.ancla = params.f;
      history.replaceState(null, '', '#/reportes');
    }
    const s = S.get(), hoyS = U.hoy();
    const r = rangoActual();
    const M = REP.construir(s, est.tipo, r.from, r.to, hoyS);
    const R = M.R;
    const etiqueta = est.tipo === 'semanal' ? 'Semana ' + M.rango : est.tipo === 'mensual' ? U.mesNombre(r.from) : ui.etiquetaRango(est) + ' · ' + M.rango;
    let h = '<div class="page-head"><h1>Reportes</h1></div>' +
      ui.seg('tipo', [{ v: 'semanal', l: 'Semanal' }, { v: 'mensual', l: 'Mensual' }, { v: 'rango', l: 'Rango' }], est.tipo, { clase: 'wide' }) +
      '<div class="toolbar">' + (est.tipo !== 'rango'
        ? '<button type="button" class="icon-btn" data-act="prev" aria-label="Anterior">' + ui.icon('chevron-left') + '</button><span class="period-label">' + esc(etiqueta) + '</span><button type="button" class="icon-btn" data-act="next" aria-label="Siguiente">' + ui.icon('chevron-right') + '</button><button type="button" class="tool" data-act="hoy">Actual</button>'
        : '<button type="button" class="tool" data-act="rango">' + ui.icon('calendar') + '<span>' + esc(etiqueta) + '</span>' + ui.icon('chevron-down', 'xs') + '</button>') + '</div>';

    h += '<div class="report-actions"><button class="btn primary" data-act="pdf"' + (M.vacio ? ' disabled' : '') + '>' + ui.icon('download') + '<span>Descargar PDF</span></button>' +
      (navigator.canShare ? '<button class="btn ghost" data-act="compartir"' + (M.vacio ? ' disabled' : '') + '>' + ui.icon('share') + '<span>Compartir</span></button>' : '') +
      '<button class="btn ghost" data-act="csv"' + (M.vacio ? ' disabled' : '') + '>' + ui.icon('table') + '<span>CSV</span></button></div>';

    h += '<article class="report card">' +
      '<header class="rep-head"><span class="eyebrow">Ruta Neta · ' + esc(M.titulo) + '</span><h2>' + esc(M.rango) + '</h2><p>' + esc(M.nombre) + (M.prevParcial ? ' · período en curso' : '') + '</p></header>';
    if (M.vacio) {
      h += ui.vacio('file', 'Sin registros en este período', 'Cuando registres turnos o gastos aquí, el reporte se arma solo.') + '</article>';
    } else {
      const d = M.deltas, vs = M.prevNombre;
      h += '<div class="stats-grid rep">' +
        ui.stat('Ganancia neta', U.money(R.neto), { delta: d.neto, bueno: true, clase: 'hl', vs: '' }) +
        ui.stat('Ganancia bruta', U.money(R.bruto), { delta: d.bruto, bueno: true }) +
        ui.stat('Gastos totales', U.money(R.gastos), { delta: d.gastos, bueno: false }) +
        ui.stat('Neto tras gasolina', U.money(R.netoGas), { delta: d.netoGas, bueno: true }) +
        ui.stat('Gasolina', U.money(R.gasolina), { delta: d.gasolina, bueno: false, sub: R.rendimiento ? U.num(R.rendimiento, 1) + ' km/' + U.unidadVol() : '' }) +
        ui.stat('Neto por hora', U.money(R.porHoraNeto), { delta: d.porHoraNeto, bueno: true }) +
        ui.stat('Horas trabajadas', U.dur(R.minutos), { delta: d.horas, sub: R.dias + ' día' + (R.dias === 1 ? '' : 's') + ' trabajado' + (R.dias === 1 ? '' : 's') }) +
        ui.stat('Viajes', U.num(R.viajes), { delta: d.viajes, sub: R.porViaje != null ? U.money0(R.porViaje) + ' por viaje' : '' }) +
        ui.stat('Km recorridos', U.num(R.km), { delta: d.km, sub: R.porKm != null ? U.money(R.porKm) + ' por km' : '' }) + '</div>' +
        (Object.keys(d).length ? '<p class="muted small">Variaciones contra ' + esc(vs) + ' (' + esc(M.prevRango) + (M.prevParcial ? ', mismos días transcurridos' : '') + ').</p>' : '<p class="muted small">No hay datos del período anterior para comparar.</p>');
      if (M.meta > 0) {
        const p = R.neto / M.meta;
        h += '<div class="rep-sec"><div class="meta-row"><span>Meta ' + (est.tipo === 'mensual' ? 'mensual' : 'semanal') + ': ' + esc(U.money0(M.meta)) + '</span><b>' + esc(U.pct(Math.max(0, p))) + '</b></div>' + CH.meta(p) +
          '<p class="hint">' + (p >= 1 ? ui.icon('check', 'xs') + ' Cumplida, con ' + esc(U.money0(R.neto - M.meta)) + ' de más.' : (r.to >= hoyS ? 'Faltan ' : 'Faltaron ') + esc(U.money0(M.meta - R.neto)) + '.') + '</p></div>';
      }
      h += '<div class="rep-sec"><h3>¿A dónde se va lo que ganas?</h3><div class="chart-box" data-chart="seg"></div></div>';
      h += '<div class="rep-sec"><h3>Ganancia por hora según la hora del día</h3><p class="card-sub">Resaltadas, tus 3 mejores horas.</p><div class="chart-box" data-chart="horas" style="min-height:200px"></div></div>';
      h += '<div class="rep-sec"><h3>' + (est.tipo === 'semanal' ? 'Neto por día' : 'Neto por ' + (C.granularidad(r.from, r.to) === 'dia' ? 'día' : 'semana')) + '</h3><div class="chart-box" data-chart="dias" style="min-height:200px"></div></div>';
      if (M.insights.length) h += '<div class="rep-sec"><h3>Observaciones</h3><ul class="ins-list">' + M.insights.map(i => '<li class="' + i.tono + '">' + ui.icon(i.icono) + '<span>' + esc(i.texto) + '</span></li>').join('') + '</ul></div>';
      if (M.franjas.length) h += '<div class="rep-sec"><h3>Mejores franjas de ' + M.ancho + ' horas</h3><ol class="franjas">' + M.franjas.map((f, i) => '<li><span class="rank-n">' + (i + 1) + '</span><div><b>' + esc(U.franja(f.desde, f.hasta)) + '</b><small>' + esc(U.dur(f.minutos)) + ' registradas</small></div><b class="fr-v">' + esc(U.money0(f.porHora)) + '<small>/h</small></b></li>').join('') + '</ol></div>';
      const filasDia = est.tipo === 'semanal' ? M.dias : M.dias.filter(x => x.turnos || x.nGastos);
      h += '<div class="rep-sec"><h3>Detalle por día</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Día</th><th class="n">Horas</th><th class="n">Viajes</th><th class="n">Bruto</th><th class="n">Gasolina</th><th class="n">Otros</th><th class="n">Neto</th><th class="n">Neto/h</th></tr></thead><tbody>' +
        filasDia.map(x => '<tr' + (x.turnos || x.nGastos ? ' data-dia="' + x.key + '" tabindex="0"' : ' class="off"') + '><td>' + esc(x.label) + '</td><td class="n">' + esc(x.minutos ? U.dur(x.minutos, true) : '—') + '</td><td class="n">' + esc(x.viajes ? U.num(x.viajes) : '—') + '</td><td class="n">' + esc(U.num(x.bruto, 2)) + '</td><td class="n">' + esc(U.num(x.gasolina, 2)) + '</td><td class="n">' + esc(U.num(x.otros, 2)) + '</td><td class="n"><b>' + esc(U.num(x.neto, 2)) + '</b></td><td class="n">' + esc(x.porHoraNeto != null ? U.num(x.porHoraNeto, 0) : '—') + '</td></tr>').join('') +
        '</tbody><tfoot><tr><td>Total</td><td class="n">' + esc(U.dur(R.minutos, true)) + '</td><td class="n">' + esc(U.num(R.viajes)) + '</td><td class="n">' + esc(U.num(R.bruto, 2)) + '</td><td class="n">' + esc(U.num(R.gasolina, 2)) + '</td><td class="n">' + esc(U.num(R.otros, 2)) + '</td><td class="n">' + esc(U.num(R.neto, 2)) + '</td><td class="n">' + esc(R.porHoraNeto != null ? U.num(R.porHoraNeto, 0) : '—') + '</td></tr></tfoot></table></div></div>';
      if (M.categorias.length) h += '<div class="rep-sec"><h3>Gastos por categoría</h3><div class="chart-box" data-chart="cats"></div></div>';
      if (M.rutas.length) h += '<div class="rep-sec"><h3>Por tipo de ruta</h3><div class="chart-box" data-chart="rutas"></div></div>';
      h += '<p class="muted small rep-foot">Bruto = ganancia de la app + propinas + bonos. Neto = bruto − todos los gastos. Cada turno se reparte entre sus horas según los minutos.</p></article>';
    }

    // Reportes anteriores
    const pasados = [];
    for (let i = 1; i <= 6; i++) {
      const base = est.tipo === 'mensual' ? U.addMonths(U.hoy(), -i) : U.addDays(U.weekStart(U.hoy()), -7 * i);
      const rr = REP.rangoDe(est.tipo === 'mensual' ? 'mensual' : 'semanal', base);
      const x = C.analizar(s.turnos, s.gastos, rr).resumen;
      if (x.turnos || x.nGastos) pasados.push({ base, rr, x });
    }
    if (pasados.length && est.tipo !== 'rango') {
      h += '<section class="card"><div class="card-head"><h2>' + (est.tipo === 'mensual' ? 'Meses anteriores' : 'Semanas anteriores') + '</h2></div><ul class="list">' +
        pasados.map(p => '<li class="li tap" data-ancla="' + p.base + '" tabindex="0"><div class="li-t"><b>' + esc(est.tipo === 'mensual' ? U.mesNombre(p.rr.from) : U.rango(p.rr.from, p.rr.to)) + '</b><small>' + esc(U.dur(p.x.minutos) + ' · ' + p.x.viajes + ' viajes') + '</small></div><div class="li-v"><b>' + esc(U.money0(p.x.neto)) + '</b><small>neto</small></div></li>').join('') + '</ul></section>';
    }
    el.innerHTML = h;

    if (!M.vacio) {
      const m = (id, tipo, o) => { const x = el.querySelector('[data-chart="' + id + '"]'); if (x) CH.montar(x, tipo, o); };
      m('seg', 'segmentos', { titulo: 'Reparto del bruto', partes: [{ nombre: 'Te queda (neto)', valor: Math.max(0, R.neto), k: 'c1' }, { nombre: 'Otros gastos', valor: R.otros, k: 'c2' }, { nombre: 'Gasolina', valor: R.gasolina, k: 'c3' }], fmt: U.money0 });
      const ph = M.perfil.porHora;
      const orden = ph.filter(v => v != null).sort((p, q) => q - p);
      const lim = orden.length ? orden[Math.min(2, orden.length - 1)] : Infinity;
      const top3 = ph.map((v, i) => v != null && v >= lim ? i : -1).filter(i => i >= 0);
      m('horas', 'barras', { titulo: 'Ganancia por hora según la hora del día', etiquetas: ph.map((_, i) => U.horaEje(i)), valores: ph, resaltar: top3, xCada: 3, fmt: v => U.money0(v) + '/h', fmtCorto: U.money0,
        tips: ph.map((v, i) => v != null ? [U.money0(v) + '/h', U.franja(i, i + 1) + ' · ' + U.dur(M.perfil.minutos[i]) + ' trabajadas'] : ['Sin registros', U.franja(i, i + 1)]) });
      const gran = est.tipo === 'semanal' ? 'dia' : C.granularidad(r.from, r.to);
      const serie = gran === 'dia' ? M.dias : C.serie(C.analizar(s.turnos, s.gastos, r), r.from, r.to, gran);
      const vals = serie.map(x => (x.turnos || x.nGastos) ? x.neto : null);
      m('dias', 'barras', { titulo: 'Neto', etiquetas: serie.map(x => est.tipo === 'semanal' ? U.DIAS_CORTOS[U.dow(x.key)] : x.corta), valores: vals, fmt: U.money, fmtCorto: U.money0,
        promedio: vals.filter(v => v != null).length ? U.sum(vals.filter(v => v != null)) / vals.filter(v => v != null).length : null,
        tips: serie.map((x, i) => [vals[i] == null ? 'Sin registros' : U.money(vals[i]) + ' netos', x.label]) });
      m('cats', 'ranking', { items: M.categorias.map(g => ({ nombre: g.nombre, valor: g.monto, sub: U.pct(g.share) })), fmt: U.money0 });
      m('rutas', 'ranking', { items: M.rutas.slice().sort((p, q) => (q.porHora || 0) - (p.porHora || 0)).map((x, i) => ({ nombre: x.nombre, valor: x.porHora || 0, sub: U.dur(x.minutos, true) + ' · ' + U.pct(x.share) + ' del bruto', hl: i === 0 && M.rutas.length > 1 })), fmt: v => U.money0(v) + '/h' });
    }

    el.onclick = async e => {
      const seg = e.target.closest('[data-seg] button');
      if (seg) { est.tipo = seg.dataset.v; RN.app.render(); return; }
      const an = e.target.closest('[data-ancla]');
      if (an) { est.ancla = an.dataset.ancla; RN.app.render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      const dia = e.target.closest('[data-dia]');
      if (dia) { const g = RN.views.graficos.est; g.modo = 'dia'; g.ancla = dia.dataset.dia; location.hash = '#/graficos'; return; }
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const a = b.dataset.act;
      const mover = dir => { const base = est.ancla || U.hoy(); est.ancla = est.tipo === 'semanal' ? U.addDays(base, 7 * dir) : U.addMonths(base, dir); };
      if (a === 'prev') { mover(-1); RN.app.render(); }
      else if (a === 'next') { mover(1); RN.app.render(); }
      else if (a === 'hoy') { est.ancla = U.hoy(); RN.app.render(); }
      else if (a === 'rango') ui.hojaRango(est, rr => { Object.assign(est, rr); RN.app.render(); });
      else if (a === 'pdf' || a === 'compartir') {
        b.disabled = true;
        try {
          const bytes = RN.pdf.reporte(M, RN.app.coloresPDF());
          const nombre = 'ruta-neta-' + U.slug(M.titulo) + '-' + r.from + '.pdf';
          const res = await ui.entregarArchivo(bytes, nombre, 'application/pdf', a === 'compartir');
          if (res !== 'cancelado') { S.log('exportar', 'reportes', M.titulo + ' ' + M.rango + ' (PDF)'); ui.toast(res === 'compartido' ? 'Reporte compartido' : 'PDF descargado'); }
        } catch (err) { console.error(err); ui.toast('No se pudo generar el PDF', { tipo: 'error' }); }
        b.disabled = false;
      } else if (a === 'csv') {
        U.descargar(REP.csv(M), 'ruta-neta-' + U.slug(M.titulo) + '-' + r.from + '.csv', 'text/csv;charset=utf-8');
        S.log('exportar', 'reportes', M.titulo + ' ' + M.rango + ' (CSV)');
        ui.toast('CSV descargado');
      }
    };
  }

  RN.views = RN.views || {};
  RN.views.reportes = { render, est };
})(typeof window !== 'undefined' ? window : globalThis);
