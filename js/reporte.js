/* Ruta Neta — arma el modelo de un reporte (semanal, mensual o de un rango). Lo usan la vista de
   Reportes (HTML), el PDF y el CSV, así las tres salidas muestran exactamente las mismas cifras. */
(function (root) {
  'use strict';
  const RN = root.RN = root.RN || {};
  const U = RN.util, C = RN.calc;

  const TITULOS = { semanal: 'Reporte semanal', mensual: 'Reporte mensual', rango: 'Reporte del período' };
  const CLAVES = ['bruto', 'gastos', 'gasolina', 'otros', 'neto', 'netoGas', 'horas', 'viajes', 'km', 'porHoraNeto', 'porHoraBruto', 'dias'];

  function construir(state, tipo, from, to, hoyS) {
    hoyS = hoyS || U.hoy();
    const A = state.ajustes;
    const a = C.analizar(state.turnos, state.gastos, { from, to });
    const tipoPrev = tipo === 'mensual' ? 'mes' : 'rango';
    const pr = C.periodoAnterior(from, to, tipoPrev, hoyS);
    const b = C.analizar(state.turnos, state.gastos, pr);
    const R = a.resumen, P = b.resumen;
    const ancho = A.franjaHoras || 2;
    const perfil = C.perfilHorario(a.turnos);
    const todas = C.franjas(perfil, ancho);
    const mejores = C.noSolapadas(todas, 3);
    const peor = C.peorFranja(todas);
    const dias = C.serie(a, from, to, 'dia');
    const semanas = tipo === 'mensual' ? C.serie(a, from, to, 'semana').filter(r => r.turnos || r.nGastos) : null;
    const semanal = C.perfilSemanal(a.turnos);
    const rutas = C.porCampo(a.turnos, 'tipoRuta');
    const plataformas = C.porCampo(a.turnos, 'plataforma');
    const categorias = C.gastosPorCategoria(a.gastos, null, A.categorias);
    const deltas = C.variaciones(R, P, CLAVES);
    const prevNombre = tipo === 'semanal' ? 'la semana anterior' : tipo === 'mensual' ? 'el mes anterior' : 'el período anterior';
    const meta = tipo === 'semanal' ? (+A.metas.semanal || 0) : tipo === 'mensual' ? (+A.metas.mensual || 0) : 0;
    const diario = dias.filter(r => r.turnos).map(r => r.neto);
    const insights = C.insights({ R, P: (P.turnos || P.nGastos) ? P : null, deltas: (P.turnos || P.nGastos) ? deltas : null, mejores, peor, ancho, semanal, rutas, perfil, prevNombre, meta, diario });
    return {
      tipo, titulo: TITULOS[tipo] || TITULOS.rango, from, to, rango: U.rango(from, to),
      nombre: state.perfil ? state.perfil.nombre : '', generado: new Date().toISOString(),
      R, P, prev: pr, prevRango: U.rango(pr.from, pr.to), prevNombre, prevParcial: pr.parcial,
      deltas: (P.turnos || P.nGastos) ? deltas : {}, meta, perfil, franjas: mejores, peor, ancho, dias, semanas, semanal,
      rutas, plataformas, categorias, insights, vacio: !a.turnos.length && !a.gastos.length
    };
  }

  function rangoDe(tipo, ancla, rango) {
    if (tipo === 'semanal') return { from: U.weekStart(ancla), to: U.weekEnd(ancla) };
    if (tipo === 'mensual') return { from: U.monthStart(ancla), to: U.monthEnd(ancla) };
    return rango;
  }

  function csv(M) {
    const filas = [['Ruta Neta', M.titulo], ['Período', M.rango], ['Conductor', M.nombre], ['Generado', U.fechaHora(M.generado)], [],
      ['Cifra', 'Valor', 'Período anterior', 'Variación']];
    const R = M.R, P = M.P;
    const par = (l, k, f) => filas.push([l, f(R[k]), (P.turnos || P.nGastos) ? f(P[k]) : '', M.deltas[k] != null ? U.signedPct(M.deltas[k]) : '']);
    const m2 = v => v == null ? '' : (Math.round(v * 100) / 100).toFixed(2);
    par('Ganancia bruta', 'bruto', m2); par('Gasolina', 'gasolina', m2); par('Otros gastos', 'otros', m2); par('Gastos totales', 'gastos', m2);
    par('Neto tras gasolina', 'netoGas', m2); par('Ganancia neta', 'neto', m2); par('Horas', 'horas', v => v == null ? '' : v.toFixed(2));
    par('Viajes', 'viajes', v => v); par('Km', 'km', v => v == null ? '' : v.toFixed(1)); par('Neto por hora', 'porHoraNeto', m2); par('Días trabajados', 'dias', v => v);
    filas.push([], ['Fecha', 'Horas', 'Viajes', 'Km', 'Bruto', 'Gasolina', 'Otros gastos', 'Neto', 'Neto por hora']);
    M.dias.forEach(r => filas.push([r.key, r.horas.toFixed(2), r.viajes, r.km.toFixed(1), m2(r.bruto), m2(r.gasolina), m2(r.otros), m2(r.neto), m2(r.porHoraNeto)]));
    filas.push([], ['Hora del día', 'Horas trabajadas', 'Bruto', 'Bruto por hora', 'Km/h']);
    M.perfil.minutos.forEach((m, h) => { if (m > 0) filas.push([U.pad2(h) + ':00', (m / 60).toFixed(2), m2(M.perfil.bruto[h]), m2(M.perfil.porHora[h]), M.perfil.velocidad[h] != null ? M.perfil.velocidad[h].toFixed(1) : '']); });
    filas.push([], ['Categoría de gasto', 'Monto', 'Parte']);
    M.categorias.forEach(g => filas.push([g.nombre, m2(g.monto), (g.share * 100).toFixed(1) + '%']));
    return U.csv(filas);
  }

  RN.reporte = { construir, rangoDe, csv, TITULOS };
})(typeof window !== 'undefined' ? window : globalThis);
