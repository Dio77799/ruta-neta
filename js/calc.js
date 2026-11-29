/* Ruta Neta — toda la matemática. Funciones puras: reciben listas y devuelven números.
   Las usan las vistas, los reportes, el PDF y las pruebas de Node. */
(function (root) {
  'use strict';
  const RN = root.RN = root.RN || {};
  const U = RN.util;

  const n0 = v => { const n = +v; return isFinite(n) ? n : 0; };
  const ratio = (a, b) => (b > 0 && a != null && isFinite(a)) ? a / b : null;

  // ---------- Un turno ----------
  // Minutos entre inicio y fin. Si fin es menor que inicio, el turno cruzó la medianoche.
  function durMin(t) {
    const a = U.timeToMin(t.inicio), b = U.timeToMin(t.fin);
    if (a == null || b == null) return 0;
    let d = b - a;
    if (d < 0) d += 1440;
    return d;
  }
  // Bruto = lo que paga la app + propinas + bonos.
  function bruto(t) { return n0(t.ganancia) + n0(t.propinas) + n0(t.bonos); }

  // ---------- Filtros ----------
  function enRango(fecha, f) { return (!f || !f.from || fecha >= f.from) && (!f || !f.to || fecha <= f.to); }
  const vacio = v => v == null || v === '';
  function hayFiltroTurno(f) {
    return !!f && !!((f.plataformas && f.plataformas.length) || (f.tiposRuta && f.tiposRuta.length) ||
      (f.trafico && f.trafico.length) || !vacio(f.min) || !vacio(f.max) || (f.texto && String(f.texto).trim()));
  }
  function filtrarTurnos(lista, f) {
    f = f || {};
    const q = String(f.texto || '').trim().toLowerCase();
    return lista.filter(t => enRango(t.fecha, f) &&
      (!f.plataformas || !f.plataformas.length || f.plataformas.includes(t.plataforma || 'Sin especificar')) &&
      (!f.tiposRuta || !f.tiposRuta.length || f.tiposRuta.includes(t.tipoRuta || 'Sin especificar')) &&
      (!f.trafico || !f.trafico.length || f.trafico.includes(t.trafico || '')) &&
      (vacio(f.min) || bruto(t) >= +f.min) &&
      (vacio(f.max) || bruto(t) <= +f.max) &&
      (!q || [t.zona, t.nota, t.plataforma, t.tipoRuta].some(v => v && String(v).toLowerCase().includes(q))));
  }
  function filtrarGastos(lista, f) {
    f = f || {};
    const q = String(f.texto || '').trim().toLowerCase();
    return lista.filter(g => enRango(g.fecha, f) &&
      (!f.categorias || !f.categorias.length || f.categorias.includes(g.categoria)) &&
      (!q || String(g.nota || '').toLowerCase().includes(q)));
  }

  // Con filtros de turno (plataforma, ruta…), cada gasto se reparte con la parte de los km de SU día
  // que corresponde a los turnos filtrados; si ese día no tiene km, con los minutos; si no hubo turnos
  // ese día, con la proporción de todo el rango. El día es la unidad: así los totales cuadran con
  // cualquier agrupación (día, semana o mes).
  function pesosGastos(sub, base) {
    const kmS = new Map(), kmB = new Map(), mS = new Map(), mB = new Map();
    const add = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
    for (const t of base) { add(kmB, t.fecha, n0(t.km)); add(mB, t.fecha, durMin(t)); }
    for (const t of sub) { add(kmS, t.fecha, n0(t.km)); add(mS, t.fecha, durMin(t)); }
    const tot = m => { let s = 0; m.forEach(v => { s += v; }); return s; };
    const kB = tot(kmB), kS = tot(kmS), miB = tot(mB), miS = tot(mS);
    const global = kB > 0 ? kS / kB : miB > 0 ? miS / miB : 0;
    return fecha => {
      const b = kmB.get(fecha);
      if (b > 0) return (kmS.get(fecha) || 0) / b;
      const mb = mB.get(fecha);
      if (mb > 0) return (mS.get(fecha) || 0) / mb;
      return global;
    };
  }

  // ---------- Resumen de un conjunto ----------
  function resumen(turnos, gastos, peso) {
    const r = {
      turnos: turnos.length, bruto: 0, ganancia: 0, propinas: 0, bonos: 0, viajes: 0, minutos: 0, km: 0,
      gastos: 0, gasolina: 0, otros: 0, volumen: 0, porCategoria: {}, nGastos: gastos.length, dias: 0
    };
    const dias = new Set();
    for (const t of turnos) {
      r.ganancia += n0(t.ganancia); r.propinas += n0(t.propinas); r.bonos += n0(t.bonos);
      r.viajes += n0(t.viajes); r.minutos += durMin(t); r.km += n0(t.km);
      dias.add(t.fecha);
    }
    r.bruto = r.ganancia + r.propinas + r.bonos;
    for (const g of gastos) {
      const f = peso ? peso(g.fecha) : 1;
      const m = n0(g.monto) * f;
      r.gastos += m;
      r.porCategoria[g.categoria] = (r.porCategoria[g.categoria] || 0) + m;
      if (g.categoria === 'gasolina') { r.gasolina += m; r.volumen += n0(g.volumen) * f; } else r.otros += m;
    }
    r.dias = dias.size;
    return derivar(r);
  }
  function derivar(r) {
    r.horas = r.minutos / 60;
    r.neto = r.bruto - r.gastos;              // lo que de verdad queda
    r.netoGas = r.bruto - r.gasolina;          // lo que queda solo después de la gasolina
    r.porHoraBruto = ratio(r.bruto, r.horas);
    r.porHoraNeto = ratio(r.neto, r.horas);
    r.porViaje = ratio(r.bruto, r.viajes);
    r.porKm = ratio(r.bruto, r.km);
    r.costoKm = ratio(r.gastos, r.km);
    r.gasolinaKm = r.gasolina > 0 ? ratio(r.gasolina, r.km) : null;
    r.rendimiento = r.volumen > 0 ? ratio(r.km, r.volumen) : null;   // km por galón (o litro)
    r.precioVol = r.volumen > 0 ? r.gasolina / r.volumen : null;
    r.margen = ratio(r.neto, r.bruto);
    r.velocidad = r.km > 0 ? ratio(r.km, r.horas) : null;            // km/h: más baja = más tráfico
    r.minViaje = ratio(r.minutos, r.viajes);
    r.netoDia = ratio(r.neto, r.dias);
    r.brutoDia = ratio(r.bruto, r.dias);
    r.horasDia = ratio(r.horas, r.dias);
    r.pctGasolina = ratio(r.gasolina, r.bruto);
    r.pctGastos = ratio(r.gastos, r.bruto);
    return r;
  }

  // Punto de entrada: rango de fechas + filtros opcionales.
  function analizar(turnosAll, gastosAll, f) {
    f = f || {};
    const base = filtrarTurnos(turnosAll, { from: f.from, to: f.to });
    const filtrado = hayFiltroTurno(f);
    const turnos = filtrado ? filtrarTurnos(base, f) : base;
    const gastos = filtrarGastos(gastosAll, { from: f.from, to: f.to });
    const peso = filtrado ? pesosGastos(turnos, base) : null;
    return { turnos, base, gastos, filtrado, peso, from: f.from, to: f.to, resumen: resumen(turnos, gastos, peso) };
  }

  // ---------- Agrupar por día, semana o mes ----------
  function claveGrupo(fecha, modo) { return modo === 'dia' ? fecha : modo === 'semana' ? U.weekStart(fecha) : fecha.slice(0, 7); }
  function limitesGrupo(key, modo) {
    if (modo === 'dia') return { from: key, to: key };
    if (modo === 'semana') return { from: key, to: U.addDays(key, 6) };
    return { from: key + '-01', to: U.monthEnd(key + '-01') };
  }
  function etiquetaGrupo(key, modo) {
    if (modo === 'dia') return U.fecha(key, 'media');
    if (modo === 'semana') return U.rango(key, U.addDays(key, 6));
    return U.mesNombre(key);
  }
  function etiquetaCorta(key, modo) {
    if (modo === 'dia') return String(+key.slice(8, 10));
    if (modo === 'semana') return U.fecha(key, 'corta');
    return U.cap(U.MESES_CORTOS[+key.slice(5, 7) - 1]);
  }
  function filaVacia(key, modo) {
    return Object.assign(resumen([], []), { key, modo, label: etiquetaGrupo(key, modo), corta: etiquetaCorta(key, modo) }, limitesGrupo(key, modo));
  }
  function agrupar(a, modo) {
    const map = new Map();
    const slot = k => { let x = map.get(k); if (!x) { x = { t: [], g: [] }; map.set(k, x); } return x; };
    a.turnos.forEach(t => slot(claveGrupo(t.fecha, modo)).t.push(t));
    a.gastos.forEach(g => slot(claveGrupo(g.fecha, modo)).g.push(g));
    const filas = [];
    for (const [k, x] of map) {
      const r = resumen(x.t, x.g, a.peso);
      // Con filtro, un período sin turnos que cumplan solo se muestra si le tocó parte de algún gasto.
      if (a.filtrado && !x.t.length && Math.abs(r.gastos) < 1e-9) continue;
      Object.assign(r, { key: k, modo, label: etiquetaGrupo(k, modo), corta: etiquetaCorta(k, modo) }, limitesGrupo(k, modo));
      if (modo !== 'dia' && ((a.from && r.from < a.from) || (a.to && r.to > a.to))) {
        r.from = a.from && r.from < a.from ? a.from : r.from;
        r.to = a.to && r.to > a.to ? a.to : r.to;
        r.label = (modo === 'mes' ? U.mesNombre(k) + ': ' + U.rango(r.from, r.to) : U.rango(r.from, r.to)) + ' (parcial)';
        r.parcial = true;
      }
      filas.push(r);
    }
    return filas.sort((p, q) => (p.key < q.key ? 1 : p.key > q.key ? -1 : 0));
  }
  // Serie continua (incluye los períodos sin registros) para los gráficos.
  function serie(a, from, to, modo) {
    const map = new Map(agrupar(a, modo).map(r => [r.key, r]));
    const keys = [];
    if (modo === 'dia') for (let d = from; d <= to; d = U.addDays(d, 1)) keys.push(d);
    else if (modo === 'semana') for (let d = U.weekStart(from); d <= to; d = U.addDays(d, 7)) keys.push(d);
    else for (let d = U.monthStart(from); d <= to; d = U.addMonths(d, 1)) keys.push(d.slice(0, 7));
    return keys.map(k => map.get(k) || filaVacia(k, modo));
  }
  function granularidad(from, to) {
    const n = U.daysBetween(from, to) + 1;
    return n <= 62 ? 'dia' : n <= 7 * 30 ? 'semana' : 'mes';
  }
  function agruparGastos(gastos, modo) {
    const map = new Map();
    for (const g of gastos) {
      const k = claveGrupo(g.fecha, modo);
      let r = map.get(k);
      if (!r) { r = Object.assign({ key: k, modo, label: etiquetaGrupo(k, modo), total: 0, gasolina: 0, volumen: 0, n: 0, porCategoria: {} }, limitesGrupo(k, modo)); map.set(k, r); }
      const m = n0(g.monto);
      r.total += m; r.n++;
      r.porCategoria[g.categoria] = (r.porCategoria[g.categoria] || 0) + m;
      if (g.categoria === 'gasolina') { r.gasolina += m; r.volumen += n0(g.volumen); }
    }
    return [...map.values()].map(r => Object.assign(r, { precioVol: r.volumen > 0 ? r.gasolina / r.volumen : null }))
      .sort((p, q) => (p.key < q.key ? 1 : -1));
  }
  function resumenGastos(gastos) {
    const r = { total: 0, gasolina: 0, otros: 0, volumen: 0, n: gastos.length, porCategoria: {} };
    for (const g of gastos) {
      const m = n0(g.monto);
      r.total += m;
      r.porCategoria[g.categoria] = (r.porCategoria[g.categoria] || 0) + m;
      if (g.categoria === 'gasolina') { r.gasolina += m; r.volumen += n0(g.volumen); } else r.otros += m;
    }
    r.precioVol = r.volumen > 0 ? r.gasolina / r.volumen : null;
    return r;
  }

  // ---------- Perfil por hora del día ----------
  // Cada turno se reparte minuto a minuto entre las horas que toca: un turno de 4:30 a 6:30 p. m.
  // con L 400 le da L 100 a las 4, L 200 a las 5 y L 100 a las 6. Si cruza la medianoche, la parte
  // de después cuenta para el día siguiente de la semana.
  function perfilHorario(turnos) {
    const H = () => new Array(24).fill(0);
    const M = () => Array.from({ length: 7 }, H);
    const p = { minutos: H(), bruto: H(), viajes: H(), km: H(), mat: { minutos: M(), bruto: M(), viajes: M() } };
    const diasHora = Array.from({ length: 24 }, () => new Set());
    for (const t of turnos) {
      const dur = durMin(t);
      if (!dur) continue;
      const ini = U.timeToMin(t.inicio), fin = ini + dur;
      const b = bruto(t), v = n0(t.viajes), k = n0(t.km), d0 = U.dow(t.fecha);
      let cur = ini;
      while (cur < fin) {
        const corte = Math.min(Math.floor(cur / 60) * 60 + 60, fin);
        const seg = corte - cur, parte = seg / dur;
        const h = Math.floor(cur / 60) % 24, off = Math.floor(cur / 1440), wd = (d0 + off) % 7;
        p.minutos[h] += seg; p.bruto[h] += b * parte; p.viajes[h] += v * parte; p.km[h] += k * parte;
        p.mat.minutos[wd][h] += seg; p.mat.bruto[wd][h] += b * parte; p.mat.viajes[wd][h] += v * parte;
        diasHora[h].add(off ? U.addDays(t.fecha, off) : t.fecha);
        cur = corte;
      }
    }
    p.dias = diasHora.map(s => s.size);
    p.horas = p.minutos.map(m => m / 60);
    p.porHora = p.minutos.map((m, h) => m > 0 ? p.bruto[h] / (m / 60) : null);
    p.velocidad = p.minutos.map((m, h) => m > 0 && p.km[h] > 0 ? p.km[h] / (m / 60) : null);
    p.viajesHora = p.minutos.map((m, h) => m > 0 ? p.viajes[h] / (m / 60) : null);
    p.matPorHora = p.mat.minutos.map((fila, wd) => fila.map((m, h) => m > 0 ? p.mat.bruto[wd][h] / (m / 60) : null));
    p.matHoras = p.mat.minutos.map(fila => fila.map(m => m > 0 ? m / 60 : null));
    p.totalMin = U.sum(p.minutos);
    return p;
  }

  // Ventanas de `ancho` horas seguidas (también las que cruzan la medianoche) con suficientes minutos
  // trabajados, ordenadas de más a menos rentable por hora. Mínimo: 45 min por hora de ventana y al
  // menos la cuarta parte de lo que tendría una ventana promedio; así una franja con un solo viaje
  // afortunado no sale como «la mejor».
  function franjas(perfil, ancho, minMin) {
    ancho = ancho || 2;
    if (minMin == null) minMin = Math.max(ancho * 45, 0.25 * perfil.totalMin * ancho / 24);
    const out = [];
    const minHora = minMin / ancho / 3;   // cada hora de la ventana debe tener datos propios
    for (let h = 0; h < 24; h++) {
      let m = 0, b = 0, v = 0, k = 0, completa = true;
      for (let i = 0; i < ancho; i++) {
        const x = (h + i) % 24;
        if (perfil.minutos[x] < minHora) completa = false;
        m += perfil.minutos[x]; b += perfil.bruto[x]; v += perfil.viajes[x]; k += perfil.km[x];
      }
      if (completa && m >= minMin) out.push({ desde: h, hasta: (h + ancho) % 24, ancho, minutos: m, bruto: b, viajes: v, km: k, porHora: b / (m / 60), velocidad: k > 0 ? k / (m / 60) : null });
    }
    return out.sort((a, b) => b.porHora - a.porHora);
  }
  function seSolapan(a, b) {
    for (let i = 0; i < a.ancho; i++) for (let j = 0; j < b.ancho; j++) if ((a.desde + i) % 24 === (b.desde + j) % 24) return true;
    return false;
  }
  function noSolapadas(lista, n) {
    const out = [];
    for (const f of lista) { if (out.every(o => !seSolapan(o, f))) out.push(f); if (out.length >= n) break; }
    return out;
  }
  function peorFranja(lista) { return lista.length ? lista[lista.length - 1] : null; }

  // ---------- Día de la semana ----------
  function perfilSemanal(turnos) {
    const filas = U.DIAS.map((nombre, i) => ({ dia: i, nombre, corto: U.DIAS_CORTOS[i], bruto: 0, minutos: 0, viajes: 0, km: 0, f: new Set() }));
    for (const t of turnos) {
      const r = filas[U.dow(t.fecha)];
      r.bruto += bruto(t); r.minutos += durMin(t); r.viajes += n0(t.viajes); r.km += n0(t.km); r.f.add(t.fecha);
    }
    return filas.map(r => {
      const dias = r.f.size;
      return { dia: r.dia, nombre: r.nombre, corto: r.corto, bruto: r.bruto, minutos: r.minutos, viajes: r.viajes, km: r.km, dias,
        porDia: dias ? r.bruto / dias : null, porHora: r.minutos ? r.bruto / (r.minutos / 60) : null, horasDia: dias ? r.minutos / 60 / dias : null };
    });
  }

  // ---------- Por campo (tipo de ruta, plataforma, tráfico) ----------
  function porCampo(turnos, campo) {
    const m = new Map(); let total = 0;
    for (const t of turnos) {
      const k = t[campo] || 'Sin especificar';
      let r = m.get(k);
      if (!r) { r = { nombre: k, turnos: 0, bruto: 0, minutos: 0, viajes: 0, km: 0 }; m.set(k, r); }
      const b = bruto(t);
      r.turnos++; r.bruto += b; total += b; r.minutos += durMin(t); r.viajes += n0(t.viajes); r.km += n0(t.km);
    }
    return [...m.values()].map(r => Object.assign(r, {
      horas: r.minutos / 60, porHora: ratio(r.bruto, r.minutos / 60), porKm: ratio(r.bruto, r.km),
      porViaje: ratio(r.bruto, r.viajes), velocidad: r.km > 0 ? ratio(r.km, r.minutos / 60) : null, share: total ? r.bruto / total : 0
    })).sort((a, b) => b.bruto - a.bruto);
  }
  function gastosPorCategoria(gastos, peso, categorias) {
    const m = new Map(); let total = 0;
    for (const g of gastos) { const v = n0(g.monto) * (peso ? peso(g.fecha) : 1); m.set(g.categoria, (m.get(g.categoria) || 0) + v); total += v; }
    const nombre = id => { const c = (categorias || []).find(x => x.id === id); return c ? c.nombre : (id === 'otro' ? 'Otros' : U.cap(String(id))); };
    return [...m.entries()].map(([id, monto]) => ({ id, nombre: nombre(id), monto, share: total ? monto / total : 0 }))
      .sort((a, b) => b.monto - a.monto);
  }

  // ---------- Estadística ----------
  function estadisticas(vals) {
    const v = vals.filter(x => x != null && isFinite(x)).sort((a, b) => a - b);
    const n = v.length;
    if (!n) return null;
    const media = v.reduce((s, x) => s + x, 0) / n;
    const mediana = n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2;
    const sd = n > 1 ? Math.sqrt(v.reduce((s, x) => s + (x - media) * (x - media), 0) / (n - 1)) : 0;
    return { n, media, mediana, sd, min: v[0], max: v[n - 1], cv: media ? sd / Math.abs(media) : null };
  }
  function mediaMovil(vals, n) {
    return vals.map((_, i) => {
      if (i < n - 1) return null;
      let s = 0;
      for (let j = i - n + 1; j <= i; j++) s += n0(vals[j]);
      return s / n;
    });
  }

  // ---------- Comparar con el período anterior ----------
  // Si el período está en curso, se compara contra los mismos días transcurridos del anterior.
  function periodoAnterior(from, to, tipo, hoyS) {
    let pf, pt;
    if (tipo === 'mes') { pf = U.addMonths(from, -1); pt = U.monthEnd(pf); }
    else { const n = U.daysBetween(from, to) + 1; pt = U.addDays(from, -1); pf = U.addDays(from, -n); }
    let parcial = false;
    if (hoyS && hoyS >= from && hoyS < to) {
      const lim = U.addDays(pf, U.daysBetween(from, hoyS));
      if (lim < pt) { pt = lim; parcial = true; }
    }
    return { from: pf, to: pt, parcial };
  }
  function variaciones(cur, prev, claves) {
    const out = {};
    for (const k of claves) {
      const a = cur[k], b = prev[k];
      out[k] = (a != null && b != null && isFinite(a) && isFinite(b) && Math.abs(b) > 1e-9) ? (a - b) / Math.abs(b) : null;
    }
    return out;
  }

  // ---------- Metas y proyección ----------
  function proyeccionMes(turnos, gastos, hoyS, meta) {
    const from = U.monthStart(hoyS), to = U.monthEnd(hoyS);
    const r = resumen(filtrarTurnos(turnos, { from, to: hoyS }), filtrarGastos(gastos, { from, to: hoyS }));
    const trans = U.daysBetween(from, hoyS) + 1, total = U.daysBetween(from, to) + 1, rest = total - trans;
    const falta = meta > 0 ? Math.max(0, meta - r.neto) : null;
    return {
      neto: r.neto, bruto: r.bruto, gastos: r.gastos, dias: r.dias, transcurridos: trans, total, restantes: rest,
      proyeccion: r.neto / trans * total, meta: meta || 0, falta, progreso: meta > 0 ? r.neto / meta : null,
      porDia: falta != null && rest > 0 ? falta / rest : null
    };
  }
  // Días seguidos con al menos un turno, contando hacia atrás desde hoy (o desde ayer si hoy aún no hay).
  function racha(turnos, hoyS) {
    const f = new Set(turnos.map(t => t.fecha));
    let d = f.has(hoyS) ? hoyS : U.addDays(hoyS, -1), n = 0;
    while (f.has(d)) { n++; d = U.addDays(d, -1); }
    return n;
  }
  function totalKm(turnos) { return U.sum(turnos, t => n0(t.km)); }

  // ---------- Observaciones automáticas (texto) ----------
  const pluralDia = n => { const s = n.toLowerCase(); return /s$/.test(s) ? s : s + 's'; };
  function insights(x) {
    const out = [];
    const R = x.R;
    if (!R || (!R.turnos && !R.nGastos)) return out;
    const ancho = x.ancho || 2;
    const prom = R.porHoraBruto;
    const mejor = x.mejores && x.mejores[0];
    if (mejor) {
      const extra = prom ? mejor.porHora / prom - 1 : null;
      out.push({ tono: 'bien', icono: 'trend-up', texto: 'Tu franja más rentable es ' + U.franja(mejor.desde, mejor.hasta) + ': ' + U.money0(mejor.porHora) + ' por hora' +
        (extra != null && extra > 0.005 ? ', ' + U.pct(extra) + ' más que tu promedio (' + U.money0(prom) + '/h).' : '.') });
    }
    const peor = x.peor;
    if (mejor && peor && !seSolapan(mejor, peor) && mejor.porHora - peor.porHora > 1) {
      const gan = (mejor.porHora - peor.porHora) * ancho;
      out.push({ tono: 'info', icono: 'clock', texto: 'La franja menos rentable es ' + U.franja(peor.desde, peor.hasta) + ' (' + U.money0(peor.porHora) + '/h). Mover ' + ancho +
        ' h de ahí a ' + U.franja(mejor.desde, mejor.hasta) + ' sumaría cerca de ' + U.money0(gan) + ' por cada día que lo hagas.' });
    }
    const sem = (x.semanal || []).filter(d => d.dias > 0).sort((a, b) => b.porDia - a.porDia);
    if (sem.length >= 3) {
      const a = sem[0], z = sem[sem.length - 1];
      out.push({ tono: 'bien', icono: 'calendar', texto: 'Los ' + pluralDia(a.nombre) + ' son tu mejor día: ' + U.money0(a.porDia) + ' brutos por día trabajado. El más flojo: los ' +
        pluralDia(z.nombre) + ' (' + U.money0(z.porDia) + ').' });
    }
    const rutas = (x.rutas || []).filter(r => r.horas >= 1.5 && r.porHora != null).sort((a, b) => b.porHora - a.porHora);
    if (rutas.length >= 2) {
      const a = rutas[0], z = rutas[rutas.length - 1];
      out.push({ tono: 'info', icono: 'route', texto: 'Por tipo de ruta, ' + a.nombre + ' rinde más (' + U.money0(a.porHora) + '/h) y ' + z.nombre + ' menos (' + U.money0(z.porHora) + '/h).' });
    }
    if (R.gasolina > 0 && R.bruto > 0) {
      out.push({ tono: R.pctGasolina > 0.35 ? 'ojo' : 'info', icono: 'fuel', texto: 'La gasolina se lleva el ' + U.pct(R.pctGasolina) + ' de lo que ganas' +
        (R.gasolinaKm ? ' (' + U.money(R.gasolinaKm) + ' por km)' : '') +
        (R.rendimiento ? ' y rindes ' + U.num(R.rendimiento, 1) + ' km por ' + U.nombreVol(false) + '.' : '.') });
    }
    if (x.perfil) {
      let lenta = null;
      x.perfil.velocidad.forEach((v, h) => { if (v != null && x.perfil.minutos[h] >= 60 && (!lenta || v < lenta.v)) lenta = { h, v }; });
      if (lenta && R.velocidad && lenta.v < R.velocidad * 0.85) {
        out.push({ tono: 'ojo', icono: 'traffic', texto: 'Entre ' + U.franja(lenta.h, lenta.h + 1) + ' vas a ' + U.num(lenta.v, 0) + ' km/h en promedio, tu hora más lenta (más tráfico). Tu promedio general es ' + U.num(R.velocidad, 0) + ' km/h.' });
      }
    }
    if (x.deltas && x.deltas.neto != null && x.P) {
      const d = x.deltas.neto;
      const frente = ('frente a ' + (x.prevNombre || 'el período anterior')).replace(/^frente a el /, 'frente al ');
      out.push({ tono: d >= 0 ? 'bien' : 'ojo', icono: d >= 0 ? 'trend-up' : 'trend-down', texto: 'Tu neto ' + (d >= 0 ? 'subió ' : 'bajó ') + U.pct(Math.abs(d)) + ' ' + frente +
        ' (' + U.money0(x.P.neto) + ' → ' + U.money0(R.neto) + ').' });
    }
    if (x.meta > 0) {
      const p = R.neto / x.meta;
      out.push({ tono: p >= 1 ? 'bien' : 'info', icono: 'target', texto: p >= 1 ? '¡Cumpliste la meta de ' + U.money0(x.meta) + '! Te pasaste por ' + U.money0(R.neto - x.meta) + '.' :
        'Llevas el ' + U.pct(p) + ' de tu meta de ' + U.money0(x.meta) + '. Faltan ' + U.money0(x.meta - R.neto) + '.' });
    }
    if (x.diario && x.diario.length >= 5) {
      const st = estadisticas(x.diario);
      if (st && st.media > 0 && st.cv != null) {
        out.push({ tono: st.cv > 0.45 ? 'ojo' : 'info', icono: 'chart', texto: 'Tu neto diario promedio es ' + U.money0(st.media) + ' (mediana ' + U.money0(st.mediana) + '); varía ±' + U.pct(st.cv) +
          ' de un día a otro' + (st.cv > 0.45 ? ': hay días muy distintos entre sí.' : '.') });
      }
    }
    return out;
  }

  RN.calc = {
    durMin, bruto, ratio, enRango, hayFiltroTurno, filtrarTurnos, filtrarGastos, pesosGastos, resumen, derivar, analizar,
    claveGrupo, limitesGrupo, etiquetaGrupo, etiquetaCorta, agrupar, serie, granularidad, agruparGastos, resumenGastos,
    perfilHorario, franjas, noSolapadas, seSolapan, peorFranja, perfilSemanal, porCampo, gastosPorCategoria,
    estadisticas, mediaMovil, periodoAnterior, variaciones, proyeccionMes, racha, totalKm, insights
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = RN.calc;
})(typeof window !== 'undefined' ? window : globalThis);
