/**
 * Selectores de la interfaz de WhatsApp Web.
 *
 * ADVERTENCIA: estos selectores NO se han verificado contra WhatsApp Web
 * real (la interfaz solo es accesible con una sesión iniciada y no puede
 * inspeccionarse desde el entorno de desarrollo). Son hipótesis basadas en
 * la estructura que WhatsApp Web ha mantenido de forma pública durante años
 * y deben validarse en un navegador real antes de considerar compatible
 * cada funcionalidad. Cualquier ajuste debe hacerse solo en este archivo.
 *
 * Criterios de selección:
 * - Identificadores estables de la aplicación (`#pane-side`, `#main`).
 * - Atributos semánticos y de accesibilidad (`role`, `contenteditable`,
 *   `title`, `dir`, `data-icon`).
 * - Clases semánticas no ofuscadas (`message-in`, `message-out`,
 *   `copyable-text`, `selectable-text`) solo como complemento.
 * - Nunca clases generadas dinámicamente (por ejemplo, `_ak8q` o `x1iyjqo2`).
 */

/**
 * Lista de chats archivados (CONFIRMADO con WhatsApp Web real en Chrome,
 * diagnóstico del propietario sobre 0.1.9-beta.2 con
 * `scripts/diagnostico-archivados.js`): «Archivados» se abre en el panel
 * izquierdo, fuera de `#pane-side` (que sigue en la página),
 * en `[data-testid="drawer-left"]` › … ›
 * `[data-testid="archived-drawer"]` › … › `[data-testid="archived-chatlist"]`
 * › `div` › filas `[role="listitem"][data-testid^="list-item-"]`, con la
 * misma estructura que la lista principal: `cell-frame-container`, el nombre
 * en `cell-frame-title` › … › `span[dir="auto"][title]`, la hora en
 * `chat-list-timestamp` y la vista previa en `cell-frame-secondary` ›
 * `last-msg-status[title]` (icono y `span[dir="auto"]`). Este selector
 * alcanzó solo la fila archivada (variante A3, sin colisiones con las otras
 * once filas visibles). Observado con una sola fila, una llamada como último
 * mensaje y una foto de perfil; otras vistas previas, los avatares
 * predeterminados y una lista larga no tienen evidencia.
 */
export const LISTA_ARCHIVADOS = '[data-testid="archived-chatlist"]';

/**
 * Panel lateral con la lista de conversaciones y, desde 0.1.9-beta.3, la lista
 * de chats archivados. `:is()` conserva la especificidad de `#pane-side`.
 */
export const PANEL_LISTA_CHATS = `:is(#pane-side, ${LISTA_ARCHIVADOS})`;

/** Fila de una conversación en la lista (versiones con `listitem` y con `row`). */
export const FILA_CHAT = `${PANEL_LISTA_CHATS} :is([role="listitem"], [role="row"])`;

/** Encabezado de la conversación abierta. */
export const ENCABEZADO_CONVERSACION = '#main header';

/**
 * Contenedor de un mensaje de la conversación abierta.
 *
 * CONFIRMADO con WhatsApp Web real en Chrome (diagnóstico del propietario
 * sobre 0.2.0-beta.3): dentro de `#main` existen
 * `[data-testid="msg-container"]` y no existen `.message-in` ni
 * `.message-out`. Estas clases se conservan solo como alternativa para
 * versiones anteriores de la interfaz.
 *
 * El contenedor NO se difumina entero: incluye controles (reacciones,
 * descarga, hora, indicadores de lectura) que deben seguir visibles.
 */
export const CONTENEDOR_MENSAJE = ':is([data-testid="msg-container"], .message-in, .message-out)';
export const MENSAJE = `#main ${CONTENEDOR_MENSAJE}`;

/**
 * Fila completa de un mensaje: el `[data-id]` de `#main` que contiene un
 * contenedor de mensaje. `[data-id]` está confirmado en el diagnóstico real
 * (4 elementos frente a 3 contenedores). Que sea el antecesor del contenedor
 * es una HIPÓTESIS. Se usa para delimitar el revelado y para encontrar
 * elementos del mensaje que estén fuera de `msg-container`, como las
 * reacciones.
 */
export const FILA_MENSAJE = `#main [data-id]:has(${CONTENEDOR_MENSAJE})`;

/**
 * Texto de un mensaje (recibido o enviado).
 * - `[data-pre-plain-text]`: bloque de texto del mensaje. En el diagnóstico
 *   real aparece tantas veces como contenedores de mensaje (3 y 3).
 * - `.selectable-text` fuera de ese bloque (HIPÓTESIS): texto de usuario sin
 *   bloque propio, como la descripción de una foto.
 * Se excluyen los iconos (`[data-icon]`).
 */
export const TEXTO_MENSAJE =
  ':is([data-pre-plain-text], .selectable-text:not([data-pre-plain-text] *)):not([data-icon], [data-icon] *)';

/**
 * Multimedia de un mensaje (HIPÓTESIS sobre el origen):
 * - `img[src^="blob:"]`: fotos, miniaturas de vídeo y stickers descifrados,
 *   que WhatsApp Web carga como `blob:`.
 * - `img[src^="data:image/jpeg"]`: miniatura de vista previa de una foto aún
 *   no descargada.
 * - `video`, `canvas` y fondos en línea con `blob:`.
 * No incluye emojis, avatares ni iconos, que usan otros orígenes o
 * `data-icon`. Así no se difuminan todas las `img` del mensaje.
 */
/**
 * Miniatura de un vídeo (CONFIRMADO, Chrome, diagnóstico real sobre
 * 0.1.2-beta.6): dentro de `msg-container`, el vídeo está en
 * `[data-testid="video-content"]` y su miniatura son dos capas `div` con un
 * fondo en línea `data:image/jpeg`. Una trae `filter: blur(8px)` de WhatsApp y
 * la otra, sin filtro, muestra la miniatura nítida. Ninguna es `img`, `video`
 * ni `canvas`, por eso `MULTIMEDIA_MENSAJE` no las alcanzaba.
 *
 * SIN CONFIRMAR: si las capas son hermanas o la nítida contiene a la otra (no
 * puede estar dentro de la desenfocada, porque se ve nítida). Por eso se
 * difumina solo la capa más externa de cada miniatura. Si son hermanas, cada
 * una recibe su filtro. Si están anidadas, la interior queda difuminada con la
 * exterior, con un solo filtro de Veilix.
 */
export const CONTENIDO_VIDEO = '[data-testid="video-content"]';
const CAPA_MINIATURA_VIDEO = `${CONTENIDO_VIDEO} [style*="data:image/jpeg"]`;
export const MINIATURA_VIDEO = `[data-testid="msg-container"] ${CAPA_MINIATURA_VIDEO}:not(${CAPA_MINIATURA_VIDEO} *)`;

