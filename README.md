# Sistema I+D · ERP de proyectos del Laboratorio I+D

ERP de proyectos para el Laboratorio I+D (NEW I+D - SSCC): proyectos con sus ensayos, diseños de mezcla (D-CC-F-148), estado fresco, roturas según NTP 339.034, Reporte RR, planificación, personal autorizado y calidad según ISO/IEC 17025:2017 como guía de buenas prácticas.

**Sistema en Cloudflare (sitio + servidor + base D1):** https://erp-laboratorio-id.santospillamangofiorelalizet.workers.dev

**Copia en GitHub Pages:** https://fiorela934985.github.io/Sistema-I-D/

- **Frontend:** HTML + CSS + JavaScript en GitHub Pages.
- **Backend:** Cloudflare Workers + D1 (carpeta `worker/`). Sin servidor configurado, el sistema funciona en **modo local** (datos en el navegador).

## Avance por fases

| Fase | Qué se construye | Estado |
|---|---|---|
| 1 | Login, usuarios, roles, Personal, Ensayos y métodos | **Lista** |
| 2 | Proyectos con su asistente de 4 pasos y sus pestañas | **Lista** |
| 3 | Flujo por diseño (5 pasos), estado fresco, Roturas y etiquetas QR | **Lista** |
| 4 | Formatos, Informes y RR con aprobación | **Lista** |
| 5 | Planificación (Gantt, actividades de la semana) y notificaciones por correo | **Lista** |
| 6 | Inicio "Mi semana" y card de la poza de curado | **Lista** |
| 7 | Calidad (documentos, trabajo no conforme), integración con inventario e Inteligencia | **Lista** |

El esquema de base de datos (`worker/schema.sql`) incluye las tablas de todas las fases. **Con servidor, todo vive en D1:** configuración del laboratorio, personal, proyectos, historial y, desde la Fase 4, diseños, réplicas, roturas, lotes de agregado, informes RR, informes finales y trabajos no conformes (tabla `registros`). Al conectar el servidor por primera vez, lo que ya existía en el navegador se sube solo. Los permisos y la regla de aprobación de informes se verifican en el servidor.

## Menú

El menú sigue la secuencia del prompt maestro. Inicio, Proyectos y Planificación son entradas únicas; Formatos, Recursos, Calidad, Inteligencia y Administración son secciones que se despliegan con sus subsecciones (queda abierta la de la pantalla actual).


| Grupo | Entrada | Estado |
|---|---|---|
| Inicio | Inicio | **Fase 6:** Mi semana (Mis pendientes, poza de curado, calendario semanal, actividades, diseños y proyectos de la semana) con Mío / Todo el equipo |
| Proyectos | Proyectos | **Fase 2:** lista con filtros; cada proyecto abierto lleva su radar de etapas en una esquina (se agranda y compara con otros), asistente de 4 pasos y pestañas Resumen · Muestras · Diseños · Ensayos · Informes · Plan de trabajo · Archivo |
| Formatos | Formato de Diseños (D-CC-F-148) · Formato de Estado Fresco · Formato de Roturas I+D · Formato de Cargas y Promediados · Etiquetas | **Fase 4:** tablas unificadas editables en la celda, con filtros (proyecto, iteración, código, responsable, fechas), semáforo y chips, motivo en cada edición y Excel. Registro manual de roturas. Etiquetas QR (Fase 3) |
| Planificación | Una sola entrada con tres botones: Plan de trabajo · Asignar actividades · Calendario | **Fase 5:** Gantt por proyecto con semanas partidas por mes, actividades de la semana con publicación, calendario con actividades, roturas e hitos, y bandeja de correos |
| Recursos | Personal | **Fase 1:** fichas y matriz de autorización |
| Calidad | Documentos · Trabajo no conforme · Historial de cambios | Historial con valor anterior, nuevo y motivo; trabajos no conformes automáticos (Fase 3); evaluar y cerrar en la Fase 7 |
| Inteligencia | Indicadores · Base histórica · Predicción · Asistente I+D | Actual |
| Administración | Usuarios y roles · Ensayos y métodos · Ajustes | **Fase 1** |

## Roles

| Acción | Administrador | Líder | Técnico |
|---|---|---|---|
| Configurar usuarios, ensayos, métodos y flujos | Sí | No | No |
| Fichas de personal y autorizaciones de ensayo | Sí | Sí | Solo lectura |
| Crear proyectos y planes de trabajo | Sí | Sí | No |
| Asignar y publicar actividades | Sí | Sí | No |
| Crear diseños y asignarlos | Sí | Sí | Sí |
| Registrar ensayos y roturas | Sí | Sí | Solo lo asignado y para lo que está autorizado |
| Elaborar reportes RR | Sí | Sí | Sí |
| Revisar, aprobar y emitir informes | Sí | Sí (no los que elaboró) | No |
| Cerrar trabajos no conformes | Sí | Sí | No (solo reportar) |

