/* Prueba del PDF: estructura válida (offsets del xref) y textos con tildes. Correr: node pruebas/pdf.test.js [carpeta-salida] */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
['util', 'store', 'calc', 'pdf', 'reporte'].forEach(f => require(path.join(__dirname, '..', 'js', f + '.js')));
const { util: U, store: S, pdf: P, reporte: REP } = globalThis.RN;

function validar(bytes, nombre) {
  const s = Buffer.from(bytes).toString('latin1');
  assert.ok(s.startsWith('%PDF-1.4'), nombre + ': cabecera');
  assert.ok(s.trimEnd().endsWith('%%EOF'), nombre + ': fin');
  const sx = +s.match(/startxref\n(\d+)\n%%EOF/)[1];
  assert.strictEqual(s.slice(sx, sx + 4), 'xref', nombre + ': startxref apunta al xref');
  const m = s.slice(sx).match(/xref\n0 (\d+)\n/);
  const total = +m[1];
  const filas = s.slice(sx + m[0].length).split('\n').slice(0, total);
  filas.slice(1).forEach((f, i) => {
    const off = +f.slice(0, 10);
    assert.strictEqual(s.slice(off, off + String(i + 1).length + 6), (i + 1) + ' 0 obj', nombre + ': objeto ' + (i + 1));
  });
  // cada stream mide lo que dice /Length
  const re = /<< \/Length (\d+) >>\nstream\n/g; let x;
  while ((x = re.exec(s))) { const ini = x.index + x[0].length; assert.strictEqual(s.slice(ini + +x[1], ini + +x[1] + 10), '\nendstream', nombre + ': largo del stream'); }
  return s;
}

S.load();
S.setPerfil({ nombre: 'José Ñúñez' });
S.generarDemo({ now: new Date(2026, 10, 28, 20, 0), semanas: 10 });
const st = S.get();
const salida = process.argv[2];
const casos = [['semanal', U.weekStart('2026-11-28')], ['mensual', '2026-11-01'], ['semanal', '2026-01-05']];
for (const [tipo, ancla] of casos) {
  const r = REP.rangoDe(tipo, ancla);
  const M = REP.construir(st, tipo, r.from, r.to, '2026-11-28');
  const bytes = P.reporte(M, { acento: '#7c3aed', acento2: '#2563eb' });
  const s = validar(bytes, tipo + ' ' + ancla);
  if (!M.vacio) {
    assert.ok(s.includes('(Ganancia neta)'), 'texto de cifra');
    assert.ok(s.includes('Jos\u00e9 \u00d1\u00fa\u00f1ez'), 'nombre con tildes en WinAnsi');
    assert.ok(M.insights.length >= 3, 'observaciones: ' + M.insights.length);
  }
  console.log('  ok  PDF ' + tipo + ' ' + r.from + ' (' + (s.match(/\/Type \/Page /g) || []).length + ' páginas, ' + Math.round(bytes.length / 1024) + ' KB' + (M.vacio ? ', vacío' : '') + ')');
  if (salida) fs.writeFileSync(path.join(salida, 'reporte-' + tipo + '-' + r.from + '.pdf'), Buffer.from(bytes));
  if (tipo === 'mensual') M.insights.forEach(i => console.log('      · ' + i.texto));
}
const t = P.tabla({ titulo: 'Turnos', subtitulo: 'Prueba ¿con tildes? ¡sí!', columnas: [{ l: 'Fecha' }, { l: 'Bruto (L)', n: 1 }], filas: [['sáb 28 nov', '1,234.50']], totales: ['Total', '1,234.50'] });
validar(t, 'tabla');
if (salida) fs.writeFileSync(path.join(salida, 'tabla.pdf'), Buffer.from(t));
console.log('  ok  PDF de tabla');