/**
 * Miniatura de una cita dentro de un mensaje (CONFIRMADO, Chrome, diagnóstico
 * real sobre 0.1.2-beta.9): en `msg-container` › `[data-testid="quoted-message"]`,
 * la miniatura de 58 × 58 px es un `div` con un fondo en línea
 * `data:image/jpeg`, junto a un encabezado `span[dir="auto"]`, un texto con
 * forma de duración y el texto citado (`selectable-text`, ya difuminado).
 * Por las longitudes del texto anonimizado y la captura del propietario, es
 * muy probablemente una respuesta a un estado de vídeo («Tú · Estados»,
 * «0:18»), pero el diagnóstico no lo confirma.
 *
 * Se difumina la capa más externa con ese fondo, nunca la cita entera. No se
 * elige un fondo que contenga el texto citado, el encabezado, botones o
 * `[role="button"]`: eso no sería la miniatura sino un contenedor mayor.
 * SIN CONFIRMAR: si la duración o el indicador de vídeo están dentro de la
 * miniatura (entonces se difuminan con ella) o fuera (siguen visibles).
 */
const CAPA_MINIATURA_CITA = '[data-testid="quoted-message"] [style*="data:image/jpeg"]';
export const MINIATURA_CITA = [
  `[data-testid="msg-container"] ${CAPA_MINIATURA_CITA}`,
  `:not(${CAPA_MINIATURA_CITA} *)`,
  `:not(:where(${CAPA_MINIATURA_VIDEO}, ${CAPA_MINIATURA_VIDEO} *))`,
  ':not(:has([data-testid="selectable-text"], .selectable-text, span[dir="auto"], button, [role="button"]))',
].join('');

/**
 * Multimedia de un mensaje. Excluye lo que esté dentro de una miniatura de
 * vídeo o de una cita, que ya se difuminan enteras (`MINIATURA_VIDEO` y
 * `MINIATURA_CITA`), para no superponer dos filtros.
 */
export const MULTIMEDIA_MENSAJE =
  `:is(img[src^="blob:"], img[src^="data:image/jpeg"], video, canvas, [style*="blob:"]):not([data-icon] *):not(:where(${CAPA_MINIATURA_VIDEO}, ${CAPA_MINIATURA_CITA}) *)`;

/**
 * Datos de un documento adjunto (CONFIRMADO, Chrome, diagnóstico real sobre
 * 0.1.2-beta.7, con imágenes enviadas como documento PNG y JPG): la tarjeta es
 * `[data-testid="document-thumb"][role="button"]` dentro de `msg-container`, y
 * dentro de ella el nombre está en un `span[dir="auto"]`, el formato en
 * `[data-testid="type"]` y el tamaño en un `span[title]`. La descripción del
 * adjunto ya la cubre `TEXTO_MENSAJE`.
 *
 * La tarjeta no se difumina entera, porque es el control que abre o descarga
 * el archivo. Solo se difuminan esos datos, con estas salvaguardas:
 * - el más externo de cada grupo anidado, para no superponer filtros;
 * - nunca lo que ya cubre `TEXTO_MENSAJE`;
 * - nunca un elemento con iconos o imágenes, ni los controles (`button`,
 *   `[role="button"]`) que haya dentro de la tarjeta.
 *
 * SIN CONFIRMAR: si otros formatos (PDF, DOCX…) usan la misma tarjeta.
 */
export const DOCUMENTO = '[data-testid="document-thumb"]';
const CAMPO_DOCUMENTO = `${DOCUMENTO} :is(span[dir="auto"], [data-testid="type"], span[title])`;
export const DATOS_DOCUMENTO = [
  `[data-testid="msg-container"] ${CAMPO_DOCUMENTO}`,
  `:not(${CAMPO_DOCUMENTO} *)`,
  `:not(:where(${TEXTO_MENSAJE}, ${TEXTO_MENSAJE} *))`,
  ':not(:has(svg, img, canvas, video, [data-icon]))',
  `:not(:where(${DOCUMENTO} :is(button, [role="button"]), ${DOCUMENTO} :is(button, [role="button"]) *))`,
].join('');

/**
 * Etiqueta de la extensión en el icono de un documento (CONFIRMADO, Chrome,
 * diagnóstico real sobre 0.1.2-beta.7 con PNG y JPG): dentro de la tarjeta, el
 * icono es un elemento con `data-icon="document-PNG-icon"` (o `-JPG-`), con
 * su SVG, y la etiqueta es un `div` hermano suyo, en el mismo contenedor.
 *
 * Se difumina solo ese `div`, en cualquier orden respecto al icono, sin
 * depender de la extensión. El icono y su SVG siguen nítidos. Salvaguardas:
 * nunca un hermano que contenga iconos, imágenes, botones o los datos de
 * `DATOS_DOCUMENTO`, para no difuminar otra parte de la tarjeta ni superponer
 * filtros.
 */
/**
 * Contenedor de la duración de una cita dentro de un mensaje (CONFIRMADO,
 * Chrome, diagnóstico real sobre 0.1.2-beta.10, en una respuesta a un
 * estado): dentro de `quoted-message`, un `div[role="button"]` con, en orden,
 * `[data-testid="chat-msg-symbol"]` (un icono SVG), la duración como nodo de
 * texto directo («0:18») y el texto citado. El encabezado y la miniatura
 * están fuera.
 *
 * CSS no puede seleccionar un nodo de texto suelto, así que este selector
 * solo acota los candidatos: el marcador de mensajes comprueba que su texto
 * directo tenga forma de duración y lo marca, y se difumina el contenedor
 * entero, icono incluido. Salvaguardas: nunca un contenedor con un autor, un
 * encabezado (`span[dir="auto"]` que no sea el texto citado), una miniatura,
 * botones u otra cita.
 */
const TEXTO_CITADO = '[data-testid="selectable-text"], .selectable-text';
export const CANDIDATO_DURACION_CITA = [
  '[data-testid="msg-container"] [data-testid="quoted-message"] :has(> [data-testid="chat-msg-symbol"])',
  `:not(:has([data-testid="author"], span[dir="auto"]:not(${TEXTO_CITADO}), [style*="data:image/jpeg"], button, [role="button"], [data-testid="quoted-message"]))`,
].join('');

/**
 * Encabezado de un estado citado («Tú · Estados»; CONFIRMADO, Chrome,
 * diagnósticos reales sobre 0.1.2-beta.9 y 0.1.2-beta.10): dentro de
 * `quoted-message`, un `div[role=""]` › `span[dir="auto"]`, en una cita sin
 * `[data-testid="author"]`.
 *
 * Este selector solo acota los candidatos por estructura. Una cita
 * convencional podría compartirla (la de un mensaje propio no se ha
 * observado), así que el marcador de mensajes exige además que el texto
 * completo tenga la forma «… · Estados» (o «… · Estado», «… · Status»), y solo
 * entonces lo marca. El texto citado nunca es candidato.
 */
export const CANDIDATO_ENCABEZADO_ESTADO = [
  '[data-testid="msg-container"] [data-testid="quoted-message"]:not(:has([data-testid="author"])) [role=""] > span[dir="auto"]',
  `:not(${TEXTO_CITADO})`,
].join('');

