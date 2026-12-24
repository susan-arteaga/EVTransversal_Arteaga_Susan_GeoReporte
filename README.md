

## Levantar proyecto 
```sh
npm install
npx ionic serve
```

![Proyecto GeoReporte y recurso reports configurado en MockAPI](pruebas/capturas/00-mockapi.png)

*Configuración verificada en MockAPI: proyecto `GeoReporte` con recurso `reports` vacío (`0` filas, esquema `id` + `data: String`, respuesta `HTTP 200 []`).*


### Compilación y ejecución en Android Studio


```sh
npm run build
npx cap sync android
npx cap open android
```

### Lista de verificación

1. En los controles extendidos del AVD (`Location`), fija un punto de prueba y pulsa `Set location` (o `adb emu geo fix -72.98 -36.71`). Habilita la ubicación del sistema. Abre **Nuevo**, acepta el permiso y verifica latitud, longitud y precisión. Si cambias el punto espera 15 segundos antes de usar GPS nuevamente.
2. Intenta guardar vacío y comprueba los tres mensajes de validación. Escribe un título de 4 caracteres o más, descripción de 10 o más y categoría. Usa **Foto**, acepta el permiso y confirma la imagen. Guarda y abre el detalle para ver foto y clima.
3. Filtra, busca (verificando que buscar no genera `GET`), cambia el estado a **En revisión** y confirma el cambio en el servidor. Prueba cancelar una eliminación y después confirma. El menú y **Resumen** permiten sincronizar; desliza hacia abajo en **Reportes** para refrescar.
4. Corta Wi-Fi y datos en el AVD. Verifica **Sin conexión**, crea otro caso y reinicia la app instalada: debe seguir **En cola**. Restablece internet y comprueba el envío automático.
5. Abre `chrome://inspect/#devices` (o `edge://inspect/#devices`) desde el navegador en el PC, elige **Inspeccionar** (*Inspect*) en la WebView de depuración, activa **Conservar registro** (*Preserve log*) en **Red** y filtra **Fetch/XHR**. Captura `GET`, `POST`, `PUT` y `DELETE`, tamaños y tiempos. En **Consola** se registra el método, la ruta sin coordenadas, el estado y la duración por intento. Prueba también revocar permisos desde ajustes y recuperar con GPS o Foto.
6. Para la entrega añade docente e hipervínculo al video en la portada. Si trabajas sola confirma la autorización docente. No compartas datos privados ni la carpeta reconstruida con dependencias (`node_modules`, `.env.local`).

### Alcance

Prototipo para pocos registros. `Preferences` no sustituye una base de datos para grandes colecciones de imágenes. Sin autenticación, resolución de conflictos entre varios usuarios ni envío en segundo plano con la aplicación cerrada. El primer error de sincronización deja lo pendiente para otro intento. Si una foto supera el límite de un proveedor, edita el reporte y reemplázala por una imagen más simple.

---

## A.1 Fundamentos — Del formulario al teléfono

Para diseñar GeoReporte pensé en una situación bastante común. Al volver a casa veo que un poste no funciona y quiero avisar antes de que se me olvide el lugar exacto. Si en ese momento tengo mala señal, me interesa saber si el aviso quedó guardado y si todavía falta enviarlo.

Elegí Ionic con Vue y TypeScript. La vista combina HTML y estilos CSS, mientras Vue mantiene los datos del formulario. Al instalar la aplicación en Android, Capacitor carga los archivos web en una WebView. En iOS, el contenedor equivalente utiliza WKWebView. Preparé y validé la plataforma Android para este proyecto.

### Figura 1. Recorrido de un reporte

```mermaid
flowchart TD
    UI["Interfaz de Ionic y Vue dentro de la WebView\nList.vue · Form.vue · Detail.vue"]
    STATE["Estado y validación en TypeScript\nstore.ts · Report · ReportStatus"]
    DEV["Dispositivo: device.ts y store.ts\nPuente de Capacitor"]
    WEB["Servicios web: api.ts\nCliente HTTP con fetch"]
    NATIVE["Camera, Geolocation, Network y Preferences\nAPIs de Android o iOS"]
    APIS["API de reportes (MockAPI) y Open-Meteo\nRespuestas JSON"]

    UI <--> STATE
    STATE <--> DEV
    STATE <--> WEB
    DEV <--> NATIVE
    WEB <--> APIS
```

