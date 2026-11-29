/* Ruta Neta — Apariencia, metas, ajustes generales, notificaciones, respaldo e historial de cambios. */
(function (root) {
  'use strict';
  const RN = root.RN;
  const U = RN.util, S = RN.store, ui = RN.ui;
  const esc = U.esc;
  const back = titulo => '<div class="page-head"><a href="#/mas" class="back" aria-label="Volver a Más">' + ui.icon('chevron-left') + '</a><h1>' + esc(titulo) + '</h1></div>';

  // ---------- Apariencia ----------
  function selectorTema(A) {
    const T = RN.app.TEMAS, AC = RN.app.ACENTOS;
    return '<div class="field"><span>Tema</span><div class="theme-grid">' + Object.keys(T).map(k => {
      const t = T[k];
      return '<button type="button" class="theme-card' + (A.tema === k ? ' on' : '') + '" data-tema="' + k + '" aria-pressed="' + (A.tema === k) + '">' +
        '<span class="theme-prev" style="background:' + t.prev[0] + '">' + (t.vidrio ? '<i class="tp-blob" style="background:' + RN.app.acento(A)[0] + '"></i><i class="tp-blob b" style="background:' + RN.app.acento(A)[1] + '"></i>' : '') +
        '<i class="tp-card" style="background:' + t.prev[1] + ';border-color:' + t.prev[3] + '"><i class="tp-bar" style="background:linear-gradient(90deg,' + RN.app.acento(A)[0] + ',' + RN.app.acento(A)[1] + ')"></i><i class="tp-line" style="background:' + t.prev[2] + '"></i><i class="tp-line s" style="background:' + t.prev[2] + '"></i></i></span>' +
        '<b>' + esc(t.nombre) + '</b><small>' + esc(t.desc) + '</small>' + (A.tema === k ? ui.icon('check', 'chk') : '') + '</button>';
    }).join('') + '</div></div>' +
      '<div class="field"><span>Color de acento</span><div class="swatches">' + Object.keys(AC).map(k =>
        '<button type="button" class="swatch' + (A.acento === k ? ' on' : '') + '" data-acento="' + k + '" style="background:linear-gradient(135deg,' + AC[k].c[0] + ',' + AC[k].c[1] + ')" aria-label="' + esc(AC[k].nombre) + '" title="' + esc(AC[k].nombre) + '">' + (A.acento === k ? ui.icon('check') : '') + '</button>').join('') +
      '<label class="swatch custom' + (A.acento === 'custom' ? ' on' : '') + '" title="Elegir otro color" style="background:' + esc(A.acentoCustom) + '">' + ui.icon('palette') + '<input type="color" data-acento-custom value="' + esc(A.acentoCustom) + '" aria-label="Elegir otro color"></label></div></div>';
  }
  function renderApariencia(el) {
    const A = S.get().ajustes;
    el.innerHTML = back('Apariencia') + '<section class="card">' + selectorTema(A) +
      '<div class="field"><span>Tamaño de letra</span>' + ui.seg('fuente', [{ v: 'normal', l: 'Normal' }, { v: 'grande', l: 'Grande' }], A.fuente) + '</div>' +
      '<div class="field"><span>Efectos (desenfoque y animación del fondo)</span>' + ui.seg('efectos', [{ v: 'completos', l: 'Completos' }, { v: 'reducidos', l: 'Reducidos' }], A.efectos) +
      '<p class="hint">Si el teléfono va lento con el tema Cristal, usa «Reducidos».</p></div>' +
      '<div class="field"><span>Formato de hora</span>' + ui.seg('reloj', [{ v: '12', l: '12 h (5:30 p. m.)' }, { v: '24', l: '24 h (17:30)' }], A.reloj) + '</div></section>';
    el.onclick = e => {
      const t = e.target.closest('.theme-card[data-tema]');
      if (t) { S.setAjustes({ tema: t.dataset.tema }, 'Tema: ' + RN.app.TEMAS[t.dataset.tema].nombre); return; }
      const a = e.target.closest('.swatch[data-acento]');
      if (a) { S.setAjustes({ acento: a.dataset.acento }, 'Acento: ' + RN.app.ACENTOS[a.dataset.acento].nombre); return; }
      const sg = e.target.closest('[data-seg] button');
      if (sg) { const k = sg.closest('[data-seg]').dataset.seg; const p = {}; p[k] = sg.dataset.v; S.setAjustes(p, 'Apariencia: ' + k + ' = ' + sg.dataset.v); }
    };
    el.oninput = e => { if (e.target.matches('[data-acento-custom]')) { S.get().ajustes.acento = 'custom'; S.get().ajustes.acentoCustom = e.target.value; RN.app.aplicarTema(); } };
    el.onchange = e => { if (e.target.matches('[data-acento-custom]')) S.setAjustes({ acento: 'custom', acentoCustom: e.target.value }, 'Acento personalizado ' + e.target.value); };
  }

  // ---------- Metas ----------
  function renderMetas(el) {
    const A = S.get().ajustes, m = A.metas;
    el.innerHTML = back('Metas') + '<section class="card"><form class="form" data-f="metas" novalidate>' +
      '<p class="hint">Las metas son de ganancia <b>neta</b> (después de gasolina y gastos). Se ven en Inicio y en los reportes, y te aviso cuando las cumplas.</p>' +
      '<div class="row3"><label class="field"><span>Por día</span><input type="number" inputmode="decimal" min="0" step="any" name="diaria" value="' + esc(m.diaria || '') + '" placeholder="0"></label>' +
      '<label class="field"><span>Por semana</span><input type="number" inputmode="decimal" min="0" step="any" name="semanal" value="' + esc(m.semanal || '') + '" placeholder="0"></label>' +
      '<label class="field"><span>Por mes</span><input type="number" inputmode="decimal" min="0" step="any" name="mensual" value="' + esc(m.mensual || '') + '" placeholder="0"></label></div>' +
      '<div class="calc-metas"><label class="field"><span>Días que trabajas por semana</span><input type="number" min="1" max="7" step="1" name="dias" value="' + esc(A.diasSemana || 6) + '"></label>' +
      '<button type="button" class="btn ghost" data-act="desde-mes">' + ui.icon('sparkles') + '<span>Calcular día y semana desde la meta del mes</span></button></div>' +
      '<button type="submit" class="btn primary wide">' + ui.icon('check') + '<span>Guardar metas</span></button></form></section>';
    const f = el.querySelector('form');
    el.onclick = e => {
      if (!e.target.closest('[data-act=desde-mes]')) return;
      const mes = +f.mensual.value, dias = U.clamp(+f.dias.value || 6, 1, 7);
      if (!(mes > 0)) { ui.toast('Primero escribe la meta del mes'); return; }
      const sem = mes * 7 / 30.44;
      f.semanal.value = Math.round(sem);
      f.diaria.value = Math.round(sem / dias);
    };
    f.onsubmit = e => {
      e.preventDefault();
      const v = k => Math.max(0, +f[k].value || 0);
      S.setAjustes({ metas: { diaria: v('diaria'), semanal: v('semanal'), mensual: v('mensual') }, diasSemana: U.clamp(+f.dias.value || 6, 1, 7) }, 'Metas: día ' + v('diaria') + ', semana ' + v('semanal') + ', mes ' + v('mensual'));
      ui.toast('Metas guardadas');
    };
  }

  // ---------- Ajustes generales ----------
  function editorLista(titulo, clave, lista, ayuda) {
    return '<section class="card"><div class="card-head"><h2>' + esc(titulo) + '</h2></div><p class="hint">' + esc(ayuda) + '</p><ul class="edit-list" data-lista="' + clave + '">' +
      lista.map((x, i) => '<li><input value="' + esc(typeof x === 'string' ? x : x.nombre) + '" maxlength="40" data-i="' + i + '" aria-label="' + esc(titulo) + ' ' + (i + 1) + '"' + (x.fija ? ' data-fija="1"' : '') + '>' +
        (x.fija ? '<span class="muted small">fija</span>' : '<button type="button" class="icon-btn sm" data-quitar="' + i + '" aria-label="Quitar">' + ui.icon('trash') + '</button>') + '</li>').join('') +
      '</ul><div class="add-row"><input placeholder="Agregar…" maxlength="40" data-nuevo="' + clave + '" aria-label="Agregar a ' + esc(titulo) + '"><button type="button" class="btn ghost sm" data-agregar="' + clave + '">' + ui.icon('plus') + '<span>Agregar</span></button></div>' +
      '<button type="button" class="btn primary sm" data-guardar="' + clave + '">Guardar ' + esc(titulo.toLowerCase()) + '</button></section>';
  }
  function renderGeneral(el) {
    const s = S.get(), A = s.ajustes;
    el.innerHTML = back('Ajustes') +
      '<section class="card"><form class="form" data-f="perfil" novalidate><div class="row2"><label class="field"><span>Tu nombre</span><input name="nombre" maxlength="30" value="' + esc(s.perfil.nombre) + '"></label>' +
      '<label class="field"><span>Vehículo (opcional)</span><input name="vehiculo" maxlength="40" value="' + esc(s.perfil.vehiculo || '') + '" placeholder="Ej. Toyota Yaris 2018"></label></div>' +
      '<div class="row2"><label class="field"><span>Símbolo de moneda</span><input name="moneda" maxlength="4" value="' + esc(A.moneda) + '"></label>' +
      '<div class="field"><span>Gasolina en</span>' + ui.chips('volumen', [{ v: 'gal', l: 'Galones' }, { v: 'L', l: 'Litros' }], A.volumen) + '</div></div>' +
      '<div class="field"><span>Ancho de las franjas para comparar horarios</span>' + ui.chips('franjaHoras', [{ v: '1', l: '1 hora' }, { v: '2', l: '2 horas' }, { v: '3', l: '3 horas' }], String(A.franjaHoras || 2)) + '</div>' +
      '<button type="submit" class="btn primary">' + ui.icon('check') + '<span>Guardar</span></button></form></section>' +
      editorLista('Plataformas', 'plataformas', A.plataformas, 'Aparecen como botones al registrar un turno.') +
      editorLista('Tipos de ruta', 'tiposRuta', A.tiposRuta, 'Úsalos para comparar qué rutas te dejan más por hora.') +
      editorLista('Categorías de gasto', 'categorias', A.categorias, 'Gasolina y Otros son fijas. Si quitas una categoría, sus gastos se conservan.');
    const f = el.querySelector('[data-f=perfil]');
    f.onsubmit = e => {
      e.preventDefault();
      const x = ui.leerForm(f);
      if (!x.nombre.trim()) { ui.toast('Escribe tu nombre'); return; }
      S.setPerfil({ nombre: x.nombre.trim(), vehiculo: x.vehiculo.trim() });
      S.setAjustes({ moneda: x.moneda.trim() || 'L', volumen: x.volumen || 'gal', franjaHoras: +x.franjaHoras || 2 }, 'Ajustes generales');
      ui.toast('Ajustes guardados');
    };
    el.onclick = e => {
      const q = e.target.closest('[data-quitar]');
      if (q) { q.closest('li').remove(); return; }
      const ag = e.target.closest('[data-agregar]');
      if (ag) {
        const inp = el.querySelector('[data-nuevo="' + ag.dataset.agregar + '"]');
        const v = inp.value.trim();
        if (!v) return;
        const ul = el.querySelector('[data-lista="' + ag.dataset.agregar + '"]');
        const li = document.createElement('li');
        li.innerHTML = '<input value="' + esc(v) + '" maxlength="40" data-i="nuevo"><button type="button" class="icon-btn sm" data-quitar="x" aria-label="Quitar">' + ui.icon('trash') + '</button>';
        ul.appendChild(li); inp.value = '';
        return;
      }
      const g = e.target.closest('[data-guardar]');
      if (g) {
        const clave = g.dataset.guardar;
        const inputs = ui.$$('[data-lista="' + clave + '"] input', el);
        if (clave === 'categorias') {
          const actuales = S.get().ajustes.categorias;
          const nuevas = inputs.map(inp => {
            const nombre = inp.value.trim();
            if (!nombre) return null;
            const prev = inp.dataset.i !== 'nuevo' ? actuales[+inp.dataset.i] : null;
            return prev ? Object.assign({}, prev, { nombre }) : { id: U.slug(nombre) || U.uid(), nombre, icono: 'tag' };
          }).filter(Boolean);
          ['gasolina', 'otro'].forEach(id => { if (!nuevas.some(c => c.id === id)) nuevas.push(actuales.find(c => c.id === id)); });
          const vistos = new Set();
          S.setLista('categorias', nuevas.filter(c => { if (vistos.has(c.id)) return false; vistos.add(c.id); return true; }), 'Categorías de gasto actualizadas');
        } else {
          const lista = Array.from(new Set(inputs.map(i => i.value.trim()).filter(Boolean)));
          if (!lista.length) { ui.toast('Deja al menos una opción'); return; }
          S.setLista(clave, lista, (clave === 'plataformas' ? 'Plataformas' : 'Tipos de ruta') + ': ' + lista.join(', '));
        }
        ui.toast('Guardado');
      }
    };
    el.onkeydown = e => { if (e.key === 'Enter' && e.target.matches('[data-nuevo]')) { e.preventDefault(); const b = el.querySelector('[data-agregar="' + e.target.dataset.nuevo + '"]'); if (b) b.click(); } };
  }

  // ---------- Notificaciones ----------
  function renderNotif(el) {
    const n = S.get().ajustes.notif, N = RN.notify;
    const est = N.estado();
    const estTxt = { granted: 'Permitidas en este navegador', denied: 'Bloqueadas: actívalas en la configuración del navegador o del teléfono', default: 'Aún no has dado permiso', 'no-soportado': 'Este navegador no las admite' }[est];
    const fila = (k, t, d) => '<label class="switch-row"><span><b>' + esc(t) + '</b><small>' + esc(d) + '</small></span><input type="checkbox" role="switch" data-n="' + k + '"' + (n[k] ? ' checked' : '') + '></label>';
    el.innerHTML = back('Notificaciones') +
      '<section class="card"><label class="switch-row big"><span><b>Notificaciones del sistema</b><small>' + esc(estTxt) + '</small></span><input type="checkbox" role="switch" data-n="activas"' + (n.activas && est === 'granted' ? ' checked' : '') + (est === 'no-soportado' ? ' disabled' : '') + '></label>' +
      '<button type="button" class="btn ghost sm" data-act="probar"' + (est !== 'granted' ? ' disabled' : '') + '>' + ui.icon('bell') + '<span>Probar</span></button>' +
      '<p class="hint">' + ui.icon('info', 'xs') + ' Los avisos siempre quedan en la campana de la app. Como notificación del teléfono salen mientras la app esté abierta o en segundo plano reciente; para avisos con la app cerrada hay que empaquetarla (ver Guía → Publicar).</p></section>' +
      '<section class="card"><div class="card-head"><h2>Qué avisar</h2></div>' +
      fila('tareas', 'Tareas', 'Cuando vence una tarea, un día antes y al llegar a los km.') +
      fila('recordatorio', 'Recordatorio de registrar', 'Si a cierta hora no has anotado turnos ese día.') +
      '<label class="field inline"><span>Hora del recordatorio</span><input type="time" data-hora value="' + esc(n.horaRecordatorio || '21:00') + '"></label>' +
      fila('metas', 'Metas cumplidas', 'Del día, la semana y el mes.') +
      fila('reportes', 'Reportes listos', 'Domingo en la noche (semana) y fin de mes.') +
      fila('gasolina', 'Gasolina', 'Gasto fuera de lo normal o subida del precio.') +
      fila('respaldo', 'Respaldo', 'Si pasan 7 días sin descargar una copia.') +
      fila('descanso', 'Descanso', '7 días seguidos trabajando o más de 10 h en un día.') + '</section>';
    el.onchange = async e => {
      const x = e.target.closest('[data-n]');
      if (x) {
        const k = x.dataset.n;
        if (k === 'activas' && x.checked) {
          const p = await N.pedirPermiso();
          if (p !== 'granted') { x.checked = false; ui.toast(p === 'denied' ? 'El navegador bloqueó las notificaciones' : 'No se dio permiso'); renderNotif(el); return; }
        }
        const notif = Object.assign({}, S.get().ajustes.notif);
        notif[k] = x.checked;
        S.setAjustes({ notif }, 'Notificaciones: ' + k + (x.checked ? ' sí' : ' no'));
        return;
      }
      if (e.target.matches('[data-hora]')) { const notif = Object.assign({}, S.get().ajustes.notif, { horaRecordatorio: e.target.value || '21:00' }); S.setAjustes({ notif }, 'Hora del recordatorio ' + e.target.value); }
    };
    el.onclick = async e => { if (e.target.closest('[data-act=probar]')) { const ok = await N.probar(); ui.toast(ok ? 'Notificación enviada' : 'No se pudo mostrar'); } };
  }

  // ---------- Respaldo ----------
  function renderRespaldo(el) {
    const s = S.get();
    const kb = Math.round(S.tamano() / 1024);
    el.innerHTML = back('Respaldo y datos') +
      '<section class="card"><div class="card-head"><h2>Tus datos</h2></div><div class="stats-grid">' +
      ui.stat('Turnos', U.num(s.turnos.length)) + ui.stat('Gastos', U.num(s.gastos.length)) + ui.stat('Tareas', U.num(s.tareas.length)) + ui.stat('Espacio usado', kb + ' KB') + '</div>' +
      '<p class="hint">' + ui.icon('lock', 'xs') + ' Todo se guarda solo en este navegador de este dispositivo. Nada se envía a internet. Si borras los datos del navegador o cambias de teléfono, se pierde: descarga un respaldo seguido.</p>' +
      '<p class="muted small">Último respaldo: ' + esc(s.meta.ultimoRespaldo ? U.fechaHora(s.meta.ultimoRespaldo) : 'nunca') + (S.soloMemoria ? ' · ' + ui.icon('alert', 'xs') + ' El navegador no deja guardar: los cambios se perderán al cerrar.' : '') + '</p></section>' +
      '<section class="card"><div class="card-head"><h2>Respaldo</h2></div><div class="btn-col">' +
      '<button class="btn primary" data-act="exportar">' + ui.icon('download') + '<span>Descargar respaldo (JSON)</span></button>' +
      '<label class="btn ghost file-btn">' + ui.icon('upload') + '<span>Importar respaldo</span><input type="file" accept="application/json,.json" data-importar hidden></label>' +
      '<button class="btn ghost" data-act="csv-turnos">' + ui.icon('table') + '<span>Turnos en CSV</span></button>' +
      '<button class="btn ghost" data-act="csv-gastos">' + ui.icon('table') + '<span>Gastos en CSV</span></button></div></section>' +
      '<section class="card danger-zone"><div class="card-head"><h2>Borrar</h2></div><div class="btn-col">' +
      (S.hayDemo() ? '<button class="btn ghost" data-act="borrar-demo">' + ui.icon('sparkles') + '<span>Borrar los datos de ejemplo</span></button>' : '<button class="btn ghost" data-act="cargar-demo">' + ui.icon('sparkles') + '<span>Cargar datos de ejemplo</span></button>') +
      '<button class="btn danger" data-act="borrar-todo">' + ui.icon('trash') + '<span>Borrar todo y empezar de cero</span></button></div></section>';
    el.onclick = async e => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const a = b.dataset.act;
      if (a === 'exportar') {
        U.descargar(JSON.stringify(S.exportar(), null, 1), 'ruta-neta-respaldo-' + U.hoy() + '.json', 'application/json');
        S.registrarRespaldo();
        ui.toast('Respaldo descargado');
      } else if (a === 'csv-turnos') {
        const C = RN.calc;
        const filas = [['fecha', 'inicio', 'fin', 'horas', 'viajes', 'ganancia', 'propinas', 'bonos', 'bruto', 'km', 'plataforma', 'tipo_ruta', 'zona', 'trafico', 'nota', 'creado', 'editado']]
          .concat(s.turnos.slice().sort((p, q) => (p.fecha + p.inicio).localeCompare(q.fecha + q.inicio)).map(t => [t.fecha, t.inicio, t.fin, (C.durMin(t) / 60).toFixed(2), t.viajes, t.ganancia, t.propinas, t.bonos, C.bruto(t).toFixed(2), t.km == null ? '' : t.km, t.plataforma, t.tipoRuta, t.zona, t.trafico, t.nota, t.creado || '', t.editado || '']));
        U.descargar(U.csv(filas), 'ruta-neta-turnos-' + U.hoy() + '.csv', 'text/csv;charset=utf-8');
      } else if (a === 'csv-gastos') {
        const filas = [['fecha', 'categoria', 'monto', U.nombreVol(true), 'precio', 'odometro', 'nota', 'creado', 'editado']]
          .concat(s.gastos.slice().sort((p, q) => p.fecha.localeCompare(q.fecha)).map(g => [g.fecha, S.nombreCategoria(g.categoria), g.monto, g.volumen == null ? '' : g.volumen, g.precio == null ? '' : g.precio, g.odometro == null ? '' : g.odometro, g.nota, g.creado || '', g.editado || '']));
        U.descargar(U.csv(filas), 'ruta-neta-gastos-' + U.hoy() + '.csv', 'text/csv;charset=utf-8');
      } else if (a === 'borrar-demo') {
        if (await ui.confirmar('¿Borrar los datos de ejemplo?', 'Se quitan solo los turnos, gastos y tareas de ejemplo. Lo que tú registraste se queda.', { ok: 'Borrar ejemplo', peligro: true })) { S.borrarDemo(); ui.toast('Datos de ejemplo borrados'); }
      } else if (a === 'cargar-demo') {
        S.generarDemo(); ui.toast('Datos de ejemplo cargados');
      } else if (a === 'borrar-todo') {
        if (!(await ui.confirmar('¿Borrar absolutamente todo?', 'Se borran tus turnos, gastos, tareas, ajustes y tu nombre de este dispositivo. No se puede deshacer. Descarga un respaldo antes si lo quieres conservar.', { ok: 'Sí, borrar todo', peligro: true }))) return;
        if (!(await ui.confirmar('Última confirmación', 'Esto no tiene vuelta atrás.', { ok: 'Borrar todo', peligro: true }))) return;
        S.borrarTodo();
        location.hash = '#/inicio';
        RN.app.aplicarTema();
        RN.app.render();
      }
    };
    el.onchange = async e => {
      const inp = e.target.closest('[data-importar]');
      if (!inp || !inp.files[0]) return;
      const file = inp.files[0];
      inp.value = '';
      if (file.size > 15 * 1024 * 1024) { ui.toast('El archivo es demasiado grande'); return; }
      let obj;
      try { obj = JSON.parse(await file.text()); } catch (err) { ui.toast('El archivo no es un JSON válido', { tipo: 'error' }); return; }
      if (!obj || obj.app !== 'ruta-neta') { ui.toast('Ese archivo no es un respaldo de Ruta Neta', { tipo: 'error' }); return; }
      ui.sheet({
        titulo: 'Importar respaldo', clase: 'sheet-sm',
        cuerpo: '<p class="lead-muted">Del ' + esc(U.fechaHora(obj.exportado)) + ': ' + (obj.turnos || []).length + ' turnos, ' + (obj.gastos || []).length + ' gastos y ' + (obj.tareas || []).length + ' tareas.</p>' +
          '<div class="btn-col"><button class="btn primary" data-modo="combinar">Combinar con lo que tengo</button><button class="btn danger" data-modo="reemplazar">Reemplazar todo</button></div>',
        alMontar: h => h.body.addEventListener('click', ev => {
          const m = ev.target.closest('[data-modo]');
          if (!m) return;
          try { const r = S.importar(obj, m.dataset.modo); h.close(); RN.app.aplicarTema(); ui.toast('Importado: ' + r.turnos + ' turnos, ' + r.gastos + ' gastos'); }
          catch (err) { ui.toast(err.message, { tipo: 'error' }); }
        })
      });
    };
  }

  // ---------- Historial (trazabilidad) ----------
  const est = { entidad: 'todo', limite: 150 };
  const ICON_ACC = { crear: 'plus', editar: 'edit', borrar: 'trash', restaurar: 'history', completar: 'check', reabrir: 'repeat', importar: 'upload', exportar: 'download', ajuste: 'settings' };
  const NOMBRE_ENT = { turnos: 'Turnos', gastos: 'Gastos', tareas: 'Tareas', ajustes: 'Ajustes', perfil: 'Perfil', cronometro: 'Cronómetro', respaldo: 'Respaldo', datos: 'Exportación', reportes: 'Reportes', demo: 'Ejemplo' };
  function renderHistorial(el) {
    const lista = S.get().bitacora.filter(b => est.entidad === 'todo' || b.entidad === est.entidad);
    let h = back('Historial de cambios') + '<p class="muted">Cada cosa que creas, editas, borras o exportas queda anotada con su fecha y hora, para que sepas qué cambió y cuándo.</p>' +
      ui.chips('entidad', [{ v: 'todo', l: 'Todo' }, { v: 'turnos', l: 'Turnos' }, { v: 'gastos', l: 'Gastos' }, { v: 'tareas', l: 'Tareas' }, { v: 'ajustes', l: 'Ajustes' }], est.entidad, { clase: 'scroll' }) +
      '<div class="toolbar"><button class="tool" data-act="csv">' + ui.icon('download') + '<span>Exportar historial</span></button></div>';
    if (!lista.length) h += '<div class="card">' + ui.vacio('history', 'Sin movimientos', 'Aquí verás cada cambio en tus datos.') + '</div>';
    else {
      let dia = '';
      h += '<section class="card"><ul class="timeline">';
      lista.slice(0, est.limite).forEach(b => {
        const d = U.hoy(new Date(b.t));
        if (d !== dia) { dia = d; h += '<li class="tl-day">' + esc(U.cap(U.fecha(d, 'larga-anio'))) + '</li>'; }
        const dt = new Date(b.t);
        h += '<li class="tl-item">' + ui.icon(ICON_ACC[b.accion] || 'dots', 'li-i') + '<div><b>' + esc(b.resumen) + '</b><small>' + esc(U.hora(dt.getHours() * 60 + dt.getMinutes()) + ' · ' + U.cap(b.accion) + ' · ' + (NOMBRE_ENT[b.entidad] || b.entidad)) + '</small>' +
          (b.cambios ? '<small class="chg">' + esc(b.cambios) + '</small>' : '') + '</div></li>';
      });
      h += '</ul>' + (lista.length > est.limite ? '<button class="btn ghost wide" data-act="mas">Ver más</button>' : '') + '</section>';
    }
    el.innerHTML = h;
    el.onclick = e => {
      const ch = e.target.closest('[data-chips=entidad] .chip');
      if (ch) { est.entidad = ch.dataset.v; est.limite = 150; renderHistorial(el); return; }
      const b = e.target.closest('[data-act]');
      if (!b) return;
      if (b.dataset.act === 'mas') { est.limite += 300; renderHistorial(el); }
      else {
        const filas = [['fecha_hora', 'accion', 'entidad', 'resumen', 'cambios']].concat(S.get().bitacora.map(x => [x.t, x.accion, x.entidad, x.resumen, x.cambios]));
        U.descargar(U.csv(filas), 'ruta-neta-historial-' + U.hoy() + '.csv', 'text/csv;charset=utf-8');
      }
    };
  }

  RN.views = RN.views || {};
  RN.views.ajustes = { selectorTema, renderApariencia, renderMetas, renderGeneral, renderNotif, renderRespaldo, renderHistorial };
})(typeof window !== 'undefined' ? window : globalThis);
