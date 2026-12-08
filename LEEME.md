# ECOTECH-IA · Guardianes del Planeta

Aplicación complementaria para el sitio https://ideakreativa.net/ecotech/. No reemplaza el sitio existente. Incluye la interfaz, el avatar IDIB (configuración del asistente D-ID actualizado), insignia SVG descargable y historial anónimo de reconocimientos por sesión, sin nombres ni base de datos.

## 1. Prueba local

Abre `index.html` en Chrome o Edge. El modo local permite seleccionar el tipo de residuo, confirmar, desbloquear y descargar la insignia, iniciar una nueva misión. La conexión real a D-ID solo se intenta en https://ideakreativa.net o https://alexcomcorp.github.io, los orígenes previstos. Cada origen debe estar autorizado en D-ID. No es una clave API privada.

## 2. Publicación

Sube los archivos `index.html`, `styles.css`, `app.js` e `insignia.svg` a una carpeta nueva `ecotech/guardianes/` en tu hosting. Prueba https://ideakreativa.net/ecotech/guardianes/ y añade ese enlace a la navegación del sitio original si lo deseas. No sobrescribas el sitio actual.

Inicia una llamada con IDIB desde el panel integrado en la página y concede permiso al micrófono si quieres conversar por voz. Si el avatar está conectado, pulsar «Sí, ya deposité mi residuo» muestra la insignia y solicita al avatar que pronuncie la felicitación. El reconocimiento visual funciona aunque falle el audio.

## 3. Protocolo de misiones independientes (D-ID)
  
La herramienta cliente conserva el nombre `entregar_insignia`; su definición actualizada se encuentra en `herramienta-did.json`. **Antes de activar esta versión en producción, actualiza esa herramienta en D-ID y conserva sus vínculos al agente actual.** Inicia una sesión nueva después de actualizar el agente.

- En cada solicitud nueva, incluso si vuelve a ser de la misma categoría: `{"accion":"iniciar","confirmado":false}`. El resultado incluye el `operacion_id`; la insignia activa y cualquier confirmación previa quedan invalidadas.
- Una vez identificada la categoría: `{"accion":"clasificar","operacion_id":"<ID_DEVUELTO>","tipo":"papel","confirmado":false}`. La clasificación NO emite insignia.
- Solo después de una confirmación explícita de depósito del material recién clasificado: `{"accion":"confirmar","operacion_id":"<MISMO_ID>","tipo":"papel","confirmado":true}`. Una emisión previa, ID obsoleto, categoría incorrecta o confirmación negativa se rechazan. Felicita únicamente si `entregada:true`.
- No inventes identificadores ni conviertas confirmaciones antiguas en nuevas. Si el estudiante cambia el material o solicita reciclar otro objeto, inicia una nueva misión. Si el usuario toca los botones manuales, puede completar el depósito manualmente; no reutilices un identificador de voz invalidado.
- Las operaciones legítimas se guardan en un historial anónimo de la pestaña (sessionStorage, cuando está disponible), separado de la misión activa. No se guardan nombres, RFID o historiales identificados por estudiante.

Prueba de aceptación: termina una misión por voz, declara una nueva solicitud del mismo tipo, verifica que se oculta el éxito y no aumenta el contador hasta una nueva confirmación. Prueba confirmaciones negativas, duplicadas y con el identificador anterior. El botón manual sigue disponible.
  
Documentación oficial: https://docs.d-id.com/docs/client-tools y https://docs.d-id.com/reference/updatetool.

## 4. Límites y privacidad

- El sistema valida la declaración de la persona, no el depósito físico: no tiene sensores ni comunicación con Arduino.
- Solo una insignia por misión; nueva misión reinicia la selección. El historial anónimo se guarda durante la sesión de la pestaña; recargar invalida la misión activa sin borrar ese historial cuando sessionStorage está disponible.
- La app no solicita identificación de estudiantes ni almacena datos personales; la conversación con IDIB se procesa según las condiciones y configuración de D-ID. Revisa la política institucional antes de habilitar micrófono para estudiantes.
- La herramienta automática necesita acceso de administrador a D-ID, conexión y un plan/modelo compatible; sin eso se conserva el botón de confirmación.
- No hay pagos ni premios económicos.


## Publicación alternativa en GitHub Pages

En GitHub Pages, la dirección prevista es `https://alexcomcorp.github.io/ecotech-ia-guardianes/`. Autoriza el origen exacto `https://alexcomcorp.github.io` en D-ID (no `https://github.com`). Habilita Pages desde la rama `main`, carpeta raíz, cuando el repositorio y el plan lo permitan. La herramienta `entregar_insignia` debe usar el protocolo actualizado de la sección 3 para otorgar insignias por voz.

## 5. Modo pantalla gigante

Pulsa **Pantalla completa** en el encabezado de IDIB. La estación ocupa toda la pantalla, con el avatar a la izquierda y las insignias y la misión a la derecha. La insignia se amplía automáticamente al desbloquearse. Puedes salir con el mismo botón o con Esc. Si el navegador no admite la pantalla completa nativa, se utiliza una vista ampliada dentro de la ventana. No se reinicia el avatar ni la misión al cambiar de vista. En teléfonos en orientación vertical los paneles se apilan; para verlos juntos, gira el dispositivo a horizontal.