| Capa | Dispositivo | Servicios web |
| --- | --- | --- |
| **Interfaz (WebView)** | `List.vue` · `Form.vue` · `Detail.vue` · `Summary.vue` | Estado reactivo compartido en `store.ts` (`Report`, `ReportStatus`) |
| **Integración** | `device.ts` y `store.ts` ↕ Puente de Capacitor | `api.ts` ↕ Cliente HTTP con `fetch` |
| **Destino** | `Camera`, `Geolocation`, `Network` y `Preferences` ↕ APIs de Android o iOS | API de reportes (MockAPI) y Open-Meteo ↕ Respuestas JSON |

### Qué ocurre al tocar Foto

`Form.vue` llama a `photo()`. En Android, el puente comunica el código JavaScript con el plugin nativo, que solicita la cámara al sistema y devuelve la imagen. Vue actualiza la vista previa. La petición del clima sigue otro camino, porque el cliente web puede consultar directamente un servicio HTTP.

Esta separación me permite guardar una descripción aunque la cámara falle o el servicio meteorológico tarde en responder.

---

## A.1 Conceptos del proyecto — Cómo se organiza la aplicación

### Aplicación híbrida, nativa y PWA

GeoReporte es híbrida al empaquetarse con Capacitor. Una versión nativa podría implementar esa misma pantalla con Kotlin y Jetpack Compose en Android o Swift y SwiftUI en iOS. En ese caso tendría que mantener dos interfaces si quisiera cubrir ambos sistemas con esas tecnologías.

Una PWA se distribuye desde la web y puede instalarse desde navegadores compatibles. Para que esta versión web arranque sin internet habría que preparar el almacenamiento de sus recursos, por ejemplo con un *service worker*. `Preferences` conserva los reportes, pero por sí solo no carga la página web.

### Las piezas que ocupé

| Elemento | Aplicación en GeoReporte |
| --- | --- |
| **Ionic CLI y Vite** | `ionic.config.json` indica `vue-vite`. La CLI inicia el servidor de desarrollo y Vite transforma los archivos `.vue`, TypeScript y SCSS. |
| **Componentes web** | En `Tabs.vue` uso `ion-tab-bar`. Ionic adapta sus controles a los modos iOS y Material Design. Varios componentes aíslan su estructura en Shadow DOM y se personalizan con propiedades CSS como `--background`. |
| **SPA y rutas** | `index.html` carga una sola aplicación. En `src/main.ts`, `/reporte/:id` recibe la clave del caso. Los `import()` diferidos cargan cada vista al necesitarla (*lazy loading*). |
| **Ciclo de vida** | Ionic puede conservar una página al cambiar de pestaña. En `Form.vue`, `onIonViewWillEnter` recupera el caso antes de editarlo o pide GPS si falta la posición. |
| **Servicios y permisos** | `device.ts` agrupa funciones de cámara y GPS. El manifiesto declara los permisos posibles y el sistema pide autorización en tiempo de ejecución. |
| **Compilación y AVD** | `npm run build` (`vite build`) genera `www`. `npx cap sync android` copia esos recursos y actualiza los plugins. Un AVD es el dispositivo virtual que Android Studio utiliza para probar la aplicación instalada. |

---

## A.2 Patrones de diseño — Modelo, vista, estado compartido y periféricos

### 1. Separación inspirada en MVVM

En `src/api.ts` definí `Report` y `ReportStatus`. El modelo describe qué se guarda. La plantilla de `Form.vue` muestra los campos y su bloque de script mantiene el borrador y las reglas que usa la vista. Esta división se parece a MVVM, aunque Vue permite organizar el código de otras maneras.

```ts
// src/Form.vue
const valid = computed(
  () =>
    draft.value.title.trim().length >= 4 &&
    draft.value.description.trim().length >= 10 &&
    !!draft.value.category,
);
```

El valor calculado cambia al escribir. Si alguien ingresa solo espacios, `trim()` los descarta y el formulario sigue incompleto. Uso la misma validación para crear y editar. Así evito que un reporte se pueda dejar vacío al modificarlo.

### 2. Arquitectura basada en componentes

