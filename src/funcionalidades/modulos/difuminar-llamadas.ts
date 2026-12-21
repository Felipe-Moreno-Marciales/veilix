/**
 * Módulo: difuminar llamadas (desde 0.1.9-beta.1, aprobado por el propietario
 * como funcionalidad propia el 18 de diciembre de 2026).
 *
 * Difumina con CSS, sin modificar la página, el panel de una llamada en curso
 * (estructuras confirmadas en Chrome: llamada de voz sobre 0.1.2 y
 * videollamada individual sobre 0.1.8):
 * - la imagen de una videollamada, que WhatsApp Web pinta en `canvas` dentro
 *   de `voip-container-video-call` (`LIENZO_VIDEOLLAMADA`). En 0.1.9-beta.1 iba
 *   fija a 20 px; desde 0.1.9-beta.2 usa la intensidad general elegida en el
 *   panel, como todo lo demás (decisión del propietario). Se revela con el
 *   cursor o el foco sobre todo el contenedor, porque la cabecera y otros
 *   indicadores están encima del `canvas`;
 * - el nombre del participante (`NOMBRE_LLAMADA`): el de las llamadas de voz y
 *   el de la cabecera de las videollamadas. Antes era de RF-01;
 * - la foto o el avatar del panel (`FOTO_PANEL_LLAMADA`). Antes era de RF-02,
 *   que ahora lo excluye para no aplicar dos filtros;
 * - el estado y la duración (`DATOS_PANEL_LLAMADA`). Antes eran de RF-04.
 *
 * Nunca difumina el panel entero, la cabecera, el candado, el indicador de
 * micrófono ni la barra de controles. Las tarjetas de llamada de la
 * conversación siguen siendo de RF-04, como los demás mensajes.
 */
import { crearModuloDifuminado } from '@/nucleo/difuminado/modulo-difuminado';
import {
  CONTENEDOR_VIDEOLLAMADA,
  DATOS_PANEL_LLAMADA,
  FOTO_PANEL_LLAMADA,
  LIENZO_VIDEOLLAMADA,
  NOMBRE_LLAMADA,
  TEXTO_NOMBRE_LLAMADA,
} from '@/nucleo/difuminado/selectores';

export const moduloDifuminarLlamadas = crearModuloDifuminado({
  id: 'difuminarLlamadas',
  sufijo: 'llamadas',
  reglas: [
    // Imagen de la videollamada: cada canvas, revelado con todo el contenedor (tiene capas encima).
    { contenedor: CONTENEDOR_VIDEOLLAMADA, objetivo: LIENZO_VIDEOLLAMADA, revelarConFoco: true },
    // Nombre: el span[dir="auto"] más externo o, si no lo hay, el propio contenedor.
    { contenedor: NOMBRE_LLAMADA, objetivo: TEXTO_NOMBRE_LLAMADA, revelarConFoco: true },
    { contenedor: `${NOMBRE_LLAMADA}:not(:has(span[dir="auto"]))`, objetivo: null, revelarConFoco: true },
    // Foto o avatar: el propio avatar delimita el revelado, como en RF-02.
    { contenedor: FOTO_PANEL_LLAMADA, objetivo: null, revelarConFoco: true },
    // Estado y duración, cada uno con su revelado; nunca los controles.
    { contenedor: DATOS_PANEL_LLAMADA, objetivo: null, revelarConFoco: true },
  ],
});
