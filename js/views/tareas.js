/* Ruta Neta — Tareas (cosas por hacer con aviso por fecha o por km) y bandeja de avisos. */
(function (root) {
  'use strict';
  const RN = root.RN;
  const U = RN.util, S = RN.store, ui = RN.ui;
  const esc = U.esc;
  const est = { verHechas: false };

  function estadoTarea(t, kmAhora, hoyS) {
    if (t.hecho) return { grupo: 'hechas', txt: 'Hecha ' + (t.hechoEn ? U.haceCuanto(t.hechoEn) : '') };
    if (t.recordar === 'fecha' && t.fecha) {
      const g = t.fecha < hoyS ? 'vencidas' : t.fecha === hoyS ? 'hoy' : 'proximas';
      const dias = U.daysBetween(hoyS, t.fecha);
      const cuando = dias === 0 ? 'Hoy' : dias === 1 ? 'Mañana' : dias === -1 ? 'Ayer' : dias < 0 ? 'Hace ' + (-dias) + ' días' : U.cap(U.fecha(t.fecha, 'media'));
      return { grupo: g, txt: cuando + (t.hora ? ' · ' + U.hora(t.hora) : '') };
    }
    if (t.recordar === 'km' && t.kmMeta) {
      const hecho = Math.max(0, kmAhora - (t.kmBase || 0));
      return { grupo: hecho >= t.kmMeta ? 'vencidas' : 'km', txt: U.num(hecho) + ' de ' + U.num(t.kmMeta) + ' km', p: hecho / t.kmMeta };
    }
    return { grupo: 'sin', txt: 'Sin aviso' };
  }
  const REP_TXT = { diaria: 'cada día', semanal: 'cada semana', mensual: 'cada mes', km: 'se repite' };

  function itemTarea(t, kmAhora, compacto) {
    const e = estadoTarea(t, kmAhora, U.hoy());
    const cat = S.CATEGORIAS_TAREA.find(c => c.v === t.categoria);
    return '<li class="li task' + (t.hecho ? ' done' : '') + (e.grupo === 'vencidas' ? ' late' : '') + '" data-tarea="' + esc(t.id) + '">' +
      '<button type="button" class="check-btn" data-check="' + esc(t.id) + '" aria-label="' + (t.hecho ? 'Marcar como pendiente' : 'Marcar como hecha') + '" aria-pressed="' + t.hecho + '">' + ui.icon('check') + '</button>' +
      '<div class="li-t"><b>' + esc(t.titulo) + '</b><small>' + (e.grupo === 'vencidas' ? ui.icon('alert', 'xs') : '') + esc(e.txt) +
      (t.repetir && t.repetir !== 'no' && !t.hecho ? ' · ' + ui.icon('repeat', 'xs') + esc(REP_TXT[t.repetir] || '') : '') +
      (!compacto && cat ? ' · ' + esc(cat.l) : '') + '</small>' +
      (e.p != null && !t.hecho ? '<span class="km-bar"><i style="width:' + Math.min(100, e.p * 100).toFixed(1) + '%"></i></span>' : '') + '</div>' +
      (!compacto ? '<span class="prio ' + t.prioridad + '">' + (t.prioridad === 'alta' ? ui.icon('alert', 'xs') : '') + esc(U.cap(t.prioridad)) + '</span>' : '') + '</li>';
  }

  function completar(id) {
    const t = S.get().tareas.find(x => x.id === id);
    if (!t) return;
    if (t.hecho) { S.completarTarea(id, false); ui.toast('Tarea pendiente otra vez'); return; }
    const sig = S.completarTarea(id, true);
    ui.toast(sig ? 'Hecha. La próxima queda ' + (sig.recordar === 'km' ? 'en ' + U.num(sig.kmMeta) + ' km' : 'para el ' + U.fecha(sig.fecha, 'media')) : 'Tarea completada',
      { accion: 'Deshacer', alAccion: () => { S.completarTarea(id, false); if (sig) S.borrar('tareas', sig.id); } });
  }

  function renderTareas(el) {
    const s = S.get(), kmAhora = RN.calc.totalKm(s.turnos), hoyS = U.hoy();
    const grupos = { vencidas: [], hoy: [], proximas: [], km: [], sin: [], hechas: [] };
    s.tareas.forEach(t => grupos[estadoTarea(t, kmAhora, hoyS).grupo].push(t));
    grupos.proximas.sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
    grupos.vencidas.sort((a, b) => (a.fecha || '').localeCompare(b.fecha || ''));
    grupos.km.sort((a, b) => estadoTarea(b, kmAhora, hoyS).p - estadoTarea(a, kmAhora, hoyS).p);
    grupos.hechas.sort((a, b) => (b.hechoEn || '').localeCompare(a.hechoEn || ''));
    const sec = (titulo, lista, cls) => lista.length ? '<section class="card task-sec ' + (cls || '') + '"><div class="card-head"><h2>' + esc(titulo) + ' <span class="count">' + lista.length + '</span></h2></div><ul class="list">' + lista.map(t => itemTarea(t, kmAhora)).join('') + '</ul></section>' : '';
    const pendientes = s.tareas.filter(t => !t.hecho).length;
    let h = '<div class="page-head"><a href="#/mas" class="back" aria-label="Volver a Más">' + ui.icon('chevron-left') + '</a><h1>Tareas</h1><button class="btn primary sm" data-act="nueva">' + ui.icon('plus') + '<span>Nueva</span></button></div>' +
      '<p class="muted">' + (pendientes ? pendientes + ' pendiente' + (pendientes === 1 ? '' : 's') + '. ' : 'Todo al día. ') + 'Los avisos salen en la campana' + (s.ajustes.notif.activas ? ' y como notificación.' : '; activa las notificaciones en Más → Notificaciones.') + '</p>';
    if (!s.tareas.length) h += '<div class="card">' + ui.vacio('check-square', 'Sin tareas todavía', 'Anota cambios de aceite, pagos, trámites o compras. Te aviso por fecha o cuando recorras cierta cantidad de km.', '<button class="btn primary" data-act="nueva">' + ui.icon('plus') + '<span>Nueva tarea</span></button>') + '</div>';
    h += sec('Vencidas o ya toca', grupos.vencidas, 'late') + sec('Hoy', grupos.hoy) + sec('Próximas', grupos.proximas) + sec('Por kilometraje', grupos.km) + sec('Sin aviso', grupos.sin);
    if (grupos.hechas.length) {
      h += '<button class="btn ghost wide" data-act="hechas">' + ui.icon(est.verHechas ? 'chevron-down' : 'chevron-right') + '<span>' + (est.verHechas ? 'Ocultar' : 'Ver') + ' hechas (' + grupos.hechas.length + ')</span></button>';
      if (est.verHechas) h += sec('Hechas', grupos.hechas.slice(0, 50), 'muted-sec');
    }
    el.innerHTML = h;
    el.onclick = e => {
      const c = e.target.closest('[data-check]');
      if (c) { completar(c.dataset.check); return; }
      const b = e.target.closest('[data-act]');
      if (b) { if (b.dataset.act === 'nueva') RN.forms.tarea(); else { est.verHechas = !est.verHechas; renderTareas(el); } return; }
      const t = e.target.closest('[data-tarea]');
      if (t) { const x = S.get().tareas.find(y => y.id === t.dataset.tarea); if (x) RN.forms.tarea(x); }
    };
  }

  function renderAvisos(el) {
    const s = S.get();
    const lista = s.avisos;
    const noLeidos = lista.filter(a => !a.leido).length;
    let h = '<div class="page-head"><a href="#/mas" class="back" aria-label="Volver a Más">' + ui.icon('chevron-left') + '</a><h1>Avisos</h1></div>' +
      '<div class="toolbar"><button class="tool" data-act="leidos"' + (noLeidos ? '' : ' disabled') + '>' + ui.icon('check') + '<span>Marcar todo como leído</span></button><button class="tool" data-act="borrar"' + (lista.some(a => a.leido) ? '' : ' disabled') + '>' + ui.icon('trash') + '<span>Borrar leídos</span></button><a class="tool" href="#/mas/notificaciones">' + ui.icon('settings') + '<span>Configurar</span></a></div>';
    if (!lista.length) h += '<div class="card">' + ui.vacio('bell', 'Sin avisos', 'Aquí aparecen tus tareas por vencer, metas cumplidas, reportes listos, gasolina fuera de lo normal y recordatorios.') + '</div>';
    else h += '<section class="card"><ul class="list">' + lista.map(a => '<li class="li tap' + (a.leido ? ' read' : '') + '" data-aviso="' + esc(a.id) + '" tabindex="0">' + ui.icon(RN.views.inicio.iconoAviso(a.tipo), 'li-i') +
      '<div class="li-t"><b>' + (a.leido ? '' : '<i class="dot" aria-label="Nuevo"></i>') + esc(a.titulo) + '</b><small>' + esc(a.texto) + '</small><small class="when">' + esc(U.haceCuanto(a.fecha)) + '</small></div></li>').join('') + '</ul></section>';
    el.innerHTML = h;
    el.onclick = e => {
      const b = e.target.closest('[data-act]');
      if (b) { if (b.dataset.act === 'leidos') S.marcarAvisos('todos'); else S.borrarAvisos(true); return; }
      const av = e.target.closest('[data-aviso]');
      if (av) { const x = S.get().avisos.find(y => y.id === av.dataset.aviso); if (x) { S.marcarAvisos([x.id]); if (x.ruta && x.ruta !== '#/mas/avisos') location.hash = x.ruta; } }
    };
  }

  RN.views = RN.views || {};
  RN.views.tareas = { renderTareas, renderAvisos, itemTarea, completar, estadoTarea };
})(typeof window !== 'undefined' ? window : globalThis);