```vue
<!-- src/Badge.vue -->
<script setup lang="ts">
import { IonBadge } from "@ionic/vue";
import { states, ReportStatus } from "./api";
defineProps<{ status: ReportStatus }>();
</script>
<template>
  <ion-badge :class="'s' + states.indexOf(status)">{{ status }}</ion-badge>
</template>
```

En la lista, el detalle y el resumen necesito identificar el estado de la misma forma. `Badge` recibe un `ReportStatus` y obtiene su clase según el orden de `states`. Por ejemplo, «En revisión» ocupa la posición `1` y recibe la clase `s1`. El texto permanece visible para quien tenga dificultad para distinguir los colores.

También reutilicé `Bar.vue`. En las pestañas muestra el acceso al menú y en el detalle muestra el botón de retorno. Una sola modificación en la barra actualiza el aviso de conexión en todas las páginas.

**Un detalle de mantenimiento:** como el color depende del orden de `states`, si agregara «Derivado» tendría que revisar también las clases en `variables.scss`. Para una lista más extensa usaría un mapa explícito entre estado y estilo.

### 3. Instancia compartida por módulo

```ts
// src/store.ts
export const rows = ref<Report[]>([]);
export const visible = computed(() =>
  rows.value.filter((r) => r.pending !== "delete"),
);
```

El módulo se evalúa una vez en la aplicación y las vistas importan las mismas referencias. Este comportamiento cumple el papel de un *singleton* sin tener que crear una clase. Si elimino un reporte, desaparece de la lista y del resumen, aunque internamente siga registrado hasta enviar el `DELETE`.

### 4. Observador y reactividad

```ts
// src/store.ts
await Network.addListener("networkStatusChange", (s) => {
  const was = online.value;
  online.value = s.connected;
  if (s.connected && !was) sync(true);
});
```

`Network` avisa cuando cambia la conectividad. La barra observa `online` y se actualiza sola. Al recuperar la señal se intenta vaciar la cola. Aun con Wi-Fi, el servidor podría estar caído, por lo que el resultado HTTP se comprueba por separado.

> **Ajuste validado en Android 17:** al ejecutar en el emulador `Medium Phone API 37.0`, Android `ConnectivityManager` emitía eventos periódicos de `networkStatusChange` al actualizar métricas de Wi-Fi aun permaneciendo conectado (`connected: true`). Comparar contra el estado anterior (`!was && s.connected`) evitó sincronizaciones redundantes cada pocos segundos y mantuvo el reenvío automático únicamente al reconectar.

### 5. Fachada para los plugins

```ts
// src/device.ts
const { coords } = await Geolocation.getCurrentPosition({
  enableHighAccuracy: true,
  timeout: 10000,
  maximumAge: 15000,
});
return {
  lat: coords.latitude,
  lon: coords.longitude,
  accuracy: Math.round(coords.accuracy),
};
```

La función `locate()` se encarga de permisos, opciones y conversión de la respuesta. `Form.vue` recibe latitud, longitud y precisión en metros. Si más adelante cambio la manera de obtener la posición, puedo conservar el mismo formato de salida y mantener el formulario intacto.

---

## A.3 Comparación — ¿Por qué elegí Ionic?

| Criterio | Ionic + Capacitor | React Native | Flutter |
| --- | --- | --- | --- |
| **Lenguaje** | TypeScript, Vue, HTML y CSS. | JavaScript o TypeScript con React y JSX. | Dart y árboles de widgets. |
| **Interfaz** | La WebView dibuja el DOM y aplica CSS. | Fabric monta vistas nativas. JSI facilita la comunicación entre JS y C++. | El motor dibuja los widgets con Impeller o Skia según la plataforma. |
| **Gráficos** | Adecuado para formularios. Un DOM grande puede afectar la fluidez. | Buena integración nativa. Cargar el hilo JS puede retrasar eventos. | Buen control de animaciones. Cargar una escena compleja exige cuidar cada fotograma. |
| **Periféricos** | Plugins de Capacitor o código nativo propio. | Módulos nativos, TurboModules o bibliotecas de Expo. | Plugins y canales de plataforma para acceder a Kotlin o Swift. |
| **Aprendizaje** | Me permite aprovechar lo aprendido en web. | Requiere React y conocer diferencias entre plataformas. | Tendría que aprender Dart y el sistema de widgets. |
| **Comunidad y soporte** | Ecosistema web e Ionic. Hay que verificar versiones de los plugins. | Meta y comunidad React. Conviene revisar compatibilidad con la nueva arquitectura. | Google y paquetes de `pub.dev`. Hay que revisar el soporte de cada destino. |
| **Destinos** | Android, iOS y web con adaptaciones de hardware. | Android e iOS. Web mediante React Native Web. | Android, iOS, web y escritorio. |
| **Ventaja y costo** | Reutilización web a cambio de depender de la WebView. | Controles nativos a cambio de ajustes por sistema. | Diseño uniforme a cambio de incorporar su motor y otro lenguaje. |

