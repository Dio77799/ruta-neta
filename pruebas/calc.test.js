/* Pruebas de la matemática y los datos. Correr con:  node pruebas/calc.test.js */
'use strict';
const assert = require('assert');
const path = require('path');

const mem = {};
globalThis.localStorage = {
  getItem: k => (k in mem ? mem[k] : null),
  setItem: (k, v) => { mem[k] = String(v); },
  removeItem: k => { delete mem[k]; }
};
const js = f => path.join(__dirname, '..', 'js', f);
require(js('util.js'));
require(js('store.js'));
require(js('calc.js'));
const { util: U, calc: C, store: S } = globalThis.RN;

let ok = 0;
const casos = [];
const t = (nombre, fn) => casos.push([nombre, fn]);
const cerca = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= (eps || 1e-6), (msg || '') + ' esperado ' + b + ' y salió ' + a);

t('duración de turnos, también cruzando la medianoche', () => {
  assert.strictEqual(C.durMin({ inicio: '16:30', fin: '18:30' }), 120);
  assert.strictEqual(C.durMin({ inicio: '22:00', fin: '01:30' }), 210);
  assert.strictEqual(C.durMin({ inicio: '08:00', fin: '08:00' }), 0);
  assert.strictEqual(C.durMin({ inicio: '', fin: '08:00' }), 0);
});

t('bruto = ganancia + propinas + bonos', () => {
  assert.strictEqual(C.bruto({ ganancia: 400, propinas: '25.5', bonos: null }), 425.5);
});

t('reparto por hora: 4:30–6:30 p. m. con L 400 da 100/200/100', () => {
  const p = C.perfilHorario([{ fecha: '2026-11-27', inicio: '16:30', fin: '18:30', ganancia: 400, viajes: 4, km: 40 }]);
  cerca(p.bruto[16], 100); cerca(p.bruto[17], 200); cerca(p.bruto[18], 100);
  assert.deepStrictEqual([p.minutos[16], p.minutos[17], p.minutos[18]], [30, 60, 30]);
  cerca(p.porHora[17], 200, 1e-9, 'L/h a las 5');
  cerca(p.velocidad[17], 20, 1e-9, 'km/h a las 5');
});

t('turno de viernes 11 p. m. a 1 a. m.: la parte de después cuenta para el sábado', () => {
  // 2026-11-27 es viernes (dow 4)
  assert.strictEqual(U.dow('2026-11-27'), 4);
  const p = C.perfilHorario([{ fecha: '2026-11-27', inicio: '23:00', fin: '01:00', ganancia: 240 }]);
  cerca(p.mat.bruto[4][23], 120); cerca(p.mat.bruto[5][0], 120);
  assert.strictEqual(p.dias[0], 1);
});

t('resumen: neto, neto tras gasolina, por hora, rendimiento', () => {
  const turnos = [{ fecha: '2026-11-27', inicio: '08:00', fin: '12:00', ganancia: 800, propinas: 50, bonos: 0, viajes: 8, km: 100 }];
  const gastos = [{ fecha: '2026-11-27', categoria: 'gasolina', monto: 300, volumen: 3 }, { fecha: '2026-11-27', categoria: 'comida', monto: 100 }];
  const r = C.resumen(turnos, gastos);
  assert.strictEqual(r.bruto, 850); assert.strictEqual(r.gastos, 400); assert.strictEqual(r.neto, 450);
  assert.strictEqual(r.netoGas, 550); assert.strictEqual(r.horas, 4);
  cerca(r.porHoraNeto, 112.5); cerca(r.rendimiento, 100 / 3); cerca(r.gasolinaKm, 3); cerca(r.margen, 450 / 850);
});

t('con filtro de plataforma, los gastos del día se reparten por km', () => {
  const turnos = [
    { fecha: '2026-11-27', inicio: '08:00', fin: '10:00', ganancia: 400, km: 60, plataforma: 'Uber' },
    { fecha: '2026-11-27', inicio: '11:00', fin: '13:00', ganancia: 300, km: 40, plataforma: 'InDrive' }
  ];
  const gastos = [{ fecha: '2026-11-27', categoria: 'gasolina', monto: 500 }];
  const a = C.analizar(turnos, gastos, { from: '2026-11-01', to: '2026-11-30', plataformas: ['Uber'] });
  assert.strictEqual(a.filtrado, true);
  cerca(a.resumen.gastos, 300); cerca(a.resumen.neto, 100);
});

