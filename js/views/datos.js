/* Ruta Neta — Datos: turnos y gastos en tabla, tarjetas o lista; agrupar por día, semana o mes;
   rango de fechas, filtros, columnas a elección (agregar, quitar, ordenar) y exportar CSV/PDF. */
(function (root) {
  'use strict';
  const RN = root.RN;
  const U = RN.util, S = RN.store, C = RN.calc, ui = RN.ui;
  const esc = U.esc, ratio = C.ratio;

  const est = {
    tab: 'turnos', preset: 'mes', from: null, to: null, agrupar: 'registro', orden: null, limite: 120, pila: [],
    filtros: { plataformas: [], tiposRuta: [], trafico: [], categorias: [], min: '', max: '', texto: '' }
  };

  // ---------- Columnas ----------
  const vol = () => U.cap(U.nombreVol(true));
  const COLS = {
    turnos: [
      { id: 'fecha', l: 'Fecha', t: 'date', v: r => r.fecha },
      { id: 'dia', l: 'Día', t: 'str', v: r => U.DIAS_CORTOS[U.dow(r.fecha)] },
      { id: 'inicio', l: 'Inicio', t: 'hora', v: r => r.inicio },
      { id: 'fin', l: 'Fin', t: 'hora', v: r => r.fin },
      { id: 'horas', l: 'Horas', t: 'hrs', v: r => C.durMin(r) / 60, tot: s => s.horas },
      { id: 'viajes', l: 'Viajes', t: 'int', v: r => +r.viajes || 0, tot: s => s.viajes },
      { id: 'ganancia', l: 'Ganancia app', t: 'money', v: r => +r.ganancia || 0, tot: s => s.ganancia },
      { id: 'propinas', l: 'Propinas', t: 'money', v: r => +r.propinas || 0, tot: s => s.propinas },
      { id: 'bonos', l: 'Bonos', t: 'money', v: r => +r.bonos || 0, tot: s => s.bonos },
      { id: 'bruto', l: 'Bruto', t: 'money', v: r => C.bruto(r), tot: s => s.bruto },
      { id: 'km', l: 'Km', t: 'num1', v: r => r.km, tot: s => s.km },
      { id: 'porHora', l: 'Por hora', t: 'money', v: r => ratio(C.bruto(r), C.durMin(r) / 60), tot: s => s.porHoraBruto },
      { id: 'porViaje', l: 'Por viaje', t: 'money', v: r => ratio(C.bruto(r), +r.viajes), tot: s => s.porViaje },
      { id: 'porKm', l: 'Por km', t: 'money', v: r => ratio(C.bruto(r), +r.km), tot: s => s.porKm },
      { id: 'velocidad', l: 'Km/h', t: 'num1', v: r => +r.km > 0 ? ratio(+r.km, C.durMin(r) / 60) : null, tot: s => s.velocidad },
      { id: 'minViaje', l: 'Min/viaje', t: 'int', v: r => ratio(C.durMin(r), +r.viajes), tot: s => s.minViaje },
      { id: 'plataforma', l: 'Plataforma', t: 'str', v: r => r.plataforma },
      { id: 'tipoRuta', l: 'Tipo de ruta', t: 'str', v: r => r.tipoRuta },
      { id: 'zona', l: 'Zona', t: 'str', v: r => r.zona },
      { id: 'trafico', l: 'Tráfico', t: 'str', v: r => U.cap(r.trafico) },
      { id: 'nota', l: 'Nota', t: 'txt', v: r => r.nota }
    ],
    grupo: [
      { id: 'periodo', l: 'Período', t: 'str', v: r => r.label },
      { id: 'dias', l: 'Días trab.', t: 'int', v: r => r.dias, tot: s => s.dias },
      { id: 'turnos', l: 'Turnos', t: 'int', v: r => r.turnos, tot: s => s.turnos },
      { id: 'horas', l: 'Horas', t: 'hrs', v: r => r.horas, tot: s => s.horas },
      { id: 'viajes', l: 'Viajes', t: 'int', v: r => r.viajes, tot: s => s.viajes },
      { id: 'km', l: 'Km', t: 'num1', v: r => r.km, tot: s => s.km },
      { id: 'ganancia', l: 'Ganancia app', t: 'money', v: r => r.ganancia, tot: s => s.ganancia },
      { id: 'propinas', l: 'Propinas', t: 'money', v: r => r.propinas, tot: s => s.propinas },
      { id: 'bonos', l: 'Bonos', t: 'money', v: r => r.bonos, tot: s => s.bonos },
      { id: 'bruto', l: 'Bruto', t: 'money', v: r => r.bruto, tot: s => s.bruto },
      { id: 'gasolina', l: 'Gasolina', t: 'money', v: r => r.gasolina, tot: s => s.gasolina },
      { id: 'netoGas', l: 'Neto tras gasolina', t: 'money', v: r => r.netoGas, tot: s => s.netoGas },
      { id: 'otros', l: 'Otros gastos', t: 'money', v: r => r.otros, tot: s => s.otros },
      { id: 'gastos', l: 'Gastos totales', t: 'money', v: r => r.gastos, tot: s => s.gastos },
      { id: 'neto', l: 'Neto', t: 'money', v: r => r.neto, tot: s => s.neto },
      { id: 'porHoraBruto', l: 'Bruto por hora', t: 'money', v: r => r.porHoraBruto, tot: s => s.porHoraBruto },
      { id: 'porHoraNeto', l: 'Neto por hora', t: 'money', v: r => r.porHoraNeto, tot: s => s.porHoraNeto },
      { id: 'netoDia', l: 'Neto por día', t: 'money', v: r => r.netoDia, tot: s => s.netoDia },
      { id: 'porViaje', l: 'Por viaje', t: 'money', v: r => r.porViaje, tot: s => s.porViaje },
      { id: 'porKm', l: 'Bruto por km', t: 'money', v: r => r.porKm, tot: s => s.porKm },
      { id: 'costoKm', l: 'Gasto por km', t: 'money', v: r => r.costoKm, tot: s => s.costoKm },
      { id: 'margen', l: 'Margen', t: 'pct', v: r => r.margen, tot: s => s.margen },
      { id: 'volumen', l: 'Galones', t: 'num2', v: r => r.volumen || null, tot: s => s.volumen || null, vol: 1 },
      { id: 'rendimiento', l: 'Km/gal', t: 'num1', v: r => r.rendimiento, tot: s => s.rendimiento, vol: 1 },
      { id: 'velocidad', l: 'Km/h', t: 'num1', v: r => r.velocidad, tot: s => s.velocidad }
    ],
    gastos: [
      { id: 'fecha', l: 'Fecha', t: 'date', v: r => r.fecha },
      { id: 'dia', l: 'Día', t: 'str', v: r => U.DIAS_CORTOS[U.dow(r.fecha)] },
      { id: 'categoria', l: 'Categoría', t: 'str', v: r => S.nombreCategoria(r.categoria) },
      { id: 'monto', l: 'Monto', t: 'money', v: r => +r.monto, tot: s => s.total },
      { id: 'volumen', l: 'Galones', t: 'num2', v: r => r.volumen, tot: s => s.volumen || null, vol: 1 },
      { id: 'precio', l: 'Precio por galón', t: 'money', v: r => r.precio, tot: s => s.precioVol, vol: 1 },
      { id: 'odometro', l: 'Odómetro', t: 'int', v: r => r.odometro },
      { id: 'nota', l: 'Nota', t: 'txt', v: r => r.nota }
    ]
  };
  function colsGastosGrupo() {
    const cats = S.get().ajustes.categorias;
    return [{ id: 'periodo', l: 'Período', t: 'str', v: r => r.label }, { id: 'n', l: 'Gastos', t: 'int', v: r => r.n, tot: s => s.n },
      { id: 'total', l: 'Total', t: 'money', v: r => r.total, tot: s => s.total }]
      .concat(cats.map(c => ({ id: 'cat:' + c.id, l: c.nombre, t: 'money', v: r => r.porCategoria[c.id] || 0, tot: s => s.porCategoria[c.id] || 0 })))
      .concat([{ id: 'volumen', l: 'Galones', t: 'num2', v: r => r.volumen || null, tot: s => s.volumen || null, vol: 1 },
        { id: 'precioVol', l: 'Precio prom. por galón', t: 'money', v: r => r.precioVol, tot: s => s.precioVol, vol: 1 }]);
  }
  function colsDe(modo) {
    const lista = modo === 'gastosGrupo' ? colsGastosGrupo() : COLS[modo];
    return lista.map(c => c.vol ? Object.assign({}, c, { l: c.l.replace('Galones', vol()).replace('galón', U.nombreVol(false)).replace('Km/gal', 'Km/' + U.unidadVol()) }) : c);
  }
  const DEF = {
    turnos: ['fecha', 'inicio', 'fin', 'horas', 'viajes', 'bruto', 'km', 'porHora', 'tipoRuta'],
    grupo: ['periodo', 'dias', 'horas', 'viajes', 'bruto', 'gasolina', 'otros', 'neto', 'porHoraNeto'],
    gastos: ['fecha', 'categoria', 'monto', 'volumen', 'precio', 'nota'],
    gastosGrupo: ['periodo', 'total', 'cat:gasolina', 'cat:mantenimiento', 'cat:insumos', 'cat:otro', 'volumen']
  };
  const PRESETS = {
    turnos: { 'Recomendado': DEF.turnos, 'Ganancias': ['fecha', 'inicio', 'fin', 'ganancia', 'propinas', 'bonos', 'bruto', 'porHora', 'porViaje'], 'Valores': ['fecha', 'inicio', 'fin', 'horas', 'viajes', 'km', 'velocidad', 'minViaje', 'tipoRuta', 'trafico'] },
    grupo: { 'Recomendado': DEF.grupo, 'Ganancias': ['periodo', 'bruto', 'gasolina', 'netoGas', 'gastos', 'neto', 'porHoraNeto', 'netoDia', 'margen'], 'Valores': ['periodo', 'dias', 'turnos', 'horas', 'viajes', 'km', 'velocidad', 'volumen', 'rendimiento'], 'Gastos': ['periodo', 'gasolina', 'otros', 'gastos', 'costoKm', 'volumen', 'rendimiento'] },
    gastos: { 'Recomendado': DEF.gastos, 'Gasolina': ['fecha', 'monto', 'volumen', 'precio', 'odometro'] },
    gastosGrupo: { 'Recomendado': DEF.gastosGrupo }
  };
  const modoActual = () => est.tab === 'turnos' ? (est.agrupar === 'registro' ? 'turnos' : 'grupo') : (est.agrupar === 'registro' ? 'gastos' : 'gastosGrupo');
  function visibles(modo) {
    const todas = colsDe(modo);
    const ids = S.get().ajustes.columnas[modo] || DEF[modo];
    const v = ids.map(id => todas.find(c => c.id === id)).filter(Boolean);
    return v.length ? v : todas.slice(0, 4);
  }
  const esNum = c => ['money', 'int', 'num1', 'num2', 'hrs', 'pct'].includes(c.t);
  const etiqueta = c => c.t === 'money' ? c.l + ' (' + U.config.moneda + ')' : c.l;
  const vacioV = v => v == null || v === '' || (typeof v === 'number' && !isFinite(v));
  function celda(c, v) {
    if (vacioV(v)) return '—';
    switch (c.t) {
      case 'money': return U.num(v, 2);
      case 'int': return U.num(v, 0);
      case 'num1': return U.num(v, 1);
      case 'num2': return U.num(v, 2);
      case 'hrs': return U.dur(v * 60, true);
      case 'pct': return U.pct(v);
      case 'date': return U.fecha(v, 'media');
      case 'hora': return U.hora(v);
      default: return String(v);
    }
  }
  const largo = (c, v) => c.t === 'money' && !vacioV(v) ? U.money(v) : celda(c, v);
  function crudo(c, v) {
    if (vacioV(v)) return '';
    if (c.t === 'money' || c.t === 'num2') return (Math.round(v * 100) / 100).toFixed(2);
    if (c.t === 'num1') return (Math.round(v * 10) / 10).toFixed(1);
    if (c.t === 'hrs') return (Math.round(v * 100) / 100).toFixed(2);
    if (c.t === 'pct') return (v * 100).toFixed(1);
    return v;
  }

  // ---------- Datos de la vista ----------
  function obtener() {
    const s = S.get();
    const f = Object.assign({ from: est.from, to: est.to }, est.filtros);
    const modo = modoActual();
    let filas, tot, a = null;
    if (est.tab === 'turnos') {
      a = C.analizar(s.turnos, s.gastos, f);
      tot = a.resumen;
      filas = modo === 'turnos' ? a.turnos.slice() : C.agrupar(a, est.agrupar);
    } else {
      const g = C.filtrarGastos(s.gastos, { from: f.from, to: f.to, categorias: f.categorias, texto: f.texto });
      tot = C.resumenGastos(g);
      filas = modo === 'gastos' ? g.slice() : C.agruparGastos(g, est.agrupar);
    }
    const o = est.orden && est.orden.modo === modo ? est.orden : null;
    if (o) {
      const c = colsDe(modo).find(x => x.id === o.id);
      if (c) filas.sort((p, q) => {
        const a1 = c.v(p), b1 = c.v(q);
        if (vacioV(a1) && vacioV(b1)) return 0;
        if (vacioV(a1)) return 1;
        if (vacioV(b1)) return -1;
        const r = typeof a1 === 'number' && typeof b1 === 'number' ? a1 - b1 : String(a1).localeCompare(String(b1), 'es');
        return o.dir === 'asc' ? r : -r;
      });
    } else if (modo === 'turnos') filas.sort((p, q) => (q.fecha + q.inicio).localeCompare(p.fecha + p.inicio));
    else if (modo === 'gastos') filas.sort((p, q) => (q.fecha + (q.creado || '')).localeCompare(p.fecha + (p.creado || '')));
    return { modo, filas, tot, a };
  }
  const idFila = (r, modo) => modo === 'turnos' || modo === 'gastos' ? r.id : r.key;

  // ---------- Vistas ----------
  function vTabla(cols, filas, tot, modo) {
    const o = est.orden && est.orden.modo === modo ? est.orden : null;
    const head = cols.map(c => '<th scope="col" class="' + (esNum(c) ? 'n' : '') + (o && o.id === c.id ? ' sorted' : '') + '" data-sort="' + esc(c.id) + '" aria-sort="' + (o && o.id === c.id ? (o.dir === 'asc' ? 'ascending' : 'descending') : 'none') + '"><button type="button">' + esc(etiqueta(c)) +
      (o && o.id === c.id ? ui.icon(o.dir === 'asc' ? 'arrow-up' : 'arrow-down', 'xs') : '') + '</button></th>').join('');
    const body = filas.slice(0, est.limite).map(r => '<tr data-row="' + esc(idFila(r, modo)) + '" tabindex="0">' +
      cols.map(c => '<td class="' + (esNum(c) ? 'n' : '') + (c.t === 'txt' ? ' wrap' : '') + '">' + esc(celda(c, c.v(r))) + '</td>').join('') + '</tr>').join('');
    let puesto = false;
    const pie = cols.map((c, i) => {
      if (c.tot) return '<td class="n">' + esc(celda(c, c.tot(tot))) + '</td>';
      if (!puesto) { puesto = true; return '<td>Total</td>'; }
      return '<td></td>';
    }).join('');
    return '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody>' + (filas.length ? '<tfoot><tr>' + pie + '</tr></tfoot>' : '') + '</table></div>';
  }
  function tituloFila(r, modo) {
    if (modo === 'turnos') return U.cap(U.fecha(r.fecha, 'media')) + ' · ' + U.hora(r.inicio) + '–' + U.hora(r.fin);
    if (modo === 'gastos') return S.nombreCategoria(r.categoria) + ' · ' + U.fecha(r.fecha, 'media');
    return r.label;
  }
  function principal(r, modo) {
    if (modo === 'turnos') return [U.money(C.bruto(r)), 'bruto'];
    if (modo === 'gastos') return [U.money(r.monto), ''];
    if (modo === 'grupo') return [U.money(r.neto), 'neto'];
    return [U.money(r.total), 'total'];
  }
  function vTarjetas(cols, filas, modo) {
    const resto = cols.filter(c => !['fecha', 'periodo'].includes(c.id));
    return '<div class="dcards">' + filas.slice(0, est.limite).map(r => {
      const p = principal(r, modo);
      return '<article class="dcard" data-row="' + esc(idFila(r, modo)) + '" tabindex="0"><header><b>' + esc(tituloFila(r, modo)) + '</b><span class="dcard-v">' + esc(p[0]) + (p[1] ? '<small>' + p[1] + '</small>' : '') + '</span></header>' +
        '<div class="dcard-kv">' + resto.map(c => '<div><small>' + esc(c.l) + '</small><b>' + esc(largo(c, c.v(r))) + '</b></div>').join('') + '</div></article>';
    }).join('') + '</div>';
  }
  function vLista(filas, modo) {
    return '<ul class="list dlist">' + filas.slice(0, est.limite).map(r => {
      let sub, v2;
      if (modo === 'turnos') { sub = [r.tipoRuta, r.plataforma, r.viajes ? r.viajes + ' viajes' : '', r.km ? U.num(r.km) + ' km' : ''].filter(Boolean).join(' · '); v2 = C.durMin(r) ? U.money0(C.bruto(r) / (C.durMin(r) / 60)) + '/h' : ''; }
      else if (modo === 'grupo') { sub = r.dias + ' día' + (r.dias === 1 ? '' : 's') + ' · ' + U.dur(r.minutos) + ' · ' + r.viajes + ' viajes'; v2 = r.porHoraNeto != null ? U.money0(r.porHoraNeto) + '/h neto' : ''; }
      else if (modo === 'gastos') { sub = r.nota || (r.volumen ? U.num(r.volumen, 2) + ' ' + U.unidadVol() : ''); v2 = r.precio ? U.money(r.precio) + '/' + U.unidadVol() : ''; }
      else { sub = r.n + ' gasto' + (r.n === 1 ? '' : 's'); v2 = r.gasolina ? 'gasolina ' + U.money0(r.gasolina) : ''; }
      const p = principal(r, modo);
      return '<li class="li tap" data-row="' + esc(idFila(r, modo)) + '" tabindex="0"><div class="li-t"><b>' + esc(tituloFila(r, modo)) + '</b><small>' + esc(sub) + '</small></div><div class="li-v"><b>' + esc(p[0]) + '</b><small>' + esc(v2) + '</small></div></li>';
    }).join('') + '</ul>';
  }
  function franjaResumen(modo, tot) {
    const ch = (l, v, cls) => '<div class="sum-chip' + (cls ? ' ' + cls : '') + '"><small>' + esc(l) + '</small><b>' + esc(v) + '</b></div>';
    if (modo === 'turnos' || modo === 'grupo') {
      return ch('Bruto', U.money(tot.bruto)) + ch('Gasolina', U.money(tot.gasolina)) + ch('Otros gastos', U.money(tot.otros)) + ch('Neto', U.money(tot.neto), 'hl') +
        ch('Horas', U.dur(tot.minutos)) + ch('Neto por hora', U.money(tot.porHoraNeto)) + ch('Viajes', U.num(tot.viajes)) + ch('Km', U.num(tot.km));
    }
    return ch('Total', U.money(tot.total), 'hl') + ch('Gasolina', U.money(tot.gasolina)) + ch('Otros', U.money(tot.otros)) + ch(vol(), U.num(tot.volumen, 2)) +
      ch('Precio prom.', tot.precioVol ? U.money(tot.precioVol) + '/' + U.unidadVol() : '—') + ch('Registros', U.num(tot.n));
  }

  function render(el, sub, params) {
    const s = S.get();
    if (params && params.tab && ['turnos', 'gastos'].includes(params.tab)) { est.tab = params.tab; history.replaceState(null, '', '#/datos'); }
    if (!est.from) { const r = U.presetRango(est.preset, U.hoy(), S.extremosFechas()); est.from = r.from; est.to = r.to; }
    const vista = s.ajustes.vistaDatos || 'tabla';
    const { modo, filas, tot, a } = obtener();
    const cols = visibles(modo);
    const nF = ui.contarFiltros(est.tab === 'turnos' ? Object.assign({}, est.filtros, { categorias: [] }) : { categorias: est.filtros.categorias, texto: est.filtros.texto });
    let h = '<div class="page-head"><h1>Datos</h1><button class="btn primary sm" data-act="nuevo">' + ui.icon('plus') + '<span>' + (est.tab === 'turnos' ? 'Turno' : 'Gasto') + '</span></button></div>' +
      ui.seg('tab', [{ v: 'turnos', l: 'Turnos', i: 'route' }, { v: 'gastos', l: 'Gastos', i: 'wallet' }], est.tab, { clase: 'wide' }) +
      '<div class="toolbar" role="toolbar" aria-label="Opciones de la tabla">' +
      '<button type="button" class="tool" data-act="rango">' + ui.icon('calendar') + '<span>' + esc(ui.etiquetaRango(est)) + '</span>' + ui.icon('chevron-down', 'xs') + '</button>' +
      ui.seg('agrupar', [{ v: 'registro', l: 'Registros' }, { v: 'dia', l: 'Día' }, { v: 'semana', l: 'Semana' }, { v: 'mes', l: 'Mes' }], est.agrupar, { clase: 'compact' }) +
      '<button type="button" class="tool' + (nF ? ' on' : '') + '" data-act="filtros">' + ui.icon('filter') + '<span>Filtros' + (nF ? ' · ' + nF : '') + '</span></button>' +
      '<button type="button" class="tool" data-act="columnas">' + ui.icon('columns') + '<span>Columnas</span></button>' +
      ui.seg('vista', [{ v: 'tabla', i: 'table', t: 'Ver como tabla' }, { v: 'tarjetas', i: 'cards', t: 'Ver como tarjetas' }, { v: 'lista', i: 'list', t: 'Ver como lista' }], vista, { clase: 'icons' }) +
      '<button type="button" class="tool" data-act="exportar">' + ui.icon('download') + '<span>Exportar</span></button></div>' +
      '<p class="range-line">' + esc(U.rango(est.from, est.to)) + (est.pila.length ? ' · <button type="button" class="link-btn" data-act="volver">' + ui.icon('chevron-left', 'xs') + 'Volver</button>' : '') + '</p>' +
      '<div class="sumstrip">' + franjaResumen(modo, tot) + '</div>';
    if (a && a.filtrado) h += '<p class="hint">' + ui.icon('info', 'xs') + ' Filtro activo: los gastos se reparten según los km de los turnos que cumplen el filtro.</p>';
    if (!filas.length) {
      h += '<div class="card">' + ui.vacio(est.tab === 'turnos' ? 'route' : 'wallet', 'No hay registros aquí', nF ? 'Prueba quitando filtros o ampliando el rango de fechas.' : 'Cambia el rango de fechas o agrega un registro.',
        '<button class="btn primary" data-act="nuevo">' + ui.icon('plus') + '<span>' + (est.tab === 'turnos' ? 'Registrar turno' : 'Registrar gasto') + '</span></button>' + (nF ? '<button class="btn ghost" data-act="limpiar">Quitar filtros</button>' : '')) + '</div>';
    } else {
      h += '<p class="muted small count-line">' + filas.length + ' ' + (modo === 'turnos' ? 'turno' : modo === 'gastos' ? 'gasto' : 'período') + (filas.length === 1 ? '' : 's') +
        (modo === 'grupo' || modo === 'gastosGrupo' ? ' · toca uno para ver su detalle' : ' · toca uno para editarlo') + '</p>';
      h += vista === 'tarjetas' ? vTarjetas(cols, filas, modo) : vista === 'lista' ? vLista(filas, modo) : vTabla(cols, filas, tot, modo);
      if (filas.length > est.limite) h += '<button class="btn ghost wide" data-act="mas">Mostrar más (' + (filas.length - est.limite) + ' restantes)</button>';
    }
    el.innerHTML = h;
    el.onclick = e => clic(e, el, modo, filas);
    el.onkeydown = e => { if (e.key === 'Enter' && e.target.matches('[data-row]')) clic({ target: e.target }, el, modo, filas); };
  }

  function rerender() { RN.app.render(); }
  function clic(e, el, modo, filas) {
    const seg = e.target.closest('[data-seg] button');
    if (seg) {
      const g = seg.closest('[data-seg]').dataset.seg, v = seg.dataset.v;
      if (g === 'vista') S.setAjustes({ vistaDatos: v });
      else { est[g] = v; est.limite = 120; est.pila = []; if (g === 'tab') est.orden = null; rerender(); }
      return;
    }
    const th = e.target.closest('[data-sort]');
    if (th) {
      const id = th.dataset.sort;
      const o = est.orden;
      est.orden = o && o.modo === modo && o.id === id ? (o.dir === 'desc' ? { modo, id, dir: 'asc' } : null) : { modo, id, dir: 'desc' };
      rerender();
      return;
    }
    const b = e.target.closest('[data-act]');
    if (b) {
      const a = b.dataset.act;
      if (a === 'nuevo') est.tab === 'turnos' ? RN.forms.turno() : RN.forms.gasto(null, { categoria: 'gasolina' });
      else if (a === 'rango') ui.hojaRango(est, r => { Object.assign(est, r, { limite: 120, pila: [] }); rerender(); });
      else if (a === 'filtros') ui.hojaFiltros(est.filtros, est.tab, f => { est.filtros = f; est.limite = 120; rerender(); });
      else if (a === 'limpiar') { est.filtros = { plataformas: [], tiposRuta: [], trafico: [], categorias: [], min: '', max: '', texto: '' }; rerender(); }
      else if (a === 'columnas') hojaColumnas(modo);
      else if (a === 'exportar') hojaExportar(modo);
      else if (a === 'mas') { est.limite += 200; rerender(); }
      else if (a === 'volver') { const p = est.pila.pop(); if (p) Object.assign(est, p); rerender(); }
      return;
    }
    const row = e.target.closest('[data-row]');
    if (row) {
      const id = row.dataset.row;
      if (modo === 'turnos') { const t = S.get().turnos.find(x => x.id === id); if (t) RN.forms.turno(t); }
      else if (modo === 'gastos') { const g = S.get().gastos.find(x => x.id === id); if (g) RN.forms.gasto(g); }
      else {
        const r = filas.find(x => x.key === id);
        if (!r) return;
        est.pila.push({ preset: est.preset, from: est.from, to: est.to, agrupar: est.agrupar });
        est.preset = 'custom'; est.from = r.from; est.to = r.to;
        est.agrupar = { mes: 'semana', semana: 'dia', dia: 'registro' }[est.agrupar];
        est.limite = 120;
        rerender();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }

  // ---------- Columnas ----------
  function hojaColumnas(modo) {
    const todas = colsDe(modo);
    let vis = visibles(modo).map(c => c.id);
    const presets = PRESETS[modo] || {};
    const pintar = body => {
      const ocultas = todas.filter(c => !vis.includes(c.id));
      body.innerHTML = '<p class="hint">Marca las columnas que quieres ver y ordénalas con las flechas. Se aplican a tabla, tarjetas y exportación.</p>' +
        '<div class="field"><span>Vistas rápidas</span><div class="chips">' + Object.keys(presets).map(k => '<button type="button" class="chip ghost" data-preset="' + esc(k) + '">' + esc(k) + '</button>').join('') +
        '<button type="button" class="chip ghost" data-preset="__todo">Todas</button></div></div>' +
        '<ul class="col-list">' + vis.map((id, i) => {
          const c = todas.find(x => x.id === id);
          return '<li class="col-item on"><label><input type="checkbox" checked data-col="' + esc(id) + '"><span>' + esc(etiqueta(c)) + '</span></label>' +
            '<button type="button" class="icon-btn sm" data-mover="' + i + '" data-dir="-1" aria-label="Subir"' + (i === 0 ? ' disabled' : '') + '>' + ui.icon('arrow-up') + '</button>' +
            '<button type="button" class="icon-btn sm" data-mover="' + i + '" data-dir="1" aria-label="Bajar"' + (i === vis.length - 1 ? ' disabled' : '') + '>' + ui.icon('arrow-down') + '</button></li>';
        }).join('') + ocultas.map(c => '<li class="col-item"><label><input type="checkbox" data-col="' + esc(c.id) + '"><span>' + esc(etiqueta(c)) + '</span></label></li>').join('') + '</ul>';
    };
    ui.sheet({
      titulo: 'Columnas', cuerpo: '<div data-cols></div>',
      pie: '<button type="button" class="btn ghost" data-reset>Restablecer</button><button type="button" class="btn primary" data-ok>Listo</button>',
      alMontar: h => {
        const body = h.body.querySelector('[data-cols]');
        pintar(body);
        body.addEventListener('change', e => {
          const x = e.target.closest('[data-col]');
          if (!x) return;
          if (x.checked) vis.push(x.dataset.col); else if (vis.length > 1) vis = vis.filter(i => i !== x.dataset.col); else x.checked = true;
          pintar(body);
        });
        body.addEventListener('click', e => {
          const m = e.target.closest('[data-mover]');
          if (m) { const i = +m.dataset.mover, j = i + +m.dataset.dir; if (j >= 0 && j < vis.length) { const t = vis[i]; vis[i] = vis[j]; vis[j] = t; pintar(body); } return; }
          const p = e.target.closest('[data-preset]');
          if (p) { vis = p.dataset.preset === '__todo' ? todas.map(c => c.id) : presets[p.dataset.preset].filter(id => todas.some(c => c.id === id)); pintar(body); }
        });
        h.el.querySelector('[data-reset]').onclick = () => { vis = DEF[modo].filter(id => todas.some(c => c.id === id)); pintar(body); };
        h.el.querySelector('[data-ok]').onclick = () => { S.setColumnas(modo, vis.slice()); h.close(); };
      }
    });
  }

  // ---------- Exportar ----------
  function hojaExportar(modo) {
    ui.sheet({
      titulo: 'Exportar esta vista', clase: 'sheet-sm',
      cuerpo: '<p class="hint">Se exporta lo que ves: el rango, los filtros, la agrupación y las columnas elegidas.</p><div class="quick-grid two">' +
        '<button type="button" class="quick-item" data-x="pdf">' + ui.icon('file', 'lg') + '<b>PDF</b><small>Para imprimir o enviar</small></button>' +
        '<button type="button" class="quick-item" data-x="csv">' + ui.icon('table', 'lg') + '<b>CSV (Excel)</b><small>Para hojas de cálculo</small></button>' +
        (navigator.canShare ? '<button type="button" class="quick-item" data-x="pdf-share">' + ui.icon('share', 'lg') + '<b>Compartir PDF</b><small>WhatsApp, correo…</small></button>' : '') +
        '<a class="quick-item" href="#/mas/respaldo" data-close>' + ui.icon('database', 'lg') + '<b>Respaldo completo</b><small>Todos tus datos (JSON)</small></a></div>',
      alMontar: h => {
        h.body.addEventListener('click', async e => {
          const b = e.target.closest('[data-x]');
          if (!b) return;
          const { filas, tot } = obtener();
          const cols = visibles(modo);
          const nombreBase = 'ruta-neta-' + (est.tab === 'turnos' ? 'turnos' : 'gastos') + (est.agrupar !== 'registro' ? '-por-' + est.agrupar : '') + '-' + est.from + '-a-' + est.to;
          if (b.dataset.x === 'csv') {
            const datos = [cols.map(etiqueta)].concat(filas.map(r => cols.map(c => crudo(c, c.v(r)))));
            U.descargar(U.csv(datos), nombreBase + '.csv', 'text/csv;charset=utf-8');
            S.log('exportar', 'datos', 'CSV de ' + filas.length + ' filas');
          } else {
            let puesto = false;
            const totales = cols.map(c => { if (c.tot) return celda(c, c.tot(tot)); if (!puesto) { puesto = true; return 'Total'; } return ''; });
            const titulo = (est.tab === 'turnos' ? (modo === 'turnos' ? 'Turnos' : 'Resumen por ' + est.agrupar) : (modo === 'gastos' ? 'Gastos' : 'Gastos por ' + est.agrupar));
            const bytes = RN.pdf.tabla({
              titulo, subtitulo: U.rango(est.from, est.to) + (S.get().perfil ? ' · ' + S.get().perfil.nombre : ''),
              columnas: cols.map(c => ({ l: etiqueta(c), n: esNum(c), txt: c.t === 'txt' })), filas: filas.map(r => cols.map(c => celda(c, c.v(r)))),
              totales: filas.length ? totales : null, nombre: S.get().perfil ? S.get().perfil.nombre : ''
            }, RN.app.coloresPDF());
            const r = await ui.entregarArchivo(bytes, nombreBase + '.pdf', 'application/pdf', b.dataset.x === 'pdf-share');
            S.log('exportar', 'datos', 'PDF de ' + filas.length + ' filas');
            if (r === 'cancelado') return;
          }
          h.close();
          ui.toast('Archivo listo');
        });
      }
    });
  }

  RN.views = RN.views || {};
  RN.views.datos = { render, est };
})(typeof window !== 'undefined' ? window : globalThis);
