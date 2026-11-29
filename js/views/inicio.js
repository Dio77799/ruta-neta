/* Ruta Neta — Inicio: saludo, neto de hoy, semana, mes, metas, cronómetro, mejor franja, avisos y tareas. */
(function (root) {
  'use strict';
  const RN = root.RN;
  const U = RN.util, S = RN.store, C = RN.calc, ui = RN.ui, CH = RN.charts;
  const esc = U.esc;
  let relojTimer = null;

  function frase(s, hoyR, metaDia, now) {
    const h = now.getHours();
    if (s.turnoActivo) return 'Tienes un turno en curso. ¡Maneja con cuidado!';
    if (!s.turnos.length) return 'Registra tu primer turno y la app empieza a medir por ti.';
    if (metaDia > 0 && hoyR.turnos) {
      const p = hoyR.neto / metaDia;
      return p >= 1 ? '¡Ya cumpliste tu meta de hoy! Lo que sigue es extra.' : 'Llevas el ' + U.pct(p) + ' de tu meta de hoy. Faltan ' + U.money0(metaDia - hoyR.neto) + '.';
    }
    if (hoyR.turnos) return 'Hoy llevas ' + U.dur(hoyR.minutos) + ' de trabajo y ' + hoyR.viajes + ' viaje' + (hoyR.viajes === 1 ? '' : 's') + '.';
    return h < 5 ? '¿Turno de madrugada? Maneja con cuidado.' : h < 12 ? 'Que tengas un buen turno hoy.' : h < 19 ? 'Cuando termines, anota tu turno para medirlo.' : '¿Trabajaste hoy? Anótalo antes de dormir.';
  }

  function render(el) {
    const s = S.get(), A = s.ajustes, now = new Date(), hoyS = U.hoy(now);
    const nombre = (s.perfil.nombre || '').split(' ')[0];
    const R = (f, t) => C.analizar(s.turnos, s.gastos, { from: f, to: t }).resumen;
    const hoyR = R(hoyS, hoyS);
    const ws = U.weekStart(hoyS), we = U.weekEnd(hoyS);
    const semR = R(ws, we);
    const pAnt = C.periodoAnterior(ws, we, 'semana', hoyS);
    const semP = R(pAnt.from, pAnt.to);
    const dSem = C.variaciones(semR, semP, ['neto']).neto;
    const proy = C.proyeccionMes(s.turnos, s.gastos, hoyS, +A.metas.mensual || 0);
    const metaDia = +A.metas.diaria || 0, metaSem = +A.metas.semanal || 0;
    const serieSem = C.serie(C.analizar(s.turnos, s.gastos, { from: ws, to: we }), ws, we, 'dia');
    const a30 = C.analizar(s.turnos, s.gastos, { from: U.addDays(hoyS, -29), to: hoyS });
    const perfil = C.perfilHorario(a30.turnos);
    const mejores = C.noSolapadas(C.franjas(perfil, A.franjaHoras || 2), 2);
    const semanal = C.perfilSemanal(a30.turnos).filter(d => d.dias > 0).sort((a, b) => b.porDia - a.porDia);
    const rutas = C.porCampo(a30.turnos, 'tipoRuta').filter(r => r.horas >= 1.5).sort((a, b) => b.porHora - a.porHora);
    const avisos = s.avisos.filter(a => !a.leido).slice(0, 3);
    const kmAhora = C.totalKm(s.turnos);
    const tareas = s.tareas.filter(t => !t.hecho && t.recordar !== 'ninguno').sort((a, b) => claveTarea(a, kmAhora) < claveTarea(b, kmAhora) ? -1 : 1).slice(0, 3);
    const ultimos = s.turnos.slice().sort((a, b) => (b.fecha + b.inicio) < (a.fecha + a.inicio) ? -1 : 1).slice(0, 4);

    let h = '<section class="greet"><p class="greet-date">' + esc(U.cap(U.fecha(hoyS, 'larga'))) + '</p><h1>' + esc(U.saludo(now)) + ', ' + esc(nombre) + '</h1><p class="greet-sub">' + esc(frase(s, hoyR, metaDia, now)) + '</p></section>';

    if (!s.turnos.length && !s.gastos.length) {
      h += '<section class="card">' + ui.vacio('route', 'Empieza por tu primer turno', 'Anota la hora de inicio y fin, los viajes y lo que te pagó la app. Con eso ya ves tu ganancia por hora.',
        '<button class="btn primary" data-act="turno">' + ui.icon('plus') + '<span>Registrar turno</span></button><button class="btn ghost" data-act="crono">' + ui.icon('play') + '<span>Iniciar cronómetro</span></button><button class="btn ghost" data-act="demo">' + ui.icon('sparkles') + '<span>Ver con datos de ejemplo</span></button>') + '</section>';
      el.innerHTML = h;
      enlazar(el);
      return;
    }

    if (s.turnoActivo) {
      h += '<section class="card live"><div class="live-dot" aria-hidden="true"></div><div class="live-txt"><b>Turno en curso</b><span>Desde las ' + esc(U.hora(s.turnoActivo.inicio)) + ' · <span data-reloj>' + esc(U.dur(minutosCrono(s.turnoActivo, now))) + '</span></span></div>' +
        '<button class="btn primary sm" data-act="terminar">' + ui.icon('stop') + '<span>Terminar</span></button><button class="icon-btn" data-act="cancelar-crono" aria-label="Cancelar turno">' + ui.icon('x') + '</button></section>';
    }

    // Héroe: neto de hoy
    h += '<div class="dash"><section class="card hero">' +
      '<div class="hero-top"><span class="eyebrow">Neto de hoy</span>' + (metaDia > 0 ? '<div class="hero-ring" title="Meta del día">' + CH.anillo(hoyR.neto / metaDia, 58, 6) + '<span>' + esc(U.pct(Math.max(0, hoyR.neto) / metaDia)) + '</span></div>' : '') + '</div>' +
      '<div class="hero-num">' + esc(U.money(hoyR.neto)) + '</div>' +
      '<div class="hero-sub">Bruto ' + esc(U.money(hoyR.bruto)) + ' · gasolina ' + esc(U.money(hoyR.gasolina)) + ' · otros ' + esc(U.money(hoyR.otros)) + '</div>' +
      '<div class="hero-stats">' +
      '<div><small>Horas</small><b>' + esc(hoyR.minutos ? U.dur(hoyR.minutos) : '0 h') + '</b></div>' +
      '<div><small>Viajes</small><b>' + esc(U.num(hoyR.viajes)) + '</b></div>' +
      '<div><small>Neto por hora</small><b>' + esc(hoyR.porHoraNeto != null ? U.money0(hoyR.porHoraNeto) : '—') + '</b></div>' +
      '<div><small>Km</small><b>' + esc(U.num(hoyR.km)) + '</b></div></div>' +
      (!s.turnoActivo ? '<div class="hero-actions"><button class="btn on-hero" data-act="turno">' + ui.icon('plus') + '<span>Turno</span></button><button class="btn on-hero ghost" data-act="crono">' + ui.icon('play') + '<span>Cronómetro</span></button><button class="btn on-hero ghost" data-act="gasolina">' + ui.icon('fuel') + '<span>Gasolina</span></button></div>' : '') +
      '</section>';

    // Semana
    const valsSem = serieSem.map(r => (r.turnos || r.nGastos) ? r.neto : null);
    const iHoy = serieSem.findIndex(r => r.key === hoyS);
    h += '<section class="card"><div class="card-head"><h2>Esta semana</h2><a href="#/reportes" class="link">Reporte ' + ui.icon('chevron-right', 'xs') + '</a></div>' +
      '<div class="kv-big"><b>' + esc(U.money(semR.neto)) + '</b><span>netos' + (semR.dias ? ' en ' + semR.dias + ' día' + (semR.dias === 1 ? '' : 's') : '') + '</span></div>' +
      (dSem != null ? '<p class="delta-line ' + (dSem >= 0 ? 'up' : 'down') + '">' + ui.icon(dSem >= 0 ? 'arrow-up' : 'arrow-down', 'xs') + esc(U.signedPct(dSem)) + ' <span>vs los mismos días de la semana pasada</span></p>' : '') +
      '<div class="mini-chart" data-chart="semana"></div>' +
      (metaSem > 0 ? '<div class="meta-row"><span>Meta ' + esc(U.money0(metaSem)) + '</span><b>' + esc(U.pct(Math.max(0, semR.neto) / metaSem)) + '</b></div>' + CH.meta(semR.neto / metaSem) : '') +
      '</section>';

    // Mes
    h += '<section class="card"><div class="card-head"><h2>' + esc(U.mesNombre(hoyS)) + '</h2><a href="#/graficos" class="link">Gráficos ' + ui.icon('chevron-right', 'xs') + '</a></div>' +
      '<div class="kv-big"><b>' + esc(U.money(proy.neto)) + '</b><span>netos hasta hoy</span></div>' +
      '<div class="mini-stats"><div><small>Proyección del mes</small><b>' + esc(U.money0(proy.proyeccion)) + '</b></div><div><small>Días trabajados</small><b>' + proy.dias + ' de ' + proy.transcurridos + '</b></div></div>' +
      (proy.meta > 0 ? '<div class="meta-row"><span>Meta ' + esc(U.money0(proy.meta)) + '</span><b>' + esc(U.pct(Math.max(0, proy.progreso))) + '</b></div>' + CH.meta(proy.progreso) +
        (proy.falta > 0 && proy.porDia ? '<p class="hint">Para llegar necesitas ' + esc(U.money0(proy.porDia)) + (proy.restantes === 1 ? ' netos en el día que queda.' : ' netos por día en los ' + proy.restantes + ' días que quedan.') + '</p>' : proy.falta === 0 ? '<p class="hint good-t">' + ui.icon('check', 'xs') + ' ¡Meta del mes cumplida!</p>' : '') :
        '<p class="hint"><a href="#/mas/metas" class="link">Ponte una meta mensual</a> y te digo cuánto te falta por día.</p>') +
      '</section></div>';

    // Lo que dicen tus datos
    if (mejores.length || semanal.length) {
      h += '<section class="card insight"><div class="card-head"><h2>' + ui.icon('sparkles') + ' Lo que dicen tus datos</h2><span class="muted small">últimos 30 días</span></div><div class="insight-grid">';
      if (mejores[0]) h += '<div class="ins"><small>Tu mejor franja</small><b>' + esc(U.franja(mejores[0].desde, mejores[0].hasta)) + '</b><span>' + esc(U.money0(mejores[0].porHora)) + ' por hora</span></div>';
      if (semanal[0]) h += '<div class="ins"><small>Tu mejor día</small><b>' + esc(semanal[0].nombre) + '</b><span>' + esc(U.money0(semanal[0].porDia)) + ' brutos por día</span></div>';
      if (rutas[0]) h += '<div class="ins"><small>Ruta más rentable</small><b>' + esc(rutas[0].nombre) + '</b><span>' + esc(U.money0(rutas[0].porHora)) + ' por hora</span></div>';
      if (a30.resumen.rendimiento) h += '<div class="ins"><small>Rendimiento</small><b>' + esc(U.num(a30.resumen.rendimiento, 1)) + ' km/' + esc(U.unidadVol()) + '</b><span>gasolina: ' + esc(U.pct(a30.resumen.pctGasolina)) + ' del bruto</span></div>';
      h += '</div><a class="btn ghost wide" href="#/graficos">' + ui.icon('chart') + '<span>Ver todos los gráficos</span></a></section>';
    }

    // Avisos y tareas
    h += '<div class="dash two">';
    h += '<section class="card"><div class="card-head"><h2>Avisos</h2><a href="#/mas/avisos" class="link">Todos ' + ui.icon('chevron-right', 'xs') + '</a></div>' +
      (avisos.length ? '<ul class="list">' + avisos.map(a => '<li class="li" data-aviso="' + esc(a.id) + '">' + ui.icon(iconoAviso(a.tipo), 'li-i') + '<div class="li-t"><b>' + esc(a.titulo) + '</b><small>' + esc(a.texto) + '</small></div></li>').join('') + '</ul>' : '<p class="muted small">Sin avisos nuevos. ' + ui.icon('check', 'xs') + '</p>') +
      '</section>';
    h += '<section class="card"><div class="card-head"><h2>Por hacer</h2><a href="#/mas/tareas" class="link">Todas ' + ui.icon('chevron-right', 'xs') + '</a></div>' +
      (tareas.length ? '<ul class="list">' + tareas.map(t => RN.views.tareas.itemTarea(t, kmAhora, true)).join('') + '</ul>' : '<p class="muted small">Nada pendiente con aviso.</p>') +
      '<button class="btn ghost wide sm" data-act="tarea">' + ui.icon('plus') + '<span>Nueva tarea</span></button></section>';
    h += '</div>';

    // Últimos turnos
    if (ultimos.length) {
      h += '<section class="card"><div class="card-head"><h2>Últimos turnos</h2><a href="#/datos" class="link">Ver datos ' + ui.icon('chevron-right', 'xs') + '</a></div><ul class="list">' +
        ultimos.map(t => '<li class="li tap" data-turno="' + esc(t.id) + '"><div class="li-t"><b>' + esc(U.cap(U.fecha(t.fecha, 'media'))) + ' · ' + esc(U.hora(t.inicio)) + '–' + esc(U.hora(t.fin)) + '</b><small>' +
          esc([t.tipoRuta, t.plataforma, t.viajes ? t.viajes + ' viajes' : ''].filter(Boolean).join(' · ')) + '</small></div><div class="li-v"><b>' + esc(U.money(C.bruto(t))) + '</b><small>' +
          esc(C.durMin(t) ? U.money0(C.bruto(t) / (C.durMin(t) / 60)) + '/h' : '') + '</small></div></li>').join('') + '</ul></section>';
    }
    el.innerHTML = h;

    const mc = el.querySelector('[data-chart=semana]');
    if (mc) CH.montar(mc, 'barras', {
      mini: true, alto: 92, titulo: 'Neto por día de esta semana', etiquetas: U.DIAS_CORTOS.map(d => d.charAt(0)), valores: valsSem,
      resaltar: iHoy >= 0 ? [iHoy] : [], fmt: v => v == null ? 'Sin registros' : U.money(v), fmtCorto: U.money0,
      tips: serieSem.map((r, i) => [valsSem[i] == null ? 'Sin registros' : U.money(r.neto) + ' netos', U.cap(U.fecha(r.key, 'media')) + (r.minutos ? ' · ' + U.dur(r.minutos) : '')])
    });
    enlazar(el);
    clearInterval(relojTimer);
    if (s.turnoActivo) relojTimer = setInterval(() => {
      const r = el.querySelector('[data-reloj]');
      if (!r || !S.get().turnoActivo) { clearInterval(relojTimer); return; }
      r.textContent = U.dur(minutosCrono(S.get().turnoActivo, new Date()));
    }, 20000);
  }

  function minutosCrono(ta, now) { return Math.max(0, Math.round((now - new Date(ta.desde)) / 60000)); }
  function claveTarea(t, km) {
    if (t.recordar === 'fecha') return '1' + (t.fecha || '9999') + (t.hora || '');
    if (t.recordar === 'km') return '2' + String(Math.max(0, t.kmMeta - (km - (t.kmBase || 0)))).padStart(8, '0');
    return '3';
  }
  function iconoAviso(tipo) { return { tarea: 'check-square', registro: 'edit', meta: 'target', reporte: 'file', gasolina: 'fuel', respaldo: 'database', descanso: 'coffee' }[tipo] || 'bell'; }

  function enlazar(el) {
    el.onclick = async e => {
      const b = e.target.closest('[data-act]');
      if (b) {
        const a = b.dataset.act;
        if (a === 'demo') { S.generarDemo(); ui.toast('Datos de ejemplo cargados'); return; }
        if (a === 'cancelar-crono') { if (await ui.confirmar('¿Cancelar el turno en curso?', 'No se guardará nada de este turno.', { ok: 'Cancelar turno', cancelar: 'Seguir', peligro: true })) S.cancelarTurno(); return; }
        RN.forms.accion(a);
        return;
      }
      const t = e.target.closest('[data-turno]');
      if (t) { const x = S.get().turnos.find(y => y.id === t.dataset.turno); if (x) RN.forms.turno(x); return; }
      const av = e.target.closest('[data-aviso]');
      if (av) { const x = S.get().avisos.find(y => y.id === av.dataset.aviso); if (x) { S.marcarAvisos([x.id]); location.hash = x.ruta || '#/mas/avisos'; } return; }
      const tk = e.target.closest('[data-check]');
      if (tk) { RN.views.tareas.completar(tk.dataset.check); return; }
      const ta = e.target.closest('[data-tarea]');
      if (ta) { const x = S.get().tareas.find(y => y.id === ta.dataset.tarea); if (x) RN.forms.tarea(x); }
    };
  }

  RN.views = RN.views || {};
  RN.views.inicio = { render, iconoAviso };
})(typeof window !== 'undefined' ? window : globalThis);