En GeoReporte el trabajo principal es escribir, filtrar y adjuntar una foto. Puedo resolverlo con componentes que ya conozco y cuatro plugins oficiales. Si el municipio pidiera dibujar sobre video en tiempo real, primero mediría la latencia en equipos de gama media y evaluaría una vista nativa para esa tarea.

---

## B.1 Diseño de interfaz — Leer el listado de un vistazo

<img src="pruebas/capturas/06-lista-sin-conexion-cola.png" alt="Listado Mis reportes en emulador Android sin conexión y con elemento en cola" width="320" />

*Captura en emulador Android (`Medium Phone API 37.0`, Android 17, 1080 × 2400 px) · Datos ficticios.*

1. **Encabezado y jerarquía:** la conexión aparece arriba a la derecha (`Sin conexión` / `En línea`). «Mis reportes» mide `29 px`, los títulos de las tarjetas `17 px` y los datos secundarios `13 px`. Así puedo ubicar primero el problema y después leer su categoría.
2. **Tarjetas y contraste:** en la primera tarjeta, `Pendiente` aparece en café sobre amarillo claro (`#734500` sobre `#fff0c9`). En la segunda, `En revisión` usa azul (`#194890` sobre `#dfebff`). `Resuelto` comparte el verde del estado en línea (`#005445` sobre `#d0f5e7`). Cada color lleva un texto explícito.
3. **Ritmo y proporción:** las tarjetas repiten márgenes, posición del título y miniatura de `64 px`. Cuando falta la foto, un ícono de ubicación conserva el espacio. Los botones usan una altura mínima táctil de `46 px`.
4. **Acceso inferior:** el botón flotante (`+`) permite crear un reporte con el pulgar sin volver al inicio del listado.

### Variables de `src/variables.scss`

```scss
--ion-text-color: #112f43;
--ion-font-family: Arial, sans-serif;
--gap: 16px;
--radius: 16px;
--touch: 46px;
--muted: #456175;
```

El texto principal (`#112f43`) sobre blanco tiene una relación de contraste aproximada de `13,9:1`. El botón verde (`#00685e`) con letras blancas supera `6:1`. Consideré especialmente esos dos pares porque el usuario podría estar leyendo en la calle.

---

## B.2 y B.3 Componentes y experiencia — Registrar una incidencia en terreno

| Validación de formulario vacío | Registro con cámara VirtualScene y GPS |
| --- | --- |
| <img src="pruebas/capturas/02-validacion-vacio.png" alt="Validación de campos obligatorios en Android" width="300" /> | <img src="pruebas/capturas/04-nuevo-camara-gps.png" alt="Formulario Nuevo reporte con foto de cámara virtual y coordenadas GPS en Android" width="300" /> |

*Capturas reales en emulador Android (`Medium Phone API 37.0`, Android 17) · Datos ficticios.*

1. **Campos visibles:** el título y la descripción mantienen sus etiquetas apiladas después de escribir. Los tres avisos de validación indican el mínimo de caracteres (`4` y `10`) y la obligatoriedad de elegir una categoría desde una lista.
2. **Balance:** dejé la descripción a todo el ancho y repartí **Foto** (`Cambiar` tras capturar) y **GPS** en dos áreas iguales. El botón de guardado ocupa la fila completa y es el único con fondo verde en el formulario.
3. **Prevención de errores:** la posición incluye su margen de precisión (`-36.71000, -72.98000 · ±5 m`). Puedo repetir la lectura sin borrar lo escrito. Mientras se obtiene la posición, se procesa la foto o se guarda el formulario, el botón queda deshabilitado.
4. **Navegación:** las tres pestañas (**Reportes**, **Nuevo**, **Resumen**) se mantienen al pie. El detalle tiene botón de retorno y permite editar o eliminar el caso.

