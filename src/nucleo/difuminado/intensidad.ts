/**
 * Intensidad común del difuminado (desde 0.1.9-beta.2).
 *
 * Mantiene una sola hoja de estilos propia (`<style data-veilix-intensidad>`)
 * que define en `:root` la variable que leen todos los módulos de difuminado.
 * Solo existe mientras hay alguna protección activa: al desactivarlas todas se
 * retira, y la página queda como estaba. Cambiar la intensidad solo cambia el
 * texto de esa hoja; no toca el contenido de WhatsApp.
 */
import { VARIABLE_DESENFOQUE } from './hoja-estilos';

export const ATRIBUTO_INTENSIDAD = 'data-veilix-intensidad';

function hojaExistente(documento: Document): HTMLStyleElement | null {
  return documento.querySelector<HTMLStyleElement>(`style[${ATRIBUTO_INTENSIDAD}]`);
}

/** Crea o actualiza la hoja con la intensidad indicada, en píxeles (ya normalizada). */
export function establecerIntensidad(documento: Document, pixeles: number): void {
  let hoja = hojaExistente(documento);
  if (!hoja) {
    hoja = documento.createElement('style');
    hoja.setAttribute(ATRIBUTO_INTENSIDAD, '');
    // En `document_start` puede no existir todavía <head>.
    (documento.querySelector('head') ?? documento.documentElement).append(hoja);
  }
  const texto = `:root {\n  ${VARIABLE_DESENFOQUE}: ${String(pixeles)}px;\n}`;
  if (hoja.textContent !== texto) hoja.textContent = texto;
}

/** Retira la hoja de intensidad, si existe. */
export function retirarIntensidad(documento: Document): void {
  hojaExistente(documento)?.remove();
}
