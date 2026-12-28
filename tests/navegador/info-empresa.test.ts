/**
 * RF-01 en «Info. del contacto» de una cuenta de empresa, con la estructura
 * confirmada por el diagnóstico real sobre 0.1.10: el nombre, el teléfono
 * (arriba y en la sección inferior), la descripción, el correo y el nombre de
 * «Bloquear a …», cada uno con un solo filtro. En Chromium, Firefox y WebKit de
 * Playwright; no demuestra compatibilidad con WhatsApp Web real.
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

describe('«Info. del contacto» de una empresa', () => {
  let wa: WhatsAppSimulado;
  let contexto: AbortController;
  let gestor: GestorModulos;

  beforeEach(async () => {
    window.scrollTo(0, 0);
    wa = montarWhatsAppSimulado();
    wa.abrirInfoEmpresa({ nombre: 'Empresa Secreta', telefono: '+57 300 1234567', descripcion: 'Descripción privada', correo: 'privado@ejemplo.test' });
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
  const DATOS = ['nombre-empresa', 'telefono-empresa', 'descripcion-empresa', 'correo-empresa', 'telefono-inferior-empresa', 'nombre-bloquear-empresa'] as const;
  const NITIDOS = ['bloque-nombre-empresa', 'insignia-empresa', 'anadir-empresa', 'compartir-empresa', 'notas-empresa', 'aviso-empresa', 'etiqueta-telefono-empresa', 'bloquear-empresa', 'texto-bloquear-empresa', 'reportar-empresa', 'info-empresa'] as const;

  it('sin RF-01, los datos se ven', () => {
    for (const dato of DATOS) expect(difuminado(uno(dato)), dato).toBe(false);
  });

  it('RF-01 difumina cada dato con un único filtro, sin los botones ni las etiquetas', async () => {
    await aplicar('difuminarNombres');
    for (const dato of DATOS) {
      expect(getComputedStyle(uno(dato)).filter, dato).toBe(FILTRO_VEILIX);
      expect(filtros(uno(dato)), dato).toBe(1);
    }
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

  it('el correo y «Bloquear a …» siguen recibiendo los clics', async () => {
    await aplicar('difuminarNombres');
    await userEvent.click(uno('correo-empresa'));
    await userEvent.click(uno('nombre-bloquear-empresa'));
    expect(wa.clics.get('Correo')).toBe(1);
    expect(wa.clics.get('Bloquear')).toBe(1);
  });

  it('protege el panel de otra empresa abierto después, y al desactivar no deja nada', async () => {
    await aplicar('difuminarNombres');
    wa.abrirInfoEmpresa({ nombre: 'Otra', telefono: '+57 300 7654321', descripcion: 'Otra descripción', correo: 'otro@ejemplo.test' });
    await siguienteFotograma();
    for (const dato of DATOS) expect(getComputedStyle(uno(dato)).filter, dato).toBe(FILTRO_VEILIX);
    gestor.aplicar(PREFERENCIAS_PREDETERMINADAS);
    await siguienteFotograma();
    for (const dato of DATOS) expect(difuminado(uno(dato)), dato).toBe(false);
  });
});