### Qué pasa después de guardar

Una notificación (*toast*) confirma la copia local y el formulario se limpia. Si busco un reporte y el filtro lo oculta, puedo limpiar los filtros. Si todavía no he creado ninguno, aparece la opción de crear el primero. Para eliminar debo confirmar la acción en una alerta (`¿Eliminar este reporte?` con `Cancelar` y `Eliminar`).

El menú lateral y la pestaña **Resumen** muestran los cambios por enviar y permiten disparar la sincronización manual. También puedo deslizar la lista hacia abajo para actualizarla. El indicador de carga queda en la barra superior y permite seguir leyendo los registros guardados.

---

## C.1 Capacitor — Fotografía, ubicación y conexión

### Captura y uso de memoria

Pedí acceso a la cámara al tocar **Foto**. En Android primero consulto `Camera.checkPermissions()` y solicito `Camera.requestPermissions({ permissions: ["camera"] })` si el permiso sigue pendiente. Si se rechaza o se cancela la captura, aviso al usuario y mantengo lo que ya escribió.

```ts
// src/device.ts
const result = await Camera.getPhoto({
  source: CameraSource.Camera,
  quality: 65,
  width: 960,
  height: 960,
  resultType: CameraResultType.DataUrl,
  webUseInput: true,
});
```

En web se abre un selector de archivos. Para que una imagen grande de la galería también se ajuste al límite, calculo una escala proporcional y uso un `<canvas>`. Guardo un JPEG con calidad `0,65` y lado mayor de hasta `960 px` (en la prueba real en Android la imagen resultante serializada ocupó ~`12,8 kB`). La misma foto sirve para la vista previa, la miniatura y el detalle.

### Ubicación automática

Al abrir **Nuevo** se intenta obtener una posición. En Android acepto tanto el permiso preciso como el aproximado. Pido alta precisión cuando está disponible y admito una lectura de hasta `15` segundos, con un tiempo de espera de `10` segundos. Un valor de `±5 m` indica el margen de incertidumbre de la lectura simulada en el emulador.

Si la ubicación está desactivada o sin señal, puedo repetir el intento o guardar sin GPS (`"No se obtuvo la ubicación. Revisa los permisos o guarda sin GPS."`). En ese caso omito la consulta del clima. `Network` escucha los cambios de conexión mientras la aplicación está abierta.

### Configuración de Android y permisos en tiempo de ejecución

En `android/app/src/main/AndroidManifest.xml` declaré `CAMERA`, `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`, `INTERNET` y `ACCESS_NETWORK_STATE`. La cámara y el GPS figuran como características opcionales (`android:required="false"`) para permitir el uso básico en equipos que carezcan de esos periféricos.

| Permiso de ubicación (Android 17) | Permiso de cámara (Android 17) |
| --- | --- |
| <img src="pruebas/capturas/01-permiso-gps.png" alt="Diálogo de permiso de ubicación en Android 17" width="300" /> | <img src="pruebas/capturas/03-permiso-camara.png" alt="Diálogo de permiso de cámara en Android 17" width="300" /> |

*Capturas de los diálogos de permisos en tiempo de ejecución del sistema en `Medium Phone API 37.0` (Android 17). También se comprobó revocar permisos con `pm revoke` y recuperar la solicitud al abrir GPS.*

---

## D.1 Servicios web  

En `src/api.ts` usé `Report` para la incidencia, `Row` para la fila del servidor persistente y `Forecast` para el clima. Cada reporte conserva una clave UUID local (`key`) aunque todavía no tenga un `id` remoto. Así puedo abrir el detalle desde el momento en que lo guardo.

| Acción | Servidor persistente (MockAPI / `server.mjs`) | JSONPlaceholder (modo demostración) |
| --- | --- | --- |
| **Listar** | `GET /reports` devuelve las filas; convierto `data` a `Report`. | `GET /posts?_limit=3` comprueba lectura; excluyo posts ajenos. |
| **Crear** | `POST /reports` devuelve un `id` (`HTTP 201`), que conservo en `remote`. | `POST /posts` simula el alta. |
| **Editar** | `PUT /reports/:id` reemplaza los datos del caso (`HTTP 200`). | `PATCH /posts/:id` simula el cambio. |
| **Eliminar** | `DELETE /reports/:id` quita la fila (`HTTP 200` en MockAPI / `204` en `server.mjs`). | `DELETE /posts/:id` simula la baja. |

