/**
 * RF-01 en «Info. del grupo», con la estructura confirmada por el diagnóstico
 * real sobre 0.1.9 (`group-info-drawer-body`): desde 0.1.10 se difuminan el
 * nombre, la línea «Grupo · N miembros» y la descripción, cada uno con un solo
 * filtro. «Leer más», los títulos y los demás botones siguen nítidos. En
 * Chromium, Firefox y WebKit de Playwright; no demuestra compatibilidad con
 * WhatsApp Web real.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { PREFERENCIAS_PREDETERMINADAS, type Preferencias } from '@/almacenamiento/preferencias';
import type { IdFuncionalidad } from '@/funcionalidades/catalogo';
import { MODULOS_FUNCIONALIDADES } from '@/funcionalidades/registro';
import { DESENFOQUE } from '@/nucleo/difuminado/hoja-estilos';
import { GestorModulos } from '@/nucleo/gestor-modulos';
import { montarWhatsAppSimulado, type WhatsAppSimulado } from '../apoyo/whatsapp-simulado';

const FILTRO_VEILIX = `blur(${DESENFOQUE})`;

function preferenciasCon(...ids: IdFuncionalidad[]): Preferencias {
  const funcionalidades = { ...PREFERENCIAS_PREDETERMINADAS.funcionalidades };
  for (const id of ids) funcionalidades[id] = true;
  return { ...PREFERENCIAS_PREDETERMINADAS, funcionalidades };
}

function difuminado(elemento: Element): boolean {
  for (let actual: Element | null = elemento; actual; actual = actual.parentElement) {
    if (getComputedStyle(actual).filter !== 'none') return true;
  }
  return false;
}

/** Filtros en la cadena del elemento: el propio y sus antecesores. */
function filtros(elemento: Element): number {
  let total = 0;
  for (let actual: Element | null = elemento; actual; actual = actual.parentElement) {
    if (getComputedStyle(actual).filter !== 'none') total++;
  }
  return total;
}

function requerir<T>(valor: T | null | undefined): T {
  if (valor === null || valor === undefined) throw new Error('Elemento no encontrado');
  return valor;
}

function zonaNeutra(): HTMLElement {
  let zona = document.getElementById('zona-neutra');
  if (!zona) {
    zona = document.createElement('div');
    zona.id = 'zona-neutra';
    zona.style.cssText = 'position:fixed;right:0;top:0;width:40px;height:40px;z-index:2147483647';
    document.body.append(zona);
  }
  return zona;
}

const siguienteFotograma = () =>
  new Promise<void>((resolver) => {
    requestAnimationFrame(() => {
      resolver();
    });
  });

describe('«Info. del grupo»: nombre, miembros y descripción', () => {
  let wa: WhatsAppSimulado;
  let contexto: AbortController;
  let gestor: GestorModulos;

  beforeEach(async () => {
    window.scrollTo(0, 0);
    wa = montarWhatsAppSimulado();
    wa.abrirInfoGrupo({ nombre: 'Grupo Secreto', miembros: '25 miembros', descripcion: 'Descripción privada' });
    contexto = new AbortController();
    gestor = new GestorModulos({ modulos: MODULOS_FUNCIONALIDADES, documento: document, senal: contexto.signal });
    await userEvent.hover(zonaNeutra());
  });

  afterEach(() => {
    gestor.detenerTodo();
    contexto.abort();
    wa.desmontar();
  });

  const aplicar = async (...ids: IdFuncionalidad[]) => {
    gestor.aplicar(preferenciasCon(...ids));
    await siguienteFotograma();
  };
  const uno = (prueba: string) => requerir(document.querySelector(`[data-prueba="${prueba}"]`));
  const DATOS = ['nombre-grupo', 'miembros-grupo', 'descripcion-grupo'] as const;
  const NITIDOS = ['titulo-grupo', 'info-nombre-grupo', 'buscar-grupo', 'contenedor-descripcion-grupo', 'leer-mas-grupo', 'info-descripcion-grupo', 'multimedia-grupo', 'info-grupo'] as const;

  it('sin RF-01, los tres datos se ven', () => {
    for (const dato of DATOS) expect(difuminado(uno(dato)), dato).toBe(false);
  });

  it('RF-01 difumina los tres datos con un único filtro, también los emojis, los enlaces y el número de miembros', async () => {
    await aplicar('difuminarNombres');
    for (const dato of DATOS) {
      expect(getComputedStyle(uno(dato)).filter, dato).toBe(FILTRO_VEILIX);
      expect(filtros(uno(dato)), dato).toBe(1);
    }
    for (const interior of [...document.querySelectorAll('[data-prueba="emoji-grupo"], [data-prueba="descripcion-grupo"] a'), uno('boton-miembros')]) expect(filtros(interior)).toBe(1);
    for (const nitido of NITIDOS) expect(difuminado(uno(nitido)), nitido).toBe(false);
  });

  it('ningún otro interruptor difumina esos datos', async () => {
    await aplicar('difuminarFotos', 'difuminarMensajesRecientes', 'difuminarMensajesConversacion', 'difuminarCampoEntrada', 'difuminarLlamadas');
    for (const dato of DATOS) expect(difuminado(uno(dato)), dato).toBe(false);
  });

  it('con todos los interruptores, sigue habiendo un único filtro, al nivel elegido', async () => {
    gestor.aplicar({ ...preferenciasCon('difuminarNombres', 'difuminarFotos', 'difuminarMensajesRecientes', 'difuminarMensajesConversacion', 'difuminarCampoEntrada', 'difuminarLlamadas'), intensidad: 22 });
    await siguienteFotograma();
    for (const dato of DATOS) {
      expect(getComputedStyle(uno(dato)).filter, dato).toBe('blur(22px)');
      expect(filtros(uno(dato)), dato).toBe(1);
    }
  });

  it('el cursor revela solo el dato que tiene debajo', async () => {
    await aplicar('difuminarNombres');
    for (const dato of DATOS) {
      await userEvent.hover(uno(dato));
      await expect.poll(() => difuminado(uno(dato)), { message: dato }).toBe(false);
      for (const otro of DATOS) if (otro !== dato) await expect.poll(() => difuminado(uno(otro)), { message: `${dato} › ${otro}` }).toBe(true);
    }
  });

  it('los botones siguen funcionando, también el de los miembros', async () => {
    await aplicar('difuminarNombres');
    await userEvent.click(uno('boton-miembros'));
    await userEvent.click(uno('leer-mas-grupo'));
    expect(wa.clics.get('Miembros')).toBe(1);
    expect(wa.clics.get('Leer más')).toBe(1);
  });

  it('protege el panel de otro grupo abierto después, y al desactivar no deja nada', async () => {
    await aplicar('difuminarNombres');
    wa.abrirInfoGrupo({ nombre: 'Otro Grupo', miembros: '3 miembros', descripcion: 'Otra' });
    await siguienteFotograma();
    for (const dato of DATOS) expect(getComputedStyle(uno(dato)).filter, dato).toBe(FILTRO_VEILIX);
    gestor.aplicar(PREFERENCIAS_PREDETERMINADAS);
    await siguienteFotograma();
    for (const dato of DATOS) expect(difuminado(uno(dato)), dato).toBe(false);
  });
});
