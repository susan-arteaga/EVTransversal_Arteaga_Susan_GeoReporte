# Evidencias de pruebas

## 1. Ejecución real en emulador Android (MockAPI + Open-Meteo)

- **Dispositivo:** Android Emulator `Medium Phone API 37.0` (`sdk_gphone64_x86_64`, Android 17, `1080 × 2400 px`, cámara trasera `VirtualScene`, GPS habilitado).
- **Backend:** MockAPI (`reports` con esquema `id` + `data: String`) y Open-Meteo en vivo.
- **Trazas HTTP desde la WebView de Android:** [android-emulator.log](android-emulator.log).
- **Capturas reales del emulador y DevTools en español (`chrome://inspect/#devices` / `edge://inspect/#devices`):** carpeta [capturas/](capturas/):
  - `00-mockapi.png`: proyecto `GeoReporte` y recurso vacío `reports` en MockAPI.
  - `01-permiso-gps.png`: diálogo nativo de permiso de ubicación en Android 17.
  - `02-validacion-vacio.png`: validación de los tres campos obligatorios en **Nuevo reporte**.
  - `03-permiso-camara.png`: diálogo nativo de permiso de cámara en Android 17.
  - `04-nuevo-camara-gps.png`: formulario con vista previa de foto (`VirtualScene`) y coordenadas `-36.71000, -72.98000 · ±5 m`.
  - `05-detalle-clima.png`: detalle del reporte con foto, GPS y clima en vivo de Open-Meteo (`15.7 °C · Tormenta`).
  - `06-lista-sin-conexion-cola.png`: listado sin conexión (`Sin conexión`, `1 por enviar`, `En cola`).
  - `07-lista-en-linea-sincronizado.png`: listado sincronizado automáticamente tras restablecer red (`En línea`).
  - `08-resumen.png`: pestaña **Resumen** conectada a `Servidor de reportes` sin cambios pendientes.
  - `09-devtools-network.png`: tráfico de red en DevTools en español (`Red` con columna `Método`, `Conservar registro` y `Fetch/XHR`, más `Consola` filtrada).

## 2. Ensayo web previo en Chromium (`server.mjs`)

Prueba histórica en Chromium, viewport de 393 × 852 px, con `server.mjs` como API de reportes. [server.log](server.log) muestra las solicitudes recibidas y [localtest.log](localtest.log) contiene trazas del cliente. La posición se inyectó desde el navegador, Open-Meteo fue interceptado y la conectividad se simuló con el navegador.
