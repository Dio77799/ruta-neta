/* Ruta Neta — datos locales. Todo vive en localStorage de este dispositivo, con bitácora de cambios
   (trazabilidad), deshacer al borrar, respaldo/importación y datos de ejemplo. */
(function (root) {
  'use strict';
  const RN = root.RN = root.RN || {};
  const U = RN.util;
  const KEY = 'rutaneta:v1';
  const VERSION = 1;

  const CATEGORIAS = [
    { id: 'gasolina', nombre: 'Gasolina', icono: 'fuel', fija: true },
    { id: 'mantenimiento', nombre: 'Mantenimiento', icono: 'wrench' },
    { id: 'insumos', nombre: 'Insumos', icono: 'box' },
    { id: 'lavado', nombre: 'Lavado', icono: 'droplet' },
    { id: 'peajes', nombre: 'Peajes y parqueo', icono: 'ticket' },
    { id: 'telefono', nombre: 'Teléfono y datos', icono: 'phone' },
    { id: 'comida', nombre: 'Comida', icono: 'coffee' },
    { id: 'otro', nombre: 'Otros', icono: 'dots', fija: true }
  ];
  const CATEGORIAS_TAREA = [
    { v: 'carro', l: 'Carro', i: 'car' }, { v: 'pagos', l: 'Pagos', i: 'wallet' }, { v: 'tramites', l: 'Trámites', i: 'file' },
    { v: 'insumos', l: 'Insumos', i: 'box' }, { v: 'personal', l: 'Personal', i: 'user' }
  ];

  function defaults() {
    return {
      version: VERSION,
      perfil: null,
      ajustes: {
        tema: 'cristal', acento: 'violeta', acentoCustom: '#7c3aed', fuente: 'normal', efectos: 'completos',
        moneda: 'L', reloj: '12', volumen: 'gal', franjaHoras: 2, diasSemana: 6,
        metas: { diaria: 0, semanal: 0, mensual: 0 },
        plataformas: ['Uber', 'InDrive', 'Particular'],
        tiposRuta: ['Urbana', 'Aeropuerto', 'Interurbana', 'Centro comercial', 'Universidad', 'Nocturna'],
        categorias: CATEGORIAS.map(c => Object.assign({}, c)),
        columnas: {},
        vistaDatos: 'tabla',
        notif: { activas: false, recordatorio: true, horaRecordatorio: '21:00', tareas: true, metas: true, reportes: true, respaldo: true, descanso: true, gasolina: true }
      },
      turnos: [], gastos: [], tareas: [], avisos: [], bitacora: [],
      turnoActivo: null,
      meta: { creado: new Date().toISOString(), ultimoRespaldo: null, avisados: [] }
    };
  }

  let state = defaults();
  let soloMemoria = false;
  let avisoCorrupto = false;
  const listeners = new Set();

  function deepMerge(base, extra) {
    if (Array.isArray(base)) return Array.isArray(extra) ? extra : base;
    if (base && typeof base === 'object') {
      const out = Object.assign({}, base);
      if (extra && typeof extra === 'object' && !Array.isArray(extra)) {
        for (const k of Object.keys(extra)) out[k] = k in base ? deepMerge(base[k], extra[k]) : extra[k];
      }
      return out;
    }
    return extra === undefined ? base : extra;
  }
  function migrar(s) {
    s.version = VERSION;
    ['turnos', 'gastos', 'tareas', 'avisos', 'bitacora'].forEach(k => { if (!Array.isArray(s[k])) s[k] = []; });
    if (!Array.isArray(s.meta.avisados)) s.meta.avisados = [];
    if (!s.ajustes.categorias.some(c => c.id === 'gasolina')) s.ajustes.categorias.unshift(Object.assign({}, CATEGORIAS[0]));
    if (!s.ajustes.categorias.some(c => c.id === 'otro')) s.ajustes.categorias.push(Object.assign({}, CATEGORIAS[CATEGORIAS.length - 1]));
    return s;
  }

  function load() {
    let raw = null;
    try { raw = root.localStorage ? root.localStorage.getItem(KEY) : null; }
    catch (e) { soloMemoria = true; state = defaults(); return state; }
    if (!raw) { state = defaults(); return state; }
    try { state = migrar(deepMerge(defaults(), JSON.parse(raw))); }
    catch (e) {
      // No se pisa lo dañado: se guarda aparte por si hay que recuperarlo.
      try { root.localStorage.setItem(KEY + ':danado:' + Date.now(), raw); } catch (_) { /* sin espacio */ }
      avisoCorrupto = true;
      state = defaults();
    }
    return state;
  }
  function save() {
    if (soloMemoria) return false;
    try { root.localStorage.setItem(KEY, JSON.stringify(state)); return true; }
    catch (e) { emit({ tipo: 'error-guardado', error: e }); return false; }
  }
  function emit(evt) { listeners.forEach(fn => { try { fn(evt); } catch (e) { console.error(e); } }); }
  function commit(que) { save(); emit({ tipo: que }); }
  function on(fn) { listeners.add(fn); return () => listeners.delete(fn); }
  function get() { return state; }

  // ---------- Bitácora (trazabilidad) ----------
  function log(accion, entidad, resumen, cambios) {
    state.bitacora.unshift({ t: new Date().toISOString(), accion, entidad, resumen, cambios: cambios || '' });
    if (state.bitacora.length > 2000) state.bitacora.length = 2000;
  }

  // ---------- Limpieza de datos (formularios e importación) ----------
  const txt = (v, max) => v == null ? '' : String(v).slice(0, max || 200).trim();
  const pos = v => { const n = +v; return isFinite(n) && n > 0 ? U.round2(n) : 0; };
  const posONull = v => { if (v === '' || v == null) return null; const n = +v; return isFinite(n) && n >= 0 ? U.round2(n) : null; };
  function limpiarTurno(t) {
    return {
      id: t.id ? txt(t.id, 40) : undefined,
      fecha: U.esFecha(t.fecha) ? t.fecha : U.hoy(),
      inicio: U.esHora(t.inicio) ? t.inicio : '08:00',
      fin: U.esHora(t.fin) ? t.fin : '10:00',
      viajes: Math.max(0, Math.round(+t.viajes || 0)),
      ganancia: pos(t.ganancia), propinas: pos(t.propinas), bonos: pos(t.bonos),
      km: posONull(t.km),
      plataforma: txt(t.plataforma, 40), tipoRuta: txt(t.tipoRuta, 40), zona: txt(t.zona, 60),
      trafico: ['bajo', 'medio', 'alto'].includes(t.trafico) ? t.trafico : '',
      nota: txt(t.nota, 300),
      demo: t.demo ? true : undefined, creado: t.creado, editado: t.editado
    };
  }
  function limpiarGasto(g) {
    return {
      id: g.id ? txt(g.id, 40) : undefined,
      fecha: U.esFecha(g.fecha) ? g.fecha : U.hoy(),
      categoria: txt(g.categoria, 40) || 'otro',
      monto: pos(g.monto),
      volumen: posONull(g.volumen), precio: posONull(g.precio), odometro: posONull(g.odometro),
      nota: txt(g.nota, 200),
      demo: g.demo ? true : undefined, creado: g.creado, editado: g.editado
    };
  }
  function limpiarTarea(t) {
    return {
      id: t.id ? txt(t.id, 40) : undefined,
      titulo: txt(t.titulo, 120) || 'Tarea', nota: txt(t.nota, 400),
      categoria: CATEGORIAS_TAREA.some(c => c.v === t.categoria) ? t.categoria : 'personal',
      prioridad: ['alta', 'media', 'baja'].includes(t.prioridad) ? t.prioridad : 'media',
      recordar: ['fecha', 'km', 'ninguno'].includes(t.recordar) ? t.recordar : 'ninguno',
      fecha: U.esFecha(t.fecha) ? t.fecha : '', hora: U.esHora(t.hora) ? t.hora : '',
      kmMeta: posONull(t.kmMeta), kmBase: posONull(t.kmBase),
      repetir: ['no', 'diaria', 'semanal', 'mensual', 'km'].includes(t.repetir) ? t.repetir : 'no',
      hecho: !!t.hecho, hechoEn: t.hechoEn || null,
      demo: t.demo ? true : undefined, creado: t.creado, editado: t.editado
    };
  }
  const LIMPIAR = { turnos: limpiarTurno, gastos: limpiarGasto, tareas: limpiarTarea };

  function categoria(id) { return state.ajustes.categorias.find(c => c.id === id) || { id, nombre: id === 'otro' ? 'Otros' : U.cap(String(id)), icono: 'dots' }; }
  function nombreCategoria(id) { return categoria(id).nombre; }

  function resumenItem(col, x) {
    if (col === 'turnos') return 'Turno del ' + U.fecha(x.fecha, 'corta') + ', ' + U.hora(x.inicio) + '–' + U.hora(x.fin) + ' · ' + U.money(RN.calc.bruto(x));
    if (col === 'gastos') return nombreCategoria(x.categoria) + ' del ' + U.fecha(x.fecha, 'corta') + ' · ' + U.money(x.monto);
    if (col === 'tareas') return 'Tarea «' + x.titulo + '»';
    return '';
  }
  const CAMPOS = {
    turnos: { fecha: 'fecha', inicio: 'inicio', fin: 'fin', viajes: 'viajes', ganancia: 'ganancia', propinas: 'propinas', bonos: 'bonos', km: 'km', plataforma: 'plataforma', tipoRuta: 'tipo de ruta', zona: 'zona', trafico: 'tráfico', nota: 'nota' },
    gastos: { fecha: 'fecha', categoria: 'categoría', monto: 'monto', volumen: 'volumen', precio: 'precio', odometro: 'odómetro', nota: 'nota' },
    tareas: { titulo: 'título', nota: 'nota', fecha: 'fecha', hora: 'hora', prioridad: 'prioridad', categoria: 'categoría', recordar: 'recordatorio', kmMeta: 'km', repetir: 'repetir' }
  };
  function diff(col, a, b) {
    const f = v => (v == null || v === '') ? '—' : String(v);
    return Object.keys(CAMPOS[col]).filter(k => f(a[k]) !== f(b[k])).map(k => CAMPOS[col][k] + ': ' + f(a[k]) + ' → ' + f(b[k])).join('; ');
  }
  const sinUndefined = o => { Object.keys(o).forEach(k => o[k] === undefined && delete o[k]); return o; };

  // ---------- Crear, editar, borrar ----------
  function guardar(col, item) {
    const lista = state[col];
    const ahora = new Date().toISOString();
    const limpio = sinUndefined(LIMPIAR[col](item));
    if (limpio.id) {
      const i = lista.findIndex(x => x.id === limpio.id);
      if (i >= 0) {
        const antes = lista[i];
        const nuevo = Object.assign({}, antes, limpio, { creado: antes.creado, editado: ahora });
        if (!limpio.demo) delete nuevo.demo;
        const cambios = diff(col, antes, nuevo);
        lista[i] = nuevo;
        if (cambios) log('editar', col, resumenItem(col, nuevo), cambios);
        commit(col);
        return nuevo;
      }
    }
    const nuevo = Object.assign({}, limpio, { id: limpio.id || U.uid(), creado: ahora });
    delete nuevo.editado;
    lista.push(nuevo);
    log('crear', col, resumenItem(col, nuevo));
    commit(col);
    return nuevo;
  }
  function borrar(col, id) {
    const i = state[col].findIndex(x => x.id === id);
    if (i < 0) return null;
    const x = state[col].splice(i, 1)[0];
    log('borrar', col, resumenItem(col, x));
    commit(col);
    return x;
  }
  function restaurar(col, item) {
    if (state[col].some(x => x.id === item.id)) return;
    state[col].push(item);
    log('restaurar', col, resumenItem(col, item));
    commit(col);
  }

  function setPerfil(patch) {
    const antes = state.perfil;
    state.perfil = Object.assign({}, state.perfil || { creado: new Date().toISOString() }, patch);
    if (!antes) log('crear', 'perfil', 'Perfil de ' + state.perfil.nombre);
    else if (antes.nombre !== state.perfil.nombre) log('editar', 'perfil', 'Nombre', antes.nombre + ' → ' + state.perfil.nombre);
    commit('perfil');
  }
  function setAjustes(patch, resumen) {
    state.ajustes = deepMerge(state.ajustes, patch);
    if (resumen) log('ajuste', 'ajustes', resumen);
    commit('ajustes');
  }
  function setLista(clave, lista, resumen) {
    state.ajustes[clave] = lista;
    log('ajuste', 'ajustes', resumen || clave);
    commit('ajustes');
  }
  function setColumnas(key, ids) { state.ajustes.columnas[key] = ids; commit('ajustes'); }

  // ---------- Cronómetro de turno ----------
  function iniciarTurno(now) {
    const d = now || new Date();
    state.turnoActivo = { fecha: U.hoy(d), inicio: U.horaActual(d), desde: d.toISOString() };
    log('crear', 'cronometro', 'Inició un turno a las ' + U.hora(state.turnoActivo.inicio));
    commit('cronometro');
  }
  function terminarTurno() { state.turnoActivo = null; commit('cronometro'); }
  function cancelarTurno() {
    if (!state.turnoActivo) return;
    log('borrar', 'cronometro', 'Canceló el turno iniciado a las ' + U.hora(state.turnoActivo.inicio));
    state.turnoActivo = null;
    commit('cronometro');
  }

  // ---------- Tareas ----------
  function siguienteFecha(f, rep) {
    if (rep === 'diaria') return U.addDays(f, 1);
    if (rep === 'semanal') return U.addDays(f, 7);
    if (rep === 'mensual') {
      const d = U.strToDate(f), dia = d.getDate();
      const prox = U.addMonths(f, 1), ult = +U.monthEnd(prox).slice(8, 10);
      return prox.slice(0, 8) + U.pad2(Math.min(dia, ult));
    }
    return f;
  }
  function totalKm() { return RN.calc.totalKm(state.turnos); }
  function completarTarea(id, hecho) {
    const t = state.tareas.find(x => x.id === id);
    if (!t) return null;
    t.hecho = hecho !== false;
    t.hechoEn = t.hecho ? new Date().toISOString() : null;
    log(t.hecho ? 'completar' : 'reabrir', 'tareas', resumenItem('tareas', t));
    let sig = null;
    if (t.hecho && t.repetir !== 'no') {
      if (t.recordar === 'fecha' && t.fecha && ['diaria', 'semanal', 'mensual'].includes(t.repetir)) {
        sig = Object.assign({}, t, { id: U.uid(), hecho: false, hechoEn: null, creado: new Date().toISOString(), fecha: siguienteFecha(t.fecha, t.repetir) });
      } else if (t.recordar === 'km' && t.kmMeta) {
        sig = Object.assign({}, t, { id: U.uid(), hecho: false, hechoEn: null, creado: new Date().toISOString(), kmBase: totalKm() });
      }
      if (sig) { delete sig.editado; state.tareas.push(sig); log('crear', 'tareas', resumenItem('tareas', sig), 'se repite'); }
    }
    commit('tareas');
    return sig;
  }

  // ---------- Avisos ----------
  function avisado(clave) { return state.meta.avisados.includes(clave); }
  function agregarAviso(a) {
    if (avisado(a.clave)) return null;
    const av = Object.assign({ id: U.uid(), fecha: new Date().toISOString(), leido: false }, a);
    state.avisos.unshift(av);
    if (state.avisos.length > 200) state.avisos.length = 200;
    state.meta.avisados.push(a.clave);
    if (state.meta.avisados.length > 1500) state.meta.avisados.splice(0, state.meta.avisados.length - 1500);
    commit('avisos');
    return av;
  }
  function marcarAvisos(ids) {
    state.avisos.forEach(a => { if (ids === 'todos' || ids.includes(a.id)) a.leido = true; });
    commit('avisos');
  }
  function borrarAvisos(soloLeidos) {
    state.avisos = soloLeidos ? state.avisos.filter(a => !a.leido) : [];
    commit('avisos');
  }

  // ---------- Respaldo ----------
  function exportar() {
    return { app: 'ruta-neta', version: VERSION, exportado: new Date().toISOString(), perfil: state.perfil, ajustes: state.ajustes,
      turnos: state.turnos, gastos: state.gastos, tareas: state.tareas, bitacora: state.bitacora };
  }
  function registrarRespaldo() { state.meta.ultimoRespaldo = new Date().toISOString(); log('exportar', 'respaldo', 'Respaldo descargado'); commit('respaldo'); }
  function importar(obj, modo) {
    if (!obj || obj.app !== 'ruta-neta' || !Array.isArray(obj.turnos)) throw new Error('El archivo no es un respaldo de Ruta Neta.');
    const lim = (lista, f) => (Array.isArray(lista) ? lista : []).filter(x => x && typeof x === 'object').map(x => {
      const l = sinUndefined(f(x)); l.id = l.id || U.uid(); l.creado = l.creado || new Date().toISOString(); return l;
    });
    const turnos = lim(obj.turnos, limpiarTurno), gastos = lim(obj.gastos, limpiarGasto), tareas = lim(obj.tareas, limpiarTarea);
    if (modo === 'reemplazar') {
      const bit = state.bitacora;
      const nuevo = migrar(deepMerge(defaults(), { perfil: obj.perfil && obj.perfil.nombre ? { nombre: txt(obj.perfil.nombre, 40), creado: obj.perfil.creado } : state.perfil, ajustes: obj.ajustes || {} }));
      nuevo.turnos = turnos; nuevo.gastos = gastos; nuevo.tareas = tareas;
      nuevo.bitacora = (Array.isArray(obj.bitacora) ? obj.bitacora.slice(0, 1500) : []).concat(bit).slice(0, 2000);
      nuevo.meta.ultimoRespaldo = state.meta.ultimoRespaldo;
      state = nuevo;
      log('importar', 'respaldo', 'Respaldo importado (reemplazó todo)', turnos.length + ' turnos, ' + gastos.length + ' gastos, ' + tareas.length + ' tareas');
    } else {
      const ids = col => new Set(state[col].map(x => x.id));
      const it = ids('turnos'), ig = ids('gastos'), ia = ids('tareas');
      const nt = turnos.filter(x => !it.has(x.id)), ng = gastos.filter(x => !ig.has(x.id)), na = tareas.filter(x => !ia.has(x.id));
      state.turnos.push(...nt); state.gastos.push(...ng); state.tareas.push(...na);
      log('importar', 'respaldo', 'Respaldo importado (combinado)', nt.length + ' turnos, ' + ng.length + ' gastos y ' + na.length + ' tareas nuevos');
    }
    commit('todo');
    return { turnos: turnos.length, gastos: gastos.length, tareas: tareas.length };
  }
  function borrarTodo() {
    const nuevo = defaults();
    state = nuevo;
    try { root.localStorage.removeItem(KEY); } catch (e) { /* nada */ }
    commit('todo');
  }
  function tamano() { try { return (root.localStorage.getItem(KEY) || '').length * 2; } catch (e) { return 0; } }
  function hayDemo() { return state.turnos.some(t => t.demo) || state.gastos.some(g => g.demo) || state.tareas.some(t => t.demo); }
  function borrarDemo() {
    const n = state.turnos.filter(t => t.demo).length;
    state.turnos = state.turnos.filter(t => !t.demo);
    state.gastos = state.gastos.filter(g => !g.demo);
    state.tareas = state.tareas.filter(t => !t.demo);
    log('borrar', 'demo', 'Se borraron los datos de ejemplo (' + n + ' turnos)');
    commit('todo');
  }

  // ---------- Datos de ejemplo ----------
  // Simula semanas de trabajo con patrones realistas: horas pico más lentas (tráfico), viernes y
  // sábado más rentables, noches rápidas, gasolina casi a diario y gastos sueltos.
  function generarDemo(opts) {
    opts = opts || {};
    const now = opts.now || new Date();
    const semanas = opts.semanas || 10;
    const r = U.rng(opts.seed || 20261128);
    const rand = (a, b) => a + r() * (b - a);
    const pick = arr => arr[Math.floor(r() * arr.length)];
    const hoyS = U.hoy(now);
    const ahoraMin = now.getHours() * 60 + now.getMinutes();
    const desde = U.addDays(U.weekStart(hoyS), -7 * (semanas - 1));
    const iso = now.toISOString();
    const TASA = [120, 110, 100, 90, 90, 140, 170, 235, 240, 175, 150, 155, 190, 185, 150, 145, 185, 255, 270, 250, 205, 195, 215, 230];
    const vel = h => (h >= 7 && h < 9) || (h >= 17 && h < 19) ? 17 : (h >= 12 && h < 14) ? 23 : (h >= 21 || h < 5) ? 34 : 27;
    const F_DIA = [0.96, 0.93, 1.0, 1.05, 1.22, 1.3, 0.86];
    const ZONAS = ['Centro', 'Col. Palmira', 'Bulevar Morazán', 'Multiplaza', 'UNAH', 'El Trapiche', 'Col. Kennedy', 'Los Próceres', 'Res. Plaza'];
    const plats = state.ajustes.plataformas.length ? state.ajustes.plataformas : ['Uber'];
    const turnos = [], gastos = [];
    let precio = 99.5, odometro = 48200, kmAceite = 3100;
    const g = (fecha, categoria, monto, extra) => gastos.push(Object.assign({ id: U.uid(), fecha, categoria, monto: U.round2(monto), nota: '', demo: true, creado: iso }, extra || {}));
    for (let f = desde; f <= hoyS; f = U.addDays(f, 1)) {
      const di = U.dow(f);
      precio = U.clamp(precio + rand(-0.35, 0.4), 94, 108);
      if (f.slice(8) === '01') g(f, 'telefono', 350, { nota: 'Plan de datos del mes' });
      const descanso = di === 6 ? r() < 0.55 : r() < 0.08;
      if (descanso) { if (di === 6 && r() < 0.5) g(f, 'lavado', Math.round(rand(100, 150) / 10) * 10, { nota: 'Lavado completo' }); continue; }
      const bloques = [];
      if (r() < 0.62) bloques.push([6 * 60 + 15 * Math.floor(rand(0, 4)), rand(150, 210)]);
      if (r() < 0.3) bloques.push([11 * 60 + 30 + 15 * Math.floor(rand(0, 3)), rand(110, 160)]);
      if (r() < 0.84) bloques.push([16 * 60 + 15 * Math.floor(rand(0, 4)), rand(200, 270)]);
      if ((di >= 4 && r() < 0.72) || r() < 0.12) bloques.push([21 * 60 + 15 * Math.floor(rand(0, 3)), rand(170, 250)]);
      let kmDia = 0, fin = -1;
      bloques.sort((a, b) => a[0] - b[0]);
      for (const bl of bloques) {
        const ini0 = Math.max(bl[0], fin + 30), dur0 = Math.round(bl[1] / 5) * 5;
        fin = ini0 + dur0;
        // Cada salida se anota en tramos de 1 a 2 horas (como quien registra en cada pausa).
        let ini = ini0, resto = dur0;
        while (resto > 0) {
          let dur = Math.min(resto, Math.round(rand(60, 115) / 5) * 5);
          if (resto - dur < 35) dur = resto;
          resto -= dur;
          const finT = ini + dur;
          if (f === hoyS && finT > ahoraMin) { ini = finT; continue; }
          let bruto = 0, km = 0;
          for (let m = 0; m < dur; m += 5) { const h = Math.floor(((ini + m) % 1440) / 60); bruto += TASA[h] / 12; km += vel(h) / 12; }
          const hIni = Math.floor((ini % 1440) / 60), x = r();
          let tipo;
          if (x < 0.07) { tipo = 'Aeropuerto'; bruto *= 1.28; km *= 1.35; }
          else if (x < 0.1) { tipo = 'Interurbana'; bruto *= 1.18; km *= 1.6; }
          else if (hIni >= 21 || hIni < 4) tipo = 'Nocturna';
          else if (hIni < 9 && r() < 0.4) tipo = 'Universidad';
          else if (hIni >= 16 && r() < 0.3) tipo = 'Centro comercial';
          else tipo = 'Urbana';
          bruto *= F_DIA[di] * rand(0.82, 1.18);
          const pr = r();
          const plataforma = pr < 0.74 ? plats[0] : pr < 0.94 ? (plats[1] || plats[0]) : (plats[2] || plats[0]);
          const propinas = r() < 0.45 ? Math.round(bruto * rand(0.02, 0.07)) : 0;
          const bonos = (di >= 4 && r() < 0.07) ? Math.round(rand(150, 320) / 10) * 10 : 0;
          const ganancia = Math.max(0, Math.round((bruto - propinas) / 5) * 5);
          const lejos = tipo === 'Aeropuerto' || tipo === 'Interurbana';
          const viajes = Math.max(1, Math.round(dur / 60 * rand(1.5, 2.3) * (lejos ? 0.55 : 1)));
          km = Math.round(km * rand(0.9, 1.1));
          const vm = km / (dur / 60);
          turnos.push({
            id: U.uid(), fecha: f, inicio: U.minToTime(ini), fin: U.minToTime(finT), viajes, ganancia, propinas, bonos, km,
            plataforma, tipoRuta: tipo, zona: tipo === 'Aeropuerto' ? 'Aeropuerto' : pick(ZONAS), trafico: vm < 20 ? 'alto' : vm < 28 ? 'medio' : 'bajo',
            nota: '', demo: true, creado: iso
          });
          kmDia += km;
          ini = finT;
        }
      }
      if (!kmDia) continue;
      odometro += kmDia + Math.round(rand(5, 25));
      kmAceite += kmDia;
      if (r() < 0.8) {
        const vol = Math.round(kmDia / rand(34, 40) * rand(0.95, 1.3) * 10) / 10;
        g(f, 'gasolina', vol * precio, { volumen: vol, precio: U.round2(precio), odometro, nota: r() < 0.3 ? 'Súper' : '' });
      }
      if (r() < 0.5) g(f, 'comida', Math.round(rand(70, 150) / 5) * 5, { nota: 'Almuerzo' });
      if (r() < 0.22) g(f, 'insumos', Math.round(rand(40, 95) / 5) * 5, { nota: 'Agua y dulces para pasajeros' });
      if (r() < 0.1) g(f, 'peajes', Math.round(rand(20, 60) / 5) * 5, { nota: 'Parqueo' });
      if (di === 5 && r() < 0.75) g(f, 'lavado', Math.round(rand(100, 150) / 10) * 10, { nota: 'Lavado' });
      if (kmAceite >= 4800) { kmAceite = 0; g(f, 'mantenimiento', Math.round(rand(1250, 1450) / 10) * 10, { nota: 'Cambio de aceite y filtro', odometro }); }
    }
    const kmTotal = RN.calc.totalKm(state.turnos) + RN.calc.totalKm(turnos);
    const tareas = [
      { titulo: 'Cambio de aceite', nota: 'Aceite 5W-30 y filtro', categoria: 'carro', prioridad: 'alta', recordar: 'km', kmMeta: 5000, kmBase: Math.max(0, kmTotal - 4350), repetir: 'km' },
      { titulo: 'Pagar seguro del carro', categoria: 'pagos', prioridad: 'alta', recordar: 'fecha', fecha: U.addDays(hoyS, 3), hora: '09:00', repetir: 'mensual' },
      { titulo: 'Revisar presión de llantas', categoria: 'carro', prioridad: 'media', recordar: 'fecha', fecha: U.addDays(hoyS, -1), hora: '07:00', repetir: 'semanal' },
      { titulo: 'Renovar permiso de operación', categoria: 'tramites', prioridad: 'media', recordar: 'fecha', fecha: U.addDays(hoyS, 18), hora: '10:00', repetir: 'no' },
      { titulo: 'Comprar ambientador y toallitas', categoria: 'insumos', prioridad: 'baja', recordar: 'ninguno', repetir: 'no', hecho: true, hechoEn: iso }
    ].map(t => Object.assign(limpiarTarea(t), { id: U.uid(), demo: true, creado: iso }));
    state.turnos.push(...turnos);
    state.gastos.push(...gastos);
    state.tareas.push(...tareas);
    log('crear', 'demo', 'Se cargaron datos de ejemplo', turnos.length + ' turnos, ' + gastos.length + ' gastos y ' + tareas.length + ' tareas');
    commit('todo');
    return { turnos: turnos.length, gastos: gastos.length, tareas: tareas.length };
  }

  function extremosFechas() {
    let min = null, max = null;
    for (const x of state.turnos.concat(state.gastos)) { if (!min || x.fecha < min) min = x.fecha; if (!max || x.fecha > max) max = x.fecha; }
    return { min, max };
  }

  RN.store = {
    KEY, CATEGORIAS, CATEGORIAS_TAREA, defaults, load, save, get, on, log,
    limpiarTurno, limpiarGasto, limpiarTarea, guardar, borrar, restaurar,
    setPerfil, setAjustes, setLista, setColumnas, categoria, nombreCategoria,
    iniciarTurno, terminarTurno, cancelarTurno, completarTarea, siguienteFecha, totalKm,
    avisado, agregarAviso, marcarAvisos, borrarAvisos,
    exportar, importar, registrarRespaldo, borrarTodo, tamano, hayDemo, borrarDemo, generarDemo, extremosFechas,
    get soloMemoria() { return soloMemoria; }, get avisoCorrupto() { return avisoCorrupto; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = RN.store;
})(typeof window !== 'undefined' ? window : globalThis);
