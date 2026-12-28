/**
 * Módulo: difuminar nombres de contactos (RF-01).
 *
 * - Lista de chats: el nombre de cada fila se marca con
 *   `data-veilix-nombre` (ver `marcador-lista-chats.ts`) y se difumina.
 * - Encabezado de la conversación: se difuminan el nombre y el subtítulo.
 * - Conversación abierta: desde 0.1.2-beta.1, el autor de cada mensaje y de
 *   las citas se difumina por su estructura confirmada (`AUTOR`, el
 *   `[data-testid="author"]` más externo), aunque su nombre visible no
 *   coincida con `data-pre-plain-text` (participantes no guardados) o el
 *   mensaje no tenga ese bloque (multimedia sin descripción). Los demás
 *   nombres de remitentes (aviso fijado…) se siguen marcando con
 *   `data-veilix-remitente` (ver `marcador-nombres.ts`); los que ya cubre
 *   `AUTOR` se excluyen para no aplicar dos filtros. Es independiente de RF-04.
 * - «Nuevo chat» (estructura confirmada, desde 0.1.1-beta.2): cada fila
 *   `[role="listitem"][data-testid^="list-item-"]` del panel se marca con
 *   `data-veilix-fila-nuevo-chat` y su nombre con
 *   `data-veilix-nombre-nuevo-chat`. Desde 0.1.1-beta.3, la información
 *   secundaria (descripción, frase de estado…) se marca con
 *   `data-veilix-info-nuevo-chat`. Ambos se revelan con la fila. Las acciones
 *   (nuevo grupo, contacto o comunidad) quedan excluidas. No depende de los
 *   avatares.
 * - Otras filas de contacto fuera de la lista de chats (hipótesis): fila con
 *   un avatar SVG y un `span[title]`, marcada con `data-veilix-fila-contacto` y
 *   su nombre con `data-veilix-nombre-contacto`.
 *
 * - «Info. del contacto» (estructura confirmada, desde 0.1.2-beta.13): el
 *   nombre, el nombre de usuario, el teléfono y la descripción (con sus
 *   emojis), cada uno con un solo filtro y revelado por separado. Las
 *   etiquetas, los botones, el marcador de las notas y la foto (RF-02) quedan
 *   fuera. Solo CSS. Desde 0.1.8-beta.0, también el nombre de usuario dentro
 *   de `contact-info-secondary-title` (`USUARIO_SECUNDARIO_INFO_CONTACTO`,
 *   estructura confirmada), que la regla anterior no alcanzaba en otros
 *   contactos; si ambas coinciden, eligen el mismo elemento (un solo filtro).
 *   Desde 0.1.8-beta.1, la descripción cuya etiqueta «Info.» es un `h2`, sin
 *   `section-about` (`DESCRIPCION_INFO_CONTACTO`, estructura confirmada), con
 *   sus emojis bajo el mismo filtro.
 * - «Info. del contacto» de una empresa (estructura confirmada, desde
 *   0.1.10): el nombre, el teléfono (también el de la sección inferior), la
 *   descripción, el correo y el nombre de «Bloquear a …», cada uno con un solo
 *   filtro y revelado por separado. Los botones y los títulos quedan fuera.
 *   Solo CSS.
 * - «Info. del grupo» (estructura confirmada, desde 0.1.10): el nombre
 *   (`NOMBRE_INFO_GRUPO`), la línea «Grupo · N miembros»
 *   (`MIEMBROS_INFO_GRUPO`) y la descripción (`DESCRIPCION_INFO_GRUPO`), cada
 *   uno con un solo filtro y revelado por separado. «Leer más», los títulos y
 *   los demás botones quedan fuera. Solo CSS.
 * - El nombre del panel de una llamada fue de RF-01 desde 0.1.3-beta.0 hasta
 *   0.1.9-beta.0. Desde 0.1.9-beta.1 es de «Difuminar llamadas»
 *   (`difuminar-llamadas.ts`).
 * - Etiquetas de miembro de un grupo (estructura confirmada, desde
 *   0.1.4-beta.1): el `span` del apodo o rol junto al autor
 *   (`ETIQUETA_MIEMBRO`), con un único filtro, revelado con el mensaje como el
 *   autor. Nunca su control ni otros controles de forma parecida. Solo CSS.
 * - Sugerencias de menciones (`@`) de un grupo (estructura confirmada, desde
 *   0.1.4-beta.0): el contenedor del nombre (`mention-primary`) de cada
 *   participante y, desde 0.1.6-beta.0, el de su información secundaria
 *   (`mention-secondary`), cada uno con un único filtro, revelados con su
 *   fila. Nunca el botón, el avatar (RF-02) ni la opción «todos». Solo CSS.
 *
 * Revelado temporal: cursor sobre la fila, el mensaje, el encabezado o el dato
 * del panel, foco de teclado en ellos, o Ctrl + Mayús + Espacio.
 */
