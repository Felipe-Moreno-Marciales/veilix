/**
 * «Archivados»: lista de chats archivados con la estructura confirmada por el
 * diagnóstico real sobre 0.1.9-beta.2 (`archived-drawer` ›
 * `archived-chatlist`, fuera de `#pane-side`). Desde 0.1.9-beta.3, RF-01
 * difumina el nombre, RF-02 la foto y RF-03 la vista previa con su icono,
 * igual que en la lista principal, y se revelan con la fila. La hora sigue
 * visible. En Chromium, Firefox y WebKit de Playwright; no demuestra
 * compatibilidad con WhatsApp Web real.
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

/** Espera a que el observador compartido procese las mutaciones pendientes. */
const tareasPendientes = async () => {
  await new Promise<void>((resolver) => setTimeout(resolver, 0));
  await siguienteFotograma();
};

describe('«Archivados»: nombre, foto y vista previa de cada chat archivado', () => {
  let wa: WhatsAppSimulado;
  let contexto: AbortController;
  let gestor: GestorModulos;

  beforeEach(async () => {
    window.scrollTo(0, 0);
    wa = montarWhatsAppSimulado();
    wa.abrirArchivados([
      { nombre: 'Lucía Archivada', vistaPrevia: 'Llamada', hora: '6:57 p. m.' },
      { nombre: 'Grupo Archivado', vistaPrevia: 'Nos vemos mañana' },
    ]);
    contexto = new AbortController();
    gestor = new GestorModulos({ modulos: MODULOS_FUNCIONALIDADES, documento: document, senal: contexto.signal });
    await userEvent.hover(zonaNeutra());
  });

  afterEach(() => {
    gestor.detenerTodo();
    contexto.abort();
    wa.cerrarArchivados();
    wa.desmontar();
  });

  const aplicar = async (...ids: IdFuncionalidad[]) => {
    gestor.aplicar(preferenciasCon(...ids));
    await siguienteFotograma();
  };
  const en = (fila: Element, prueba: string) => requerir(fila.querySelector(`[data-prueba="${prueba}"]`));
  const fila = () => requerir(wa.filasArchivadas[0]);
  const nombre = (f = fila()) => en(f, 'nombre-archivado');
  const avatar = (f = fila()) => en(f, 'avatar-archivado');
  const vista = (f = fila()) => en(f, 'vista-archivado');
  const icono = (f = fila()) => en(f, 'icono-archivado');
  const hora = (f = fila()) => en(f, 'hora-archivado');
  const intocables = () => [
    hora(),
    requerir(document.querySelector('[data-prueba="encabezado-archivados"]')),
    requerir(document.querySelector('[data-testid="archived-chatlist"]')),
    fila(),
  ];

  it('la página reproduce la lista fuera de #pane-side, que sigue presente', () => {
    expect(document.querySelector('#pane-side')).not.toBeNull();
    expect(fila().closest('#pane-side')).toBeNull();
    expect(fila().closest('[data-testid="archived-drawer"] [data-testid="archived-chatlist"]')).not.toBeNull();
  });

  it('sin interruptores, el nombre, la foto y la vista previa se ven', () => {
    for (const elemento of [nombre(), avatar(), vista()]) expect(difuminado(elemento)).toBe(false);
  });

  it('RF-01 difumina el nombre de cada chat archivado con un único filtro, sin la vista previa ni la hora', async () => {
    await aplicar('difuminarNombres');
    for (const f of wa.filasArchivadas) {
      expect(getComputedStyle(nombre(f)).filter).toBe(FILTRO_VEILIX);
      expect(filtros(nombre(f))).toBe(1);
      expect(difuminado(vista(f))).toBe(false);
    }
    for (const elemento of intocables()) expect(difuminado(elemento)).toBe(false);
  });

  it('RF-02 difumina la foto de cada chat archivado con un único filtro, sin el nombre', async () => {
    await aplicar('difuminarFotos');
    for (const f of wa.filasArchivadas) {
      expect(getComputedStyle(avatar(f)).filter).toBe(FILTRO_VEILIX);
      expect(filtros(avatar(f))).toBe(1);
      expect(difuminado(nombre(f))).toBe(false);
    }
    for (const elemento of intocables()) expect(difuminado(elemento)).toBe(false);
  });

  it('RF-03 difumina la vista previa entera, con su icono, sin el nombre ni la hora', async () => {
    await aplicar('difuminarMensajesRecientes');
    for (const f of wa.filasArchivadas) {
      expect(getComputedStyle(vista(f)).filter).toBe(FILTRO_VEILIX);
      expect(filtros(vista(f))).toBe(1);
      expect(filtros(icono(f))).toBe(1);
      expect(difuminado(nombre(f))).toBe(false);
    }
    for (const elemento of intocables()) expect(difuminado(elemento)).toBe(false);
  });

  it('con la intensidad general en 18 px, los tres datos usan 18 px', async () => {
    gestor.aplicar({ ...preferenciasCon('difuminarNombres', 'difuminarFotos', 'difuminarMensajesRecientes'), intensidad: 18 });
    await siguienteFotograma();
    for (const elemento of [nombre(), avatar(), vista()]) expect(getComputedStyle(elemento).filter).toBe('blur(18px)');
  });

  it('el cursor sobre la fila revela su nombre, su foto y su vista previa, y no los de otra fila', async () => {
    await aplicar('difuminarNombres', 'difuminarFotos', 'difuminarMensajesRecientes');
    const otra = requerir(wa.filasArchivadas[1]);
    await userEvent.hover(nombre());
    // El revelado tiene una transición de 150 ms: se espera a que termine.
    for (const elemento of [nombre(), avatar(), vista()]) await expect.poll(() => difuminado(elemento)).toBe(false);
    for (const elemento of [nombre(otra), avatar(otra), vista(otra)]) expect(difuminado(elemento)).toBe(true);
    await userEvent.hover(zonaNeutra());
    for (const elemento of [nombre(), avatar(), vista()]) expect(difuminado(elemento)).toBe(true);
  });

  it('una fila que llega después de abrir «Archivados» también se difumina', async () => {
    await aplicar('difuminarNombres', 'difuminarMensajesRecientes');
    const nueva = wa.agregarArchivado({ nombre: 'Pablo Tardío', vistaPrevia: 'Foto' });
    await tareasPendientes();
    expect(getComputedStyle(nombre(nueva)).filter).toBe(FILTRO_VEILIX);
    expect(getComputedStyle(vista(nueva)).filter).toBe(FILTRO_VEILIX);
  });

  it('al desactivar, no queda ninguna marca ni filtro en la lista de archivados', async () => {
    await aplicar('difuminarNombres', 'difuminarFotos', 'difuminarMensajesRecientes');
    gestor.aplicar(PREFERENCIAS_PREDETERMINADAS);
    await siguienteFotograma();
    const lista = requerir(document.querySelector('[data-testid="archived-chatlist"]'));
    const marcados = [...lista.querySelectorAll('*')].filter((e) => e.getAttributeNames().some((a) => a.startsWith('data-veilix-')));
    expect(marcados).toHaveLength(0);
    for (const elemento of [nombre(), avatar(), vista()]) expect(difuminado(elemento)).toBe(false);
  });

  it('la lista principal sigue protegida con «Archivados» abierto', async () => {
    await aplicar('difuminarNombres');
    const nombrePrincipal = requerir(document.querySelector('#pane-side span[dir="auto"][title]'));
    expect(getComputedStyle(nombrePrincipal).filter).toBe(FILTRO_VEILIX);
  });
});