const ICONO_DOCUMENTO = '[data-icon^="document-"][data-icon$="-icon"]';
export const ETIQUETA_ICONO_DOCUMENTO = [
  `[data-testid="msg-container"] ${DOCUMENTO} :has(> ${ICONO_DOCUMENTO}) > div`,
  `:not(${ICONO_DOCUMENTO})`,
  ':not(:has(svg, img, canvas, video, [data-icon], button, [role="button"], span[dir="auto"], [data-testid="type"], span[title]))',
].join('');

/** Contenido visual de un mensaje que se difumina: texto, multimedia, miniaturas de vídeo y de citas, y datos de documentos. */
export const CONTENIDO_MENSAJE = `${TEXTO_MENSAJE}, ${MULTIMEDIA_MENSAJE}, ${MINIATURA_VIDEO}, ${DATOS_DOCUMENTO}, ${ETIQUETA_ICONO_DOCUMENTO}, ${MINIATURA_CITA}`;

/**
 * Pantalla «Info. del mensaje». CONFIRMADO con WhatsApp Web real en Chrome
 * (diagnóstico de «Info. del mensaje» sobre 0.1.2-beta.3): se abre fuera de
 * `#main`, en `[data-testid="drawer-right"]`, con una copia del mensaje en
 * `[data-testid="msg-container"]` (texto en `[data-testid="selectable-text"]`
 * y metadatos en `[data-testid="msg-meta"]`) y los estados de entrega y
 * lectura en `[data-testid="kept-by-info"]`. Ese bloque de estados distingue
 * esta pantalla de otros paneles laterales derechos, que quedan fuera.
 */
export const INFO_MENSAJE = '[data-testid="drawer-right"]:has([data-testid="kept-by-info"])';

/** Copia del mensaje en «Info. del mensaje» (CONFIRMADO). */
export const MENSAJE_INFO = `${INFO_MENSAJE} [data-testid="msg-container"]`;

/**
 * Texto del mensaje en «Info. del mensaje» (CONFIRMADO): el
 * `[data-testid="selectable-text"]` más externo, sin los metadatos (hora e
 * indicadores) ni el autor, que corresponde a RF-01.
 */
export const TEXTO_MENSAJE_INFO =
  '[data-testid="selectable-text"]:not([data-testid="selectable-text"] *, [data-testid="msg-meta"] *, [data-testid="author"], [data-testid="author"] *)';

/**
 * Elementos visuales de un sticker en «Info. del mensaje». CONFIRMADO con
 * WhatsApp Web real en Chrome (diagnóstico de «Info. del mensaje» sobre
 * 0.1.2-beta.4): la copia del mensaje contiene
 * `[data-testid="sticker-container"]`, con un `div[role="button"][tabindex="0"]`,
 * un `canvas` visible (190 × 190 px) y un `img` auxiliar de origen `blob:`
 * (0 × 0 px). En la conversación, el mismo sticker usa una estructura
 * equivalente. Se difuminan solo esos nodos visuales, no el contenedor, que
 * es pulsable. Las fotos y los vídeos de esta pantalla no están observados y
 * no tienen selector.
 */
export const VISUAL_STICKER_INFO = '[data-testid="sticker-container"] :is(img[src^="blob:"], canvas)';

/** Editor de mensajes de la conversación abierta. */
export const CAMPO_ENTRADA =
  '#main footer :is([contenteditable="true"], [contenteditable=""], [role="textbox"])';

/**
 * Recuadro «Responder»: vista previa del mensaje citado encima del editor.
 * CONFIRMADO con WhatsApp Web real en Chrome (diagnóstico anonimizado del
 * propietario sobre 0.1.1, con una respuesta a un mensaje de texto):
 * `#main` › `footer` › `[data-testid="popup_panel"]` ›
 * `[data-testid="quoted-message"]`, que contiene el autor
 * (`[data-testid="author"]`) y el texto citado.
 *
 * Se limita a `#main footer` para no tocar las citas dentro de los mensajes,
 * que ya cubre `TEXTO_MENSAJE` desde su fila. La estructura de las fotos y
 * los vídeos citados no se ha observado, así que no hay selector para ellos.
 */
export const CITA_RESPUESTA = '#main footer [data-testid="quoted-message"]';

/**
 * Texto citado en el recuadro «Responder». CONFIRMADO:
 * `span.quoted-mention.selectable-text.copyable-text[data-testid="selectable-text"]`.
 * Se usa el `data-testid`, no las clases. Excluye el autor, que corresponde a
 * RF-01, para que RF-01 y RF-04 sigan siendo independientes.
 */
export const TEXTO_CITA_RESPUESTA =
  '[data-testid="selectable-text"]:not([data-testid="author"], [data-testid="author"] *)';

/**
 * Iconos funcionales de WhatsApp. Los marcadores los excluyen siempre. Las
 * reglas CSS solo difuminan iconos con selectores específicos, como
 * `ICONO_ESTADO_MENSAJE`.
 */
export const ICONO = '[data-icon]';

/**
 * Nombres de los iconos SVG de estado de mensaje. WhatsApp Web indica el
 * nombre de cada icono en un `<title>` interno del `<svg>` (por ejemplo,
 * `<svg><title>wds-ic-read</title>…</svg>`), no con `data-icon`.
 *
 * CONFIRMADO con WhatsApp Web real en Chrome (diagnósticos del propietario
 * sobre 0.2.0-beta.6):
 * - `wds-ic-read`: indicador de leído, en `#pane-side` y dentro de
 *   `[data-testid="msg-meta"]` en la conversación.
 *
 * SIN EVIDENCIA, y por tanto no incluidos: los nombres de los indicadores de
 * enviado, entregado y pendiente. Se añadirán cuando un diagnóstico los
 * muestre.
 *
 * Otros iconos observados que NO son de estado y nunca se difuminan:
 * `wds-ic-status`, `wds-ic-disappearing-messages`, `wds-ic-whatsapp` y
 * `wds-ic-sticker`.
 */
export const TITULOS_ICONO_ESTADO: readonly string[] = ['wds-ic-read'];

/**
 * Bloque de metadatos de un mensaje (hora e indicador de estado).
 * CONFIRMADO con WhatsApp Web real en Chrome.
 */
export const META_MENSAJE = '[data-testid="msg-meta"]';

/**
 * Indicador «Editado» de un mensaje (CONFIRMADO, Chrome, inspección real con
 * DevTools sobre 0.1.6): dentro de `msg-container` › `msg-meta` › `div`, un
 * `span` con dos hijos `span`. El primero es el indicador, y el segundo
 * contiene la hora (`data-veilix-hora-mensaje`). El indicador no tenía ningún
 * filtro.
 *
 * Solo CSS y sin depender de la marca de la hora, que pone un marcador
 * después de insertar los estilos: así no queda expuesto mientras se marca.
 * Elige, dentro de `msg-meta`, el `span` hijo de un `span` que:
 * - es el primero de sus hermanos;
 * - tiene texto pero ningún elemento dentro (`:not(:empty):not(:has(*))`);
 * - va seguido de otro `span`.
 * No usa el texto «Editado», el idioma, las clases ni los estilos en línea.
 * Excluye iconos (`data-icon`) y controles.
 *
 * Colisiones posibles, sin evidencia: dentro de `msg-meta` solo hay metadatos
 * que RF-04 ya difumina (hora, estado). Si la hora fuera la primera de dos
 * `span`, el selector la elegiría a ella: es el mismo elemento que la marca
 * de la hora, con un único filtro. SIN CONFIRMAR: la estructura en mensajes
 * enviados y en otros tipos de mensaje.
 */
