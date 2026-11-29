/* Ruta Neta — avisos. Revisa reglas cada minuto mientras la app está abierta y deja avisos en la
   bandeja interna; si el usuario dio permiso, también lanza la notificación del sistema.
   Nota honesta: una app web no puede despertar sola con la app cerrada sin un servidor de push;
   para eso está la versión empaquetada (ver Guía → Publicar). */
(function (root) {
  'use strict';
  const RN = root.RN = root.RN || {};
  const U = RN.util, C = RN.calc, S = RN.store;
  let timer = null;

  // En la app de Android (Capacitor) se usan las notificaciones nativas.
  const LN = root.Capacitor && root.Capacitor.isNativePlatform && root.Capacitor.isNativePlatform() && root.Capacitor.Plugins ? root.Capacitor.Plugins.LocalNotifications : null;
  let permNativo = 'default';
  const traducir = p => p === 'granted' ? 'granted' : p === 'denied' ? 'denied' : 'default';
  if (LN) {
    LN.checkPermissions().then(r => { permNativo = traducir(r.display); }).catch(() => {});
    LN.addListener('localNotificationActionPerformed', e => {
      const ruta = e && e.notification && e.notification.extra && e.notification.extra.ruta;
      if (ruta) location.hash = ruta;
    });
  }
  let idNativo = Date.now() % 100000;

  function soporte() { return !!LN || typeof Notification !== 'undefined'; }
  function estado() { if (LN) return permNativo; return soporte() ? Notification.permission : 'no-soportado'; }
  async function pedirPermiso() {
    if (!soporte()) return 'no-soportado';
    if (LN) { try { permNativo = traducir((await LN.requestPermissions()).display); } catch (e) { /* queda como estaba */ } return permNativo; }
    try { return await Notification.requestPermission(); } catch (e) { return Notification.permission; }
  }
  async function sistema(titulo, cuerpo, ruta, clave) {
    const A = S.get().ajustes;
    if (!A.notif.activas || estado() !== 'granted') return false;
    if (LN) {
      try { await LN.schedule({ notifications: [{ id: ++idNativo, title: titulo, body: cuerpo, extra: { ruta: ruta || '#/inicio' } }] }); return true; } catch (e) { return false; }
    }
    const opts = { body: cuerpo, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: clave || undefined, data: { ruta: ruta || '#/inicio' } };
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification(titulo, opts);
      } else {
        const n = new Notification(titulo, opts);
        n.onclick = () => { root.focus(); location.hash = opts.data.ruta; n.close(); };
      }
      return true;
    } catch (e) { return false; }
  }

  function nuevo(lista, clave, tipo, titulo, texto, ruta) {
    if (S.avisado(clave) || lista.some(a => a.clave === clave)) return;
    lista.push({ clave, tipo, titulo, texto, ruta });
  }

  // Devuelve los avisos que tocan ahora (sin guardarlos). Separado para poder probarlo.
  function evaluar(s, now) {
    now = now || new Date();
    const n = s.ajustes.notif, metas = s.ajustes.metas;
    const hoyS = U.hoy(now), hhmm = U.horaActual(now), out = [];
    // Tareas
    if (n.tareas) {
      const km = C.totalKm(s.turnos);
      const manana = U.addDays(hoyS, 1);
      for (const t of s.tareas) {
        if (t.hecho) continue;
        if (t.recordar === 'fecha' && t.fecha) {
          const venc = t.fecha + ' ' + (t.hora || '09:00');
          if (hoyS + ' ' + hhmm >= venc) nuevo(out, 'tv-' + t.id + '-' + t.fecha, 'tarea', t.fecha < hoyS ? 'Tarea vencida' : 'Tarea para hoy', t.titulo + (t.fecha < hoyS ? ' · era para el ' + U.fecha(t.fecha, 'media') : ' · ' + (t.hora ? U.hora(t.hora) : 'hoy')), '#/mas/tareas');
          else if (t.fecha === manana && hhmm >= '18:00') nuevo(out, 'tm-' + t.id + '-' + t.fecha, 'tarea', 'Mañana', t.titulo + (t.hora ? ' · ' + U.hora(t.hora) : ''), '#/mas/tareas');
        }
        if (t.recordar === 'km' && t.kmMeta > 0) {
          const hecho = km - (t.kmBase || 0);
          if (hecho >= t.kmMeta) nuevo(out, 'tk-' + t.id + '-' + t.kmBase, 'tarea', 'Ya toca: ' + t.titulo, 'Recorriste ' + U.num(hecho) + ' km de los ' + U.num(t.kmMeta) + ' que marcaste.', '#/mas/tareas');
          else if (hecho >= t.kmMeta * 0.9) nuevo(out, 'tk9-' + t.id + '-' + t.kmBase, 'tarea', 'Pronto: ' + t.titulo, 'Faltan ' + U.num(t.kmMeta - hecho) + ' km.', '#/mas/tareas');
        }
      }
    }
    const turnosHoy = s.turnos.filter(t => t.fecha === hoyS);
    // Recordatorio de registrar el día
    if (n.recordatorio && hhmm >= (n.horaRecordatorio || '21:00') && !turnosHoy.length && s.turnos.length && !s.turnoActivo) {
      nuevo(out, 'reg-' + hoyS, 'registro', '¿Trabajaste hoy?', 'Anota tus turnos para que tus reportes salgan completos.', '#/inicio');
    }
    // Metas
    if (n.metas) {
      const neto = (from, to) => C.analizar(s.turnos, s.gastos, { from, to }).resumen.neto;
      if (metas.diaria > 0 && turnosHoy.length && neto(hoyS, hoyS) >= metas.diaria) nuevo(out, 'md-' + hoyS, 'meta', '¡Meta del día cumplida!', 'Llevas ' + U.money0(neto(hoyS, hoyS)) + ' netos hoy.', '#/inicio');
      const ws = U.weekStart(hoyS);
      if (metas.semanal > 0 && neto(ws, hoyS) >= metas.semanal) nuevo(out, 'ms-' + ws, 'meta', '¡Meta de la semana cumplida!', U.money0(neto(ws, hoyS)) + ' netos esta semana.', '#/reportes');
      const ms = U.monthStart(hoyS);
      if (metas.mensual > 0 && neto(ms, hoyS) >= metas.mensual) nuevo(out, 'mm-' + ms.slice(0, 7), 'meta', '¡Meta del mes cumplida!', U.money0(neto(ms, hoyS)) + ' netos este mes.', '#/reportes');
    }
    // Reportes listos: domingo desde las 8 p. m. (o lunes) la semana; último día desde las 8 p. m. (o día 1) el mes.
    if (n.reportes) {
      const dw = U.dow(hoyS);
      let semana = null;
      if (dw === 6 && hhmm >= '20:00') semana = U.weekStart(hoyS);
      if (dw === 0) semana = U.addDays(hoyS, -7);
      if (semana && s.turnos.some(t => t.fecha >= semana && t.fecha <= U.addDays(semana, 6))) {
        nuevo(out, 'rs-' + semana, 'reporte', 'Tu reporte semanal está listo', 'Semana ' + U.rango(semana, U.addDays(semana, 6)) + '. Míralo o descárgalo en PDF.', '#/reportes?tipo=semanal&f=' + semana);
      }
      let mes = null;
      if (hoyS === U.monthEnd(hoyS) && hhmm >= '20:00') mes = U.monthStart(hoyS);
      if (hoyS.slice(8) === '01') mes = U.addMonths(hoyS, -1);
      if (mes && s.turnos.some(t => t.fecha.slice(0, 7) === mes.slice(0, 7))) {
        nuevo(out, 'rm-' + mes.slice(0, 7), 'reporte', 'Tu reporte mensual está listo', U.mesNombre(mes) + '. Míralo o descárgalo en PDF.', '#/reportes?tipo=mensual&f=' + mes);
      }
    }
    // Gasolina: gasto fuera de lo normal o subida del precio
    if (n.gasolina) {
      const gas = s.gastos.filter(g => g.categoria === 'gasolina').sort((a, b) => (a.fecha + (a.creado || '')) < (b.fecha + (b.creado || '')) ? -1 : 1);
      const ult = gas[gas.length - 1];
      if (ult && ult.fecha >= U.addDays(hoyS, -2) && gas.length >= 6) {
        const prev = gas.slice(-21, -1).map(g => g.monto);
        const st = C.estadisticas(prev);
        if (st && st.sd > 0 && ult.monto > st.media + 2 * st.sd) nuevo(out, 'gi-' + ult.id, 'gasolina', 'Gasto de gasolina fuera de lo normal', U.money0(ult.monto) + ' el ' + U.fecha(ult.fecha, 'media') + '; lo usual es ' + U.money0(st.media) + '.', '#/datos?tab=gastos');
        const conPrecio = gas.filter(g => g.precio > 0);
        if (conPrecio.length >= 2) {
          const a = conPrecio[conPrecio.length - 2], b = conPrecio[conPrecio.length - 1];
          if (b.id === ult.id && b.precio > a.precio * 1.05) nuevo(out, 'gp-' + b.id, 'gasolina', 'Subió el precio de la gasolina', U.money(b.precio) + ' por ' + U.nombreVol(false) + ' (antes ' + U.money(a.precio) + ').', '#/datos?tab=gastos');
        }
      }
    }
    // Respaldo
    if (n.respaldo && s.turnos.length >= 20) {
      const ult = s.meta.ultimoRespaldo ? U.hoy(new Date(s.meta.ultimoRespaldo)) : null;
      if (!ult || U.daysBetween(ult, hoyS) >= 7) nuevo(out, 'bk-' + U.weekStart(hoyS), 'respaldo', 'Haz un respaldo', 'Tus datos viven solo en este teléfono. Descarga una copia por si lo cambias o se borra el navegador.', '#/mas/respaldo');
    }
    // Descanso
    if (n.descanso) {
      const r = C.racha(s.turnos, hoyS);
      if (r >= 7) nuevo(out, 'dz-' + hoyS, 'descanso', 'Llevas ' + r + ' días seguidos trabajando', 'Un día de descanso también cuida tu rendimiento.', '#/graficos');
      const minHoy = U.sum(turnosHoy, t => C.durMin(t));
      if (minHoy >= 600) nuevo(out, 'hl-' + hoyS, 'descanso', 'Llevas ' + U.dur(minHoy) + ' hoy', 'Toma una pausa: el cansancio también cuesta.', '#/inicio');
    }
    return out;
  }

  async function revisar(now) {
    const s = S.get();
    if (!s.perfil) return [];
    const lista = evaluar(s, now);
    const agregados = [];
    for (const a of lista) { const av = S.agregarAviso(a); if (av) agregados.push(av); }
    for (const a of agregados.slice(0, 3)) await sistema(a.titulo, a.texto, a.ruta, a.clave);
    return agregados;
  }
  function iniciar() {
    clearInterval(timer);
    setTimeout(() => revisar(), 1500);
    timer = setInterval(() => revisar(), 60000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') revisar(); });
  }
  function probar() { return sistema('Ruta Neta', 'Así se verán tus avisos.', '#/mas/avisos', 'prueba-' + Date.now()); }

  RN.notify = { soporte, estado, pedirPermiso, evaluar, revisar, iniciar, probar, sistema };
})(typeof window !== 'undefined' ? window : globalThis);