### Ejemplo de escritura

En el modo inicial (sin `.env.local`) se utiliza `https://jsonplaceholder.typicode.com` enviando solo campos fijos y el estado para evitar publicar la fotografía o el texto del vecino:

```json
{"title":"GeoReporte","body":"Pendiente","userId":1}
{"title":"GeoReporte","body":"Pendiente","userId":1,"id":101}
```

Para la ejecución real en Android se configuró **MockAPI** mediante `VITE_REPORTS_URL` en `.env.local` con la colección `reports` y el campo `data` (`String`), enviando `{ "data": JSON.stringify(payload) }` con el reporte completo (incluida la fotografía comprimida en base64). Se verificó directamente mediante `GET` a MockAPI que cada `POST`, `PUT` y `DELETE` se reflejó persistentemente en el servidor externo.

### Clima según la ubicación

```http
GET https://api.open-meteo.com/v1/forecast?latitude=-36.71&longitude=-72.98&current=temperature_2m,weather_code
```

En la prueba real desde el emulador Android con coordenadas `-36.71000, -72.98000` (zona de Lirquén), Open-Meteo respondió en vivo con `HTTP 200`:

- `15.7 °C · Tormenta · 2026-12-23 23:15 UTC` (en `Luminaria apagada`, `940 ms`)
- `15.1 °C · Chubascos · 2026-12-23 23:30 UTC` (en una segunda alta de prueba, `934 ms`)

Redondeo las coordenadas a dos decimales antes de consultar y registro únicamente la ruta base sin coordenadas en la consola. Si el reporte se envía más tarde tras recuperar red, el clima corresponde al momento de sincronizar.

---

## D.2 Optimización y pruebas 

Que figure como «Pendiente» significa que todavía falta revisar ese reporte. «En cola» significa que el dispositivo aún debe enviar el cambio. Me pareció importante diferenciar ambas cosas para que la persona no ingrese el mismo aviso dos veces.

| Tras restablecer internet (`En línea`) | Pestaña `Resumen` sincronizada |
| --- | --- |
| <img src="pruebas/capturas/07-lista-en-linea-sincronizado.png" alt="Listado Mis reportes sincronizado tras reconectar en Android" width="300" /> | <img src="pruebas/capturas/08-resumen.png" alt="Pantalla Resumen conectada a Servidor de reportes sin cambios pendientes" width="300" /> |

*Capturas en emulador Android (`Medium Phone API 37.0`, Android 17) tras reconectar Wi-Fi/datos y completar la sincronización contra MockAPI.*

1. **Recuperación de la red:** en la captura sin conexión (`06-lista-sin-conexion-cola.png`) había dos reportes y `1 por enviar`. Después de recuperar internet se mantienen ambos, desaparece «En cola» y `Bache en la esquina` queda persistido en MockAPI (`POST 201`) conservando su estado «Pendiente».
2. **Caché y cambios locales:** al iniciar, `store.ts` lee `Preferences` antes de esperar al servidor. Al guardar marca `pending: "save"` y al borrar marca `pending: "delete"`. Una eliminación pendiente se oculta de la lista hasta confirmar la operación.
3. **Cruce con el servidor:** al leer el listado remoto doy preferencia a las claves con cambios locales pendientes. Si la respuesta de un alta se perdió, busco la misma `key` en el servidor persistente antes de crear otra fila.
4. **Recuperación manual:** ante una falla, el mensaje de error permite reintentar. También se puede sincronizar desde el menú lateral o desde **Resumen**.

En el prototipo una edición local pendiente tiene preferencia sobre la versión remota. Si dos inspectores editaran a la vez, haría falta control de versiones para evitar que uno sobrescriba el trabajo del otro.

### Medidas de eficiencia

El buscador espera `300 ms` (`debounce`) y filtra la copia local, por lo que escribir no genera solicitudes al servidor (comprobado en Android: `4` `GET` antes de buscar `"luminaria"` y `4` `GET` después). Las rutas cargan sus vistas a demanda y las fotos se reducen antes de almacenarlas. El cliente HTTP centraliza las cabeceras, el tiempo de espera y el registro de latencia.

