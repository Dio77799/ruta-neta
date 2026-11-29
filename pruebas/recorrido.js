/* Recorrido automático en Chrome sin ventana (protocolo de depuración, sin librerías).
   Uso: node pruebas/recorrido.js <carpeta-capturas> [ruta-de-chrome]
   Sirve la app en http://127.0.0.1:8765, hace la bienvenida, navega, registra un turno, usa filtros,
   descarga el PDF, cambia temas y toma capturas. Al final lista los errores de JavaScript. */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const RAIZ = path.join(__dirname, '..');
const OUT = path.resolve(process.argv[2] || path.join(RAIZ, 'pruebas', 'capturas'));
const CHROME = process.argv[3] || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PUERTO = 8765, DEBUG = 9333;
fs.mkdirSync(OUT, { recursive: true });
const DESCARGAS = path.join(OUT, 'descargas');
fs.mkdirSync(DESCARGAS, { recursive: true });

const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const servidor = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const f = path.normalize(path.join(RAIZ, u === '/' ? 'index.html' : u));
  if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('no'); return; }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(f).pipe(res);
}).listen(PUERTO, '127.0.0.1');

const esperar = ms => new Promise(r => setTimeout(r, ms));
let cdp, W = 390, H = 844, DPR = 2, MOVIL = true;
const errores = [];

class CDP {
  constructor(url) {
    this.ws = new WebSocket(url); this.id = 0; this.pend = new Map(); this.oyentes = [];
    this.ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.id && this.pend.has(m.id)) { const p = this.pend.get(m.id); this.pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
      else if (m.method) this.oyentes.forEach(f => f(m));
    };
  }
  abrir() { return new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; }); }
  send(method, params) { const id = ++this.id; this.ws.send(JSON.stringify({ id, method, params: params || {} })); return new Promise((res, rej) => this.pend.set(id, { res, rej })); }
}
async function ev(expr) {
  const r = await cdp.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('Al evaluar «' + expr.slice(0, 80) + '»: ' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text));
  return r.result.value;
}
async function vista(w, h, dpr, movil) { W = w; H = h; DPR = dpr; MOVIL = movil; await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: movil }); }
async function captura(nombre, completa) {
  if (completa !== false) {
    const alto = await ev('Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: Math.min(Math.max(alto, H), 7000), deviceScaleFactor: DPR, mobile: MOVIL });
    await esperar(450);
  }
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, nombre + '.png'), Buffer.from(data, 'base64'));
  if (completa !== false) { await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: MOVIL }); await esperar(150); }
  console.log('  captura ' + nombre);
}
const ir = async (hash, ms) => { await ev('location.hash = ' + JSON.stringify(hash)); await esperar(ms || 700); };
const clic = async (sel, ms) => { const ok = await ev('(() => { const e = document.querySelector(' + JSON.stringify(sel) + '); if (!e) return false; e.click(); return true; })()'); if (!ok) throw new Error('No encontré ' + sel); await esperar(ms || 450); };
const escribir = async (sel, valor) => ev('(() => { const e = document.querySelector(' + JSON.stringify(sel) + '); e.value = ' + JSON.stringify(String(valor)) + '; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); return true; })()');
const cerrarHojas = async () => { await ev('RN.ui.cerrarHojas(true)'); await esperar(350); };

