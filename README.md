# Ruta Neta

A logbook and analyzer for ride hailing drivers (Uber, InDrive and others). It shows which hours, days and route
types pay best, how much goes to fuel and expenses, and how much is really left. It installs on the phone as an
app (PWA) and also runs on a computer. All data stays on the device: no accounts, no servers, no tracking.

**Try it:** https://dio77799.github.io/ruta-neta/ (to see it with sample data:
https://dio77799.github.io/ruta-neta/?demo&nombre=Ana)

The app is in Spanish. [Español abajo](#español)

## Install it on your phone

- **Android app (APK):** download https://github.com/Dio77799/ruta-neta/releases/latest/download/RutaNeta.apk on
  the phone and open it. The first time, Android asks you to allow installs from that app (Chrome, WhatsApp or Files).
  The APK is built by the `Android APK` workflow with Capacitor (`movil/`); data stays on the phone, like the web app.
- **Android (Chrome):** open the link, then menu, then **Install app**.
- **iPhone (Safari):** open the link, then **Share**, then **Add to Home Screen**.

## Run it locally

Plain HTML, CSS and JavaScript with no libraries and no build step. The service worker needs a local server:

```sh
python -m http.server 8080
# open http://localhost:8080
```

On Windows you can double click `iniciar.bat`; on Mac or Linux run `sh iniciar.sh`.

## Tests

```sh
node pruebas/calc.test.js       # math, sample data, backup, change log
node pruebas/pdf.test.js        # PDF structure and accented text
node pruebas/recorrido.js out   # full walk through in headless Chrome, with screenshots
```

## License

[MIT](LICENSE). Made by James V ([@Dio77799](https://github.com/Dio77799)). Ruta Neta is independent and is not
affiliated with Uber, InDrive or any platform.

## Español

App para conductores de plataformas (Uber, InDrive y otras) que mide qué horarios, días y tipos de ruta
dejan más dinero, cuánto se va en gasolina y gastos, y cuánto queda de verdad. Funciona en el teléfono
como app instalable (PWA) y en la computadora, con los datos guardados solo en el dispositivo.

### Cómo abrirla

- **Windows:** doble clic en `iniciar.bat` → se abre `http://localhost:8080` (necesita Python).
- **Mac o Linux:** `sh iniciar.sh`.
- **Sin Python:** doble clic en `index.html`. Funciona todo menos el modo sin conexión y las
  notificaciones del sistema.
- **Para verla con datos de ejemplo sin pasar por la bienvenida:** `index.html?demo&nombre=Ana`
  (solo aplica si todavía no hay un perfil en ese navegador).

Para publicarla en internet, instalarla en el teléfono o subirla a las tiendas: `GUIA_PUBLICACION.md`
(la misma guía está dentro de la app, en Más → Cómo publicar la app).

### Qué hace

- **Bienvenida:** pide el nombre, el estilo y la moneda, y saluda según la hora del día.
- **Turnos:** fecha, inicio y fin (también cruzando la medianoche), viajes, ganancia de la app, propinas,
  bonos, km, plataforma, tipo de ruta, zona y tráfico. Cronómetro para iniciar y terminar un turno.
- **Gasolina y gastos:** gasolina con monto, galones (o litros) y precio (llenas dos y se calcula el
  tercero), y otras categorías editables: mantenimiento, insumos, lavado, peajes, teléfono, comida…
- **Inicio:** neto de hoy, semana (contra la semana pasada), mes con proyección, metas, mejor franja,
  avisos, tareas y últimos turnos.
- **Datos:** tabla, tarjetas o lista; agrupar por registro, día, semana o mes; rangos rápidos o
  personalizados; filtros (plataforma, ruta, tráfico, rango de ganancia, búsqueda); columnas a elección
  (agregar, quitar y ordenar, con vistas rápidas «Ganancias» y «Valores»); exportar a PDF o CSV.
- **Gráficos:** por día, semana, mes o rango; horas con más movimiento; mapa de calor día × hora; mejores
  y peores franjas; día de la semana; tráfico estimado (km/h por hora); tipos de ruta; plataformas;
  a dónde se va lo que ganas; gasolina; tendencia con promedio de 7 días. Cada gráfico tiene su tabla.
- **Reportes:** semanal, mensual o de un rango, con variaciones contra el período anterior, metas,
  observaciones automáticas, PDF (generado en el teléfono), compartir y CSV.
- **Tareas y avisos:** recordatorios por fecha o por km recorridos, que se repiten; avisos de metas,
  reportes listos, gasolina fuera de lo normal, respaldo pendiente y descanso; notificaciones del sistema.
- **Apariencia:** temas Cristal (glassmorfismo), Cristal claro, Nocturno, Clásico, AMOLED y Automático;
  9 colores de acento morados, azules y más, o uno propio; letra grande; efectos reducidos; hora 12/24 h.
- **Trazabilidad:** historial de cambios (qué se creó, editó, borró o exportó y cuándo, con el antes y el
  después), deshacer al borrar, respaldo e importación en JSON.

### Cómo se calcula

- Bruto = ganancia de la app + propinas + bonos. Neto = bruto − todos los gastos. Neto tras gasolina =
  bruto − gasolina.
- Cada turno se reparte entre las horas que dura según los minutos (de 4:30 a 6:30 p. m. con L 400 → L 100,
  L 200 y L 100).
- Velocidad = km ÷ horas (indicador de tráfico). Rendimiento = km ÷ galones comprados en el período.
- Con filtros, los gastos de cada día se reparten según los km de los turnos que cumplen el filtro.
- Si un período está en curso, se compara con los mismos días del período anterior.

### Estructura

```
index.html            página única, íconos en sprite SVG
manifest.webmanifest  datos para instalarla como app
sw.js                 modo sin conexión (primero la red, luego lo guardado)
css/app.css           estilos y temas
js/util.js            fechas, formatos, colores
js/store.js           datos locales, bitácora, respaldo, datos de ejemplo
js/calc.js            toda la matemática
js/charts.js          gráficos SVG propios
js/pdf.js             generador de PDF propio
js/reporte.js         modelo del reporte (HTML, PDF y CSV usan el mismo)
js/notify.js          reglas de avisos y notificaciones
js/ui.js              hojas, chips, filtros, rangos
js/views/*.js         pantallas
pruebas/              pruebas de la matemática, del PDF y recorrido en Chrome
```

Sin librerías ni dependencias externas: no hace falta instalar nada para usarla.

### Pruebas

```
node pruebas/calc.test.js          matemática, datos de ejemplo, respaldo, bitácora
node pruebas/pdf.test.js           estructura del PDF y textos con tildes
node pruebas/recorrido.js <carpeta> recorrido completo en Chrome sin ventana, con capturas
```

### Privacidad

No hay cuentas ni servidores. Todo vive en el almacenamiento del navegador del dispositivo. Si se borran
los datos del navegador o se cambia de teléfono, se pierde lo que no tenga respaldo (Más → Respaldo).

Ruta Neta es independiente: no está afiliada a Uber, InDrive ni a ninguna plataforma.