import { crearMarcadorListaChats } from '@/nucleo/difuminado/marcador-lista-chats';
import {
  crearMarcadorFilasContacto,
  crearMarcadorNuevoChat,
  crearMarcadorRemitentes,
} from '@/nucleo/difuminado/marcador-nombres';
import { combinarMarcadores, crearModuloDifuminado } from '@/nucleo/difuminado/modulo-difuminado';
import {
  AUTOR,
  CORREO_INFO_EMPRESA,
  DESCRIPCION_INFO_CONTACTO,
  DESCRIPCION_INFO_EMPRESA,
  DESCRIPCION_INFO_GRUPO,
  AUTOR_EXTERNO,
  ENCABEZADO_CONVERSACION,
  ETIQUETA_MIEMBRO,
  FILA_CHAT,
  FILA_MENSAJE,
  MENSAJE,
  MIEMBROS_INFO_GRUPO,
  NOMBRE_BLOQUEAR_CONTACTO,
  NOMBRE_INFO_CONTACTO,
  NOMBRE_INFO_EMPRESA,
  NOMBRE_INFO_GRUPO,
  FILA_MENCION_CONTACTO,
  NOMBRE_MENCION_CONTACTO,
  SECUNDARIO_MENCION_CONTACTO,
  PANEL_CONVERSACION,
  TEXTO_ENCABEZADO,
  TEXTO_VALOR_INFO_CONTACTO,
  USUARIO_INFO_CONTACTO,
  USUARIO_SECUNDARIO_INFO_CONTACTO,
  TELEFONO_INFO_EMPRESA,
  VALOR_INFO_CONTACTO,
  VALOR_INFO_Y_TELEFONO,
} from '@/nucleo/difuminado/selectores';

export const ATRIBUTO_NOMBRE = 'data-veilix-nombre';
export const ATRIBUTO_REMITENTE = 'data-veilix-remitente';
export const ATRIBUTO_FILA_CONTACTO = 'data-veilix-fila-contacto';
export const ATRIBUTO_NOMBRE_CONTACTO = 'data-veilix-nombre-contacto';
export const ATRIBUTO_FILA_NUEVO_CHAT = 'data-veilix-fila-nuevo-chat';
export const ATRIBUTO_NOMBRE_NUEVO_CHAT = 'data-veilix-nombre-nuevo-chat';
export const ATRIBUTO_INFO_NUEVO_CHAT = 'data-veilix-info-nuevo-chat';

/** Remitentes marcados por texto que no están ya cubiertos por la estructura `author`. */
const REMITENTE_SIN_AUTOR = `[${ATRIBUTO_REMITENTE}]:not(${AUTOR}, ${AUTOR} *)`;