export const EDITADO_MENSAJE = [
  '[data-testid="msg-container"] [data-testid="msg-meta"] span > span',
  ':first-child',
  ':not(:empty)',
  ':not(:has(*))',
  ':not([data-icon], [role="button"])',
  ':has(+ span)',
].join('');

/** Textos con nombre en el encabezado (nombre y subtítulo), excluidos los iconos. */
export const TEXTO_ENCABEZADO = ':is(span[dir="auto"], span[title]):not([data-icon], [data-icon] *)';

/**
 * Imágenes de las filas de la lista y del encabezado que se tratan como
 * fotografía. Se excluyen las imágenes dentro de iconos y las que forman
 * parte de un texto (por ejemplo, emojis en nombres o vistas previas).
 */
export const FOTOGRAFIA = 'img:not([data-icon] img, :is(span[title], span[dir]) img)';

/**
 * Origen de las fotos de perfil de contactos y grupos (HIPÓTESIS).
 * WhatsApp Web las sirve desde `pps.whatsapp.net`, y su ruta suele contener
 * `/t61.24694-24/`. Esto permite reconocer un avatar en cualquier zona de la
 * interfaz sin afectar a las imágenes de los mensajes, que usan otros
 * orígenes (`mmg.whatsapp.net` o `blob:`). Pendiente de validar.
 */
const ORIGENES_FOTO_PERFIL = ['pps.whatsapp.net', '/t61.24694-24/'] as const;

/**
 * Foto de perfil en cualquier parte de la interfaz, tanto como `<img>` como
 * con imagen de fondo en línea (`style="background-image: url(…)"`).
 */
export const FOTO_PERFIL = `:is(${ORIGENES_FOTO_PERFIL.flatMap((origen) => [
  `img[src*="${origen}"]`,
  `[style*="${origen}"]`,
]).join(', ')})`;

/**
 * Foto de perfil dentro de un SVG (`<image href="…">` o `xlink:href`), en
 * cualquier parte de la interfaz, reconocida por su origen (HIPÓTESIS sobre
 * el origen; ver `ORIGENES_FOTO_PERFIL`). Se difumina el `<svg>` completo.
 */
export const FOTO_PERFIL_SVG = `svg:not([data-icon] svg):has(${ORIGENES_FOTO_PERFIL.map(
  (origen) => `image[*|href*="${origen}"]`,
).join(', ')})`;

/**
 * Avatar dibujado como SVG. CONFIRMADO con WhatsApp Web real en Chrome
 * (diagnóstico anonimizado del propietario sobre la versión 0.2.0-beta.2):
 * en `#pane-side` cada avatar es un `<svg>` de unos 48 × 48 px con `<mask>`
 * y `<circle>`, que contiene una `<image>` (foto) o un `<foreignObject>`
 * (presumiblemente, avatar sin foto personalizada).
 *
 * Se exige la máscara y una `<image>` o un `<foreignObject>`, de modo que los
 * iconos SVG (que no tienen esa estructura) no se difuminan. Se excluyen los
 * SVG dentro de `[data-icon]`. Las etiquetas SVG distinguen mayúsculas:
 * `foreignObject` debe escribirse así.
 *
 * Se aplica en cualquier zona (desde 0.1.1-beta.0), no solo en la lista y en
 * el encabezado. En «Nuevo chat», las fotos (reconocidas por su origen) se
 * difuminaban, pero los avatares predeterminados no: ninguna regla global
 * cubría esta estructura. HIPÓTESIS pendiente de validar: que «Nuevo chat» y
 * otros paneles usen el mismo componente de avatar que la lista.
 */
export const AVATAR_SVG = 'svg:not([data-icon] svg):has(mask):has(image, foreignObject)';

/**
 * Bloque de texto de un mensaje con el remitente en `data-pre-plain-text`.
 * El atributo está CONFIRMADO en WhatsApp Web real. Su formato
 * («[hora, fecha] Nombre: ») es una HIPÓTESIS: el diagnóstico de mensajes la
 * comprueba con la marca `COINCIDE-CON-REMITENTE`.
 */
export const BLOQUE_CON_REMITENTE = '[data-pre-plain-text]';

/** Zona de la conversación abierta donde se buscan nombres de remitentes. */
export const PANEL_CONVERSACION = '#main';

/**
 * Nombre del autor de un mensaje. CONFIRMADO con WhatsApp Web real en Chrome
 * (diagnóstico anonimizado de remitentes del propietario sobre 0.1.2-beta.0):
 * dentro de `[data-testid="msg-container"]`, como `span[data-testid="author"]`
 * o `span[role="button"][data-testid="author"]`, a veces anidados. Aparece
 * también cuando el nombre visible no coincide con `data-pre-plain-text`
 * (participantes no guardados, «~ Nombre») y en mensajes sin ese bloque
 * (multimedia sin descripción). El recuadro «Responder» usa el mismo atributo
 * (CONFIRMADO en 0.1.1).
 */
export const AUTOR = '[data-testid="author"]';

/**
 * Lista de mensajes de la conversación abierta. CONFIRMADO con WhatsApp Web
 * real en Chrome (diagnóstico de avatares en grupos sobre 0.1.2-beta.2).
 */
export const PANEL_MENSAJES = '[data-testid="conversation-panel-messages"]';

/**
 * Avatar de un participante junto a los mensajes de un grupo. CONFIRMADO con
 * WhatsApp Web real en Chrome (diagnóstico de avatares en grupos sobre
 * 0.1.2-beta.2): `[data-testid="group-chat-profile-picture"]` dentro de
 * `PANEL_MENSAJES`. Contiene la foto (`img` de `pps.whatsapp.net`, unos
 * 28 × 28 px) o un círculo de color de unos 28 × 28 px con la inicial
 * (`[data-testid="profile-first-initial"]`). HIPÓTESIS sin confirmar: que el
 * avatar con silueta predeterminada use el mismo contenedor.
 *
 * Se difumina el contenedor más externo como una sola unidad (foto, o
 * círculo e inicial), sin depender de colores, letras ni del contenido.
 */
export const AVATAR_PARTICIPANTE = `${PANEL_CONVERSACION} ${PANEL_MENSAJES} [data-testid="group-chat-profile-picture"]:not([data-testid="group-chat-profile-picture"] *)`;

/** Solo el `author` más externo, para no aplicar dos filtros a la misma información. */
export const AUTOR_EXTERNO = `${AUTOR}:not(${AUTOR} *)`;