Cada intento tiene un límite de `7` segundos (`AbortController`). Un `GET` con error de red, `429` o `5xx` admite un segundo intento tras `400 ms` (este mecanismo se observó funcionando en vivo en la bitácora de Android [pruebas/android-emulator.log](pruebas/android-emulator.log): un `GET` abortado a los `7404 ms` reintentó automáticamente y resolvió `200 OK` en `1159 ms`). Evité repetir automáticamente un `POST` al perder la respuesta. Ante otros errores `4xx` conservo la cola para revisar la causa. Un `DELETE` con `404` se considera completado porque la fila ya no existe.

### Registro de pruebas en emulador Android (MockAPI + Open-Meteo)

La aplicación se compiló con Gradle 8.11.1, Android SDK Platform 35 y JDK 21 (Temurin 21.0.13.1 LTS), y se ejecutó en el emulador `Medium Phone API 37.0` (`sdk_gphone64_x86_64`, Android 17) conectado al servidor externo real en **MockAPI** y a **Open-Meteo** en vivo.

| Prueba | Resultado observado en AVD y MockAPI | HTTP y tiempo real (`Consola` / `Red`) |
| --- | --- | --- |
| **Arranque y lectura inicial** | Lista vacía sincronizada con MockAPI (`[]`). | `GET /reports` · `200` · `972 ms` (refresco) |
| **Validación vacío** | Se mostraron los 3 avisos de título, descripción y categoría sin enviar peticiones. | — (validación local) |
| **Crear con cámara + GPS + clima** | Guardé «Luminaria apagada» con foto `VirtualScene` (~12,8 kB), GPS `-36.71000, -72.98000 · ±5 m` y clima real (`15.7 °C · Tormenta`). | `GET open-meteo` `200 · 940 ms` · `POST /reports` `201 · 465 ms` |
| **Editar estado** | «Luminaria apagada» pasó de `Pendiente` a `En revisión` y quedó actualizado en MockAPI (`id=1`). | `PUT /reports/1` · `200` · `338 ms` |
| **Buscar en listado** | Al escribir `"luminaria"` filtró localmente sin disparar peticiones HTTP (`0` `GET` nuevos). | `0` solicitudes |
| **Sin conexión + reinicio + reconectar** | Con Wi-Fi y datos cortados quedó «Bache en la esquina» en cola (`Sin conexión`, `1 por enviar`). Se verificó persistencia tras `am force-stop` y reinicio sin red. Al reconectar se envió automáticamente. | `GET /reports` `200 · 645 ms` · `POST /reports` `201 · 319 ms` |
| **Cancelar y confirmar eliminación** | Cancelar la alerta conservó el caso; confirmar eliminó «Bache en la esquina» de la app y de MockAPI. | `DELETE /reports/2` · `200` · `312 ms` |
| **Reintento automático ante timeout** | Un `GET /reports` abortado tras el límite de `7 s` reintentó automáticamente tras `400 ms` y respondió correctamente sin perder estado. | `GET /reports` `0 · 7404 ms` → `GET /reports` `200 · 1159 ms` |
| **Permisos revocados y recuperación** | Tras revocar ubicación (`pm revoke`), al abrir Nuevo volvió a mostrarse el diálogo nativo y recuperó GPS. | Nativo Android 17 |

Los registros completos de Android están en [pruebas/android-emulator.log](pruebas/android-emulator.log). También se conservan las trazas históricas del ensayo inicial en Chromium contra `server.mjs` en [pruebas/localtest.log](pruebas/localtest.log) y [pruebas/server.log](pruebas/server.log), documentadas en [pruebas/README.md](pruebas/README.md).

### Conclusión

Lo que más me sirvió fue probar la pérdida de señal y el reinicio de la aplicación en el emulador real. Ver el bache en la lista era solo una parte de la prueba: también tenía que comprobar que `Preferences` conservara la cola al cerrar el proceso, que MockAPI recibiera cada operación al reconectar, que la foto y el clima real de Open-Meteo se visualizaran en el detalle y que `@capacitor/network` no disparara sincronizaciones redundantes en Android 17.

---

## Anexo — Verificación móvil: Evidencia real de Android y fuentes

