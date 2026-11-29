/* Ruta Neta — formularios: turno, gasto (gasolina y otros), tarea, menú rápido y cronómetro. */
(function (root) {
  'use strict';
  const RN = root.RN;
  const U = RN.util, S = RN.store, C = RN.calc, ui = RN.ui;
  const esc = U.esc;
  const F = RN.forms = {};

  const campoNum = (nombre, etiqueta, valor, o) => {
    o = o || {};
    return '<label class="field"><span>' + esc(etiqueta) + '</span><input type="number" name="' + nombre + '" inputmode="' + (o.entero ? 'numeric' : 'decimal') + '" step="' + (o.entero ? '1' : 'any') + '" min="0" value="' +
      esc(valor == null ? '' : valor) + '" placeholder="' + esc(o.ph || '0') + '"' + (o.req ? ' required' : '') + (o.auto ? ' autofocus' : '') + '></label>';
  };
  const marcaTiempo = x => x && x.creado ? '<p class="meta-line">' + ui.icon('history', 'xs') + ' Creado ' + esc(U.fechaHora(x.creado)) + (x.editado ? ' · editado ' + esc(U.fechaHora(x.editado)) : '') + (x.demo ? ' · dato de ejemplo' : '') + '</p>' : '';
  const errores = (form, lista) => {
    const box = form.querySelector('.form-errs');
    box.innerHTML = lista.map(e => '<li>' + esc(e) + '</li>').join('');
    box.hidden = !lista.length;
    if (lista.length) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    return !lista.length;
  };

  // ---------- Turno ----------
  F.turno = function (t, preset) {
    const s = S.get(), A = s.ajustes;
    const edit = !!(t && t.id && s.turnos.some(x => x.id === t.id));
    const finDef = U.horaActual();
    const d = Object.assign({ fecha: U.hoy(), inicio: '', fin: finDef, viajes: '', ganancia: '', propinas: '', bonos: '', km: '', plataforma: A.plataformas[0] || '', tipoRuta: A.tiposRuta[0] || '', zona: '', trafico: '', nota: '' }, t || {}, preset || {});
    if (!d.inicio) d.inicio = U.minToTime(U.timeToMin(d.fin) - 120);
    const zonas = Array.from(new Set(s.turnos.map(x => x.zona).filter(Boolean))).slice(-40);
    const plats = Array.from(new Set(A.plataformas.concat(d.plataforma ? [d.plataforma] : [])));
    const rutas = Array.from(new Set(A.tiposRuta.concat(d.tipoRuta ? [d.tipoRuta] : [])));
    const cuerpo = '<form class="form" novalidate>' +
      '<ul class="form-errs" hidden></ul>' +
      '<div class="row3"><label class="field"><span>Fecha</span><input type="date" name="fecha" value="' + esc(d.fecha) + '" required></label>' +
      '<label class="field"><span>Inicio</span><input type="time" name="inicio" value="' + esc(d.inicio) + '" required></label>' +
      '<label class="field"><span>Fin</span><input type="time" name="fin" value="' + esc(d.fin) + '" required></label></div>' +
      '<p class="hint" data-dur></p>' +
      '<div class="row2">' + campoNum('ganancia', 'Ganancia de la app (' + U.config.moneda + ')', d.ganancia, { req: 1, ph: '0.00', auto: !edit && !preset }) + campoNum('viajes', 'Viajes', d.viajes, { entero: 1 }) + '</div>' +
      '<div class="row2">' + campoNum('propinas', 'Propinas', d.propinas) + campoNum('bonos', 'Bonos o incentivos', d.bonos) + '</div>' +
      '<div class="row2">' + campoNum('km', 'Km recorridos', d.km, { ph: 'Opcional' }) + '<div class="field"><span>Tráfico</span>' + ui.chips('trafico', [{ v: 'bajo', l: 'Bajo' }, { v: 'medio', l: 'Medio' }, { v: 'alto', l: 'Alto' }], d.trafico, { opcional: true, clase: 'tight' }) + '</div></div>' +
      '<div class="field"><span>Plataforma</span>' + ui.chips('plataforma', plats, d.plataforma, { opcional: true }) + '</div>' +
      '<div class="field"><span>Tipo de ruta</span>' + ui.chips('tipoRuta', rutas, d.tipoRuta, { opcional: true }) + '</div>' +
      '<label class="field"><span>Zona (opcional)</span><input name="zona" list="dl-zonas" maxlength="60" value="' + esc(d.zona) + '" placeholder="Ej. Centro, aeropuerto"></label>' +
      '<datalist id="dl-zonas">' + zonas.map(z => '<option value="' + esc(z) + '">').join('') + '</datalist>' +
      '<label class="field"><span>Nota (opcional)</span><textarea name="nota" rows="2" maxlength="300">' + esc(d.nota) + '</textarea></label>' +
      (!edit ? '<details class="fold"' + (preset && preset.conGasolina ? ' open' : '') + '><summary>' + ui.icon('fuel') + '<span>¿Cargaste gasolina en este turno?</span>' + ui.icon('chevron-down', 'sm chev') + '</summary>' +
        '<div class="fold-body"><div class="row3">' + campoNum('gMonto', 'Monto (' + U.config.moneda + ')', '') + campoNum('gVol', U.cap(U.nombreVol(true)), '') + campoNum('gPrecio', 'Precio por ' + U.nombreVol(false), '') + '</div>' +
        '<p class="hint">Llena dos de los tres y el tercero se calcula. Se guarda como gasto de gasolina con la fecha del turno.</p></div></details>' : '') +
      '<div class="preview" data-prev></div>' + marcaTiempo(t) + '</form>';
    const pie = edit
      ? '<button type="button" class="btn ghost danger-text" data-del>' + ui.icon('trash') + '<span>Borrar</span></button><button type="button" class="btn ghost" data-dup>' + ui.icon('copy') + '<span>Duplicar</span></button><button type="button" class="btn primary" data-save>' + ui.icon('check') + '<span>Guardar</span></button>'
      : '<button type="button" class="btn ghost" data-otro>Guardar y otro</button><button type="button" class="btn primary" data-save>' + ui.icon('check') + '<span>Guardar</span></button>';
    ui.sheet({
      titulo: edit ? 'Editar turno' : (preset && preset.desdeCrono ? 'Terminar turno' : 'Registrar turno'), cuerpo, pie,
      alMontar: h => {
        const form = h.body.querySelector('form');
        const v = () => ui.leerForm(form);
        const prev = () => {
          const x = v();
          const dur = C.durMin(x);
          const durEl = form.querySelector('[data-dur]');
          const cruza = U.timeToMin(x.fin) != null && U.timeToMin(x.inicio) != null && U.timeToMin(x.fin) < U.timeToMin(x.inicio);
          durEl.innerHTML = dur ? ui.icon('clock', 'xs') + ' Duración: <b>' + esc(U.dur(dur)) + '</b>' + (cruza ? ' · termina al día siguiente' : '') + (dur > 16 * 60 ? ' · <span class="warn-t">¿seguro? es más de 16 h</span>' : '') : '';
          const br = C.bruto(x);
          const solapa = s.turnos.filter(o => o.fecha === x.fecha && o.id !== (t && t.id)).find(o => {
            const a1 = U.timeToMin(x.inicio), a2 = a1 + dur, b1 = U.timeToMin(o.inicio), b2 = b1 + C.durMin(o);
            return a1 < b2 && b1 < a2;
          });
          form.querySelector('[data-prev]').innerHTML = (br > 0 || dur > 0) ? '<div class="prev-grid">' +
            '<div><small>Bruto</small><b>' + esc(U.money(br)) + '</b></div>' +
            '<div><small>Por hora</small><b>' + esc(dur ? U.money(br / (dur / 60)) : '—') + '</b></div>' +
            '<div><small>Por viaje</small><b>' + esc(+x.viajes > 0 ? U.money(br / x.viajes) : '—') + '</b></div>' +
            '<div><small>Por km</small><b>' + esc(+x.km > 0 ? U.money(br / x.km) : '—') + '</b></div></div>' +
            (solapa ? '<p class="hint warn-t">' + ui.icon('alert', 'xs') + ' Se cruza con otro turno de ese día (' + esc(U.hora(solapa.inicio) + '–' + U.hora(solapa.fin)) + ').</p>' : '') : '';
        };
        form.addEventListener('input', prev);
        form.addEventListener('cambio', prev);
        // gasolina: dos de tres
        const gm = form.querySelector('[name=gMonto]'), gv = form.querySelector('[name=gVol]'), gp = form.querySelector('[name=gPrecio]');
        if (gm) {
          const ultPrecio = s.gastos.filter(g => g.categoria === 'gasolina' && g.precio > 0).sort((a, b) => a.fecha < b.fecha ? -1 : 1).pop();
          if (ultPrecio) gp.value = ultPrecio.precio;
          let ultimo = null;
          const calc = src => {
            ultimo = src;
            const m = +gm.value, vo = +gv.value, pr = +gp.value;
            if ((src === 'v' || src === 'p') && vo > 0 && pr > 0) gm.value = U.round2(vo * pr);
            else if (src === 'm' && m > 0 && pr > 0) gv.value = Math.round(m / pr * 100) / 100;
            else if (src === 'm' && m > 0 && vo > 0 && !pr) gp.value = U.round2(m / vo);
          };
          gm.addEventListener('input', () => calc('m')); gv.addEventListener('input', () => calc('v')); gp.addEventListener('input', () => calc(ultimo === 'm' ? 'm' : 'p'));
        }
        prev();
        const guardar = otro => {
          const x = v();
          const errs = [];
          if (!U.esFecha(x.fecha)) errs.push('Falta la fecha.');
          if (!U.esHora(x.inicio) || !U.esHora(x.fin)) errs.push('Falta la hora de inicio o de fin.');
          else if (!C.durMin(x)) errs.push('El turno no puede empezar y terminar a la misma hora.');
          if (x.ganancia === '' || +x.ganancia < 0) errs.push('Escribe la ganancia de la app (puede ser 0).');
          ['viajes', 'propinas', 'bonos', 'km'].forEach(k => { if (x[k] !== '' && +x[k] < 0) errs.push('El campo ' + k + ' no puede ser negativo.'); });
          if (!errores(form, errs)) return;
          const datos = { fecha: x.fecha, inicio: x.inicio, fin: x.fin, viajes: x.viajes, ganancia: x.ganancia, propinas: x.propinas, bonos: x.bonos, km: x.km, plataforma: x.plataforma, tipoRuta: x.tipoRuta, zona: x.zona, trafico: x.trafico, nota: x.nota };
          if (edit) { datos.id = t.id; if (t.demo) datos.demo = true; }
          const guardado = S.guardar('turnos', datos);
          if (!edit && +x.gMonto > 0) S.guardar('gastos', { fecha: x.fecha, categoria: 'gasolina', monto: x.gMonto, volumen: x.gVol, precio: x.gPrecio, nota: 'Registrada con el turno' });
          if (preset && preset.desdeCrono) S.terminarTurno();
          h.close();
          ui.toast(edit ? 'Turno actualizado' : 'Turno guardado · ' + U.money(C.bruto(guardado)));
          if (otro) setTimeout(() => F.turno(null, { fecha: x.fecha, inicio: x.fin, fin: U.horaActual() > x.fin ? U.horaActual() : U.minToTime(U.timeToMin(x.fin) + 60), plataforma: x.plataforma, tipoRuta: x.tipoRuta }), 260);
        };
        h.el.querySelector('[data-save]').onclick = () => guardar(false);
        const otro = h.el.querySelector('[data-otro]');
        if (otro) otro.onclick = () => guardar(true);
        const del = h.el.querySelector('[data-del]');
        if (del) del.onclick = async () => {
          if (!(await ui.confirmar('¿Borrar este turno?', 'Turno del ' + U.fecha(t.fecha, 'media') + ', ' + U.hora(t.inicio) + '–' + U.hora(t.fin) + '. Puedes deshacerlo justo después.', { ok: 'Borrar', peligro: true }))) return;
          const x = S.borrar('turnos', t.id);
          h.close();
          ui.toast('Turno borrado', { accion: 'Deshacer', alAccion: () => S.restaurar('turnos', x) });
        };
        const dup = h.el.querySelector('[data-dup]');
        if (dup) dup.onclick = () => { const x = Object.assign({}, t); delete x.id; delete x.creado; delete x.editado; delete x.demo; h.close(); setTimeout(() => F.turno(null, x), 260); };
      }
    });
  };

  // ---------- Gasto ----------
  F.gasto = function (g, preset) {
    const s = S.get(), A = s.ajustes;
    const edit = !!(g && g.id && s.gastos.some(x => x.id === g.id));
    const d = Object.assign({ fecha: U.hoy(), categoria: 'gasolina', monto: '', volumen: '', precio: '', odometro: '', nota: '' }, g || {}, preset || {});
    if (!edit && d.categoria === 'gasolina' && !d.precio) {
      const ult = s.gastos.filter(x => x.categoria === 'gasolina' && x.precio > 0).sort((a, b) => a.fecha < b.fecha ? -1 : 1).pop();
      if (ult) d.precio = ult.precio;
    }
    const cats = A.categorias.map(c => ({ v: c.id, l: c.nombre, i: c.icono }));
    if (!cats.some(c => c.v === d.categoria)) cats.push({ v: d.categoria, l: S.nombreCategoria(d.categoria), i: 'dots' });
    const cuerpo = '<form class="form" novalidate><ul class="form-errs" hidden></ul>' +
      '<div class="field"><span>Categoría</span>' + ui.chips('categoria', cats, d.categoria, { clase: 'cats' }) + '</div>' +
      '<div class="row2"><label class="field"><span>Fecha</span><input type="date" name="fecha" value="' + esc(d.fecha) + '" required></label>' + campoNum('monto', 'Monto (' + U.config.moneda + ')', d.monto, { req: 1, ph: '0.00', auto: !edit }) + '</div>' +
      '<div class="gas-only"><div class="row2">' + campoNum('volumen', U.cap(U.nombreVol(true)), d.volumen, { ph: 'Opcional' }) + campoNum('precio', 'Precio por ' + U.nombreVol(false), d.precio, { ph: 'Opcional' }) + '</div>' +
      '<p class="hint">Con monto y precio se calculan los ' + U.nombreVol(true) + ' (y al revés). Así la app mide cuántos km rindes por ' + U.nombreVol(false) + '.</p></div>' +
      campoNum('odometro', 'Odómetro (opcional)', d.odometro, { ph: 'Km del tablero', entero: 1 }) +
      '<label class="field"><span>Nota (opcional)</span><input name="nota" maxlength="200" value="' + esc(d.nota) + '" placeholder="Ej. cambio de aceite, agua para pasajeros"></label>' +
      marcaTiempo(g) + '</form>';
    const pie = (edit ? '<button type="button" class="btn ghost danger-text" data-del>' + ui.icon('trash') + '<span>Borrar</span></button>' : '') + '<button type="button" class="btn primary" data-save>' + ui.icon('check') + '<span>Guardar</span></button>';
    ui.sheet({
      titulo: edit ? 'Editar gasto' : (d.categoria === 'gasolina' && !preset?.libre ? 'Cargar gasolina' : 'Registrar gasto'), cuerpo, pie,
      alMontar: h => {
        const form = h.body.querySelector('form');
        const gasOnly = form.querySelector('.gas-only');
        const ver = () => { gasOnly.hidden = ui.valorChips(form, 'categoria') !== 'gasolina'; };
        form.addEventListener('cambio', ver); ver();
        const m = form.querySelector('[name=monto]'), vo = form.querySelector('[name=volumen]'), pr = form.querySelector('[name=precio]');
        let fuente = null;
        m.addEventListener('input', () => { fuente = 'm'; if (+m.value > 0 && +pr.value > 0) vo.value = Math.round(m.value / pr.value * 100) / 100; });
        vo.addEventListener('input', () => { fuente = 'v'; if (+vo.value > 0 && +pr.value > 0) m.value = U.round2(vo.value * pr.value); });
        pr.addEventListener('input', () => { if (fuente === 'm') { if (+m.value > 0 && +pr.value > 0) vo.value = Math.round(m.value / pr.value * 100) / 100; } else if (+vo.value > 0 && +pr.value > 0) m.value = U.round2(vo.value * pr.value); });
        h.el.querySelector('[data-save]').onclick = () => {
          const x = ui.leerForm(form);
          const errs = [];
          if (!x.categoria) errs.push('Elige una categoría.');
          if (!U.esFecha(x.fecha)) errs.push('Falta la fecha.');
          if (!(+x.monto > 0)) errs.push('Escribe el monto.');
          if (!errores(form, errs)) return;
          const datos = { fecha: x.fecha, categoria: x.categoria, monto: x.monto, odometro: x.odometro, nota: x.nota };
          if (x.categoria === 'gasolina') { datos.volumen = x.volumen; datos.precio = x.precio; }
          if (edit) { datos.id = g.id; if (g.demo) datos.demo = true; }
          S.guardar('gastos', datos);
          h.close();
          ui.toast((edit ? 'Gasto actualizado' : S.nombreCategoria(x.categoria) + ' guardado') + ' · ' + U.money(+x.monto));
        };
        const del = h.el.querySelector('[data-del]');
        if (del) del.onclick = async () => {
          if (!(await ui.confirmar('¿Borrar este gasto?', S.nombreCategoria(g.categoria) + ' del ' + U.fecha(g.fecha, 'media') + ' por ' + U.money(g.monto) + '.', { ok: 'Borrar', peligro: true }))) return;
          const x = S.borrar('gastos', g.id);
          h.close();
          ui.toast('Gasto borrado', { accion: 'Deshacer', alAccion: () => S.restaurar('gastos', x) });
        };
      }
    });
  };

  // ---------- Tarea ----------
  const PLANTILLAS = [
    { titulo: 'Cambio de aceite', categoria: 'carro', prioridad: 'alta', recordar: 'km', kmMeta: 5000, repetir: 'km' },
    { titulo: 'Revisar llantas', categoria: 'carro', prioridad: 'media', recordar: 'fecha', repetir: 'semanal' },
    { titulo: 'Pagar seguro', categoria: 'pagos', prioridad: 'alta', recordar: 'fecha', repetir: 'mensual' },
    { titulo: 'Pagar cuota del carro', categoria: 'pagos', prioridad: 'alta', recordar: 'fecha', repetir: 'mensual' },
    { titulo: 'Lavar el carro', categoria: 'carro', prioridad: 'baja', recordar: 'fecha', repetir: 'semanal' },
    { titulo: 'Renovar licencia o permiso', categoria: 'tramites', prioridad: 'media', recordar: 'fecha', repetir: 'no' }
  ];
  F.tarea = function (t, preset) {
    const s = S.get();
    const edit = !!(t && t.id && s.tareas.some(x => x.id === t.id));
    const d = Object.assign({ titulo: '', nota: '', categoria: 'carro', prioridad: 'media', recordar: 'fecha', fecha: U.addDays(U.hoy(), 1), hora: '08:00', kmMeta: '', repetir: 'no' }, t || {}, preset || {});
    const kmAhora = S.totalKm();
    const cuerpo = '<form class="form" novalidate><ul class="form-errs" hidden></ul>' +
      (!edit ? '<div class="field"><span>Ideas rápidas</span><div class="chips plantillas">' + PLANTILLAS.map((p, i) => '<button type="button" class="chip ghost" data-pl="' + i + '">' + esc(p.titulo) + '</button>').join('') + '</div></div>' : '') +
      '<label class="field"><span>¿Qué hay que hacer?</span><input name="titulo" maxlength="120" value="' + esc(d.titulo) + '" placeholder="Ej. Cambio de aceite" required' + (!edit ? ' autofocus' : '') + '></label>' +
      '<div class="field"><span>Categoría</span>' + ui.chips('categoria', S.CATEGORIAS_TAREA, d.categoria) + '</div>' +
      '<div class="field"><span>Prioridad</span>' + ui.chips('prioridad', [{ v: 'alta', l: 'Alta' }, { v: 'media', l: 'Media' }, { v: 'baja', l: 'Baja' }], d.prioridad) + '</div>' +
      '<div class="field"><span>Recordarme</span>' + ui.chips('recordar', [{ v: 'fecha', l: 'En una fecha', i: 'calendar' }, { v: 'km', l: 'Al recorrer km', i: 'gauge' }, { v: 'ninguno', l: 'Sin aviso', i: 'x' }], d.recordar) + '</div>' +
      '<div class="rec-fecha row2"><label class="field"><span>Fecha</span><input type="date" name="fecha" value="' + esc(d.fecha) + '"></label><label class="field"><span>Hora</span><input type="time" name="hora" value="' + esc(d.hora) + '"></label></div>' +
      '<div class="rec-km">' + campoNum('kmMeta', 'Avisarme después de (km)', d.kmMeta, { ph: 'Ej. 5000', entero: 1 }) + '<p class="hint">Cuenta los km que registres en tus turnos desde ' + (edit && t.kmBase != null ? 'que creaste la tarea (' + U.num(kmAhora - t.kmBase) + ' km hasta hoy)' : 'hoy') + '.</p></div>' +
      '<div class="field rec-rep"><span>Repetir</span>' + ui.chips('repetir', [{ v: 'no', l: 'No' }, { v: 'diaria', l: 'Cada día' }, { v: 'semanal', l: 'Cada semana' }, { v: 'mensual', l: 'Cada mes' }, { v: 'km', l: 'Al completarla (km)' }], d.repetir) + '</div>' +
      '<label class="field"><span>Nota (opcional)</span><textarea name="nota" rows="2" maxlength="400">' + esc(d.nota) + '</textarea></label>' + marcaTiempo(t) + '</form>';
    const pie = (edit ? '<button type="button" class="btn ghost danger-text" data-del>' + ui.icon('trash') + '<span>Borrar</span></button>' : '') + '<button type="button" class="btn primary" data-save>' + ui.icon('check') + '<span>Guardar</span></button>';
    ui.sheet({
      titulo: edit ? 'Editar tarea' : 'Nueva tarea', cuerpo, pie,
      alMontar: h => {
        const form = h.body.querySelector('form');
        const ver = () => {
          const r = ui.valorChips(form, 'recordar');
          form.querySelector('.rec-fecha').hidden = r !== 'fecha';
          form.querySelector('.rec-km').hidden = r !== 'km';
          form.querySelector('.rec-rep').hidden = r === 'ninguno';
          ui.$$('[data-chips=repetir] .chip', form).forEach(c => { c.hidden = r === 'km' ? !['no', 'km'].includes(c.dataset.v) : c.dataset.v === 'km'; });
        };
        form.addEventListener('cambio', ver); ver();
        form.addEventListener('click', e => {
          const p = e.target.closest('[data-pl]');
          if (!p) return;
          const pl = PLANTILLAS[+p.dataset.pl];
          form.querySelector('[name=titulo]').value = pl.titulo;
          ['categoria', 'prioridad', 'recordar', 'repetir'].forEach(k => ui.$$('[data-chips=' + k + '] .chip', form).forEach(c => { const on = c.dataset.v === pl[k]; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); }));
          if (pl.kmMeta) form.querySelector('[name=kmMeta]').value = pl.kmMeta;
          ver();
        });
        h.el.querySelector('[data-save]').onclick = () => {
          const x = ui.leerForm(form);
          const errs = [];
          if (!x.titulo.trim()) errs.push('Escribe qué hay que hacer.');
          if (x.recordar === 'fecha' && !U.esFecha(x.fecha)) errs.push('Elige la fecha del aviso.');
          if (x.recordar === 'km' && !(+x.kmMeta > 0)) errs.push('Escribe cada cuántos km avisar.');
          if (!errores(form, errs)) return;
          const datos = { titulo: x.titulo, nota: x.nota, categoria: x.categoria, prioridad: x.prioridad, recordar: x.recordar, repetir: x.recordar === 'ninguno' ? 'no' : (x.repetir || 'no'), hecho: edit ? t.hecho : false, hechoEn: edit ? t.hechoEn : null };
          if (x.recordar === 'fecha') { datos.fecha = x.fecha; datos.hora = x.hora; }
          if (x.recordar === 'km') { datos.kmMeta = x.kmMeta; datos.kmBase = edit && t.kmBase != null && t.recordar === 'km' ? t.kmBase : kmAhora; }
          if (edit) { datos.id = t.id; if (t.demo) datos.demo = true; }
          S.guardar('tareas', datos);
          h.close();
          ui.toast(edit ? 'Tarea actualizada' : 'Tarea creada');
        };
        const del = h.el.querySelector('[data-del]');
        if (del) del.onclick = async () => {
          if (!(await ui.confirmar('¿Borrar esta tarea?', t.titulo, { ok: 'Borrar', peligro: true }))) return;
          const x = S.borrar('tareas', t.id);
          h.close();
          ui.toast('Tarea borrada', { accion: 'Deshacer', alAccion: () => S.restaurar('tareas', x) });
        };
      }
    });
  };

  // ---------- Menú rápido (+) ----------
  F.rapido = function () {
    const s = S.get();
    const crono = s.turnoActivo;
    const items = [
      { a: 'turno', i: 'route', t: 'Registrar turno', d: 'Horas, viajes y ganancia' },
      crono ? { a: 'terminar', i: 'stop', t: 'Terminar turno', d: 'En curso desde las ' + U.hora(crono.inicio) } : { a: 'crono', i: 'play', t: 'Iniciar turno ahora', d: 'Cronómetro: anota al terminar' },
      { a: 'gasolina', i: 'fuel', t: 'Cargar gasolina', d: 'Monto, ' + U.nombreVol(true) + ' y precio' },
      { a: 'gasto', i: 'wallet', t: 'Otro gasto', d: 'Insumos, lavado, mantenimiento…' },
      { a: 'tarea', i: 'check-square', t: 'Nueva tarea', d: 'Algo por hacer con aviso' }
    ];
    ui.sheet({
      titulo: '¿Qué quieres anotar?', clase: 'sheet-sm',
      cuerpo: '<div class="quick-grid">' + items.map(x => '<button type="button" class="quick-item" data-q="' + x.a + '">' + ui.icon(x.i, 'lg') + '<b>' + esc(x.t) + '</b><small>' + esc(x.d) + '</small></button>').join('') + '</div>',
      alMontar: h => {
        h.body.addEventListener('click', e => {
          const b = e.target.closest('[data-q]');
          if (!b) return;
          h.close();
          setTimeout(() => F.accion(b.dataset.q), 240);
        });
      }
    });
  };
  F.accion = function (a) {
    if (a === 'turno') F.turno();
    else if (a === 'crono') F.iniciarCrono();
    else if (a === 'terminar') F.terminarCrono();
    else if (a === 'gasolina') F.gasto(null, { categoria: 'gasolina' });
    else if (a === 'gasto') F.gasto(null, { categoria: 'insumos', libre: true });
    else if (a === 'tarea') F.tarea();
  };
  F.iniciarCrono = function () {
    if (S.get().turnoActivo) { F.terminarCrono(); return; }
    S.iniciarTurno();
    ui.toast('¡Buen viaje! Turno iniciado a las ' + U.hora(S.get().turnoActivo.inicio));
  };
  F.terminarCrono = function () {
    const ta = S.get().turnoActivo;
    if (!ta) return;
    const fin = U.horaActual();
    const mismoMin = fin === ta.inicio;
    F.turno(null, { fecha: ta.fecha, inicio: ta.inicio, fin: mismoMin ? U.minToTime(U.timeToMin(fin) + 1) : fin, desdeCrono: true });
  };
})(typeof window !== 'undefined' ? window : globalThis);
