/* Ruta Neta — arranque: temas, estructura (barra superior, navegación), rutas y modo sin conexión. */
(function (root) {
  'use strict';
  const RN = root.RN;
  const U = RN.util, S = RN.store, ui = RN.ui;
  const esc = U.esc;
  const VERSION = '1.0.0';
  root.__errores = [];

  const TEMAS = {
    cristal: { nombre: 'Cristal', desc: 'Glassmorfismo oscuro', oscuro: true, vidrio: true, superficie: '#251e4e', meta: '#120c2e', prev: ['#100b2b', 'rgba(255,255,255,.16)', 'rgba(255,255,255,.55)', 'rgba(255,255,255,.28)'] },
    'cristal-claro': { nombre: 'Cristal claro', desc: 'Vidrio sobre lavanda', oscuro: false, vidrio: true, superficie: '#f3f1ff', meta: '#e8e5fb', prev: ['#e8e5fb', 'rgba(255,255,255,.72)', 'rgba(40,30,90,.35)', 'rgba(255,255,255,.95)'] },
    nocturno: { nombre: 'Nocturno', desc: 'Oscuro azul noche', oscuro: true, superficie: '#17152e', meta: '#0b0a1a', prev: ['#0b0a1a', '#17152e', 'rgba(255,255,255,.35)', 'rgba(255,255,255,.1)'] },
    clasico: { nombre: 'Clásico', desc: 'Claro y limpio', oscuro: false, superficie: '#ffffff', meta: '#f3f3f8', prev: ['#f3f3f8', '#ffffff', '#cfcde0', '#e3e2ee'] },
    amoled: { nombre: 'AMOLED', desc: 'Negro puro, ahorra batería', oscuro: true, superficie: '#0d0d13', meta: '#000000', prev: ['#000000', '#0d0d13', 'rgba(255,255,255,.3)', '#22222c'] },
    sistema: { nombre: 'Automático', desc: 'Claro u oscuro como tu teléfono', prev: ['linear-gradient(90deg,#f3f3f8 50%,#0b0a1a 50%)', 'rgba(128,128,160,.35)', 'rgba(128,128,160,.6)', 'rgba(128,128,160,.4)'] }
  };
  const ACENTOS = {
    violeta: { nombre: 'Violeta y azul', c: ['#7c3aed', '#2563eb'] },
    morado: { nombre: 'Morado', c: ['#9333ea', '#c026d3'] },
    indigo: { nombre: 'Índigo', c: ['#4f46e5', '#0ea5e9'] },
    azul: { nombre: 'Azul', c: ['#2563eb', '#06b6d4'] },
    noche: { nombre: 'Azul noche', c: ['#1e40af', '#7c3aed'] },
    fucsia: { nombre: 'Fucsia', c: ['#c026d3', '#7c3aed'] },
    rosa: { nombre: 'Rosa', c: ['#db2777', '#9333ea'] },
    cian: { nombre: 'Cian', c: ['#0891b2', '#4f46e5'] },
    esmeralda: { nombre: 'Esmeralda', c: ['#059669', '#2563eb'] }
  };
  function acento(A) {
    if (A.acento === 'custom' && /^#[0-9a-f]{6}$/i.test(A.acentoCustom || '')) return [A.acentoCustom, U.mezclar(A.acentoCustom, '#2563eb', 0.55)];
    return (ACENTOS[A.acento] || ACENTOS.violeta).c;
  }
  function temaEfectivo(A) {
    if (A.tema === 'sistema') return root.matchMedia && root.matchMedia('(prefers-color-scheme: dark)').matches ? 'nocturno' : 'clasico';
    return TEMAS[A.tema] ? A.tema : 'cristal';
  }
  function aplicarTema() {
    const A = S.get().ajustes;
    const tema = temaEfectivo(A), T = TEMAS[tema];
    const [a1, a2] = acento(A);
    document.body.dataset.tema = tema;
    document.body.dataset.efectos = A.efectos || 'completos';
    document.documentElement.dataset.fuente = A.fuente || 'normal';
    const sup = T.superficie, osc = T.oscuro;
    const mark = osc ? U.mezclar(a1, '#ffffff', 0.28) : a1;
    const txt = osc ? U.mezclar(a1, '#ffffff', 0.5) : (U.contraste(a1, '#ffffff') >= 4.5 ? a1 : U.mezclar(a1, '#000000', 0.28));
    const vars = {
      '--a1': a1, '--a2': a2, '--mark': mark, '--mark-dim': U.mezclar(mark, sup, 0.58), '--mark-14': U.rgba(mark, 0.14),
      '--accent-text': txt, '--accent-soft': U.rgba(a1, osc ? 0.24 : 0.12), '--ring-track': U.mezclar(mark, sup, 0.8), '--focus': U.rgba(osc ? mark : a1, 0.6)
    };
    Object.keys(vars).forEach(k => document.documentElement.style.setProperty(k, vars[k]));
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.setAttribute('content', T.meta);
    U.config.moneda = A.moneda || 'L';
    U.config.reloj = A.reloj || '12';
    U.config.volumen = A.volumen || 'gal';
  }
  const coloresPDF = () => { const c = acento(S.get().ajustes); return { acento: c[0], acento2: c[1] }; };

  // ---------- Estructura ----------
  const NAV = [['inicio', 'home', 'Inicio'], ['datos', 'table', 'Datos'], ['graficos', 'chart', 'Gráficos'], ['reportes', 'file', 'Reportes'], ['mas', 'menu', 'Más']];
  const VISTAS = { inicio: 'inicio', datos: 'datos', graficos: 'graficos', reportes: 'reportes', mas: 'mas' };
  function estructura() {
    const logo = () => RN.views.bienvenida.logo('logo-xs'); // cada copia con su propio degradado
    document.getElementById('rail').innerHTML = '<a class="rail-brand" href="#/inicio">' + logo() + '<span>Ruta Neta</span></a>' +
      '<button type="button" class="btn primary wide" data-act="rapido">' + ui.icon('plus') + '<span>Nuevo registro</span></button>' +
      '<nav class="rail-nav">' + NAV.map(n => '<a class="rail-item" href="#/' + n[0] + '" data-nav="' + n[0] + '">' + ui.icon(n[1]) + '<span>' + n[2] + '</span><span class="badge" data-badge="' + n[0] + '" hidden></span></a>').join('') + '</nav>' +
      '<div class="rail-foot"><a class="rail-item" href="#/mas/guia">' + ui.icon('book') + '<span>Guía</span></a><a class="rail-item" href="#/mas/apariencia">' + ui.icon('palette') + '<span>Apariencia</span></a></div>';
    document.getElementById('tabbar').innerHTML = NAV.map(n => '<a class="tab" href="#/' + n[0] + '" data-nav="' + n[0] + '">' + ui.icon(n[1]) + '<span>' + n[2] + '</span><span class="badge" data-badge="' + n[0] + '" hidden></span></a>').join('');
    document.getElementById('topbar').innerHTML = '<a class="tb-brand" href="#/inicio" aria-label="Inicio">' + logo() + '</a><span class="tb-title" data-titulo>Ruta Neta</span>' +
      '<a class="crono-pill" href="#/inicio" data-crono hidden><i></i><span></span></a>' +
      '<a class="icon-btn bell" href="#/mas/avisos" aria-label="Avisos">' + ui.icon('bell') + '<span class="badge" data-badge="avisos" hidden></span></a>' +
      '<a class="avatar" href="#/mas" aria-label="Más" data-avatar>?</a>';
    document.getElementById('fab').onclick = () => RN.forms.rapido();
    document.getElementById('rail').addEventListener('click', e => { if (e.target.closest('[data-act=rapido]')) RN.forms.rapido(); });
  }
  function actualizarBarra(ruta, sub) {
    const s = S.get();
    document.querySelectorAll('[data-nav]').forEach(a => { const on = a.dataset.nav === ruta; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const tit = ruta === 'mas' && sub ? (RN.views.mas.TITULOS[sub] || 'Más') : (NAV.find(n => n[0] === ruta) || NAV[0])[2];
    document.title = (ruta === 'inicio' ? '' : tit + ' · ') + 'Ruta Neta';
    const av = document.querySelector('[data-avatar]');
    if (av && s.perfil) av.textContent = (s.perfil.nombre || '?').trim().charAt(0).toUpperCase();
    insignias();
  }
  function insignias() {
    const s = S.get();
    if (!s.perfil) return;
    const noLeidos = s.avisos.filter(a => !a.leido).length;
    const hoyS = U.hoy(), km = RN.calc.totalKm(s.turnos);
    const urgentes = s.tareas.filter(t => !t.hecho && ((t.recordar === 'fecha' && t.fecha && t.fecha <= hoyS) || (t.recordar === 'km' && t.kmMeta && km - (t.kmBase || 0) >= t.kmMeta))).length;
    const poner = (k, n) => document.querySelectorAll('[data-badge="' + k + '"]').forEach(b => { b.hidden = !n; b.textContent = n > 99 ? '99+' : n; });
    poner('avisos', noLeidos);
    poner('mas', urgentes);
    const pill = document.querySelector('[data-crono]');
    if (pill) {
      pill.hidden = !s.turnoActivo;
      if (s.turnoActivo) pill.querySelector('span').textContent = U.dur(Math.max(0, Math.round((Date.now() - new Date(s.turnoActivo.desde)) / 60000)), true);
    }
  }

  // ---------- Rutas ----------
  function leerHash() {
    const h = location.hash.replace(/^#\/?/, '');
    const partes = h.split('?');
    const p = (partes[0] || 'inicio').split('/');
    const params = {};
    new URLSearchParams(partes[1] || '').forEach((v, k) => { params[k] = v; });
    return { ruta: VISTAS[p[0]] ? p[0] : 'inicio', sub: p[1] || '', params };
  }
  let ultima = '';
  function render() {
    const s = S.get();
    const main = document.getElementById('view');
    RN.charts.ocultarTip();
    main.onclick = main.oninput = main.onchange = main.onkeydown = null;
    if (!s.perfil) {
      document.body.classList.add('sin-perfil');
      RN.views.bienvenida.render(main);
      return;
    }
    document.body.classList.remove('sin-perfil');
    const { ruta, sub, params } = leerHash();
    const clave = ruta + '/' + sub;
    const y = root.scrollY;
    try { RN.views[VISTAS[ruta]].render(main, sub, params); }
    catch (e) {
      console.error(e);
      root.__errores.push(String(e && e.stack || e));
      main.innerHTML = '<div class="card">' + ui.vacio('alert', 'Algo falló al mostrar esta pantalla', 'Tus datos están a salvo. Prueba otra pestaña o recarga la app.', '<button class="btn primary" onclick="location.reload()">Recargar</button>') + '<pre class="err-pre">' + esc(e && e.message) + '</pre></div>';
    }
    if (clave === ultima) root.scrollTo(0, y);
    ultima = clave;
    actualizarBarra(ruta, sub);
  }
  let pendiente = false;
  function programar() {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => { pendiente = false; render(); });
  }

  function iniciar() {
    S.load();
    const q = new URLSearchParams(location.search);
    if (q.has('demo') && !S.get().perfil) {
      S.setPerfil({ nombre: (q.get('nombre') || 'Conductor').slice(0, 30) });
      S.setAjustes({ metas: { diaria: 1200, semanal: 7200, mensual: 31000 } });
      if (q.get('tema') && TEMAS[q.get('tema')]) S.setAjustes({ tema: q.get('tema') });
      S.generarDemo();
    }
    aplicarTema();
    estructura();
    S.on(evt => {
      if (evt.tipo === 'error-guardado') ui.toast('No se pudo guardar: el almacenamiento del navegador está lleno o bloqueado.', { tipo: 'error', ms: 7000 });
      if (evt.tipo === 'ajustes' || evt.tipo === 'todo' || evt.tipo === 'perfil') aplicarTema();
      if (evt.tipo === 'todo' || evt.tipo === 'perfil') setTimeout(() => RN.notify.revisar(), 800);
      programar();
    });
    root.addEventListener('hashchange', () => { root.scrollTo(0, 0); render(); });
    if (root.matchMedia) root.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (S.get().ajustes.tema === 'sistema') { aplicarTema(); render(); } });
    render();
    if (S.avisoCorrupto) ui.toast('Los datos guardados estaban dañados; se guardó una copia aparte y se empezó de nuevo.', { tipo: 'error', ms: 9000 });
    if (S.soloMemoria) ui.toast('Este navegador no permite guardar datos: lo que anotes se perderá al cerrar.', { tipo: 'error', ms: 9000 });
    RN.notify.iniciar();
    setInterval(insignias, 30000);
    const nativa = root.Capacitor && root.Capacitor.isNativePlatform && root.Capacitor.isNativePlatform();
    if (!nativa && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(() => { /* sin modo sin conexión */ });
      navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.tipo === 'navegar') location.hash = e.data.ruta; });
    }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }

  root.addEventListener('error', e => { root.__errores.push(String(e.message || e.error)); });
  root.addEventListener('unhandledrejection', e => { root.__errores.push('Promesa: ' + String(e.reason && e.reason.message || e.reason)); });

  RN.app = { VERSION, TEMAS, ACENTOS, acento, aplicarTema, coloresPDF, render, insignias };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})(typeof window !== 'undefined' ? window : globalThis);