/**
 * Etiqueta de miembro («Member Tag»: apodo, rol o descripción que el grupo
 * asigna a un participante) junto al autor de un mensaje de grupo.
 *
 * CONFIRMADO, Chrome, sobre 0.1.4-beta.0, con tres ejecuciones reales:
 * - `diagnostico-etiquetas-miembro.js`, también su sección focalizada;
 * - `inspeccion-etiqueta-miembro.js`, con la etiqueta elegida en DevTools.
 *   El propietario comprobó visualmente que el único elemento de la variante V5
 *   era la etiqueta.
 *
 * Estructura confirmada, dentro de `[data-testid="msg-container"]`:
 * - Un `span` con texto, sin hijos, que es el único hijo de un
 *   `div[role="button"][tabindex="0"]`.
 * - Ese control tiene un único texto y no tiene `data-testid`, imágenes ni
 *   iconos.
 * - Está en la rama hermana inmediatamente posterior a una rama que contiene
 *   al autor, fuera del autor, la cita, la hora y el cuerpo.
 *
 * No se usan la longitud, el texto, el idioma, las clases ni el `style` en
 * línea. Restricción añadida a V5, coherente con la evidencia (la etiqueta
 * está separada del autor y del cuerpo): la rama de la etiqueta no puede
 * contener el autor, el cuerpo, una cita ni la hora. Así se excluyen
 * controles de forma parecida, como «Leer más», que estén junto al cuerpo.
 *
 * Se difumina solo el `span`. Nunca el control, la rama ni el autor, que ya
 * tiene su propio filtro.
 */
const ZONAS_DEL_MENSAJE = [
  AUTOR,
  '[data-testid="quoted-message"]',
  '[data-testid="msg-meta"]',
  '[data-pre-plain-text]',
  '.selectable-text',
  '[data-testid="selectable-text"]',
].join(', ');
const CONTROL_ETIQUETA_MIEMBRO = [
  'div[role="button"][tabindex="0"]',
  ':not([data-testid])',
  ':not(:has(svg, img, video, canvas, [data-icon], [data-testid], button, [role="button"]))',
  `:not(:is(${ZONAS_DEL_MENSAJE}) *)`,
].join('');
/** Rama hermana inmediatamente posterior a una rama del mensaje que contiene al autor (no a una cita). */
const RAMA_TRAS_AUTOR = `:has(${AUTOR}):not([data-testid="quoted-message"], [data-testid="quoted-message"] *) + :not(:has(${ZONAS_DEL_MENSAJE}))`;
export const ETIQUETA_MIEMBRO = `[data-testid="msg-container"] ${RAMA_TRAS_AUTOR} ${CONTROL_ETIQUETA_MIEMBRO} > span:only-child:not(:has(*))`;

/** Editor de texto, que nunca se trata como nombre (lo protege RF-05). */
export const EDITABLE = '[contenteditable]:not([contenteditable="false"])';

/**
 * Panel «Nuevo chat». CONFIRMADO con WhatsApp Web real en Chrome
 * (diagnóstico anonimizado del propietario sobre 0.1.1-beta.1):
 * `[data-testid="new-chat-drawer"]` > … `[data-testid="contact-list-key"]` >
 * `[role="listitem"][data-testid^="list-item-"]` > `[role="button"]` >
 * `[data-testid="cell-frame-container"]` > `[role="gridcell"]`. Las 18 filas
 * inspeccionadas contenían `span[dir][title]` y ninguna un avatar con la
 * estructura `AVATAR_SVG`.
 */
export const PANEL_NUEVO_CHAT = '[data-testid="new-chat-drawer"]';

/** Fila de un contacto en «Nuevo chat» (estructura confirmada). */
export const FILA_NUEVO_CHAT = `${PANEL_NUEVO_CHAT} [role="listitem"][data-testid^="list-item-"]`;

/**
 * Acciones de «Nuevo chat» que no son contactos. CONFIRMADO:
 * `new-chat-drawer-new-group-cell`, `new-chat-drawer-new-contact-cell` y
 * `new-chat-drawer-new-community-cell`.
 */
export const ACCION_NUEVO_CHAT = '[data-testid^="new-chat-drawer-new-"]';

/**
 * Celda de contenido de una fila de «Nuevo chat» (CONFIRMADO:
 * `[data-testid="cell-frame-container"]`). Dentro de ella está el texto del
 * contacto: el nombre y la información secundaria (descripción, frase de
 * estado…). La información secundaria se reconoce como cualquier texto
 * visible de la celda distinto del nombre, sin suponer sus atributos.
 */
export const CELDA_NUEVO_CHAT = '[data-testid="cell-frame-container"]';

/**
 * Celda de contenido de la fila «Tú» de «Nuevo chat», en lugar de
 * `cell-frame-container`. CONFIRMADO (diagnóstico de paneles sobre
 * 0.1.2-beta.1): `[role="button"]` › `[data-testid="message-yourself-row"]`,
 * con la misma columna de avatar y de texto que los demás contactos.
 */
export const CELDA_TU_NUEVO_CHAT = '[data-testid="message-yourself-row"]';

/**
 * Fila de una persona en «Nuevo chat» (contacto o «Tú»): cualquier fila
 * `list-item-*` del panel salvo las que contienen una acción. Los
 * encabezados de sección quedan fuera porque no tienen celda de contacto.
 */
export const FILA_PERSONA_NUEVO_CHAT = `${FILA_NUEVO_CHAT}:not(:has(${ACCION_NUEVO_CHAT}))`;

/**
 * Columna del avatar dentro de la celda de una fila de «Nuevo chat».
 * CONFIRMADO con WhatsApp Web real en Chrome (diagnóstico de paneles sobre
 * 0.1.2-beta.1, 17 contactos y la fila «Tú»): la celda tiene como hijos
 * directos una columna de avatar (77 × 72 px) y una de texto. La del avatar
 * contiene el círculo (49 × 49 px) con la foto (`img` de `pps.whatsapp.net`)
 * o, sin foto, un `svg` con `path` sobre un fondo de color. La de texto
 * contiene `[role="gridcell"]`, `cell-frame-title` y `cell-frame-secondary`.
 *
 * Se reconoce como el hijo directo de la celda que contiene una imagen o un
 * SVG y ningún texto de la fila ni control. No depende del `<title>` del SVG
 * (no confirmado), de clases, colores, tamaños ni de la profundidad interna.
 * Se difumina la columna entera: el SVG y su fondo circular, o la foto, como
 * una sola unidad.
 */
export const AVATAR_NUEVO_CHAT = `:is(${CELDA_NUEVO_CHAT}, ${CELDA_TU_NUEVO_CHAT}) > :not(:has([role="gridcell"], [data-testid="cell-frame-title"], [data-testid="cell-frame-secondary"], button, [role="button"], input)):has(img, svg)`;

/** Columna del avatar de las filas de persona de «Nuevo chat», con su ámbito completo. */
export const AVATAR_EN_FILA_NUEVO_CHAT = `${FILA_PERSONA_NUEVO_CHAT} ${AVATAR_NUEVO_CHAT}`;

/** Elementos que nunca se tratan como información secundaria (funcionales). */
export const NO_TEXTO_DE_CONTACTO = 'svg, [data-icon], input, textarea, select, [contenteditable]';

