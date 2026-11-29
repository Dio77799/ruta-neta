/* Ruta Neta — bienvenida: pide el nombre, el estilo y lo básico, y saluda. */
(function (root) {
  'use strict';
  const RN = root.RN;
  const U = RN.util, S = RN.store, ui = RN.ui;
  const esc = U.esc;
  let paso = 1;
  const datos = { nombre: '', moneda: 'L', metaDiaria: '', plataformas: ['Uber'], demo: true };
  const MONEDAS = [{ v: 'L', l: 'Lempira (L)' }, { v: '$', l: 'Dólar ($)' }, { v: 'Q', l: 'Quetzal (Q)' }, { v: '₡', l: 'Colón (₡)' }, { v: 'C$', l: 'Córdoba (C$)' }, { v: 'MX$', l: 'Peso mexicano (MX$)' }, { v: 'S/', l: 'Sol (S/)' }, { v: '€', l: 'Euro (€)' }];

  let nLogo = 0;
  function logo(cls) {
    const id = 'lg-' + (++nLogo);
    return '<svg class="' + (cls || 'logo') + '" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--a1)"/><stop offset="1" stop-color="var(--a2)"/></linearGradient></defs>' +
      '<rect width="64" height="64" rx="18" fill="url(#' + id + ')"/><path d="M16 44c6 0 8-5 12-12s7-12 14-12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="16" cy="44" r="5" fill="#fff"/><path d="M38 14h10v10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function render(el) {
    const A = S.get().ajustes;
    let html = '<div class="ob"><div class="ob-steps" aria-label="Paso ' + paso + ' de 3">' + [1, 2, 3].map(i => '<i class="' + (i <= paso ? 'on' : '') + '"></i>').join('') + '</div>';
    if (paso === 1) {
      html += '<div class="ob-hero">' + logo() + '<h1>Ruta Neta</h1><p class="ob-lead">Mide qué horarios, rutas y días te dejan más dinero, cuánto se va en gasolina y cuánto ganas de verdad.</p></div>' +
        '<ul class="ob-feats"><li>' + ui.icon('route') + '<span>Registra tus turnos en segundos o con el cronómetro.</span></li>' +
        '<li>' + ui.icon('chart') + '<span>Gráficos de tus mejores horas, días y rutas, con pura matemática.</span></li>' +
        '<li>' + ui.icon('file') + '<span>Reporte semanal y mensual, y descarga en PDF.</span></li>' +
        '<li>' + ui.icon('lock') + '<span>Tus datos se quedan en este teléfono.</span></li></ul>' +
        '<form class="ob-form" data-form="nombre" novalidate><label class="field big"><span>¿Cómo te llamas?</span><input name="nombre" autocomplete="given-name" maxlength="30" value="' + esc(datos.nombre) + '" placeholder="Tu nombre" required autofocus></label>' +
        '<p class="err" hidden>Escribe tu nombre para continuar.</p><button class="btn primary wide lg" type="submit">Continuar ' + ui.icon('chevron-right') + '</button></form>';
    } else if (paso === 2) {
      html += '<div class="ob-hello"><h1>¡Hola, ' + esc(datos.nombre) + '!</h1><p class="ob-lead">Elige cómo quieres que se vea tu app. Puedes cambiarlo cuando quieras.</p></div>' +
        RN.views.ajustes.selectorTema(A) +
        '<button class="btn primary wide lg" data-ir="3">Continuar ' + ui.icon('chevron-right') + '</button><button class="btn ghost wide" data-ir="1">Atrás</button>';
    } else {
      html += '<div class="ob-hello"><h1>Último paso</h1><p class="ob-lead">Esto ajusta los cálculos. Todo se puede cambiar después en Ajustes.</p></div>' +
        '<form class="ob-form" data-form="final" novalidate>' +
        '<label class="field"><span>Moneda</span><select name="moneda">' + MONEDAS.map(m => '<option value="' + esc(m.v) + '"' + (m.v === datos.moneda ? ' selected' : '') + '>' + esc(m.l) + '</option>').join('') + '</select></label>' +
        '<div class="field"><span>¿En qué plataformas trabajas?</span>' + ui.chips('plataformas', ['Uber', 'InDrive', 'DiDi', 'Particular', 'Otra'], datos.plataformas, { multi: true }) + '</div>' +
        '<label class="field"><span>Meta de ganancia neta por día (opcional)</span><input type="number" inputmode="decimal" name="metaDiaria" min="0" step="any" value="' + esc(datos.metaDiaria) + '" placeholder="Ej. 1200"></label>' +
        '<label class="check"><input type="checkbox" name="demo"' + (datos.demo ? ' checked' : '') + '><span><b>Cargar datos de ejemplo</b><small>10 semanas simuladas para explorar gráficos y reportes. Se borran con un toque en Más → Respaldo.</small></span></label>' +
        '<button class="btn primary wide lg" type="submit">Empezar ' + ui.icon('sparkles') + '</button><button class="btn ghost wide" type="button" data-ir="2">Atrás</button></form>';
    }
    html += '</div>';
    el.innerHTML = html;
    const f = el.querySelector('form');
    el.onclick = e => {
      const b = e.target.closest('[data-ir]');
      if (b) { paso = +b.dataset.ir; render(el); return; }
      const t = e.target.closest('.theme-card[data-tema]');
      if (t) { S.setAjustes({ tema: t.dataset.tema }); RN.app.aplicarTema(); render(el); return; }
      const a = e.target.closest('.swatch[data-acento]');
      if (a) { S.setAjustes({ acento: a.dataset.acento }); RN.app.aplicarTema(); render(el); }
    };
    el.oninput = e => { if (e.target.matches('[data-acento-custom]')) { S.setAjustes({ acento: 'custom', acentoCustom: e.target.value }); RN.app.aplicarTema(); } };
    if (f && f.dataset.form === 'nombre') {
      f.onsubmit = e => {
        e.preventDefault();
        const v = f.nombre.value.trim();
        if (!v) { f.querySelector('.err').hidden = false; f.nombre.focus(); return; }
        datos.nombre = v.replace(/\s+/g, ' ');
        paso = 2; render(el);
      };
    }
    if (f && f.dataset.form === 'final') {
      f.onsubmit = e => {
        e.preventDefault();
        const x = ui.leerForm(f);
        datos.moneda = x.moneda; datos.metaDiaria = x.metaDiaria; datos.plataformas = x.plataformas.length ? x.plataformas : ['Uber']; datos.demo = x.demo;
        terminar();
      };
    }
  }

  function terminar() {
    const meta = +datos.metaDiaria > 0 ? +datos.metaDiaria : 0;
    const dias = 6;
    S.setAjustes({
      moneda: datos.moneda, plataformas: datos.plataformas,
      metas: meta ? { diaria: meta, semanal: Math.round(meta * dias), mensual: Math.round(meta * dias * 4.33) } : { diaria: 0, semanal: 0, mensual: 0 }
    }, 'Configuración inicial');
    U.config.moneda = datos.moneda;
    S.setPerfil({ nombre: datos.nombre });
    if (datos.demo) S.generarDemo();
    paso = 1;
    const capa = document.createElement('div');
    capa.className = 'saludo-capa';
    capa.innerHTML = '<div class="saludo-caja">' + logo('logo-sm') + '<h1>¡Todo listo, ' + esc(datos.nombre) + '!</h1><p>Tu ruta empieza aquí.</p></div>';
    document.body.appendChild(capa);
    void capa.offsetWidth;
    capa.classList.add('on');
    setTimeout(() => { capa.classList.add('fuera'); setTimeout(() => capa.remove(), 500); }, 1500);
    location.hash = '#/inicio';
    RN.app.render();
  }

  RN.views = RN.views || {};
  RN.views.bienvenida = { render, logo };
})(typeof window !== 'undefined' ? window : globalThis);
