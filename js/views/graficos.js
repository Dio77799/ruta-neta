/* Ruta Neta — Gráficos: día, semana, mes o rango; horas con más movimiento, mapa de calor,
   mejores franjas, días de la semana, tráfico estimado, rutas, plataformas, gastos y tendencia. */
(function (root) {
  'use strict';
  const RN = root.RN;
  const U = RN.util, S = RN.store, C = RN.calc, ui = RN.ui, CH = RN.charts;
  const esc = U.esc;

  const est = { modo: 'semana', ancla: null, preset: '30d', from: null, to: null, metrica: 'neto', horaMetrica: 'horas', calorMetrica: 'horas', filtros: { plataformas: [], tiposRuta: [], trafico: [], min: '', max: '', texto: '' }, tablas: {} };

  const METRICAS = [
    { v: 'neto', l: 'Neto', fmt: U.money, campo: r => r.neto },
    { v: 'bruto', l: 'Bruto', fmt: U.money, campo: r => r.bruto },
    { v: 'gastos', l: 'Gastos', fmt: U.money, campo: r => r.gastos },
    { v: 'porHoraNeto', l: 'Neto por hora', fmt: U.money, campo: r => r.porHoraNeto },
    { v: 'horas', l: 'Horas', fmt: v => U.dur(v * 60), campo: r => r.horas },
    { v: 'viajes', l: 'Viajes', fmt: v => U.num(v), campo: r => r.viajes },
    { v: 'km', l: 'Km', fmt: v => U.num(v) + ' km', campo: r => r.km }
  ];

  function rango() {
    const a = est.ancla || U.hoy();
    if (est.modo === 'dia') return { from: a, to: a };
    if (est.modo === 'semana') return { from: U.weekStart(a), to: U.weekEnd(a) };
    if (est.modo === 'mes') return { from: U.monthStart(a), to: U.monthEnd(a) };
    if (!est.from) { const r = U.presetRango(est.preset, U.hoy(), S.extremosFechas()); est.from = r.from; est.to = r.to; }
    return { from: est.from, to: est.to };
  }
  function etiquetaPeriodo(r) {
    if (est.modo === 'dia') return U.cap(U.fecha(r.from, 'larga-anio'));
    if (est.modo === 'semana') return 'Semana ' + U.rango(r.from, r.to);
    if (est.modo === 'mes') return U.mesNombre(r.from);
    return ui.etiquetaRango(est) + (est.preset !== 'custom' ? ' · ' + U.rango(r.from, r.to) : '');
  }
  function mover(dir) {
    const a = est.ancla || U.hoy();
    est.ancla = est.modo === 'dia' ? U.addDays(a, dir) : est.modo === 'semana' ? U.addDays(a, 7 * dir) : U.addMonths(a, dir);
  }

  function tarjeta(id, titulo, sub, cuerpo, o) {
    o = o || {};
    return '<section class="card chart-card" id="g-' + id + '"><div class="card-head"><div><h2>' + esc(titulo) + '</h2>' + (sub ? '<p class="card-sub">' + sub + '</p>' : '') + '</div>' +
      (o.tabla !== false ? '<button type="button" class="link-btn" data-tabla="' + id + '" aria-expanded="' + !!est.tablas[id] + '">' + ui.icon(est.tablas[id] ? 'chart' : 'table', 'xs') + (est.tablas[id] ? 'Ver gráfico' : 'Ver tabla') + '</button>' : '') + '</div>' +
      (o.ctl || '') + cuerpo + '</section>';
  }
  const zona = (id, alto) => est.tablas[id] ? '<div data-tw="' + id + '"></div>' : '<div class="chart-box" data-chart="' + id + '"' + (alto ? ' style="min-height:' + alto + 'px"' : '') + '></div>';

  function render(el) {
    const s = S.get(), A = s.ajustes, hoyS = U.hoy();
    const r = rango();
    const f = Object.assign({ from: r.from, to: r.to }, est.filtros);
    const a = C.analizar(s.turnos, s.gastos, f);
    const R = a.resumen;
    const pr = C.periodoAnterior(r.from, r.to, est.modo === 'mes' ? 'mes' : 'rango', hoyS);
    const P = C.analizar(s.turnos, s.gastos, Object.assign({}, f, pr)).resumen;
    const hayPrev = P.turnos > 0 || P.nGastos > 0;
    const dl = C.variaciones(R, P, ['bruto', 'neto', 'gastos', 'horas', 'viajes', 'km', 'porHoraNeto', 'gasolina']);
    const perfil = C.perfilHorario(a.turnos);
    const ancho = A.franjaHoras || 2;
    const todas = C.franjas(perfil, ancho);
    const mejores = C.noSolapadas(todas, 3), peor = C.peorFranja(todas);
    const semanal = C.perfilSemanal(a.turnos);
    const rutas = C.porCampo(a.turnos, 'tipoRuta'), plats = C.porCampo(a.turnos, 'plataforma'), traf = C.porCampo(a.turnos.filter(t => t.trafico), 'trafico');
    const cats = C.gastosPorCategoria(a.gastos, a.peso, A.categorias);
    const nF = ui.contarFiltros(est.filtros);
    const vsTxt = est.modo === 'dia' ? 'vs el día anterior' : est.modo === 'semana' ? 'vs la semana anterior' : est.modo === 'mes' ? 'vs el mes anterior' : 'vs el período anterior';
    const diario = C.serie(a, r.from, r.to, 'dia').filter(x => x.turnos).map(x => x.neto);
    const ins = C.insights({ R, P: hayPrev ? P : null, deltas: hayPrev ? dl : null, mejores, peor, ancho, semanal, rutas, perfil, prevNombre: vsTxt.replace('vs ', ''), meta: 0, diario });

    let h = '<div class="page-head"><h1>Gráficos</h1></div>' +
      ui.seg('modo', [{ v: 'dia', l: 'Día' }, { v: 'semana', l: 'Semana' }, { v: 'mes', l: 'Mes' }, { v: 'rango', l: 'Rango' }], est.modo, { clase: 'wide' }) +
      '<div class="toolbar">' + (est.modo !== 'rango'
        ? '<button type="button" class="icon-btn" data-act="prev" aria-label="Anterior">' + ui.icon('chevron-left') + '</button><span class="period-label">' + esc(etiquetaPeriodo(r)) + '</span><button type="button" class="icon-btn" data-act="next" aria-label="Siguiente">' + ui.icon('chevron-right') + '</button><button type="button" class="tool" data-act="hoy">Hoy</button>'
        : '<button type="button" class="tool" data-act="rango">' + ui.icon('calendar') + '<span>' + esc(etiquetaPeriodo(r)) + '</span>' + ui.icon('chevron-down', 'xs') + '</button>') +
      '<button type="button" class="tool' + (nF ? ' on' : '') + '" data-act="filtros">' + ui.icon('filter') + '<span>Filtros' + (nF ? ' · ' + nF : '') + '</span></button></div>';
    if (a.filtrado) h += '<p class="hint">' + ui.icon('info', 'xs') + ' Filtro activo: los gastos se reparten según los km de los turnos filtrados.</p>';

    if (!a.turnos.length && !a.gastos.length) {
      h += '<div class="card">' + ui.vacio('chart', 'Sin datos en este período', 'Cambia de ' + (est.modo === 'dia' ? 'día' : est.modo === 'semana' ? 'semana' : est.modo === 'mes' ? 'mes' : 'rango') + ' o registra turnos para ver tus gráficos.', '<button class="btn primary" data-act="turno">' + ui.icon('plus') + '<span>Registrar turno</span></button>') + '</div>';
      el.innerHTML = h;
      el.onclick = e => clic(e);
      return;
    }

    // Cifras
    h += '<div class="stats-grid">' +
      ui.stat('Neto', U.money(R.neto), { delta: hayPrev ? dl.neto : null, bueno: true, clase: 'hl' }) +
      ui.stat('Bruto', U.money(R.bruto), { delta: hayPrev ? dl.bruto : null, bueno: true }) +
      ui.stat('Gastos', U.money(R.gastos), { delta: hayPrev ? dl.gastos : null, bueno: false }) +
      ui.stat('Neto por hora', U.money(R.porHoraNeto), { delta: hayPrev ? dl.porHoraNeto : null, bueno: true }) +
      ui.stat('Horas', U.dur(R.minutos), { delta: hayPrev ? dl.horas : null }) +
      ui.stat('Viajes', U.num(R.viajes), { delta: hayPrev ? dl.viajes : null, sub: R.porViaje != null ? U.money0(R.porViaje) + ' por viaje' : '' }) + '</div>' +
      (hayPrev ? '<p class="muted small">Las variaciones comparan ' + vsTxt.replace('vs ', 'con ') + (pr.parcial ? ' (mismos días transcurridos)' : '') + ': ' + esc(U.rango(pr.from, pr.to)) + '.</p>' : '');

    if (ins.length) h += '<section class="card insight"><div class="card-head"><h2>' + ui.icon('sparkles') + ' Lo que dicen tus datos</h2></div><ul class="ins-list">' +
      ins.map(i => '<li class="' + i.tono + '">' + ui.icon(i.icono) + '<span>' + esc(i.texto) + '</span></li>').join('') + '</ul></section>';

    // Principal: por día / semana / mes (o por hora en modo día)
    const gran = est.modo === 'dia' ? 'hora' : C.granularidad(r.from, r.to);
    const met = METRICAS.find(m => m.v === est.metrica) || METRICAS[0];
    h += tarjeta('principal', (est.modo === 'dia' ? met.l + ' por hora del día' : met.l + ' por ' + (gran === 'dia' ? 'día' : gran)),
      est.modo === 'dia' ? 'Cada turno se reparte entre las horas que duró.' : 'La barra más alta lleva su valor; la línea marca el promedio.',
      zona('principal', 220), { ctl: '<div class="chips scroll" data-metrica>' + METRICAS.map(m => '<button type="button" class="chip' + (m.v === est.metrica ? ' on' : '') + '" data-m="' + m.v + '">' + esc(m.l) + '</button>').join('') + '</div>' });

    // Horas con más movimiento
    const HM = [{ v: 'horas', l: 'Horas trabajadas' }, { v: 'porHora', l: 'Ganancia por hora' }, { v: 'bruto', l: 'Bruto' }, { v: 'viajes', l: 'Viajes' }];
    h += tarjeta('horas', 'Horas con más movimiento', 'Tu actividad y lo que ganas según la hora del día. Resaltadas, las 3 horas más altas (y las que empatan).', zona('horas', 220),
      { ctl: ui.seg('horaMetrica', HM, est.horaMetrica, { clase: 'compact scroll' }) });

    if (est.modo !== 'dia') {
      h += tarjeta('calor', 'Mapa de calor: día y hora', 'Más oscuro = más ' + (est.calorMetrica === 'horas' ? 'horas trabajadas' : 'ganancia por hora') + '. Sirve para ver tus patrones de la semana.', zona('calor', 190),
        { ctl: ui.seg('calorMetrica', [{ v: 'horas', l: 'Actividad' }, { v: 'porHora', l: 'Ganancia por hora' }], est.calorMetrica, { clase: 'compact' }) });
    }

    // Franjas
    h += '<section class="card"><div class="card-head"><div><h2>Mejores franjas de ' + ancho + ' horas</h2><p class="card-sub">Ventanas seguidas con suficientes horas registradas para comparar. Cámbialo en Ajustes.</p></div></div>';
    if (mejores.length) {
      h += '<ol class="franjas">' + mejores.map((fz, i) => '<li><span class="rank-n">' + (i + 1) + '</span><div><b>' + esc(U.franja(fz.desde, fz.hasta)) + '</b><small>' + esc(U.dur(fz.minutos)) + ' registradas · ' + esc(U.num(fz.viajes)) + ' viajes' + (fz.velocidad ? ' · ' + U.num(fz.velocidad) + ' km/h' : '') + '</small></div><b class="fr-v">' + esc(U.money0(fz.porHora)) + '<small>/h</small></b></li>').join('') + '</ol>';
      if (peor && mejores[0] && !C.seSolapan(peor, mejores[0])) h += '<p class="hint">' + ui.icon('trend-down', 'xs') + ' La menos rentable: <b>' + esc(U.franja(peor.desde, peor.hasta)) + '</b> con ' + esc(U.money0(peor.porHora)) + '/h.</p>';
    } else h += '<p class="muted small">Faltan datos: registra más turnos (o amplía el período) para comparar franjas.</p>';
    h += '</section>';

    if (est.modo !== 'dia') {
      h += tarjeta('semana', 'Por día de la semana', 'Bruto promedio por cada día trabajado. Resaltado, el mejor.', zona('semana', 200));
    }
    h += tarjeta('trafico', 'Tráfico estimado por hora', 'Velocidad promedio = km ÷ horas. Más baja = más tráfico o más espera. Resaltadas, las 3 horas más lentas (y las que empatan).', zona('trafico', 200));
    h += tarjeta('rutas', 'Tipos de ruta', 'Ganancia por hora de cada tipo. Debajo: horas y parte del bruto.', zona('rutas'));
    if (plats.length > 1) h += tarjeta('plats', 'Plataformas', 'Ganancia por hora en cada plataforma.', zona('plats'));
    if (traf.length > 1) h += tarjeta('traf', 'Según el tráfico que anotaste', 'Ganancia por hora con tráfico bajo, medio o alto.', zona('traf'));
    h += tarjeta('dinero', '¿A dónde se va lo que ganas?', R.bruto > 0 ? 'De cada ' + esc(U.money0(100)) + ' brutos te quedan ' + esc(U.money0(100 * Math.max(0, R.neto) / R.bruto)) + '.' : '', zona('dinero') + (est.tablas.dinero ? '' : '<div class="chart-box cats-box" data-chart="cats"></div>'));
    if (R.gasolina > 0) {
      h += '<section class="card"><div class="card-head"><h2>Gasolina</h2></div><div class="stats-grid">' +
        ui.stat('Gastado', U.money(R.gasolina), { delta: hayPrev ? dl.gasolina : null, bueno: false }) +
        ui.stat(U.cap(U.nombreVol(true)), U.num(R.volumen, 1)) +
        ui.stat('Rendimiento', R.rendimiento ? U.num(R.rendimiento, 1) + ' km/' + U.unidadVol() : '—') +
        ui.stat('Costo por km', R.gasolinaKm ? U.money(R.gasolinaKm) : '—') +
        ui.stat('Parte del bruto', U.pct(R.pctGasolina)) +
        ui.stat('Precio promedio', R.precioVol ? U.money(R.precioVol) + '/' + U.unidadVol() : '—') + '</div>' +
        '<p class="hint">El rendimiento usa los km de tus turnos y los ' + U.nombreVol(true) + ' comprados en el período. Si no anotas los ' + U.nombreVol(true) + ', se calcula solo el costo por km.</p></section>';
    }
    if (U.daysBetween(r.from, r.to) >= 13) h += tarjeta('tendencia', 'Tendencia del neto', 'Neto por día y su promedio de los últimos 7 días.', '<div class="legend lines"><span class="lg"><i class="lk l1"></i>Neto del día</span><span class="lg"><i class="lk l2"></i>Promedio 7 días</span></div>' + zona('tendencia', 210));

    el.innerHTML = h;

    // ---- montar gráficos ----
    const m = (id, tipo, o) => { const x = el.querySelector('[data-chart="' + id + '"]'); if (x) CH.montar(x, tipo, o); };
    const tw = (id, cab, filas) => { const x = el.querySelector('[data-tw="' + id + '"]'); if (x) x.innerHTML = ui.tablaGemela(cab, filas); };
    const H24 = Array.from({ length: 24 }, (_, i) => i);
    // Las n más altas (o más bajas); si hay empate con la última, también se resaltan.
    const top = (vals, n, menor) => {
      const v = vals.filter(x => x != null && x > 0).sort((p, q) => menor ? p - q : q - p);
      if (!v.length) return [];
      const lim = v[Math.min(n, v.length) - 1];
      return vals.map((x, i) => x != null && x > 0 && (menor ? x <= lim : x >= lim) ? i : -1).filter(i => i >= 0);
    };

    // principal
    if (est.modo === 'dia') {
      const vals = H24.map(hh => est.metrica === 'viajes' ? perfil.viajes[hh] : est.metrica === 'horas' ? perfil.horas[hh] : est.metrica === 'km' ? perfil.km[hh] : est.metrica === 'porHoraNeto' ? null : perfil.bruto[hh]);
      const nota = ['neto', 'gastos', 'porHoraNeto'].includes(est.metrica) ? ' (bruto: los gastos no tienen hora)' : '';
      if (est.tablas.principal) tw('principal', ['Hora', met.l + nota], H24.filter(hh => perfil.minutos[hh]).map(hh => [U.franja(hh, hh + 1), met.fmt(vals[hh])]));
      else m('principal', 'barras', { titulo: met.l + ' por hora', etiquetas: H24.map(U.horaEje), valores: vals.map(v => v || null), fmt: est.metrica === 'horas' ? (v => U.dur(v * 60)) : met.fmt, fmtCorto: est.metrica === 'horas' ? (v => U.dur(v * 60, true)) : (['viajes', 'km'].includes(est.metrica) ? (v => U.num(v, 1)) : U.money0), xCada: 3, tips: H24.map(hh => [vals[hh] ? (est.metrica === 'horas' ? U.dur(vals[hh] * 60) : met.fmt(vals[hh])) + nota : 'Sin registros', U.franja(hh, hh + 1)]) });
    } else {
      const serie = C.serie(a, r.from, r.to, gran);
      const vals = serie.map(x => (x.turnos || x.nGastos) ? met.campo(x) : null);
      const conDato = vals.filter(v => v != null);
      const prom = conDato.length ? U.sum(conDato) / conDato.length : null;
      const etiq = serie.map(x => gran === 'dia' && est.modo === 'semana' ? U.DIAS_CORTOS[U.dow(x.key)] : x.corta);
      if (est.tablas.principal) tw('principal', [gran === 'dia' ? 'Día' : gran === 'semana' ? 'Semana' : 'Mes', met.l], serie.filter((x, i) => vals[i] != null).map((x, i) => [x.label, met.fmt(met.campo(x))]));
      else m('principal', 'barras', {
        titulo: met.l, etiquetas: etiq, valores: vals, promedio: prom, fmt: met.fmt, fmtCorto: ['horas'].includes(est.metrica) ? (v => U.dur(v * 60, true)) : ['viajes', 'km'].includes(est.metrica) ? (v => U.num(v)) : U.money0,
        fmtEje: est.metrica === 'horas' ? (v => v + ' h') : null,
        tips: serie.map((x, i) => [vals[i] == null ? 'Sin registros' : met.fmt(vals[i]), x.label + (x.minutos ? ' · ' + U.dur(x.minutos) : '')])
      });
    }
    // horas
    const hv = H24.map(hh => est.horaMetrica === 'horas' ? (perfil.horas[hh] || null) : est.horaMetrica === 'porHora' ? perfil.porHora[hh] : est.horaMetrica === 'bruto' ? (perfil.bruto[hh] || null) : (perfil.viajes[hh] || null));
    const hfmt = est.horaMetrica === 'horas' ? (v => U.dur(v * 60)) : est.horaMetrica === 'viajes' ? (v => U.num(v, 1) + ' viajes') : est.horaMetrica === 'porHora' ? (v => U.money0(v) + '/h') : U.money0;
    if (est.tablas.horas) tw('horas', ['Hora', 'Horas trabajadas', 'Bruto', 'Por hora', 'Viajes'], H24.filter(hh => perfil.minutos[hh]).map(hh => [U.franja(hh, hh + 1), U.dur(perfil.minutos[hh]), U.money0(perfil.bruto[hh]), U.money0(perfil.porHora[hh]), U.num(perfil.viajes[hh], 1)]));
    else m('horas', 'barras', {
      titulo: 'Horas con más movimiento', etiquetas: H24.map(U.horaEje), valores: hv, resaltar: top(hv, 3), xCada: 3, fmt: hfmt,
      fmtCorto: est.horaMetrica === 'horas' ? (v => U.dur(v * 60, true)) : est.horaMetrica === 'viajes' ? (v => U.num(v, 1)) : U.money0,
      fmtEje: est.horaMetrica === 'horas' ? (v => v + ' h') : null,
      tips: H24.map(hh => perfil.minutos[hh] ? [hfmt(hv[hh]), U.franja(hh, hh + 1) + ' · ' + U.dur(perfil.minutos[hh]) + ' trabajadas · ' + U.money0(perfil.porHora[hh]) + '/h' + (perfil.dias[hh] ? ' · ' + perfil.dias[hh] + ' día' + (perfil.dias[hh] === 1 ? '' : 's') : '')] : ['Sin registros', U.franja(hh, hh + 1)])
    });
    // calor
    if (est.modo !== 'dia') {
      const mat = est.calorMetrica === 'horas' ? perfil.matHoras : perfil.matPorHora;
      const cf = est.calorMetrica === 'horas' ? (v => U.dur(v * 60)) : (v => U.money0(v) + '/h');
      if (est.tablas.calor) tw('calor', ['Día'].concat([0, 3, 6, 9, 12, 15, 18, 21].map(hh => U.franja(hh, hh + 3))), U.DIAS_CORTOS.map((d, wd) => [d].concat([0, 3, 6, 9, 12, 15, 18, 21].map(hh => { let mm = 0, b = 0; for (let k = hh; k < hh + 3; k++) { mm += perfil.mat.minutos[wd][k]; b += perfil.mat.bruto[wd][k]; } return mm ? (est.calorMetrica === 'horas' ? U.dur(mm) : U.money0(b / (mm / 60)) + '/h') : '—'; }))));
      else m('calor', 'calor', {
        titulo: 'Mapa de calor', filas: U.DIAS_CORTOS, valores: mat, fmt: cf, minTxt: est.calorMetrica === 'horas' ? 'menos' : 'menos',
        tips: (rr, cc, v) => v == null ? ['Sin registros', U.DIAS[rr] + ' · ' + U.franja(cc, cc + 1)] : [cf(v), U.DIAS[rr] + ' · ' + U.franja(cc, cc + 1) + (est.calorMetrica === 'horas' ? ' · ' + U.money0(perfil.matPorHora[rr][cc]) + '/h' : ' · ' + U.dur(perfil.mat.minutos[rr][cc]) + ' trabajadas')]
      });
    }
    // semana
    if (est.modo !== 'dia') {
      const sv = semanal.map(d => d.porDia);
      if (est.tablas.semana) tw('semana', ['Día', 'Días trabajados', 'Bruto por día', 'Por hora', 'Horas por día'], semanal.map(d => [d.nombre, U.num(d.dias), d.porDia != null ? U.money0(d.porDia) : '—', d.porHora != null ? U.money0(d.porHora) : '—', d.horasDia != null ? U.num(d.horasDia, 1) : '—']));
      else m('semana', 'barras', { titulo: 'Bruto por día de la semana', etiquetas: U.DIAS_CORTOS, valores: sv, resaltar: top(sv, 1), fmt: U.money, fmtCorto: U.money0, tips: semanal.map(d => d.dias ? [U.money0(d.porDia) + ' por día', d.nombre + ' · ' + d.dias + ' día' + (d.dias === 1 ? '' : 's') + ' · ' + U.money0(d.porHora) + '/h'] : ['Sin registros', d.nombre]) });
    }
    // tráfico
    const vel = perfil.velocidad.map((v, hh) => v != null && perfil.minutos[hh] >= 20 ? v : null);
    if (est.tablas.trafico) tw('trafico', ['Hora', 'Km/h', 'Horas'], H24.filter(hh => vel[hh] != null).map(hh => [U.franja(hh, hh + 1), U.num(vel[hh], 1), U.dur(perfil.minutos[hh])]));
    else if (vel.some(v => v != null)) m('trafico', 'barras', { titulo: 'Velocidad promedio por hora', etiquetas: H24.map(U.horaEje), valores: vel, resaltar: top(vel, 3, true), xCada: 3, fmt: v => U.num(v, 1) + ' km/h', fmtCorto: v => U.num(v) + ' km/h', fmtEje: v => v + '', etiquetaMax: false, tips: H24.map(hh => vel[hh] != null ? [U.num(vel[hh], 1) + ' km/h', U.franja(hh, hh + 1) + ' · ' + U.num(perfil.km[hh]) + ' km en ' + U.dur(perfil.minutos[hh])] : ['Sin datos de km', U.franja(hh, hh + 1)]) });
    else { const x = el.querySelector('[data-chart="trafico"]'); if (x) x.innerHTML = '<p class="muted small">Anota los km de tus turnos para estimar el tráfico por hora.</p>'; }
    // rutas, plataformas, tráfico anotado
    const rank = (id, lista) => {
      const orden = lista.slice().sort((p, q) => (q.porHora || 0) - (p.porHora || 0));
      if (est.tablas[id]) tw(id, ['Nombre', 'Por hora', 'Horas', 'Bruto', 'Por km', 'Parte'], orden.map(x => [x.nombre, x.porHora != null ? U.money0(x.porHora) : '—', U.dur(x.minutos), U.money0(x.bruto), x.porKm != null ? U.money(x.porKm) : '—', U.pct(x.share)]));
      else m(id, 'ranking', { items: orden.map((x, i) => ({ nombre: U.cap(x.nombre), valor: x.porHora || 0, sub: U.dur(x.minutos, true) + ' · ' + U.pct(x.share) + ' del bruto', hl: i === 0 && orden.length > 1 })), fmt: v => U.money0(v) + '/h' });
    };
    rank('rutas', rutas); rank('plats', plats); rank('traf', traf);
    // dinero
    if (est.tablas.dinero) tw('dinero', ['Concepto', 'Monto', 'Parte del bruto'], [['Te queda (neto)', U.money(R.neto), U.pct(R.margen)], ['Gasolina', U.money(R.gasolina), U.pct(R.pctGasolina)], ['Otros gastos', U.money(R.otros), U.pct(R.bruto ? R.otros / R.bruto : null)]].concat(cats.map(g => ['   ' + g.nombre, U.money(g.monto), U.pct(R.bruto ? g.monto / R.bruto : null)])));
    else {
      m('dinero', 'segmentos', { titulo: 'Reparto del bruto', partes: [{ nombre: 'Te queda (neto)', valor: Math.max(0, R.neto), k: 'c1' }, { nombre: 'Otros gastos', valor: R.otros, k: 'c2' }, { nombre: 'Gasolina', valor: R.gasolina, k: 'c3' }], fmt: U.money0 });
      m('cats', 'ranking', { items: cats.map(g => ({ nombre: g.nombre, valor: g.monto, sub: U.pct(g.share) + ' de los gastos' })), fmt: U.money0 });
    }
    // tendencia
    if (U.daysBetween(r.from, r.to) >= 13) {
      const sd = C.serie(a, r.from, r.to, 'dia');
      const vals = sd.map(x => x.key > hoyS ? null : (x.turnos || x.nGastos) ? x.neto : 0);
      const mm = C.mediaMovil(vals, 7);
      if (est.tablas.tendencia) tw('tendencia', ['Día', 'Neto', 'Promedio 7 días'], sd.map((x, i) => [x.label, U.money0(vals[i]), mm[i] != null ? U.money0(mm[i]) : '—']));
      else m('tendencia', 'linea', { titulo: 'Tendencia del neto', etiquetas: sd.map(x => U.fecha(x.key, 'corta')), etiquetasLargas: sd.map(x => U.cap(U.fecha(x.key, 'media'))), series: [{ nombre: 'Neto del día', valores: vals, k: 'l1', area: true }, { nombre: 'Promedio 7 días', valores: mm, k: 'l2' }], fmt: v => v == null ? '—' : U.money0(v), fmtCorto: U.money0 });
    }
    el.onclick = e => clic(e);
  }

  function clic(e) {
    const seg = e.target.closest('[data-seg] button');
    if (seg) {
      const g = seg.closest('[data-seg]').dataset.seg;
      est[g] = seg.dataset.v;
      if (g === 'modo' && est.modo !== 'rango') est.ancla = est.ancla || U.hoy();
      RN.app.render();
      return;
    }
    const mt = e.target.closest('[data-metrica] [data-m]');
    if (mt) { est.metrica = mt.dataset.m; RN.app.render(); return; }
    const tb = e.target.closest('[data-tabla]');
    if (tb) { est.tablas[tb.dataset.tabla] = !est.tablas[tb.dataset.tabla]; RN.app.render(); return; }
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const a = b.dataset.act;
    if (a === 'prev') mover(-1);
    else if (a === 'next') mover(1);
    else if (a === 'hoy') est.ancla = U.hoy();
    else if (a === 'turno') { RN.forms.turno(); return; }
    else if (a === 'rango') { ui.hojaRango(est, r => { Object.assign(est, r); RN.app.render(); }); return; }
    else if (a === 'filtros') { ui.hojaFiltros(est.filtros, 'turnos', f => { est.filtros = f; RN.app.render(); }); return; }
    RN.app.render();
  }

  RN.views = RN.views || {};
  RN.views.graficos = { render, est };
})(typeof window !== 'undefined' ? window : globalThis);