t('agrupar por semana: la suma de los grupos cuadra con el total, también filtrado', () => {
  const now = new Date(2026, 10, 28, 20, 0);
  S.load();
  S.generarDemo({ now, semanas: 6 });
  const s = S.get();
  const f = { from: '2026-10-01', to: '2026-11-28', tiposRuta: ['Urbana', 'Nocturna'] };
  const a = C.analizar(s.turnos, s.gastos, f);
  for (const modo of ['dia', 'semana', 'mes']) {
    const g = C.agrupar(a, modo);
    cerca(U.sum(g, r => r.neto), a.resumen.neto, 1e-6, 'neto ' + modo);
    cerca(U.sum(g, r => r.bruto), a.resumen.bruto, 1e-6, 'bruto ' + modo);
  }
  const sinFiltro = C.analizar(s.turnos, s.gastos, { from: '2026-10-01', to: '2026-11-28' });
  cerca(U.sum(C.agrupar(sinFiltro, 'semana'), r => r.gastos), sinFiltro.resumen.gastos, 1e-6, 'gastos sin filtro');
});

t('datos de ejemplo: deterministas, sin turnos en el futuro y con cifras razonables', () => {
  const now = new Date(2026, 10, 28, 15, 0);
  S.borrarTodo(); S.load();
  const n1 = S.generarDemo({ now, semanas: 8 });
  const a1 = JSON.stringify(S.get().turnos.map(x => [x.fecha, x.inicio, x.fin, x.ganancia]));
  S.borrarTodo(); S.load();
  const n2 = S.generarDemo({ now, semanas: 8 });
  const a2 = JSON.stringify(S.get().turnos.map(x => [x.fecha, x.inicio, x.fin, x.ganancia]));
  assert.deepStrictEqual(n1, n2); assert.strictEqual(a1, a2);
  const s = S.get();
  const hoyS = U.hoy(now);
  for (const x of s.turnos) {
    assert.ok(x.fecha <= hoyS, 'fecha futura ' + x.fecha);
    if (x.fecha === hoyS) {
      const finAbs = U.timeToMin(x.inicio) + C.durMin(x);
      assert.ok(finAbs <= 15 * 60, 'turno de hoy termina después de ahora: ' + x.inicio + '-' + x.fin);
    }
  }
  const r = C.resumen(s.turnos, s.gastos);
  assert.ok(r.porHoraBruto > 120 && r.porHoraBruto < 350, 'L/h bruto ' + r.porHoraBruto);
  assert.ok(r.pctGasolina > 0.15 && r.pctGasolina < 0.5, 'gasolina/bruto ' + r.pctGasolina);
  assert.ok(r.rendimiento > 25 && r.rendimiento < 45, 'km/gal ' + r.rendimiento);
  // los turnos del mismo día no se pisan
  const porDia = {};
  s.turnos.forEach(x => (porDia[x.fecha] = porDia[x.fecha] || []).push(x));
  Object.values(porDia).forEach(l => {
    l.sort((p, q) => U.timeToMin(p.inicio) - U.timeToMin(q.inicio));
    for (let i = 1; i < l.length; i++) assert.ok(U.timeToMin(l[i - 1].inicio) + C.durMin(l[i - 1]) <= U.timeToMin(l[i].inicio), 'solape ' + l[i].fecha);
  });
});

t('franjas: la mejor ventana de 2 h y sin solapes', () => {
  const s = S.get();
  const p = C.perfilHorario(s.turnos);
  const fr = C.franjas(p, 2);
  assert.ok(fr.length > 5);
  for (let i = 1; i < fr.length; i++) assert.ok(fr[i - 1].porHora >= fr[i].porHora);
  const top = C.noSolapadas(fr, 3);
  assert.strictEqual(top.length, 3);
  for (let i = 0; i < top.length; i++) for (let j = i + 1; j < top.length; j++) assert.ok(!C.seSolapan(top[i], top[j]));
  // en los datos de ejemplo lo más rentable es la tarde-noche (desde las 4 p. m. hasta la medianoche)
  assert.ok(top[0].desde >= 16 && top[0].desde <= 23, 'mejor franja empieza a las ' + top[0].desde);
  // una ventana con muy pocos minutos no entra al ranking
  const umbral = Math.max(90, 0.25 * p.totalMin * 2 / 24);
  fr.forEach(f => assert.ok(f.minutos >= umbral));
});