Los usuarios con el rol anterior *Jefatura* pasan solos a *Líder*.

## Reglas que ya se cumplen

- **Ruta del proyecto (8 pasos):** Planteamiento (objetivos, ensayos, responsable y fechas) → Plan de trabajo → Diseños → Ensayos → Resultados frente a los objetivos → Reportes RR emitidos → Informe final emitido → Entrega. Cada paso se calcula con los datos, dice qué falta y lleva al lugar donde se completa. Los ensayos se pueden trabajar en paralelo; el informe final solo se genera con la ruta completa (o con motivo, por quien aprueba) y la entrega exige el informe final emitido.
- **Los estados se calculan:** un diseño está *Abierto* mientras falte algo del checklist de su proyecto (agregados, elaboración, estado fresco de cada réplica, roturas) y *Cerrado* cuando no falta nada; chips de "Falta" y semáforo. Ya no se marca "Completado" a mano.
- **Flujo de 5 pasos por diseño** (Agregados · Diseño · Elaboración · Estado fresco · Estado endurecido), con el paso actual resaltado y su botón. Las réplicas R1, R2… nacen al guardar el diseño; el código ID nace al elaborar cada una (pueden elaborarse en días distintos).
- **Ventana de rotura NTP 339.034** = fecha y hora de elaboración + edad ± tolerancia de *Ensayos y métodos*. Sin hora de elaboración no hay ventana. *Registrar rotura* se activa el día que toca.
- **Trabajo no conforme automático:** rotura fuera de la ventana y CV alto entre M1, M2 y M3 (alerta).
- **Solo registra quien está autorizado:** el técnico registra solo lo asignado y los ensayos para los que tiene autorización en *Recursos › Personal*.
- **Cada rotura guarda su contexto:** analista, método y versión, fecha y hora, equipo y lote de agregado.
- **Semanas del plan partidas por mes:** lunes a domingo, cortadas en el cambio de mes. El lunes 30/11/2026 es W5 de noviembre (solo ese día) y 01–06/12 es W1 de diciembre; una barra que cruza el mes se pinta en las dos semanas. Si el mes empieza en domingo, ese día se suma a W1.
- **Actividades de la semana:** la semana queda en Borrador hasta *Publicar semana*, que deja un solo correo por usuario. Lo que se agrega después sale como correo corto solo con lo nuevo. Una actividad ligada a un paso de un diseño se marca sola cuando el diseño completa ese paso.
- **Correos:** cada evento (semana publicada, diseño asignado, lista diaria con roturas de hoy y atrasadas, trabajo no conforme) deja su correo en *Planificación › Correos por enviar*, con el enlace a la pantalla exacta. Hoy se envían con «Enviar con Gmail»; el envío automático desde el servidor queda para las integraciones (Fase 7).
- **Inicio "Mi semana":** nadie lo llena; junta lo de Proyectos, Planificación y Formatos en una sola pantalla. El técnico entra a *Mío* (ve el equipo en solo lectura) y el líder a *Todo el equipo*. Cada bloque muestra hasta 5 y tiene *Ver todo*.
- **Poza de curado:** tres lecturas por día (mañana, mediodía y tarde) con semáforo y gráfica con el rango sombreado (7 días, 30 días, 3 meses). Un día sin lectura queda como hueco. Una lectura fuera de rango abre un trabajo no conforme con las probetas que estaban curando.
- **Documentos (8.3):** código, versión vigente, fecha, enlace o archivo. La versión anterior queda obsoleta. Cada formato del sistema toma de aquí su código y versión.
- **Trabajo no conforme (7.10):** se abre (automático o *Reportar*) → se evalúa (responsable y causa) → se decide (aceptar con nota, repetir el ensayo, anular el resultado) → se cierra. Un resultado anulado no entra al promedio ni al RR; *repetir* crea una rotura nueva; la nota de *aceptar* aparece en el RR.
- **Inventario (solo lectura):** el servidor lee la base D1 `inventario` de la misma cuenta. Solo se eligen equipos con calibración vigente (regla 5); el plan de trabajo avisa si una calibración vence en sus fechas o si un material tiene stock bajo.
- **Etiquetas:** 3 iguales por edad, en blanco y negro, con QR; al escanearla se abre el registro de esa rotura.
- **Nada se borra:** los usuarios se desactivan; los ensayos y flujos se desactivan; las capacitaciones se anulan; las autorizaciones se revocan; los diseños y las roturas se **anulan**. Siempre con motivo.
- **Formatos = proyecto:** lo que se llena en un Formato aparece dentro del proyecto y viceversa (es el mismo registro). Cambiar un valor que ya existía pide el motivo.
- **El RR sale sin pasar por Excel:** desde la pestaña *Informes* del proyecto se elige iteración, tipo (promediado o detallado), nombre y requisito, y se añaden los registros promediados. Se llena con la receta, el estado fresco y la resistencia por edad.
- **Ningún informe se emite sin revisión y aprobación** (17025, 7.8): Borrador → En revisión → Aprobado → Emitido. Lo aprueba un responsable distinto de quien lo elaboró. Aprobado o emitido ya no se edita: se crea una nueva versión con motivo. Lo no emitido se exporta marcado como *NO EMITIDO*.
- **Informe final del proyecto** con objetivos y cumplimiento, diseños, resistencias, RR y no conformes, por el mismo circuito.
- **Toda edición pide el motivo** y queda en *Calidad › Historial de cambios* con quién, cuándo, valor anterior y valor nuevo.
- **Con servidor, los permisos se verifican en el servidor** (no en el navegador), las contraseñas usan PBKDF2 y las sesiones vencen a las 12 h.