export const moduloDifuminarNombres = crearModuloDifuminado({
  id: 'difuminarNombres',
  sufijo: 'nombres',
  reglas: [
    { contenedor: FILA_CHAT, objetivo: `[${ATRIBUTO_NOMBRE}]`, revelarConFoco: true },
    { contenedor: ENCABEZADO_CONVERSACION, objetivo: TEXTO_ENCABEZADO, revelarConFoco: true },
    // Autores, remitentes y etiquetas de miembro (desde 0.1.4-beta.1) dentro de un mensaje: se revelan con el mensaje completo.
    { contenedor: `${FILA_MENSAJE}, ${MENSAJE}`, objetivo: `${AUTOR_EXTERNO}, ${REMITENTE_SIN_AUTOR}, ${ETIQUETA_MIEMBRO}`, revelarConFoco: true },
    // Fuera de los mensajes (recuadro «Responder», aviso fijado…): el propio nombre delimita el revelado.
    {
      contenedor: `${PANEL_CONVERSACION} :is(${AUTOR_EXTERNO}, ${REMITENTE_SIN_AUTOR})`,
      objetivo: null,
      revelarConFoco: true,
    },
    { contenedor: `[${ATRIBUTO_FILA_CONTACTO}]`, objetivo: `[${ATRIBUTO_NOMBRE_CONTACTO}]`, revelarConFoco: true },
    {
      contenedor: `[${ATRIBUTO_FILA_NUEVO_CHAT}]`,
      objetivo: `[${ATRIBUTO_NOMBRE_NUEVO_CHAT}], [${ATRIBUTO_INFO_NUEVO_CHAT}]`,
      revelarConFoco: true,
    },
    // «Info. del contacto»: el nombre y el usuario se revelan con el cursor sobre sí mismos.
    // Desde 0.1.8-beta.0, también el usuario del título secundario (contact-info-secondary-title).
    {
      contenedor: `${NOMBRE_INFO_CONTACTO}, ${USUARIO_INFO_CONTACTO}, ${USUARIO_SECUNDARIO_INFO_CONTACTO}`,
      objetivo: null,
      revelarConFoco: true,
    },
    // Descripción con la etiqueta en un h2 (desde 0.1.8-beta.1): el span del texto, revelado con el cursor sobre sí mismo.
    { contenedor: DESCRIPCION_INFO_CONTACTO, objetivo: null, revelarConFoco: true },
    // Teléfono y descripción: se difumina el texto del valor (con sus emojis) y se revela con el cursor sobre el valor.
    { contenedor: VALOR_INFO_CONTACTO, objetivo: TEXTO_VALOR_INFO_CONTACTO, revelarConFoco: true },
    // «Info. del contacto» de una empresa (desde 0.1.10): cada dato se revela con el cursor sobre sí mismo.
    {
      contenedor: [NOMBRE_INFO_EMPRESA, TELEFONO_INFO_EMPRESA, DESCRIPCION_INFO_EMPRESA, CORREO_INFO_EMPRESA, VALOR_INFO_Y_TELEFONO, NOMBRE_BLOQUEAR_CONTACTO].join(', '),
      objetivo: null,
      revelarConFoco: true,
    },
    // «Info. del grupo» (desde 0.1.10): nombre, línea de miembros y descripción, cada uno revelado con el cursor sobre sí mismo.
    { contenedor: `${NOMBRE_INFO_GRUPO}, ${MIEMBROS_INFO_GRUPO}, ${DESCRIPCION_INFO_GRUPO}`, objetivo: null, revelarConFoco: true },
    // Panel flotante de una llamada (desde 0.1.3-beta.0): el nombre (su span[dir="auto"] o, si no lo tiene, el propio contenedor).
    // Sugerencias de menciones (desde 0.1.4-beta.0): el contenedor del nombre de cada participante, revelado con su fila.
    // Y, desde 0.1.6-beta.0, su información secundaria (por ejemplo, el nombre de perfil), con su propio filtro.
    { contenedor: FILA_MENCION_CONTACTO, objetivo: `${NOMBRE_MENCION_CONTACTO}, ${SECUNDARIO_MENCION_CONTACTO}`, revelarConFoco: true },
  ],
  marcador: combinarMarcadores(
    crearMarcadorListaChats('nombre', ATRIBUTO_NOMBRE),
    crearMarcadorRemitentes(ATRIBUTO_REMITENTE),
    crearMarcadorFilasContacto(ATRIBUTO_FILA_CONTACTO, ATRIBUTO_NOMBRE_CONTACTO),
    crearMarcadorNuevoChat(ATRIBUTO_FILA_NUEVO_CHAT, ATRIBUTO_NOMBRE_NUEVO_CHAT, ATRIBUTO_INFO_NUEVO_CHAT),
  ),
});