t('período anterior: semana en curso compara los mismos días; mes completo', () => {
  assert.deepStrictEqual(C.periodoAnterior('2026-11-23', '2026-11-29', 'semana', '2026-11-25'), { from: '2026-11-16', to: '2026-11-18', parcial: true });
  assert.deepStrictEqual(C.periodoAnterior('2026-11-23', '2026-11-29', 'semana', '2026-12-05'), { from: '2026-11-16', to: '2026-11-22', parcial: false });
  assert.deepStrictEqual(C.periodoAnterior('2026-03-01', '2026-03-31', 'mes', '2026-04-10'), { from: '2026-02-01', to: '2026-02-28', parcial: false });
  assert.deepStrictEqual(C.periodoAnterior('2026-11-01', '2026-11-30', 'mes', '2026-11-28'), { from: '2026-10-01', to: '2026-10-28', parcial: true });
});

t('rangos rápidos y fechas', () => {
  assert.deepStrictEqual(U.presetRango('mes_pasado', '2026-03-31'), { from: '2026-02-01', to: '2026-02-28' });
  assert.deepStrictEqual(U.presetRango('semana', '2026-11-28'), { from: '2026-11-23', to: '2026-11-29' });
  assert.strictEqual(U.weekStart('2026-11-29'), '2026-11-23');
  assert.strictEqual(U.monthEnd('2028-02-10'), '2028-02-29');
  assert.strictEqual(U.isoWeek('2026-11-28').semana, 48);
  assert.strictEqual(S.siguienteFecha('2026-01-31', 'mensual'), '2026-02-28');
  assert.strictEqual(S.siguienteFecha('2026-11-28', 'semanal'), '2026-12-05');
});

t('formatos en español de Honduras', () => {
  assert.strictEqual(U.money(1234.5), 'L\u00a01,234.50');
  assert.strictEqual(U.money(-50), '−L\u00a050.00');
  assert.strictEqual(U.dur(135), '2 h 15 min');
  assert.strictEqual(U.hora('17:05'), '5:05 p. m.');
  assert.strictEqual(U.franja(17, 19), '5–7 p. m.');
  assert.strictEqual(U.franja(11, 13), '11 a. m. – 1 p. m.');
  assert.strictEqual(U.rango('2026-11-23', '2026-11-29'), '23 – 29 nov 2026');
  assert.strictEqual(U.signedPct(0.123), '+12%');
});

t('tareas que se repiten: al completar nace la siguiente', () => {
  S.borrarTodo(); S.load();
  const a = S.guardar('tareas', { titulo: 'Revisar llantas', recordar: 'fecha', fecha: '2026-11-28', hora: '07:00', repetir: 'semanal' });
  const sig = S.completarTarea(a.id, true);
  assert.ok(sig && sig.fecha === '2026-12-05' && !sig.hecho);
  const b = S.guardar('tareas', { titulo: 'Aceite', recordar: 'km', kmMeta: 5000, kmBase: 0, repetir: 'km' });
  S.guardar('turnos', { fecha: '2026-11-28', inicio: '08:00', fin: '10:00', ganancia: 100, km: 321 });
  const sigKm = S.completarTarea(b.id, true);
  assert.strictEqual(sigKm.kmBase, 321);
});

t('bitácora: editar deja el antes y el después', () => {
  const x = S.guardar('turnos', { fecha: '2026-11-27', inicio: '08:00', fin: '10:00', ganancia: 400 });
  S.guardar('turnos', Object.assign({}, x, { ganancia: 450 }));
  const e = S.get().bitacora[0];
  assert.strictEqual(e.accion, 'editar');
  assert.ok(e.cambios.includes('ganancia: 400 → 450'), e.cambios);
});

t('respaldo: exportar e importar (reemplazar y combinar)', () => {
  const datos = JSON.parse(JSON.stringify(S.exportar()));
  const n = S.get().turnos.length;
  S.borrarTodo(); S.load();
  S.importar(datos, 'reemplazar');
  assert.strictEqual(S.get().turnos.length, n);
  S.importar(datos, 'combinar');
  assert.strictEqual(S.get().turnos.length, n, 'combinar no duplica');
  assert.throws(() => S.importar({ app: 'otra' }, 'combinar'));
});

t('estadísticas y media móvil', () => {
  const st = C.estadisticas([1, 2, 3, 4, 100]);
  assert.strictEqual(st.mediana, 3); cerca(st.media, 22);
  assert.deepStrictEqual(C.mediaMovil([1, 2, 3, 4], 2), [null, 1.5, 2.5, 3.5]);
});

for (const [nombre, fn] of casos) {
  try { fn(); ok++; console.log('  ok  ' + nombre); }
  catch (e) { console.log('  FALLA  ' + nombre + '\n        ' + (e && e.message)); process.exitCode = 1; }
}
console.log('\n' + ok + ' de ' + casos.length + ' pruebas pasaron.');
