/* Ruta Neta — utilidades compartidas: fechas, formatos, colores, escape y azar con semilla.
   Sin dependencias. Corre en el navegador y en Node (las pruebas de pruebas/ la cargan). */
(function (root) {
  'use strict';
  const RN = root.RN = root.RN || {};

  const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  const DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  // Lo cambia app.js según los ajustes del usuario.
  const config = { moneda: 'L', reloj: '12', volumen: 'gal' };

  const pad2 = n => String(n).padStart(2, '0');
  const RE_FECHA = /^\d{4}-\d{2}-\d{2}$/;
  const RE_HORA = /^\d{2}:\d{2}$/;

  // ---------- Fechas (siempre texto 'AAAA-MM-DD' en hora local) ----------
  function dateToStr(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  // Mediodía: sumar días nunca cae en un cambio de horario.
  function strToDate(s) { const p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
  function hoy(now) { return dateToStr(now || new Date()); }
  function addDays(s, n) { const d = strToDate(s); d.setDate(d.getDate() + n); return dateToStr(d); }
  // Devuelve el día 1 del mes desplazado.
  function addMonths(s, n) { const d = strToDate(s); return dateToStr(new Date(d.getFullYear(), d.getMonth() + n, 1, 12)); }
  function dow(s) { return (strToDate(s).getDay() + 6) % 7; } // 0 = lunes … 6 = domingo
  function weekStart(s) { return addDays(s, -dow(s)); }
  function weekEnd(s) { return addDays(weekStart(s), 6); }
  function monthStart(s) { return s.slice(0, 7) + '-01'; }
  function monthEnd(s) { const d = strToDate(monthStart(s)); return dateToStr(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12)); }
  function daysBetween(a, b) { return Math.round((strToDate(b) - strToDate(a)) / 864e5); }
  function eachDay(from, to) { const out = []; for (let c = from; c <= to; c = addDays(c, 1)) out.push(c); return out; }
  function isoWeek(s) {
    const d = strToDate(s);
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const n = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - n);
    const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return { anio: t.getUTCFullYear(), semana: Math.ceil(((t - y0) / 864e5 + 1) / 7) };
  }
  function esFecha(s) { return typeof s === 'string' && RE_FECHA.test(s); }
  function esHora(s) { return typeof s === 'string' && RE_HORA.test(s); }

  // ---------- Horas ----------
  function timeToMin(t) { if (!esHora(t)) return null; return +t.slice(0, 2) * 60 + +t.slice(3, 5); }
  function minToTime(m) { m = Math.round(m); m = ((m % 1440) + 1440) % 1440; return pad2(Math.floor(m / 60)) + ':' + pad2(m % 60); }
  function horaActual(now) { const d = now || new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }

  // ---------- Números y dinero ----------
  const nfCache = {};
  function nf(dec) {
    if (!nfCache[dec]) nfCache[dec] = new Intl.NumberFormat('es-HN', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    return nfCache[dec];
  }
  function signo(n, dec) { return n < 0 && +Math.abs(n).toFixed(dec) !== 0 ? '−' : ''; }
  function num(n, dec = 0) {
    if (n == null || n === '' || !isFinite(n)) return '—';
    return signo(n, dec) + nf(dec).format(Math.abs(n));
  }
  function money(n, dec = 2) {
    if (n == null || n === '' || !isFinite(n)) return '—';
    return signo(n, dec) + config.moneda + '\u00a0' + nf(dec).format(Math.abs(n));
  }
  const money0 = n => money(n, 0);
  // Ejes: completo bajo 10 000, compacto desde ahí (10k, 1.2M).
  function compactNum(n, maxAbs) {
    if (n == null || !isFinite(n)) return '—';
    const ref = maxAbs != null ? maxAbs : Math.abs(n);
    const a = Math.abs(n);
    if (ref >= 1e6) return signo(n, 1) + (a / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    if (ref >= 1e4) return signo(n, 0) + Math.round(a / 1000) + 'k';
    return signo(n, 0) + nf(a < 10 && a % 1 ? 1 : 0).format(a);
  }
  function pct(x, dec = 0) {
    if (x == null || !isFinite(x)) return '—';
    if (x > 0 && x * 100 < 0.5 * Math.pow(10, -dec)) return '<' + num(Math.pow(10, -dec), dec) + '%';
    return num(x * 100, dec) + '%';
  }
  function signedPct(x) {
    if (x == null || !isFinite(x)) return '—';
    const v = Math.round(x * 100);
    return (v > 0 ? '+' : v < 0 ? '−' : '') + nf(0).format(Math.abs(v)) + '%';
  }
  function dur(min, corto) {
    if (min == null || !isFinite(min)) return '—';
    min = Math.round(min);
    const h = Math.floor(min / 60), m = min % 60;
    if (corto) return h ? h + 'h' + (m ? ' ' + pad2(m) + 'm' : '') : m + 'm';
    if (!h) return m + ' min';
    return h + ' h' + (m ? ' ' + m + ' min' : '');
  }
  const round2 = n => Math.round((+n || 0) * 100) / 100;
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const sum = (arr, fn) => arr.reduce((s, x) => s + (fn ? fn(x) : x), 0);
  const unidadVol = () => config.volumen === 'L' ? 'L' : 'gal';
  const nombreVol = (plural) => config.volumen === 'L' ? (plural ? 'litros' : 'litro') : (plural ? 'galones' : 'galón');

  // ---------- Horas para mostrar (12 h o 24 h) ----------
  function hora(t) {
    const m = typeof t === 'number' ? ((Math.round(t) % 1440) + 1440) % 1440 : timeToMin(t);
    if (m == null) return '—';
    const h = Math.floor(m / 60), mi = m % 60;
    if (config.reloj === '24') return pad2(h) + ':' + pad2(mi);
    return (h % 12 || 12) + ':' + pad2(mi) + (h < 12 ? ' a. m.' : ' p. m.');
  }
  function horaEje(h) {
    h = ((h % 24) + 24) % 24;
    if (config.reloj === '24') return String(h);
    return (h % 12 || 12) + (h < 12 ? 'a' : 'p');
  }
  function franja(desde, hasta) {
    desde = ((desde % 24) + 24) % 24; hasta = ((hasta % 24) + 24) % 24;
    if (config.reloj === '24') return pad2(desde) + ':00–' + pad2(hasta) + ':00';
    const f = h => ({ n: h % 12 || 12, s: h < 12 ? 'a. m.' : 'p. m.' });
    const a = f(desde), b = f(hasta);
    return a.s === b.s ? a.n + '–' + b.n + ' ' + b.s : a.n + ' ' + a.s + ' – ' + b.n + ' ' + b.s;
  }

  // ---------- Fechas para mostrar ----------
  const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  function fecha(s, estilo = 'media') {
    if (!esFecha(s)) return '—';
    const d = strToDate(s), di = dow(s), dd = d.getDate(), m = d.getMonth(), y = d.getFullYear();
    switch (estilo) {
      case 'corta': return dd + ' ' + MESES_CORTOS[m];
      case 'media': return DIAS_CORTOS[di].toLowerCase() + ' ' + dd + ' ' + MESES_CORTOS[m];
      case 'completa': return dd + ' ' + MESES_CORTOS[m] + ' ' + y;
      case 'larga': return DIAS[di].toLowerCase() + ' ' + dd + ' de ' + MESES[m];
      case 'larga-anio': return DIAS[di].toLowerCase() + ' ' + dd + ' de ' + MESES[m] + ' de ' + y;
      case 'dmy': return pad2(dd) + '/' + pad2(m + 1) + '/' + y;
      default: return s;
    }
  }
  function rango(from, to) {
    if (!esFecha(from) || !esFecha(to)) return '—';
    if (from === to) return fecha(from, 'media') + ' ' + from.slice(0, 4);
    const a = strToDate(from), b = strToDate(to);
    if (a.getFullYear() === b.getFullYear()) {
      if (a.getMonth() === b.getMonth()) return a.getDate() + ' – ' + b.getDate() + ' ' + MESES_CORTOS[b.getMonth()] + ' ' + b.getFullYear();
      return a.getDate() + ' ' + MESES_CORTOS[a.getMonth()] + ' – ' + b.getDate() + ' ' + MESES_CORTOS[b.getMonth()] + ' ' + b.getFullYear();
    }
    return fecha(from, 'completa') + ' – ' + fecha(to, 'completa');
  }
  function mesNombre(s) { const d = strToDate(s.length === 7 ? s + '-01' : s); return cap(MESES[d.getMonth()]) + ' ' + d.getFullYear(); }
  function fechaHora(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d)) return '—';
    return fecha(dateToStr(d), 'completa') + ', ' + hora(d.getHours() * 60 + d.getMinutes());
  }
  function haceCuanto(iso, now) {
    const d = new Date(iso); if (isNaN(d)) return '';
    const s = Math.round(((now || new Date()) - d) / 1000);
    if (s < 60) return 'hace un momento';
    if (s < 3600) return 'hace ' + Math.floor(s / 60) + ' min';
    if (s < 86400) return 'hace ' + Math.floor(s / 3600) + ' h';
    const dias = Math.floor(s / 86400);
    return dias === 1 ? 'ayer' : 'hace ' + dias + ' días';
  }
  function saludo(now) {
    const h = (now || new Date()).getHours();
    return h >= 5 && h < 12 ? 'Buenos días' : h >= 12 && h < 19 ? 'Buenas tardes' : 'Buenas noches';
  }

  // ---------- Rangos rápidos ----------
  const PRESETS = [
    { id: 'hoy', label: 'Hoy' }, { id: 'ayer', label: 'Ayer' },
    { id: 'semana', label: 'Esta semana' }, { id: 'semana_pasada', label: 'Semana pasada' },
    { id: 'mes', label: 'Este mes' }, { id: 'mes_pasado', label: 'Mes pasado' },
    { id: '7d', label: 'Últimos 7 días' }, { id: '30d', label: 'Últimos 30 días' },
    { id: '90d', label: 'Últimos 90 días' }, { id: 'anio', label: 'Este año' }, { id: 'todo', label: 'Todo' }
  ];
  function presetRango(id, h, extremos) {
    h = h || hoy();
    switch (id) {
      case 'hoy': return { from: h, to: h };
      case 'ayer': { const a = addDays(h, -1); return { from: a, to: a }; }
      case 'semana': return { from: weekStart(h), to: weekEnd(h) };
      case 'semana_pasada': { const s = addDays(weekStart(h), -7); return { from: s, to: addDays(s, 6) }; }
      case 'mes': return { from: monthStart(h), to: monthEnd(h) };
      case 'mes_pasado': { const m = addMonths(h, -1); return { from: m, to: monthEnd(m) }; }
      case '7d': return { from: addDays(h, -6), to: h };
      case '30d': return { from: addDays(h, -29), to: h };
      case '90d': return { from: addDays(h, -89), to: h };
      case 'anio': return { from: h.slice(0, 4) + '-01-01', to: h.slice(0, 4) + '-12-31' };
      case 'todo': {
        const min = extremos && extremos.min && extremos.min < h ? extremos.min : h;
        const max = extremos && extremos.max && extremos.max > h ? extremos.max : h;
        return { from: min, to: max };
      }
      default: return null;
    }
  }

  // ---------- Escalas de ejes ----------
  function niceStep(rangoV, count) {
    const raw = rangoV / Math.max(1, count);
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    const f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  }
  function ticks(min, max, count = 4) {
    if (!(max > min)) max = min + 1;
    const step = niceStep(max - min, count);
    const lo = Math.floor(min / step + 1e-9) * step, hi = Math.ceil(max / step - 1e-9) * step;
    const out = [];
    for (let v = lo; v <= hi + step * 1e-6; v += step) out.push(+v.toFixed(10));
    return { lo, hi: hi > lo ? hi : lo + step, step, ticks: out };
  }

  // ---------- Colores ----------
  function hexRgb(h) {
    h = String(h || '').replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return isNaN(n) ? [0, 0, 0] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbHex(r) { return '#' + r.map(v => pad2(Math.round(clamp(v, 0, 255)).toString(16))).join(''); }
  // t = cuánto de b (0 = solo a, 1 = solo b)
  function mezclar(a, b, t) { const x = hexRgb(a), y = hexRgb(b); return rgbHex(x.map((v, i) => v + (y[i] - v) * t)); }
  function luminancia(hex) {
    const c = hexRgb(hex).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contraste(a, b) { const la = luminancia(a), lb = luminancia(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }
  function rgba(hex, a) { const c = hexRgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  // ---------- Varios ----------
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) { return s == null ? '' : String(s).replace(/[&<>"']/g, c => ESC[c]); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  // mulberry32: el mismo número de semilla da siempre los mismos datos de ejemplo.
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function debounce(fn, ms) { let t; return function () { const args = arguments; clearTimeout(t); t = setTimeout(() => fn.apply(this, args), ms); }; }
  function csv(filas) {
    const cel = v => {
      if (v == null) return '';
      const s = String(v);
      return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    return '﻿' + filas.map(f => f.map(cel).join(',')).join('\r\n');
  }
  // En la app de Android no hay descargas: se guarda el archivo y se abre el menú de compartir
  // (Drive, WhatsApp, correo, Archivos). Si eso falla, queda en Documentos.
  function pluginsNativos() {
    const C = root.Capacitor;
    return C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.Filesystem && C.Plugins.Share ? C.Plugins : null;
  }
  function aBase64(blob) {
    return new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => mal(r.error); r.readAsDataURL(blob); });
  }
  async function descargarNativo(P, blob, nombre) {
    const data = await aBase64(blob);
    try {
      const f = await P.Filesystem.writeFile({ path: nombre, data, directory: 'CACHE' });
      await P.Share.share({ title: nombre, files: [f.uri] });
    } catch (e) {
      if (e && /cancel/i.test(String(e.message || e))) return;
      await P.Filesystem.writeFile({ path: 'RutaNeta/' + nombre, data, directory: 'DOCUMENTS', recursive: true });
      if (RN.ui && RN.ui.toast) RN.ui.toast('Guardado en Documentos/RutaNeta: ' + nombre);
    }
  }
  function descargar(contenido, nombre, tipo) {
    const blob = contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo || 'application/octet-stream' });
    const P = pluginsNativos();
    if (P) {
      descargarNativo(P, blob, nombre).catch(() => { if (RN.ui && RN.ui.toast) RN.ui.toast('No se pudo guardar el archivo.', { tipo: 'error' }); });
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = nombre; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  function slug(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

  RN.util = {
    DIAS, DIAS_CORTOS, MESES, MESES_CORTOS, config, pad2,
    dateToStr, strToDate, hoy, addDays, addMonths, dow, weekStart, weekEnd, monthStart, monthEnd, daysBetween, eachDay, isoWeek, esFecha, esHora,
    timeToMin, minToTime, horaActual,
    num, money, money0, compactNum, pct, signedPct, dur, round2, clamp, sum, unidadVol, nombreVol,
    hora, horaEje, franja, cap, fecha, rango, mesNombre, fechaHora, haceCuanto, saludo,
    PRESETS, presetRango, ticks,
    hexRgb, rgbHex, mezclar, luminancia, contraste, rgba,
    esc, uid, rng, debounce, csv, descargar, slug
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = RN.util;
})(typeof window !== 'undefined' ? window : globalThis);