/**
 * Nombre dentro de una fila de «Nuevo chat»: el primer `span[dir][title]` sin
 * iconos, la misma regla validada en la lista de chats (que usa el mismo
 * componente de celda). Que sea el primero es la parte pendiente de
 * confirmar; el diagnóstico de paneles indica cuántos hay en cada fila.
 */
export const NOMBRE_NUEVO_CHAT = 'span[dir][title]';

/**
 * Fila candidata de una lista de contactos fuera de la lista de chats (por
 * ejemplo, «Nuevo chat», participantes de un grupo o reenvío). HIPÓTESIS
 * pendiente de validar: que esas filas usen los mismos roles que la lista de
 * chats. Solo se trata como fila de contacto si contiene exactamente un
 * avatar (`AVATAR_SVG`) y un `span[title]`; así no se alcanzan filas de
 * acciones ni de ajustes, que no tienen avatar.
 */
export const FILA_CONTACTO_CANDIDATA = ':is([role="listitem"], [role="row"], [role="button"])';

/**
 * Avatar predeterminado (contacto o grupo sin foto), dibujado con un icono
 * SVG (HIPÓTESIS: `data-icon` que empieza por `default-user`,
 * `default-group`, `default-contact` o `default-community`). No es un
 * control: se difumina igual que una foto para no revelar que el contacto
 * no tiene foto.
 */
export const AVATAR_PREDETERMINADO = ['default-user', 'default-group', 'default-contact', 'default-community']
  .map((prefijo) => `[data-icon^="${prefijo}"]`)
  .join(', ');

/**
 * Panel «Info. del contacto» (CONFIRMADO, Chrome, diagnóstico real sobre
 * 0.1.2-beta.12, un contacto guardado de una cuenta de empresa):
 * `[data-testid="drawer-right"]` › … › `[data-testid="chat-info-drawer"]`.
 * `contact-info-header` solo contiene el título genérico, no el nombre.
 */
export const INFO_CONTACTO = '[data-testid="drawer-right"] [data-testid="chat-info-drawer"]';

/**
 * Nombre del contacto en el panel: `span[data-testid="contact-info-subtitle
 * selectable-text"]` (CONFIRMADO). El `data-testid` tiene dos palabras, por
 * eso se selecciona por palabra (`~=`).
 */
export const NOMBRE_INFO_CONTACTO = `${INFO_CONTACTO} [data-testid~="contact-info-subtitle"]`;

/**
 * Nombre de usuario (CONFIRMADO): en el bloque de perfil, el `div` hermano del
 * que contiene el nombre tiene como hijo directo un
 * `span[data-testid="selectable-text"][dir="auto"]` con el valor. Se elige por
 * esa relación, no porque el texto empiece por «@».
 */
export const USUARIO_INFO_CONTACTO = [
  `${INFO_CONTACTO} div:has(> div [data-testid~="contact-info-subtitle"])`,
  ' > div:not(:has([data-testid~="contact-info-subtitle"]))',
  ' > span[data-testid="selectable-text"][dir="auto"]',
].join('');

/**
 * Nombre de usuario en el título secundario (CONFIRMADO, Chrome, diagnóstico
 * real sobre 0.1.7, un contacto con usuario «@…»): el nombre está en un
 * `span[style]` › `div` › `div` › `contact-info-subtitle`, y su `div` hermano es
 * `[data-testid="contact-info-secondary-title"]` › `span[data-testid="selectable-text"][dir="auto"]`
 * › `span[style]` con el valor. `USUARIO_INFO_CONTACTO` no lo alcanza porque
 * exige que el nombre esté dentro de un `div` hijo directo. Se difumina el
 * mismo `span[data-testid="selectable-text"]` que elegiría
 * `USUARIO_INFO_CONTACTO` si ambas estructuras coincidieran, para que nunca
 * haya dos filtros. Se elige por el `data-testid`, no porque el texto empiece
 * por «@».
 */
export const USUARIO_SECUNDARIO_INFO_CONTACTO = `${INFO_CONTACTO} [data-testid="contact-info-secondary-title"] > span[data-testid="selectable-text"]`;

/**
 * Galería de miniaturas de «Archivos, enlaces y documentos» (fotos, vídeos y
 * vistas previas de enlaces del chat). CONFIRMADO en el mismo diagnóstico: un
 * único `[data-testid="media-gallery"]` en el panel; en el mismo panel hay
 * cuatro `media-canvas`, tres `media-url-provider` y siete `media-canvas-img`
 * (la primera miniatura es un `div[data-testid="media-canvas-img"]` con
 * `style`). HIPÓTESIS: que la galería contenga exactamente las miniaturas,
 * sus duraciones y sus iconos, y no el encabezado ni su contador (la parte
 * del diagnóstico con el detalle de cada miniatura llegó incompleta). Se difumina entera con un solo filtro, sin
 * depender de cómo se anidan las miniaturas.
 */
export const GALERIA_INFO_CONTACTO = `${INFO_CONTACTO} [data-testid="media-gallery"]`;

/**
 * Valores del teléfono y de la descripción (CONFIRMADO): `section-phone-number`
 * y `section-about` contienen solo la etiqueta («Número de teléfono»,
 * «Info.»); el valor está en el `div` hermano siguiente. La descripción
 * incluye sus emojis como `img` dentro del mismo texto.
 */
export const VALOR_INFO_CONTACTO = ['section-phone-number', 'section-about']
  .map((seccion) => `${INFO_CONTACTO} [data-testid="${seccion}"] + div`)
  .join(', ');

/**
 * Descripción («Info.») con la etiqueta en un encabezado (CONFIRMADO, Chrome,
 * diagnóstico real sobre 0.1.8-beta.0, el contacto en el que no hay ningún
 * `section-about`): dentro de la `section` del panel, un `div` con dos hijos:
 * `div` › `div` › `div` › `h2` › `span[style]` («Info.») y el `div` del valor ›
 * `span[style]` › `div` › `span[data-testid="selectable-text"][dir="auto"][title]`
 * con el texto y sus emojis (`img` dentro del mismo `span`). Se elige por esa
 * estructura (el `div` hermano del que tiene el `h2` a tres niveles), no por
 * el texto de la etiqueta. Solo el `selectable-text` más externo con
 * `dir="auto"`: otro `selectable-text` del panel con `title` y sin `dir`
 * (867 caracteres, sin atribuir) queda fuera. Si el valor está en la
 * estructura de `section-about`, lo cubre `VALOR_INFO_CONTACTO` y este selector
 * lo excluye, para que nunca haya dos filtros. HIPÓTESIS: que otras secciones
 * con la misma forma (por ejemplo, de cuentas de empresa) también sean datos
 * del contacto, que se difuminarían igual.
 */
export const DESCRIPCION_INFO_CONTACTO = [
  `${INFO_CONTACTO} section div:has(> div > div > h2) + div span[data-testid="selectable-text"][dir="auto"]`,
  ':not(span[data-testid="selectable-text"] *)',
  ':not([data-testid="contact-info-secondary-title"] *)',
  `:not(:is(${VALOR_INFO_CONTACTO}) *)`,
].join('');

