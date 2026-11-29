/* Ruta Neta — Más: perfil, menú y despacho de las subpáginas. */
(function (root) {
  'use strict';
  const RN = root.RN;
  const U = RN.util, S = RN.store, ui = RN.ui;
  const esc = U.esc;

  function menu(el) {
    const s = S.get();
    const pend = s.tareas.filter(t => !t.hecho).length, noLeidos = s.avisos.filter(a => !a.leido).length;
    const item = (href, icono, titulo, sub, badge) => '<a class="menu-item" href="' + href + '">' + ui.icon(icono, 'mi-i') + '<span class="mi-t"><b>' + esc(titulo) + '</b><small>' + esc(sub) + '</small></span>' + (badge ? '<span class="badge">' + badge + '</span>' : '') + ui.icon('chevron-right', 'sm mi-c') + '</a>';
    const inicial = (s.perfil.nombre || '?').trim().charAt(0).toUpperCase();
    el.innerHTML = '<div class="page-head"><h1>Más</h1></div>' +
      '<section class="card profile"><div class="avatar lg">' + esc(inicial) + '</div><div><h2>' + esc(s.perfil.nombre) + '</h2><p class="muted small">' + esc(s.perfil.vehiculo || 'Conductor') + ' · desde ' + esc(U.fecha(U.hoy(new Date(s.perfil.creado || Date.now())), 'completa')) + '</p></div><a href="#/mas/ajustes" class="icon-btn" aria-label="Editar perfil">' + ui.icon('edit') + '</a></section>' +
      '<nav class="menu card" aria-label="Organización">' +
      item('#/mas/tareas', 'check-square', 'Tareas', 'Cosas por hacer con aviso por fecha o km', pend) +
      item('#/mas/avisos', 'bell', 'Avisos', 'Tu bandeja de notificaciones', noLeidos) +
      item('#/datos?tab=gastos', 'wallet', 'Gastos', 'Gasolina, insumos, mantenimiento…') + '</nav>' +
      '<nav class="menu card" aria-label="Personalizar">' +
      item('#/mas/apariencia', 'palette', 'Apariencia', 'Temas, colores, letra y hora') +
      item('#/mas/metas', 'target', 'Metas', 'Ganancia neta por día, semana y mes') +
      item('#/mas/ajustes', 'settings', 'Ajustes', 'Perfil, moneda, plataformas, rutas y categorías') +
      item('#/mas/notificaciones', 'bell', 'Notificaciones', 'Qué avisar y cuándo') + '</nav>' +
      '<nav class="menu card" aria-label="Datos">' +
      item('#/mas/respaldo', 'database', 'Respaldo y datos', 'Descargar, importar y borrar') +
      item('#/mas/historial', 'history', 'Historial de cambios', 'Trazabilidad de todo lo que haces') + '</nav>' +
      '<nav class="menu card" aria-label="Ayuda">' +
      item('#/mas/guia', 'book', 'Guía de uso', 'Cómo funciona y cómo se calcula') +
      item('#/mas/publicar', 'rocket', 'Cómo publicar la app', 'Internet, teléfono, Google Play y App Store') +
      item('#/mas/acerca', 'info', 'Acerca de', 'Versión y privacidad') + '</nav>';
    el.onclick = null;
  }

  const SUB = {
    tareas: el => RN.views.tareas.renderTareas(el),
    avisos: el => RN.views.tareas.renderAvisos(el),
    apariencia: el => RN.views.ajustes.renderApariencia(el),
    metas: el => RN.views.ajustes.renderMetas(el),
    ajustes: el => RN.views.ajustes.renderGeneral(el),
    notificaciones: el => RN.views.ajustes.renderNotif(el),
    respaldo: el => RN.views.ajustes.renderRespaldo(el),
    historial: el => RN.views.ajustes.renderHistorial(el),
    guia: el => RN.views.guia.render(el, 'guia'),
    publicar: el => RN.views.guia.render(el, 'publicar'),
    acerca: el => RN.views.guia.render(el, 'acerca')
  };
  const TITULOS = { tareas: 'Tareas', avisos: 'Avisos', apariencia: 'Apariencia', metas: 'Metas', ajustes: 'Ajustes', notificaciones: 'Notificaciones', respaldo: 'Respaldo', historial: 'Historial', guia: 'Guía', publicar: 'Publicar', acerca: 'Acerca de' };

  function render(el, sub) { (SUB[sub] || menu)(el); }

  RN.views = RN.views || {};
  RN.views.mas = { render, TITULOS };
})(typeof window !== 'undefined' ? window : globalThis);