## Cloudflare

El Worker `erp-laboratorio-id` sirve el sitio y la API en la misma dirección, con la base D1 `erp-laboratorio-id`. Desde ese sitio el sistema se conecta solo al servidor.

- **Primer ingreso:** con el servidor vacío, la pantalla de ingreso pide crear el administrador (nombre, correo, usuario y contraseña).
- **Publicar cambios:** `npm run desplegar` (arma `worker/sitio` y ejecuta `wrangler deploy`).
- **Esquema nuevo de una fase:** `npx wrangler d1 execute erp-laboratorio-id --remote --file=worker/migracion-faseN.sql`.

## Estructura

```
index.html                      Maquetación: menú lateral, secciones y ventanas
css/                            Estilos (erp.css: secciones del ERP)
js/core/
  utils.js                      Almacenamiento, formato, fechas, ventanas, exportación
  menu.js                       Menú lateral por secciones con subsecciones desplegables
  nube.js                       Conexión con el Worker, sesión y cola de reintentos
  sincronizacion.js             Diseños, roturas, lotes, informes y no conformes en el servidor (envía solo lo que cambió)
  auth.js                       Usuarios, roles (Administrador, Líder, Técnico) y permisos
  historial.js                  Historial de cambios (antes, después, motivo) y ventana de motivo
  laboratorio.js                Ensayos, flujos, tolerancias, poza, personal y autorizaciones
  shell.js, icons.js, analitica.js, ml.js
js/modules/
  navegacion.js                 Menú del prompt maestro y atajos de teclado
  planificacion.js              Plan de trabajo (Gantt), actividades de la semana, calendario y bandeja de correos
  mi-semana.js                  Inicio "Mi semana" y poza de curado
  proyecto-ficha.js             Ficha del proyecto y estados calculados (Abierto/Cerrado, Falta, semáforo)
  proyectos-panel.js            Lista de proyectos, radar de etapas y pestañas del proyecto
  proyecto-asistente.js         Asistente de Nuevo proyecto (4 pasos)
  flujo-diseno.js               Flujo de 5 pasos por diseño, lotes de agregado, elaboración, ventana NTP y trabajo no conforme
  etiquetas.js                  Etiquetas QR (3 por edad) y Formatos › Etiquetas
  formatos.js                   Formatos: Diseños, Estado Fresco, Roturas I+D (con registro manual) y Cargas y Promediados
  informes.js                   Reporte RR desde los datos, revisión, aprobación y emisión; informe final del proyecto
  personal.js                   Recursos › Personal
  ensayos-metodos.js            Administración › Ensayos y métodos
  usuarios.js, historial-panel.js, ajustes.js
  proyectos, disenos/*, roturas, reporte-rr, calendario, dashboard, prediccion, asistente…
worker/
  src/index.js                  API (Cloudflare Workers)
  schema.sql                    Esquema D1 de todas las fases
  migracion-fase4.sql           Tabla registros (solo si el esquema se ejecutó antes de la Fase 4)
  seed.sql                      Ensayos, flujos, tolerancias NTP 339.034, poza 23 ± 2 °C, permisos
  wrangler.toml                 Configuración del Worker
```

## Ejecutar en local

```bash
npm start          # http://localhost:8080
npm run check      # revisa la sintaxis de todos los scripts
```

Cada `push` a `main` publica el sitio en GitHub Pages.

## Otros

- **Predicción:** el error del panel *Modelo y precisión* se mide prediciendo cada diseño con un modelo que no lo vio.
- **Agente con IA:** se configura en *Ajustes → Asistente con IA* con una clave de la API de Anthropic. La clave queda en ese navegador; pasará al servidor en la Fase 7.
