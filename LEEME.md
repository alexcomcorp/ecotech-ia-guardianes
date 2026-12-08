# ECOTECH-IA · Guardianes del Planeta

Aplicación complementaria para el sitio https://ideakreativa.net/ecotech/. No reemplaza el sitio existente. Incluye la interfaz, el avatar IDIB (configuración del asistente D-ID actualizado), insignia SVG descargable y registro de reconocimientos por sesión, sin nombres ni base de datos.

## 1. Prueba local

Abre `index.html` en Chrome o Edge. El modo local permite seleccionar el tipo de residuo, confirmar, desbloquear y descargar la insignia, iniciar una nueva misión. La conexión real a D-ID solo se intenta en https://ideakreativa.net o https://alexcomcorp.github.io, los orígenes previstos. Cada origen debe estar autorizado en D-ID. No es una clave API privada.

## 2. Publicación

Sube los archivos `index.html`, `styles.css`, `app.js` e `insignia.svg` a una carpeta nueva `ecotech/guardianes/` en tu hosting. Prueba https://ideakreativa.net/ecotech/guardianes/ y añade ese enlace a la navegación del sitio original si lo deseas. No sobrescribas el sitio actual.

Inicia una llamada con IDIB desde el panel integrado en la página y concede permiso al micrófono si quieres conversar por voz. Si el avatar está conectado, pulsar «Sí, ya deposité mi residuo» muestra la insignia y solicita al avatar que pronuncie la felicitación. El reconocimiento visual funciona aunque falle el audio.

## 3. Activación automática desde la conversación de IDIB

La entrega por confirmación verbal requiere configurar una herramienta cliente en la cuenta propietaria del agente D-ID. El código de la página ya registra el manejador `entregar_insignia`. El agente debe tener una herramienta del mismo nombre y un modelo/sesión compatible con herramientas cliente. La configuración no se ha aplicado a tu cuenta.

1. En D-ID Creative Studio, edita las instrucciones del agente IDIB. Añade sin borrar las reglas existentes:

> Después de orientar al estudiante, pregunta «¿Ya depositaste correctamente el residuo?». Espera una confirmación clara. Si la respuesta es afirmativa y conoces la categoría, llama a entregar_insignia con confirmado=true y tipo=papel, plastico u organico. No llames a la herramienta si el estudiante dice que todavía no lo ha hecho o si existe duda. Si el resultado entregada es true, felicita al estudiante por recibir la insignia Guardianes del Planeta. Si es false, explica la razón con naturalidad. No otorgues reconocimientos por anticipado. La confirmación es declarada por el estudiante, no verificada con sensores. Cuando desee reciclar otra vez, indícale que pulse Nueva misión.

2. Crea la herramienta de tipo cliente en la API de D-ID mediante `POST https://api.d-id.com/tools`, usando el contenido de `herramienta-did.json`. Autentícate con tu credencial API privada desde un entorno seguro, nunca desde el HTML o JavaScript del sitio. Conserva el ID que devuelve la API.
3. Consulta la configuración actual del agente mediante `GET https://api.d-id.com/agents/v2_agt_NY_GWFpx`. Adjunta el nuevo ID a la lista `tools.items` con `PATCH` en la misma URL; incluye los elementos que ya existan, porque el bloque completo se reemplaza. Usa `tool_choice: "auto"` (no `required`). Ejemplo estructura: `{ "tools": { "items": [ { "tool_id": "ID_DE_HERRAMIENTA" } ], "tool_choice": "auto" } }`.
4. Reinicia la conversación para que la sesión nueva reciba los cambios. Prueba: «Tengo una botella de plástico», luego «Sí, ya deposité mi botella»; la insignia debe aparecer al recibir la llamada de herramienta.

Documentación oficial: https://docs.d-id.com/docs/client-tools y https://docs.d-id.com/docs/attaching-tools.

## 4. Límites y privacidad

- El sistema valida la declaración de la persona, no el depósito físico: no tiene sensores ni comunicación con Arduino.
- Solo una insignia por misión; nueva misión reinicia la selección. El contador se reinicia al recargar la página.
- La app no solicita identificación de estudiantes ni almacena datos personales; la conversación con IDIB se procesa según las condiciones y configuración de D-ID. Revisa la política institucional antes de habilitar micrófono para estudiantes.
- La herramienta automática necesita acceso de administrador a D-ID, conexión y un plan/modelo compatible; sin eso se conserva el botón de confirmación.
- No hay pagos ni premios económicos.


## Publicación alternativa en GitHub Pages

En GitHub Pages, la dirección prevista es `https://alexcomcorp.github.io/ecotech-ia-guardianes/`. Autoriza el origen exacto `https://alexcomcorp.github.io` en D-ID (no `https://github.com`). Habilita Pages desde la rama `main`, carpeta raíz, cuando el repositorio y el plan lo permitan. La configuración de la herramienta `entregar_insignia` sigue siendo necesaria para otorgar la insignia mediante la conversación.

## 5. Modo pantalla gigante

Pulsa **Pantalla completa** en el encabezado de IDIB. La estación ocupa toda la pantalla, con el avatar a la izquierda y las insignias y la misión a la derecha. La insignia se amplía automáticamente al desbloquearse. Puedes salir con el mismo botón o con Esc. Si el navegador no admite la pantalla completa nativa, se utiliza una vista ampliada dentro de la ventana. No se reinicia el avatar ni la misión al cambiar de vista. En teléfonos en orientación vertical los paneles se apilan; para verlos juntos, gira el dispositivo a horizontal.
