# Cómo publicar Ruta Neta

De tu computadora al teléfono y a las tiendas, paso a paso. Los precios y requisitos de las tiendas
cambian: confírmalos en sus sitios oficiales antes de pagar.

## 1. Probarla en tu computadora

1. Descarga el código desde https://github.com/Dio77799/ruta-neta (botón **Code**, luego **Download ZIP**) y descomprímelo.
2. Doble clic en `iniciar.bat` (Windows) o `sh iniciar.sh` (Mac/Linux). Se abre `http://localhost:8080`.
   Necesita Python; sin Python, abre `index.html` directamente (todo funciona menos el modo sin conexión
   y las notificaciones del sistema).
3. Para verla como teléfono: en Chrome o Edge presiona **F12** y el ícono de dispositivo móvil.

## 2. Publicarla gratis en internet

Ya está publicada en https://dio77799.github.io/ruta-neta/ con GitHub Pages. Si haces tu propia copia:

Las apps web necesitan **https** para instalarse en el teléfono, funcionar sin conexión y mandar
notificaciones. Opciones gratuitas:

- **Netlify Drop:** entra a `app.netlify.com/drop` y arrastra la carpeta `ruta-neta`. Te da un enlace
  https al momento. Puedes cambiarle el nombre al sitio en su configuración.
- **GitHub Pages:** sube la carpeta a un repositorio y activa Pages en *Settings → Pages*.
- **Cloudflare Pages** o **Vercel:** igual de simples, con dominio propio si quieres.

Publicar la app **no publica tus datos**: cada persona guarda sus turnos en su propio teléfono.

## 3. Instalarla en el teléfono

- **Android (Chrome):** abre el enlace → menú ⋮ → **Instalar app** (o «Agregar a la pantalla principal»).
- **iPhone (Safari):** abre el enlace → **Compartir** → **Agregar a pantalla de inicio**. En iOS 16.4 o
  más reciente, las notificaciones web funcionan solo si la app se agregó a la pantalla de inicio.

Queda con su ícono, a pantalla completa y funciona sin internet.

## 4. Subirla a Google Play

1. Publícala primero con https (paso 2).
2. Entra a `pwabuilder.com`, pega tu enlace y genera el paquete para **Android** (usa la tecnología TWA
   de Google: la app abre tu sitio a pantalla completa).
3. Crea tu cuenta en **Google Play Console**. Tiene un pago único de registro (al escribir esta guía era
   de USD 25).
4. Sube el archivo `.aab`, llena la ficha (capturas, descripción, ícono de 512 px que está en `icons/`)
   y la política de privacidad. Puedes decir que la app no recoge datos: todo queda en el teléfono.
5. Copia el archivo `assetlinks.json` que te da PWABuilder a la carpeta `.well-known` de tu sitio, para
   que la app abra sin la barra del navegador.

Ojo: Google cambia seguido los requisitos. Por ejemplo, a las cuentas personales nuevas les pide una
prueba cerrada con varios testers durante 14 días antes de publicar. Revisa lo vigente en Play Console.

## 5. App nativa para iPhone y Android (Capacitor)

Para la App Store, o para recibir avisos con la app cerrada, empaqueta la app con **Capacitor**
(necesitas Node.js). En una carpeta nueva, copia la carpeta `ruta-neta` con el nombre `www` y corre:

```
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
npx cap init "Ruta Neta" com.tunombre.rutaneta --web-dir www
npx cap add android
npx cap add ios
npx cap sync
npx cap open android
```

- Android: se abre Android Studio y desde ahí generas el `.aab` para Google Play.
- iPhone: necesitas una Mac con Xcode y el programa de desarrolladores de Apple (pago anual; al escribir
  esta guía era de USD 99).
- Avisos programados con la app cerrada: agrega el complemento `@capacitor/local-notifications` y
  programa ahí los recordatorios de tareas.

## 6. Publicar una versión nueva

Cuando cambies archivos, sube el número de la línea `const VERSION = 'ruta-neta-v1.0.0'` en `sw.js` y
vuelve a publicar. Los teléfonos toman la versión nueva la próxima vez que abran la app; los datos de los
usuarios no se tocan.

## Lista antes de publicar

- Probaste en un teléfono real: registrar, editar, borrar, deshacer, reporte en PDF, respaldo.
- Si quieres otro nombre o ícono: `manifest.webmanifest`, `index.html` (título) y la carpeta `icons/`.
- Tienes una política de privacidad sencilla (la app no envía datos a ningún lado).
- Sabes descargar un respaldo y restaurarlo (Más → Respaldo).