**Entorno verificado:** Android Emulator `Medium Phone API 37.0` (`sdk_gphone64_x86_64`, **Android 17**, `1080 × 2400 px`, cámara trasera `VirtualScene`, GPS habilitado), compilado con Android Studio / Gradle 8.11.1, Android SDK Platform 35 y JDK 21, contra **MockAPI** (`reports`, persistencia externa HTTPS) y **Open-Meteo**.

### E.1 Cámara y GPS

Vista previa de la fotografía tomada con la cámara `VirtualScene` del emulador, coordenadas simuladas (`-36.71000, -72.98000`) y precisión (`±5 m`) en `Medium Phone API 37.0` (Android 17), junto con los diálogos de permisos nativos de ubicación y cámara:

| Permiso GPS | Permiso Cámara | Formulario con Foto + GPS |
| --- | --- | --- |
| <img src="pruebas/capturas/01-permiso-gps.png" alt="E.1 Permiso GPS en Android 17" width="240" /> | <img src="pruebas/capturas/03-permiso-camara.png" alt="E.1 Permiso Cámara en Android 17" width="240" /> | <img src="pruebas/capturas/04-nuevo-camara-gps.png" alt="E.1 Vista previa de foto y coordenadas GPS en AVD" width="240" /> |

### E.2 Detalle y conectividad

Detalle de «Luminaria apagada» con fotografía real del emulador, coordenadas y clima en vivo de Open-Meteo (`15.7 °C · Tormenta · 2026-12-23 23:15 UTC`), acompañado de la lista con cola local **antes** (`Sin conexión · 1 por enviar · En cola`) y **después** de restablecer la conexión (`En línea`, sincronizado con MockAPI):

| Detalle con foto y clima real | Cola sin conexión (antes) | Lista sincronizada (después) |
| --- | --- | --- |
| <img src="pruebas/capturas/05-detalle-clima.png" alt="E.2 Detalle con foto, GPS y clima real de Open-Meteo" width="240" /> | <img src="pruebas/capturas/06-lista-sin-conexion-cola.png" alt="E.2 Lista sin conexión con reporte en cola" width="240" /> | <img src="pruebas/capturas/07-lista-en-linea-sincronizado.png" alt="E.2 Lista sincronizada tras restablecer conexión" width="240" /> |

### E.3 Tráfico de red

Captura real de **DevTools en español** conectado a la WebView de depuración de Android (`chrome://inspect/#devices` / `edge://inspect/#devices` → `sdk_gphone64_x86_64 #EMULATOR-5554`, `cl.ipss.georeporte`), con **Conservar registro** activo, filtro **Fetch/XHR** y columna **Método** en la pestaña **Red**, además del panel **Consola** filtrado (`https://`) mostrando cada método (`GET`, `POST`, `PUT`, `DELETE` y `Open-Meteo` sin coordenadas), código HTTP, tamaño y tiempo real:

![E.3 Captura de DevTools en español (Red y Consola) desde la WebView de Android](pruebas/capturas/09-devtools-network.png)

| Orden | Método (`Red` / `Consola`) | Recurso (`Nombre`) | Estado | Tamaño (`Red`) | Tiempo (`Red` / `Consola`) |
| --- | --- | --- | --- | --- | --- |
| 1 | `GET` | `mockapi.io/reports` | `304` / `200` | `616 B` | `6,89 s` / `6901 ms` |
| 2 | `GET` | `mockapi.io/reports` | `304` / `200` | `330 B` | `154 ms` / `161 ms` |
| 3 | `GET` | `api.open-meteo.com/v1/forecast` | `200` | `998 B` | `890 ms` / `901 ms` |
| 4 | `POST` | `mockapi.io/reports` | `201` | `464 B` | `155 ms` / `315 ms` |
| 5 | `GET` | `mockapi.io/reports` | `200` | `14,0 kB` | `290 ms` / `307 ms` |
| 6 | `DELETE` | `mockapi.io/reports/2` | `200` | `445 B` | `157 ms` / `312 ms` |
| 7 | `GET` | `mockapi.io/reports` | `200` | `13,6 kB` | `292 ms` / `308 ms` |
| 8 | `PUT` | `mockapi.io/reports/1` | `200` | `13,6 kB` | `176 ms` / `340 ms` |