/**
 * Texto de un valor del panel: el `span` más externo del valor (un solo
 * filtro, que cubre también los emojis), nunca dentro de un botón.
 */
export const TEXTO_VALOR_INFO_CONTACTO = [
  'span',
  `:not(:is(${VALOR_INFO_CONTACTO}) span span)`,
  `:not(:is(${VALOR_INFO_CONTACTO}) :is(button, [role="button"]), :is(${VALOR_INFO_CONTACTO}) :is(button, [role="button"]) *)`,
].join('');

/**
 * «Info. del contacto» de una cuenta de empresa (CONFIRMADO, Chrome,
 * diagnóstico real sobre 0.1.10 con `scripts/diagnostico-info-empresa.js`, una
 * empresa verificada y no guardada): el mismo panel que `INFO_CONTACTO`, sin
 * `contact-info-subtitle` ni `section-phone-number`. Cada selector eligió
 * exactamente su dato, sin controles dentro.
 *
 * Nombre: `[data-testid="business-top-card-name-title"]` › `div` › `div` ›
 * `span[role="link"][data-testid="selectable-text"][dir="auto"]`. La insignia
 * de verificación está en el mismo bloque, fuera del `span`.
 */
export const NOMBRE_INFO_EMPRESA = `${INFO_CONTACTO} [data-testid="business-top-card-name-title"] span[data-testid="selectable-text"][dir="auto"]`;

/** Teléfono bajo el nombre de la empresa (CONFIRMADO): el `span[style]` hermano siguiente de `business-top-card-name-title`. */
export const TELEFONO_INFO_EMPRESA = `${INFO_CONTACTO} [data-testid="business-top-card-name-title"] + span`;

/**
 * Descripción de la empresa (CONFIRMADO, mismo diagnóstico): no tiene un
 * `data-testid` propio, así que se elige por su posición, `section` › `div` ›
 * `div` › `div` › `span[data-testid="selectable-text"][dir="auto"]`, y solo en
 * los paneles con `business-title` («Esta es una cuenta de empresa»). El nombre
 * y el teléfono inferior están a más profundidad, y las notas tienen otro
 * `data-testid`. HIPÓTESIS: que otros datos de empresa con la misma forma (por
 * ejemplo, la dirección) también lo cumplan; se difuminarían igual.
 */
export const DESCRIPCION_INFO_EMPRESA = `${INFO_CONTACTO}:has([data-testid="business-title"]) section > div > div > div > span[data-testid="selectable-text"][dir="auto"]`;

/** Correo de la empresa (CONFIRMADO): el enlace `a[data-testid="business-info-email"]`, que sigue funcionando. */
export const CORREO_INFO_EMPRESA = `${INFO_CONTACTO} [data-testid="business-info-email"]`;

/**
 * Sección inferior «Info. y número de teléfono» (CONFIRMADO, mismo
 * diagnóstico): `section-about-and-phone-number` contiene solo la etiqueta, y
 * el teléfono está en el `div[data-testid="container"]` hermano ›
 * `span[data-testid="selectable-text"][dir="auto"]`. HIPÓTESIS: que la frase de
 * la cuenta, si la hay, esté en ese hermano o en otro posterior.
 */
export const VALOR_INFO_Y_TELEFONO = `${INFO_CONTACTO} [data-testid="section-about-and-phone-number"] ~ div span[data-testid="selectable-text"][dir="auto"]`;

/**
 * Nombre dentro de la acción «Bloquear a …» (CONFIRMADO, mismo diagnóstico):
 * `[role="button"][data-testid="li-block"]` › … › `span[dir="auto"]`, que
 * contiene solo el nombre. El botón, su icono y «Bloquear a» quedan nítidos.
 * HIPÓTESIS: que sea igual en un contacto que no es una empresa.
 */
export const NOMBRE_BLOQUEAR_CONTACTO = `${INFO_CONTACTO} [data-testid="li-block"] span[dir="auto"]`;

/**
 * «Info. del grupo» (CONFIRMADO, Chrome, diagnóstico real sobre 0.1.9 con
 * `scripts/diagnostico-info-grupo.js`, un grupo): el mismo panel que
 * `INFO_CONTACTO`, con el contenido en `section[data-testid="group-info-drawer-body"]`
 * y `data-testid` propios, que ninguna regla de contacto alcanzaba.
 *
 * Nombre: `span[data-testid="group-info-drawer-subject-input-read-only selectable-text"][dir="auto"]`,
 * con sus emojis (`img`) dentro. El `data-testid` tiene dos palabras, por eso
 * se selecciona por palabra (`~=`). HIPÓTESIS: que sea igual cuando se puede
 * editar el nombre. Mientras se edita, el campo no se difumina.
 */
export const NOMBRE_INFO_GRUPO = `${INFO_CONTACTO} [data-testid~="group-info-drawer-subject-input-read-only"]`;

/**
 * Línea «Grupo · N miembros» (CONFIRMADO, mismo diagnóstico):
 * `div[data-testid="group-info-top-card-subtitle"]` › `span[dir="auto"]` con
 * «Grupo», el separador y un `button` con el número de miembros. Se difumina
 * la línea entera con un solo filtro; el botón sigue funcionando.
 */
export const MIEMBROS_INFO_GRUPO = `${INFO_CONTACTO} [data-testid="group-info-top-card-subtitle"]`;

/**
 * Descripción del grupo (CONFIRMADO, mismo diagnóstico): el elemento
 * `[data-testid="group-info-drawer-description-title-input-read-only selectable-text"]`
 * dentro de `group-info-drawer-description-container`. El botón «Leer más» y
 * el de información están fuera y no se difuminan. HIPÓTESIS: que la
 * descripción desplegada siga en el mismo elemento.
 */
export const DESCRIPCION_INFO_GRUPO = `${INFO_CONTACTO} [data-testid~="group-info-drawer-description-title-input-read-only"]`;

/**
 * Panel flotante de una llamada en curso (CONFIRMADO, Chrome, diagnóstico real
 * sobre 0.1.2, llamada de voz): en la ventana principal, fuera de `#main`, en
 * `[data-testid="move_resize_component"]` › `[data-testid="voip-container-audio-call"]`.
 * Contiene el nombre (`voip-call-participant-info-name`, con un `span[dir="auto"]`),
 * el estado (`voip-call-participant-info-call-state-text`) y la duración
 * (`[data-testid="voip-call-timer"][role="timer"]`). Los controles están en una
 * barra aparte, y el avatar ya lo difumina RF-02. Los `data-testid` son propios
 * de las llamadas; no se acotan a `voip-container-audio-call` para no excluir
 * variantes no observadas (vídeo, entrante). Nunca se difumina el panel entero.
 *
 * Videollamada (CONFIRMADO, Chrome, diagnóstico real sobre 0.1.8, videollamada
 * individual): el mismo `move_resize_component` contiene
 * `[data-testid="voip-container-video-call"]`, y el nombre está en la cabecera
 * (`[data-testid="voip-call-header"]` › `[data-testid="voip-call-header-name"]`
 * › … › `span[dir="auto"]`), junto a `voip-call-timer`. Desde 0.1.9-beta.0,
 * `NOMBRE_LLAMADA` incluye ese contenedor.
 */
