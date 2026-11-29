/* Ruta Neta — generador de PDF propio (sin librerías ni internet).
   Escribe PDF 1.4 con Helvetica (codificación WinAnsi: tildes, ñ, ¿ y ¡), rectángulos, líneas y
   barras redondeadas. Arma el reporte semanal/mensual y la exportación de tablas. */
(function (root) {
  'use strict';
  const RN = root.RN = root.RN || {};
  const U = RN.util;

  // Anchos de Helvetica y Helvetica-Bold (1/1000 em), caracteres 32 a 126.
  const W_REG = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015,
    667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611,
    278, 278, 278, 469, 556, 333,
    556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500,
    334, 260, 334, 584];
  const W_BOLD = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975,
    722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611,
    333, 278, 333, 584, 556, 333,
    556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500,
    389, 280, 389, 584];
  const EXTRA = { '¿': 611, '¡': 333, '–': 556, '—': 1000, '•': 350, '…': 1000, '·': 278, '°': 400, 'º': 365, 'ª': 370, '€': 556, ' ': 278, ' ': 278, '−': 333 };
  const ESPECIAL = { '€': 128, '…': 133, '•': 149, '–': 150, '—': 151, '‘': 145, '’': 146, '“': 147, '”': 148, '−': 45, ' ': 32, ' ': 32 };

  const CAMBIOS = { '→': '->', '←': '<-', '≈': '~', '≤': '<=', '≥': '>=', '✓': 'Sí' };
  const normal = s => String(s).replace(/[→←≈≤≥✓]/g, c => CAMBIOS[c]);
  function anchoCar(ch, bold) {
    const c = ch.charCodeAt(0);
    const tabla = bold ? W_BOLD : W_REG;
    if (c >= 32 && c <= 126) return tabla[c - 32];
    if (EXTRA[ch] != null) return EXTRA[ch];
    const base = ch.normalize('NFD').charCodeAt(0);
    if (base >= 32 && base <= 126) return tabla[base - 32];
    return 556;
  }
  function textW(s, size, bold) { let w = 0; for (const ch of normal(s)) w += anchoCar(ch, bold); return w * size / 1000; }
  // Texto → bytes WinAnsi escapados para una cadena literal de PDF.
  function enc(str) {
    let out = '';
    for (const ch of normal(str)) {
      let c = ESPECIAL[ch] != null ? ESPECIAL[ch] : ch.codePointAt(0);
      if (c > 255 || (c >= 127 && c < 160 && ESPECIAL[ch] == null)) {
        const base = ch.normalize('NFD').codePointAt(0);
        c = base < 128 ? base : 63;
      }
      const b = String.fromCharCode(c);
      out += (b === '(' || b === ')' || b === '\\') ? '\\' + b : b;
    }
    return out;
  }
  const n = v => (Math.round(v * 100) / 100).toString();
  const rgb = hex => U.hexRgb(hex).map(v => (v / 255).toFixed(3)).join(' ');

  class Doc {
    constructor(opt) {
      opt = opt || {};
      this.W = opt.horizontal ? 841.89 : 595.28;
      this.H = opt.horizontal ? 595.28 : 841.89;
      this.titulo = opt.titulo || 'Ruta Neta';
      this.pages = [];
      this.page = null;
    }
    addPage() { this.page = []; this.pages.push(this.page); return this; }
    op(s) { this.page.push(s); }
    rect(x, y, w, h, fill) { this.op(rgb(fill) + ' rg ' + n(x) + ' ' + n(this.H - y - h) + ' ' + n(w) + ' ' + n(h) + ' re f'); }
    // Rectángulo con esquinas redondeadas (curvas de Bézier).
    rrect(x, y, w, h, r, fill) {
      r = Math.min(r, w / 2, h / 2);
      const k = 0.5523 * r, H = this.H;
      const X = v => n(v), Y = v => n(H - v);
      this.op(rgb(fill) + ' rg ' +
        X(x + r) + ' ' + Y(y) + ' m ' + X(x + w - r) + ' ' + Y(y) + ' l ' +
        X(x + w - r + k) + ' ' + Y(y) + ' ' + X(x + w) + ' ' + Y(y + r - k) + ' ' + X(x + w) + ' ' + Y(y + r) + ' c ' +
        X(x + w) + ' ' + Y(y + h - r) + ' l ' +
        X(x + w) + ' ' + Y(y + h - r + k) + ' ' + X(x + w - r + k) + ' ' + Y(y + h) + ' ' + X(x + w - r) + ' ' + Y(y + h) + ' c ' +
        X(x + r) + ' ' + Y(y + h) + ' l ' +
        X(x + r - k) + ' ' + Y(y + h) + ' ' + X(x) + ' ' + Y(y + h - r + k) + ' ' + X(x) + ' ' + Y(y + h - r) + ' c ' +
        X(x) + ' ' + Y(y + r) + ' l ' +
        X(x) + ' ' + Y(y + r - k) + ' ' + X(x + r - k) + ' ' + Y(y) + ' ' + X(x + r) + ' ' + Y(y) + ' c h f');
    }
    // Barra con punta redondeada arriba y base recta abajo.
    barra(x, yTop, w, h, r, fill) {
      if (h <= 0 || w <= 0) return;
      r = Math.min(r, w / 2, h);
      const k = 0.5523 * r, H = this.H, X = v => n(v), Y = v => n(H - v), yb = yTop + h;
      this.op(rgb(fill) + ' rg ' +
        X(x) + ' ' + Y(yb) + ' m ' + X(x) + ' ' + Y(yTop + r) + ' l ' +
        X(x) + ' ' + Y(yTop + r - k) + ' ' + X(x + r - k) + ' ' + Y(yTop) + ' ' + X(x + r) + ' ' + Y(yTop) + ' c ' +
        X(x + w - r) + ' ' + Y(yTop) + ' l ' +
        X(x + w - r + k) + ' ' + Y(yTop) + ' ' + X(x + w) + ' ' + Y(yTop + r - k) + ' ' + X(x + w) + ' ' + Y(yTop + r) + ' c ' +
        X(x + w) + ' ' + Y(yb) + ' l h f');
    }
    line(x1, y1, x2, y2, color, w) { this.op(rgb(color) + ' RG ' + n(w || 0.6) + ' w ' + n(x1) + ' ' + n(this.H - y1) + ' m ' + n(x2) + ' ' + n(this.H - y2) + ' l S'); }
    // y = línea base medida desde arriba
    text(x, y, s, o) {
      o = o || {};
      const size = o.size || 10, bold = !!o.bold;
      let t = normal(s == null ? '' : s);
      if (o.maxW) { while (t.length > 1 && textW(t, size, bold) > o.maxW) t = t.slice(0, -2) + '…'; }
      // El espaciado entre letras (Tc) es parte del estado gráfico y sigue vigente en los textos
      // siguientes: por eso se fija en cada texto, también en 0, y entra en la medida del ancho.
      const esp = o.espacio || 0;
      const w = textW(t, size, bold) + esp * Math.max(0, Array.from(t).length - 1);
      let tx = x;
      if (o.align === 'right') tx = x - w; else if (o.align === 'center') tx = x - w / 2;
      const sp = n(esp) + ' Tc ';
      this.op('BT /' + (bold ? 'F2' : 'F1') + ' ' + n(size) + ' Tf ' + sp + rgb(o.color || '#1b1a2e') + ' rg ' + n(tx) + ' ' + n(this.H - y) + ' Td (' + enc(t) + ') Tj ET');
      return w;
    }
    output() {
      const objs = [];
      const add = s => { objs.push(s); return objs.length; };
      const catalogo = add(null), paginas = add(null);
      const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
      const f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
      const hijos = [];
      for (const p of this.pages) {
        const contenido = p.join('\n');
        const c = add('<< /Length ' + contenido.length + ' >>\nstream\n' + contenido + '\nendstream');
        hijos.push(add('<< /Type /Page /Parent ' + paginas + ' 0 R /MediaBox [0 0 ' + n(this.W) + ' ' + n(this.H) + '] /Resources << /Font << /F1 ' + f1 + ' 0 R /F2 ' + f2 + ' 0 R >> >> /Contents ' + c + ' 0 R >>'));
      }
      objs[catalogo - 1] = '<< /Type /Catalog /Pages ' + paginas + ' 0 R >>';
      objs[paginas - 1] = '<< /Type /Pages /Kids [' + hijos.map(h => h + ' 0 R').join(' ') + '] /Count ' + hijos.length + ' >>';
      const d = new Date();
      const fecha = 'D:' + d.getFullYear() + U.pad2(d.getMonth() + 1) + U.pad2(d.getDate()) + U.pad2(d.getHours()) + U.pad2(d.getMinutes()) + U.pad2(d.getSeconds());
      const info = add('<< /Title (' + enc(this.titulo) + ') /Producer (Ruta Neta) /Creator (Ruta Neta) /CreationDate (' + fecha + ') >>');
      let out = '%PDF-1.4\n%âãÏÓ\n';
      const offs = [];
      objs.forEach((o, i) => { offs.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
      const xref = out.length;
      out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
      out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root ' + catalogo + ' 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
      const bytes = new Uint8Array(out.length);
      for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
      return bytes;
    }
  }

  function envolver(texto, size, bold, maxW) {
    const palabras = String(texto).split(/\s+/);
    const lineas = [];
    let cur = '';
    for (const p of palabras) {
      const t = cur ? cur + ' ' + p : p;
      if (textW(t, size, bold) > maxW && cur) { lineas.push(cur); cur = p; } else cur = t;
    }
    if (cur) lineas.push(cur);
    return lineas;
  }

  // Paleta del PDF (fondo blanco): acento del usuario + categóricos validados para modo claro.
  function paleta(opt) {
    let ac = (opt && opt.acento) || '#6d28d9';
    if (U.contraste(ac, '#ffffff') < 4.5) ac = U.mezclar(ac, '#000000', 0.3);
    return {
      ac, ac2: (opt && opt.acento2) || '#2563eb', tint: U.mezclar(ac, '#ffffff', 0.93), tint2: U.mezclar(ac, '#ffffff', 0.84),
      medio: U.mezclar(ac, '#ffffff', 0.58), INK: '#1b1a2e', MUTED: '#5d5a72', LINE: '#e2e0ec', ZEBRA: '#f7f6fb',
      GOOD: '#11752a', BAD: '#c4302f', C1: '#6a4ce2', C2: '#00b894', C3: '#f47230'
    };
  }

  function lienzo(d, P, M0) {
    const MX = M0 || 40;
    const ctx = { d, P, MX, CW: d.W - MX * 2, y: 0 };
    ctx.nueva = () => { d.addPage(); ctx.y = 52; };
    ctx.asegurar = h => { if (ctx.y + h > d.H - 52) { ctx.nueva(); return true; } return false; };
    // `sigue`: alto de lo que viene debajo del título, para no dejar un título huérfano al pie de página.
    ctx.seccion = (titulo, sub, sigue) => {
      const altoSub = sub ? envolver(sub, 8.5, false, ctx.CW).length * 11 : 0;
      ctx.asegurar(32 + altoSub + (sigue || 40));
      ctx.y += 8;
      d.text(MX, ctx.y + 12, titulo, { size: 12.5, bold: true, color: P.INK });
      ctx.y += 18;
      if (sub) {
        envolver(sub, 8.5, false, ctx.CW).forEach(l => { d.text(MX, ctx.y + 9, l, { size: 8.5, color: P.MUTED }); ctx.y += 11; });
      }
      ctx.y += 6;
    };
    ctx.pies = (izq) => {
      const total = d.pages.length;
      d.pages.forEach((p, i) => {
        d.page = p;
        d.line(MX, d.H - 36, d.W - MX, d.H - 36, P.LINE, 0.6);
        d.text(MX, d.H - 23, izq, { size: 7.5, color: P.MUTED, maxW: ctx.CW - 90 });
        d.text(d.W - MX, d.H - 23, 'Página ' + (i + 1) + ' de ' + total, { size: 7.5, color: P.MUTED, align: 'right' });
      });
    };
    // Tabla con encabezado que se repite en cada página. cols: [{l, w (fracción), n (numérica)}]
    ctx.tabla = (cols, filas, totales, opt) => {
      opt = opt || {};
      const rowH = opt.rowH || 15, size = opt.size || 8.4;
      const ws = cols.map(c => c.w * ctx.CW);
      const encabezado = () => {
        d.rect(MX, ctx.y, ctx.CW, rowH + 3, P.tint2);
        let x = MX;
        cols.forEach((c, i) => {
          d.text(c.n ? x + ws[i] - 5 : x + 5, ctx.y + rowH - 3, c.l, { size: size - 0.4, bold: true, color: P.MUTED, align: c.n ? 'right' : 'left', maxW: ws[i] - 8 });
          x += ws[i];
        });
        ctx.y += rowH + 3;
      };
      ctx.asegurar(rowH * 3);
      encabezado();
      filas.forEach((f, ri) => {
        if (ctx.asegurar(rowH + 2)) encabezado();
        if (ri % 2 === 1) d.rect(MX, ctx.y, ctx.CW, rowH, P.ZEBRA);
        let x = MX;
        cols.forEach((c, i) => {
          d.text(c.n ? x + ws[i] - 5 : x + 5, ctx.y + rowH - 4.2, f[i], { size, color: P.INK, align: c.n ? 'right' : 'left', maxW: ws[i] - 8 });
          x += ws[i];
        });
        ctx.y += rowH;
      });
      if (totales) {
        if (ctx.asegurar(rowH + 4)) encabezado();
        d.line(MX, ctx.y + 0.5, MX + ctx.CW, ctx.y + 0.5, P.medio, 0.8);
        let x = MX;
        cols.forEach((c, i) => {
          if (totales[i] != null && totales[i] !== '') d.text(c.n ? x + ws[i] - 5 : x + 5, ctx.y + rowH - 3.5, totales[i], { size, bold: true, color: P.INK, align: c.n ? 'right' : 'left', maxW: ws[i] - 8 });
          x += ws[i];
        });
        ctx.y += rowH + 2;
      }
      ctx.y += 8;
    };
    // Barras verticales: una serie, las resaltadas en el acento y el resto en el tono medio.
    ctx.barras = (etiquetas, valores, opt) => {
      opt = opt || {};
      const h = opt.alto || 120;
      ctx.asegurar(h + 30);
      const vals = valores.map(v => (v == null || !isFinite(v)) ? null : v);
      const max = Math.max(0, ...vals.filter(v => v != null));
      const min = Math.min(0, ...vals.filter(v => v != null));
      const tk = U.ticks(min, max > min ? max : min + 1, 3);
      const etY = tk.ticks.map(v => U.compactNum(v, tk.hi));
      const padL = Math.max(...etY.map(s => textW(s, 7.5))) + 8;
      const x0 = ctx.MX + padL, pw = ctx.CW - padL, top = ctx.y + 12;
      const Y = v => top + h - (v - tk.lo) / (tk.hi - tk.lo) * h;
      tk.ticks.forEach((v, i) => {
        const yy = Y(v);
        d.line(x0, yy, x0 + pw, yy, v === 0 ? '#c9c6d6' : P.LINE, v === 0 ? 0.8 : 0.5);
        d.text(x0 - 5, yy + 2.6, etY[i], { size: 7.5, color: P.MUTED, align: 'right' });
      });
      const band = pw / vals.length, bw = Math.min(16, band * 0.7);
      const hl = new Set(opt.resaltar || []);
      let iMax = -1;
      vals.forEach((v, i) => { if (v != null && v > 0 && (iMax < 0 || v > vals[iMax])) iMax = i; });
      vals.forEach((v, i) => {
        if (v == null || v === 0) return;
        const x = x0 + band * i + (band - bw) / 2;
        const color = hl.size ? (hl.has(i) ? P.ac : P.medio) : P.ac;
        if (v > 0) d.barra(x, Y(v), bw, Y(0) - Y(v), 2.5, color);
        else d.rect(x, Y(0), bw, Y(v) - Y(0), P.BAD);
      });
      if (iMax >= 0) d.text(x0 + band * iMax + band / 2, Y(vals[iMax]) - 4, (opt.fmt || U.money0)(vals[iMax]), { size: 7.5, bold: true, color: P.INK, align: 'center' });
      const cada = opt.cada || Math.max(1, Math.ceil(vals.length / Math.floor(pw / 26)));
      etiquetas.forEach((l, i) => { if (i % cada === 0) d.text(x0 + band * i + band / 2, top + h + 11, l, { size: 7.2, color: P.MUTED, align: 'center' }); });
      ctx.y = top + h + 22;
    };
    return ctx;
  }

  // ---------- Reporte semanal / mensual / personalizado ----------
  function reporte(M, opt) {
    const P = paleta(opt);
    const d = new Doc({ titulo: M.titulo + ' · ' + M.rango });
    const c = lienzo(d, P);
    const { MX, CW } = c;
    const R = M.R;
    d.addPage();
    d.rect(0, 0, d.W, 106, P.ac);
    d.rect(0, 106, d.W, 4, P.ac2);
    d.text(MX, 30, 'RUTA NETA', { size: 9, bold: true, color: '#ffffff', espacio: 1.4 });
    d.text(d.W - MX, 30, 'Generado ' + U.fechaHora(M.generado), { size: 8.5, color: '#ffffff', align: 'right' });
    d.text(MX, 64, M.titulo, { size: 25, bold: true, color: '#ffffff' });
    d.text(MX, 88, M.rango + (M.nombre ? '   ·   ' + M.nombre : ''), { size: 11.5, color: '#ffffff' });
    c.y = 132;
    if (M.vacio) {
      d.text(MX, c.y, 'No hay turnos ni gastos registrados en este período.', { size: 12, color: P.MUTED });
      c.pies('Ruta Neta · ' + M.titulo + ' · ' + M.rango);
      return d.output();
    }
    // Tarjetas de cifras
    const dl = M.deltas;
    const kpis = [
      ['Ganancia neta', U.money(R.neto), dl.neto, true],
      ['Ganancia bruta', U.money(R.bruto), dl.bruto, true],
      ['Gastos totales', U.money(R.gastos), dl.gastos, false],
      ['Neto tras gasolina', U.money(R.netoGas), dl.netoGas, true],
      ['Gasolina', U.money(R.gasolina), dl.gasolina, false],
      ['Neto por hora', U.money(R.porHoraNeto), dl.porHoraNeto, true],
      ['Horas trabajadas', U.dur(R.minutos), dl.horas, null],
      ['Viajes', U.num(R.viajes), dl.viajes, null],
      ['Km recorridos', U.num(R.km) + ' km', dl.km, null]
    ];
    const cols = 3, gap = 8, bw = (CW - gap * (cols - 1)) / cols, bh = 56;
    kpis.forEach((k, i) => {
      const x = MX + (i % cols) * (bw + gap), y = c.y + Math.floor(i / cols) * (bh + gap);
      d.rrect(x, y, bw, bh, 6, i === 0 ? P.tint2 : P.tint);
      if (i === 0) d.rect(x, y + 8, 3, bh - 16, P.ac);
      d.text(x + 11, y + 16, k[0], { size: 8.5, color: P.MUTED });
      d.text(x + 11, y + 35, k[1], { size: 14.5, bold: true, color: P.INK, maxW: bw - 18 });
      if (k[2] != null) {
        const sube = k[2] >= 0, bueno = k[3] == null ? null : (k[3] ? sube : !sube);
        d.text(x + 11, y + 48, U.signedPct(k[2]) + ' vs ' + M.prevNombre, { size: 7.5, color: bueno == null ? P.MUTED : bueno ? P.GOOD : P.BAD, maxW: bw - 18 });
      }
    });
    c.y += 3 * (bh + gap) + 4;
    if (M.prevParcial) { d.text(MX, c.y + 4, 'El período está en curso: se compara con los mismos días del ' + M.prevNombre + '.', { size: 7.5, color: P.MUTED }); c.y += 12; }

    // ¿A dónde se va lo que ganas?
    const partes = [['Te queda (neto)', Math.max(0, R.neto), P.C1], ['Otros gastos', R.otros, P.C2], ['Gasolina', R.gasolina, P.C3]].filter(p => p[1] > 0);
    const tot = U.sum(partes, p => p[1]);
    if (tot > 0) {
      c.seccion('¿A dónde se va lo que ganas?', R.neto < 0 ? 'Los gastos superaron lo ganado: el neto es ' + U.money(R.neto) + '.' : 'De cada ' + U.money0(100) + ' brutos te quedan ' + U.money0(100 * Math.max(0, R.neto) / (R.bruto || 1)) + '.');
      let x = MX;
      partes.forEach(p => {
        const w = CW * p[1] / tot - (partes.length > 1 ? 2 : 0);
        d.rrect(x, c.y, Math.max(w, 1), 22, 3, p[2]);
        const t = U.pct(p[1] / tot);
        if (textW(t, 8.5, true) + 12 < w) d.text(x + 7, c.y + 14.5, t, { size: 8.5, bold: true, color: '#ffffff' });
        x += w + 2;
      });
      c.y += 32;
      let lx = MX;
      partes.forEach(p => {
        const t = p[0] + ' ' + U.money(p[1]);
        const ancho = textW(t, 8.5) + 12;
        if (lx > MX && lx + ancho > MX + CW) { lx = MX; c.y += 14; }
        d.rrect(lx, c.y - 7, 8, 8, 2, p[2]);
        d.text(lx + 12, c.y, t, { size: 8.5, color: P.INK });
        lx += ancho + 22;
      });
      c.y += 14;
    }
    if (M.meta > 0) {
      const p = R.neto / M.meta;
      c.asegurar(40);
      d.text(MX, c.y + 10, 'Meta ' + (M.tipo === 'mensual' ? 'mensual' : 'semanal') + ': ' + U.money0(M.meta) + ' netos · ' + (p >= 1 ? 'cumplida (' + U.pct(p) + ')' : 'vas al ' + U.pct(p)), { size: 9.5, bold: true, color: P.INK });
      d.rrect(MX, c.y + 16, CW, 8, 4, P.tint2);
      if (p > 0) d.rrect(MX, c.y + 16, Math.max(8, CW * Math.min(1, p)), 8, 4, P.ac);
      c.y += 34;
    }
    // Ganancia por hora del día
    const ph = M.perfil.porHora;
    const conDato = ph.filter(v => v != null).sort((a, b) => b - a);
    const umbral = conDato.length ? conDato[Math.min(2, conDato.length - 1)] : Infinity;
    const top3 = ph.map((v, h) => v != null && v >= umbral ? h : -1).filter(h => h >= 0);
    c.seccion('Ganancia por hora trabajada según la hora del día', 'Cuánto ganaste en promedio por cada hora trabajada en esa franja (bruto). Resaltadas, las 3 mejores horas.', 146);
    c.barras(ph.map((_, h) => U.horaEje(h)), ph, { resaltar: top3, fmt: v => U.money0(v) + '/h', cada: 2, alto: 110 });
    // Por día
    if (M.tipo === 'semanal' || (M.dias && M.dias.length <= 10)) {
      c.seccion('Ganancia neta por día', null, 136);
      c.barras(M.dias.map(r => U.DIAS_CORTOS[U.dow(r.key)] + ' ' + (+r.key.slice(8))), M.dias.map(r => r.neto), { fmt: U.money0, alto: 100, cada: 1 });
    } else {
      c.seccion('Bruto promedio por día trabajado, según el día de la semana', null, 136);
      c.barras(M.semanal.map(r => r.corto), M.semanal.map(r => r.porDia), { fmt: U.money0, alto: 100, cada: 1 });
    }
    // Observaciones
    if (M.insights.length) {
      c.seccion('Observaciones');
      M.insights.forEach(it => {
        const lineas = envolver(it.texto, 9, false, CW - 14);
        c.asegurar(lineas.length * 12 + 4);
        d.text(MX, c.y + 9, '•', { size: 9, bold: true, color: P.ac });
        lineas.forEach(l => { d.text(MX + 12, c.y + 9, l, { size: 9, color: P.INK }); c.y += 12; });
        c.y += 4;
      });
    }
    // Mejores franjas
    if (M.franjas.length) {
      c.seccion('Tus mejores franjas de ' + M.ancho + ' horas', 'Ventanas seguidas con suficientes horas registradas, de la más rentable a la menos.');
      c.tabla([{ l: 'Franja', w: 0.34 }, { l: 'Por hora', w: 0.17, n: 1 }, { l: 'Horas registradas', w: 0.2, n: 1 }, { l: 'Viajes', w: 0.13, n: 1 }, { l: 'Km/h', w: 0.16, n: 1 }],
        M.franjas.map(f => [U.franja(f.desde, f.hasta), U.money0(f.porHora), U.dur(f.minutos), U.num(f.viajes), f.velocidad ? U.num(f.velocidad) : '—']));
    }
    // Detalle
    const filasDia = (M.tipo === 'semanal' ? M.dias : M.dias.filter(r => r.turnos || r.nGastos));
    c.seccion(M.tipo === 'mensual' ? 'Detalle por día trabajado' : 'Detalle por día');
    const tablaCols = [{ l: 'Fecha', w: 0.16 }, { l: 'Horas', w: 0.1, n: 1 }, { l: 'Viajes', w: 0.08, n: 1 }, { l: 'Km', w: 0.08, n: 1 }, { l: 'Bruto', w: 0.12, n: 1 },
      { l: 'Gasolina', w: 0.11, n: 1 }, { l: 'Otros', w: 0.1, n: 1 }, { l: 'Neto', w: 0.13, n: 1 }, { l: 'Neto/h', w: 0.12, n: 1 }];
    const fila = r => [r.label, r.minutos ? U.dur(r.minutos, true) : '—', r.viajes ? U.num(r.viajes) : '—', r.km ? U.num(r.km) : '—', U.num(r.bruto, 2), U.num(r.gasolina, 2), U.num(r.otros, 2), U.num(r.neto, 2), r.porHoraNeto != null ? U.num(r.porHoraNeto, 0) : '—'];
    c.tabla(tablaCols, filasDia.map(fila), ['Total', U.dur(R.minutos, true), U.num(R.viajes), U.num(R.km), U.num(R.bruto, 2), U.num(R.gasolina, 2), U.num(R.otros, 2), U.num(R.neto, 2), R.porHoraNeto != null ? U.num(R.porHoraNeto, 0) : '—']);
    if (M.semanas && M.semanas.length) {
      c.seccion('Resumen por semana');
      c.tabla([{ l: 'Semana', w: 0.28 }].concat(tablaCols.slice(1).map(x => Object.assign({}, x, { w: x.w * 0.72 / 0.84 }))), M.semanas.map(r => fila(r)));
    }
    if (M.categorias.length) {
      c.seccion('Gastos por categoría');
      c.tabla([{ l: 'Categoría', w: 0.5 }, { l: 'Monto (' + U.config.moneda + ')', w: 0.25, n: 1 }, { l: '% del gasto', w: 0.25, n: 1 }],
        M.categorias.map(g => [g.nombre, U.num(g.monto, 2), U.pct(g.share)]), ['Total', U.num(R.gastos, 2), '100%']);
    }
    const tablaCampo = (titulo, lista) => {
      if (!lista.length) return;
      c.seccion(titulo);
      c.tabla([{ l: 'Nombre', w: 0.3 }, { l: 'Turnos', w: 0.1, n: 1 }, { l: 'Horas', w: 0.13, n: 1 }, { l: 'Bruto', w: 0.16, n: 1 }, { l: 'Por hora', w: 0.11, n: 1 }, { l: 'Por km', w: 0.1, n: 1 }, { l: 'Parte', w: 0.1, n: 1 }],
        lista.map(r => [r.nombre, U.num(r.turnos), U.dur(r.minutos, true), U.num(r.bruto, 2), r.porHora != null ? U.num(r.porHora, 0) : '—', r.porKm != null ? U.num(r.porKm, 1) : '—', U.pct(r.share)]));
    };
    tablaCampo('Por tipo de ruta', M.rutas);
    tablaCampo('Por plataforma', M.plataformas);
    c.asegurar(30);
    envolver('Cómo se calcula: bruto = ganancia de la app + propinas + bonos. Neto = bruto − todos los gastos. Neto tras gasolina = bruto − gasolina. Cada turno se reparte entre las horas que dura en proporción a los minutos. Datos registrados por ' + (M.nombre || 'el conductor') + ' en Ruta Neta.', 7.5, false, CW)
      .forEach(l => { d.text(MX, c.y + 8, l, { size: 7.5, color: P.MUTED }); c.y += 10; });
    c.pies('Ruta Neta · ' + M.titulo + ' · ' + M.rango + (M.nombre ? ' · ' + M.nombre : ''));
    return d.output();
  }

  // ---------- Tabla suelta (vista Datos) ----------
  // o: { titulo, subtitulo, columnas:[{l, n}], filas:[[texto]], totales:[texto]|null, nombre }
  function tabla(o, opt) {
    const P = paleta(opt);
    const nc = o.columnas.length;
    const horizontal = nc > 7;
    const d = new Doc({ titulo: o.titulo, horizontal });
    const c = lienzo(d, P, 32);
    // anchos según el contenido
    const medir = (s, b) => textW(s, 8.2, b) + 12;
    const crudos = o.columnas.map((col, i) => {
      let m = medir(col.l, true);
      o.filas.slice(0, 400).forEach(f => { m = Math.max(m, medir(f[i])); });
      if (o.totales && o.totales[i]) m = Math.max(m, medir(o.totales[i], true));
      return Math.min(m, col.txt ? 220 : 150);
    });
    const suma = U.sum(crudos);
    const cols = o.columnas.map((col, i) => ({ l: col.l, n: col.n, w: crudos[i] / suma }));
    d.addPage();
    d.rect(0, 0, d.W, 64, P.ac);
    d.text(c.MX, 28, o.titulo, { size: 16, bold: true, color: '#ffffff' });
    d.text(c.MX, 47, o.subtitulo || '', { size: 9.5, color: '#ffffff', maxW: c.CW - 160 });
    d.text(d.W - c.MX, 28, 'RUTA NETA', { size: 8.5, bold: true, color: '#ffffff', align: 'right', espacio: 1.2 });
    d.text(d.W - c.MX, 47, 'Generado ' + U.fechaHora(new Date().toISOString()), { size: 8, color: '#ffffff', align: 'right' });
    c.y = 82;
    if (!o.filas.length) d.text(c.MX, c.y + 10, 'No hay registros con estos filtros.', { size: 10, color: P.MUTED });
    else c.tabla(cols, o.filas, o.totales, { size: nc > 11 ? 7.2 : 8.2, rowH: nc > 11 ? 13 : 14.5 });
    c.pies('Ruta Neta · ' + o.titulo + (o.nombre ? ' · ' + o.nombre : ''));
    return d.output();
  }

  RN.pdf = { Doc, reporte, tabla, textW, enc, envolver };
  if (typeof module !== 'undefined' && module.exports) module.exports = RN.pdf;
})(typeof window !== 'undefined' ? window : globalThis);