(async () => {
  const perfil = fs.mkdtempSync(path.join(require('os').tmpdir(), 'rn-chrome-'));
  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + DEBUG, '--user-data-dir=' + perfil, '--window-size=390,844', 'about:blank'], { stdio: 'ignore' });
  let ws = null;
  for (let i = 0; i < 60 && !ws; i++) {
    try { const l = await (await fetch('http://127.0.0.1:' + DEBUG + '/json/list')).json(); const p = l.find(t => t.type === 'page'); if (p) ws = p.webSocketDebuggerUrl; } catch (e) { /* aún no */ }
    if (!ws) await esperar(250);
  }
  if (!ws) throw new Error('Chrome no abrió el puerto de depuración');
  cdp = new CDP(ws);
  await cdp.abrir();
  cdp.oyentes.push(m => {
    if (m.method === 'Runtime.exceptionThrown') errores.push('Excepción: ' + (m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description || m.params.exceptionDetails.text));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errores.push('console.error: ' + m.params.args.map(a => a.value || a.description).join(' '));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon/.test(m.params.entry.url || '')) errores.push('Log: ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
  });
  await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Log.enable');
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DESCARGAS });
  await vista(390, 844, 2, true);
  const fallas = [];
  const paso = async (nombre, fn) => { try { await fn(); } catch (e) { fallas.push(nombre + ': ' + e.message); console.log('  FALLA ' + nombre + ': ' + e.message); } };

  await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PUERTO + '/index.html' });
  await esperar(1500);

  await paso('bienvenida', async () => {
    await captura('01-bienvenida');
    await clic('.ob-form button[type=submit]');
    if (!(await ev('!document.querySelector(".ob-form .err").hidden'))) throw new Error('no pidió el nombre vacío');
    await escribir('.ob-form [name=nombre]', 'Ana');
    await clic('.ob-form button[type=submit]', 600);
    await captura('02-estilo');
    await clic('[data-ir="3"]', 500);
    await escribir('[name=metaDiaria]', '1200');
    await captura('03-ultimo-paso');
    await clic('.ob-form button[type=submit]', 900);
    await captura('04-saludo', false);
    await esperar(2200);
    const nombre = await ev('RN.store.get().perfil.nombre');
    const n = await ev('RN.store.get().turnos.length');
    if (nombre !== 'Ana' || n < 50) throw new Error('perfil o datos de ejemplo no quedaron: ' + nombre + ' / ' + n);
    await captura('05-inicio');
  });

  await paso('pantallas', async () => {
    for (const [h, n] of [['#/datos', '06-datos'], ['#/graficos', '07-graficos'], ['#/reportes', '08-reportes'], ['#/mas', '09-mas'], ['#/mas/tareas', '10-tareas'], ['#/mas/avisos', '11-avisos'],
      ['#/mas/apariencia', '12-apariencia'], ['#/mas/metas', '13-metas'], ['#/mas/ajustes', '14-ajustes'], ['#/mas/notificaciones', '15-notificaciones'], ['#/mas/respaldo', '16-respaldo'],
      ['#/mas/historial', '17-historial'], ['#/mas/guia', '18-guia'], ['#/mas/publicar', '19-publicar'], ['#/mas/acerca', '20-acerca']]) {
      await ir(h, 800);
      await captura(n);
    }
  });

  await paso('datos: agrupar, vistas, columnas y filtros', async () => {
    await ir('#/datos', 600);
    await clic('[data-seg=agrupar] [data-v=semana]', 600);
    await captura('21-datos-semana');
    await clic('[data-seg=vista] [data-v=tarjetas]', 600);
    await captura('22-datos-tarjetas');
    await clic('[data-seg=vista] [data-v=lista]', 600);
    await clic('[data-seg=vista] [data-v=tabla]', 400);
    await clic('[data-seg=agrupar] [data-v=registro]', 500);
    await clic('[data-act=columnas]', 600);
    await captura('23-columnas', false);
    await clic('[data-preset="Ganancias"]', 300);
    await clic('.sheet [data-ok]', 500);
    const cols = await ev('Array.from(document.querySelectorAll(".tbl th")).map(t => t.textContent.trim())');
    if (!cols.some(c => c.startsWith('Propinas'))) throw new Error('las columnas no cambiaron: ' + cols.join('|'));
    await clic('[data-act=filtros]', 600);
    await clic('.sheet [data-chips=plataformas] [data-v="Uber"]', 200);
    await escribir('.sheet [name=min]', '300');
    await captura('24-filtros', false);
    await clic('.sheet [data-aplicar]', 600);
    const filas = await ev('Array.from(document.querySelectorAll(".tbl tbody tr")).length');
    await captura('25-datos-filtrado');
    if (!filas) throw new Error('sin filas con filtro');
    await clic('[data-act=filtros]', 500);
    await clic('.sheet [data-limpiar]', 500);
    await clic('[data-act=rango]', 500);
    await captura('26-rango', false);
    await clic('.sheet [data-p="90d"]', 500);
    await clic('[data-seg=agrupar] [data-v=mes]', 500);
    await clic('.tbl tbody tr', 600);
    const agr = await ev('RN.views.datos.est.agrupar');
    if (agr !== 'semana') throw new Error('al tocar un mes no bajó a semanas: ' + agr);
    await clic('[data-act=volver]', 400);
  });

  await paso('registrar un turno con gasolina', async () => {
    const antes = await ev('RN.store.get().turnos.length');
    const gAntes = await ev('RN.store.get().gastos.length');
    await ir('#/inicio', 500);
    await ev('document.getElementById("fab").click()');
    await esperar(500);
    await captura('27-menu-rapido', false);
    await clic('.sheet [data-q=turno]', 700);
    await escribir('.sheet [name=inicio]', '06:00');
    await escribir('.sheet [name=fin]', '08:30');
    await escribir('.sheet [name=ganancia]', '520');
    await escribir('.sheet [name=viajes]', '5');
    await escribir('.sheet [name=km]', '48');
    await ev('document.querySelector(".sheet details.fold").open = true');
    await escribir('.sheet [name=gMonto]', '400');
    await esperar(300);
    await captura('28-form-turno', false);
    await clic('.sheet [data-save]', 700);
    const despues = await ev('RN.store.get().turnos.length');
    const gDespues = await ev('RN.store.get().gastos.length');
    if (despues !== antes + 1) throw new Error('no se guardó el turno');
    if (gDespues !== gAntes + 1) throw new Error('no se guardó la gasolina del turno');
    const vol = await ev('RN.store.get().gastos[RN.store.get().gastos.length - 1].volumen');
    if (!(vol > 0)) throw new Error('no calculó los galones: ' + vol);
    await captura('29-inicio-tras-guardar');
    const b = await ev('RN.store.get().bitacora.slice(0,3).map(x => x.accion + " " + x.entidad + ": " + x.resumen).join(" | ")');
    console.log('    bitácora: ' + b);
  });

  await paso('cronómetro', async () => {
    await ev('RN.forms.iniciarCrono()');
    await esperar(600);
    await captura('30-cronometro', false);
    await ev('RN.store.cancelarTurno()');
    await esperar(300);
  });

  await paso('tarea y aviso', async () => {
    await ir('#/mas/tareas', 500);
    await clic('[data-act=nueva]', 600);
    await clic('.sheet [data-pl="0"]', 300);
    await captura('31-form-tarea', false);
    await clic('.sheet [data-save]', 600);
    const n = await ev('RN.store.get().tareas.filter(t => t.titulo === "Cambio de aceite").length');
    if (n < 2) throw new Error('no se creó la tarea');
    const av = await ev('RN.notify.revisar().then(x => x.length)');
    console.log('    avisos nuevos al revisar: ' + av);
  });

  await paso('editar, borrar y deshacer un turno', async () => {
    await ir('#/datos', 500);
    await clic('[data-seg=agrupar] [data-v=registro]', 400);
    await clic('[data-seg=tab] [data-v=turnos]', 400);
    const n0 = await ev('RN.store.get().turnos.length');
    await clic('.tbl tbody tr', 700);
    await escribir('.sheet [name=propinas]', '35');
    await clic('.sheet [data-save]', 600);
    const ultimo = await ev('RN.store.get().bitacora[0]');
    if (ultimo.accion !== 'editar' || !/propinas/.test(ultimo.cambios)) throw new Error('la bitácora no anotó la edición: ' + JSON.stringify(ultimo));
    await clic('.tbl tbody tr', 700);
    await clic('.sheet [data-del]', 600);
    await clic('.sheet [data-ok]', 700);
    if ((await ev('RN.store.get().turnos.length')) !== n0 - 1) throw new Error('no se borró');
    await ev('document.querySelector(".toast-btn").click()');
    await esperar(500);
    if ((await ev('RN.store.get().turnos.length')) !== n0) throw new Error('deshacer no devolvió el turno');
  });

  await paso('gastos, historial, ajustes y apariencia', async () => {
    await ir('#/datos?tab=gastos', 800);
    await captura('36-datos-gastos');
    await ir('#/mas/historial', 600);
    await clic('[data-chips=entidad] [data-v=turnos]', 500);
    const filtrado = await ev('Array.from(document.querySelectorAll(".tl-item small")).every(s => !/Gastos|Tareas/.test(s.textContent.split("·").pop()))');
    if (!filtrado) throw new Error('el filtro del historial no filtró');
    await captura('37-historial-turnos');
    await ir('#/mas/ajustes', 600);
    await escribir('[data-nuevo=plataformas]', 'DiDi');
    await clic('[data-agregar=plataformas]', 200);
    await clic('[data-guardar=plataformas]', 500);
    if (!(await ev('RN.store.get().ajustes.plataformas.includes("DiDi")'))) throw new Error('no se agregó la plataforma');
    await ir('#/mas/apariencia', 600);
    await clic('.swatch[data-acento=azul]', 500);
    if ((await ev('RN.store.get().ajustes.acento')) !== 'azul') throw new Error('no cambió el acento');
    await clic('.theme-card[data-tema=sistema]', 500);
    await captura('38-apariencia-sistema');
    await clic('.theme-card[data-tema=cristal]', 400);
    await clic('.swatch[data-acento=violeta]', 400);
    await ir('#/reportes', 500);
    await clic('[data-seg=tipo] [data-v=rango]', 800);
    await captura('39-reporte-rango');
  });

  await paso('gráficos por modo', async () => {
    await ir('#/graficos', 500);
    await clic('[data-seg=modo] [data-v=mes]', 900);
    await captura('32-graficos-mes');
    await clic('[data-seg=modo] [data-v=dia]', 700);
    await clic('[data-act=prev]', 700);
    await captura('33-graficos-dia');
    await clic('[data-seg=modo] [data-v=rango]', 900);
    await clic('[data-tabla=horas]', 500);
    await captura('34-graficos-rango-tabla');
    await clic('[data-tabla=horas]', 300);
    await clic('[data-seg=modo] [data-v=semana]', 500);
  });

  await paso('reporte PDF y CSV', async () => {
    await ir('#/reportes', 600);
    await clic('[data-seg=tipo] [data-v=mensual]', 800);
    await captura('35-reporte-mensual');
    await clic('[data-act=pdf]', 1800);
    await clic('[data-act=csv]', 1200);
    await ir('#/datos', 500);
    await clic('[data-act=exportar]', 500);
    await clic('.sheet [data-x=pdf]', 1500);
    const arch = fs.readdirSync(DESCARGAS);
    console.log('    descargas: ' + arch.join(', '));
    if (!arch.some(f => f.endsWith('.pdf'))) throw new Error('no se descargó ningún PDF');
  });

  await paso('temas', async () => {
    for (const [t, a] of [['clasico', 'violeta'], ['nocturno', 'azul'], ['cristal-claro', 'morado'], ['amoled', 'fucsia'], ['cristal', 'violeta']]) {
      await ev('RN.store.setAjustes({ tema: "' + t + '", acento: "' + a + '" })');
      await ir('#/inicio', 300);
      await ev('location.hash = "#/inicio"; RN.app.render()');
      await esperar(700);
      await captura('40-tema-' + t);
    }
    await ev('RN.store.setAjustes({ tema: "clasico" })');
    await ir('#/graficos', 900);
    await captura('41-graficos-clasico');
    await ev('RN.store.setAjustes({ tema: "cristal" })');
  });

  await paso('escritorio', async () => {
    await vista(1366, 900, 1, false);
    for (const [h, n] of [['#/inicio', '50-pc-inicio'], ['#/datos', '51-pc-datos'], ['#/graficos', '52-pc-graficos'], ['#/reportes', '53-pc-reportes']]) {
      await ir(h, 900);
      await captura(n);
    }
    await ev('RN.forms.turno()');
    await esperar(600);
    await captura('54-pc-form', false);
    await cerrarHojas();
  });

  const propios = await ev('window.__errores');
  errores.push(...propios.map(x => 'app: ' + x));
  console.log('\nFallas de pasos: ' + (fallas.length ? '\n  ' + fallas.join('\n  ') : 'ninguna'));
  console.log('Errores de JavaScript: ' + (errores.length ? '\n  ' + Array.from(new Set(errores)).join('\n  ') : 'ninguno'));
  try { await cdp.send('Browser.close'); } catch (e) { /* ya cerró */ }
  chrome.kill();
  servidor.close();
  process.exitCode = fallas.length || errores.length ? 1 : 0;
})().catch(e => { console.error(e); process.exit(2); });