export const NOMBRE_LLAMADA = ':is([data-testid="voip-call-participant-info-name"], [data-testid="voip-call-header-name"])';
/** Texto del nombre: el `span[dir="auto"]` más externo o, si no lo hay, el propio contenedor. */
export const TEXTO_NOMBRE_LLAMADA = 'span[dir="auto"]:not(span[dir="auto"] span[dir="auto"])';
const SIN_CONTROLES = ':not(:has(button, [role="button"]))';
/** Estado y duración de la llamada (RF-04), salvo que contengan algún control. */
export const DATOS_PANEL_LLAMADA = `:is([data-testid="voip-call-participant-info-call-state-text"], [data-testid="voip-call-timer"])${SIN_CONTROLES}`;

/**
 * Imagen de una videollamada en curso (CONFIRMADO, Chrome, diagnóstico real
 * sobre 0.1.8, videollamada individual): no hay ningún `video`. WhatsApp Web
 * pinta la imagen en dos `canvas` dentro de
 * `[data-testid="voip-container-video-call"]`: el principal
 * (`canvas.waweb-canvas-voipui`, 542 × 420) y el del recuadro pequeño (90 × 90).
 * Encima hay capas en posición absoluta (cabecera con el nombre y la duración,
 * indicador de micrófono, candado), así que el revelado se delimita con el
 * contenedor, no con el `canvas`. La barra de controles (cámara, micrófono,
 * colgar) está fuera del contenedor y no se difumina. Desde 0.1.9-beta.1, la
 * imagen, el nombre, el avatar del recuadro pequeño y la duración son de
 * «Difuminar llamadas» (`difuminar-llamadas.ts`).
 *
 * HIPÓTESIS: qué `canvas` muestra la cámara propia y cuál la de la otra
 * persona; que las videollamadas de grupo usen el mismo contenedor, y que el
 * contenedor no tenga otros `canvas` sin imagen de la llamada.
 */
export const CONTENEDOR_VIDEOLLAMADA = '[data-testid="voip-container-video-call"]';
/** Lienzos de la imagen dentro del contenedor de la videollamada (no se anidan, así que cada uno lleva un solo filtro). */
export const LIENZO_VIDEOLLAMADA = 'canvas';

/**
 * Contenedor de una llamada en curso, de voz (`voip-container-audio-call`) o de
 * vídeo (`voip-container-video-call`), los dos CONFIRMADOS. El prefijo incluye
 * variantes no observadas (por ejemplo, de grupo), que se suponen propias de
 * las llamadas. Desde 0.1.9-beta.1, las fotos de dentro son de «Difuminar
 * llamadas», y RF-02 no las difumina.
 */
export const PANEL_LLAMADA = '[data-testid^="voip-container-"]';
/** Foto o avatar dentro del panel de una llamada (las mismas formas que reconoce RF-02 fuera de la lista). */
export const FOTO_PANEL_LLAMADA = `:is(${FOTO_PERFIL}, ${FOTO_PERFIL_SVG}, ${AVATAR_SVG}, ${AVATAR_PREDETERMINADO}):where(${PANEL_LLAMADA} *)`;

/**
 * Sugerencias de menciones (`@`) de un grupo (CONFIRMADO, Chrome, diagnóstico
 * real sobre 0.1.3, con cuatro filas: «todos» y tres participantes): la lista
 * está fuera de `#main`. Cada participante es un `button` cuyo hijo directo es
 * `[data-testid="contact-mention-list-item"]`, con el avatar (`img`, ya
 * difuminado por RF-02), el nombre en `[data-testid="mention-primary"]` (que
 * contiene un `span[dir="auto"]`) y `[data-testid="mention-secondary"]`, sin
 * texto en el diagnóstico. La opción «todos» es
 * `[data-testid="mention-all-list-item"]` y no se difumina: el nombre se acota
 * a `contact-mention-list-item`. Se difuminan el contenedor del nombre y, desde
 * 0.1.6-beta.0, el de la información secundaria, cada uno con un único filtro;
 * nunca el botón ni el avatar.
 *
 * Información secundaria (`mention-secondary`, desde 0.1.6-beta.0): vacía en
 * el diagnóstico, pero el propietario mostró en Chrome, con 0.1.5, una segunda
 * línea visible bajo el nombre difuminado de varias sugerencias, con nombres
 * personales y emojis (probablemente el nombre de perfil de WhatsApp). Que ese
 * texto esté en `mention-secondary` es una DEDUCCIÓN por su posición, sin
 * confirmar en el DOM: el elemento existe en cada fila confirmada y es el
 * único con ese papel. La descripción genérica de «todos» queda fuera, porque
 * el selector se acota a `contact-mention-list-item`.
 */
const ELEMENTO_MENCION_CONTACTO = '[data-testid="contact-mention-list-item"]';
const PRIMARIO_MENCION = '[data-testid="mention-primary"]';
const SECUNDARIO_MENCION = '[data-testid="mention-secondary"]';
/** Botón de la sugerencia de un participante (no la de «todos»). */
export const FILA_MENCION_CONTACTO = `button:has(> ${ELEMENTO_MENCION_CONTACTO})`;
/** Contenedor del nombre del participante en su sugerencia (nunca dentro de la información secundaria). */
export const NOMBRE_MENCION_CONTACTO = `${ELEMENTO_MENCION_CONTACTO} ${PRIMARIO_MENCION}:not(${SECUNDARIO_MENCION} *)`;
/** Contenedor de la información secundaria de la sugerencia (nunca dentro del nombre, para no aplicar dos filtros). */
export const SECUNDARIO_MENCION_CONTACTO = `${ELEMENTO_MENCION_CONTACTO} ${SECUNDARIO_MENCION}:not(${PRIMARIO_MENCION} *)`;

/**
 * Tarjeta de una llamada en la conversación (CONFIRMADO, Chrome, diagnóstico
 * real sobre 0.1.2): dentro de `msg-container`, una tarjeta interactiva con
 * `[data-testid="call-log-system-message"]`, que contiene el icono
 * (`call-log-icon-chip`), un `div` con el título («Llamada»), un `span` con el
 * estado o la duración y `msg-meta`. Se difuminan sus elementos de texto finales
 * (sin hijos), en cualquier idioma, sin el icono, sin `msg-meta` (su hora ya
 * tiene su propio filtro) y sin controles. La tarjeta no se difumina entera.
 */
const REGISTRO_LLAMADA = '[data-testid="call-log-system-message"]';
export const TEXTO_REGISTRO_LLAMADA = [
  `[data-testid="msg-container"] ${REGISTRO_LLAMADA} :is(div, span)`,
  ':not(:has(*))',
  ':not(button, [role="button"])',
  `:not(:where(${REGISTRO_LLAMADA} :is([data-testid="call-log-icon-chip"], [data-testid="msg-meta"])) *)`,
  ':not([data-testid="call-log-icon-chip"], [data-testid="msg-meta"])',
].join('');

