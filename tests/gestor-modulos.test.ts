// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { IDS_FUNCIONALIDADES, type IdFuncionalidad } from '@/funcionalidades/catalogo';
import { PREFERENCIAS_PREDETERMINADAS, type Preferencias } from '@/almacenamiento/preferencias';
import { GestorModulos, calcularFuncionalidadesActivas } from '@/nucleo/gestor-modulos';
import type { ModuloFuncionalidad } from '@/nucleo/modulo';
import { MODULOS_FUNCIONALIDADES } from '@/funcionalidades/registro';

function preferenciasCon(cambios: Partial<Preferencias['funcionalidades']>): Preferencias {
  return {
    ...PREFERENCIAS_PREDETERMINADAS,
    funcionalidades: { ...PREFERENCIAS_PREDETERMINADAS.funcionalidades, ...cambios },
  };
}

function crearModuloEspia(id: IdFuncionalidad) {
  return { id, activar: vi.fn(), desactivar: vi.fn() } satisfies ModuloFuncionalidad;
}

/** Simula que ciertas funcionalidades ya están implementadas. */
function disponibles(...ids: IdFuncionalidad[]) {
  return (id: IdFuncionalidad) => ids.includes(id);
}

describe('calcularFuncionalidadesActivas', () => {
  it('ignora las funcionalidades pendientes aunque estén habilitadas', () => {
    const activas = calcularFuncionalidadesActivas(preferenciasCon({ ocultarEnLinea: true }));
    expect(activas.size).toBe(0);
  });

  it('incluye solo las funcionalidades disponibles y habilitadas', () => {
    const activas = calcularFuncionalidadesActivas(
      preferenciasCon({ difuminarNombres: true, difuminarFotos: true }),
      disponibles('difuminarNombres', 'ocultarEnLinea'),
    );
    expect([...activas]).toEqual(['difuminarNombres']);
  });
});

describe('GestorModulos', () => {
  it('activa solo los módulos reales disponibles', () => {
    const gestor = new GestorModulos({
      modulos: MODULOS_FUNCIONALIDADES,
      documento: document,
      senal: new AbortController().signal,
    });
    const todas = Object.fromEntries(IDS_FUNCIONALIDADES.map((id) => [id, true]));
    gestor.aplicar(preferenciasCon(todas));
    expect(gestor.activos.size).toBe(6);
    expect(gestor.activos.has('ocultarEnLinea')).toBe(false);
    gestor.detenerTodo();
  });

  it('activa y desactiva módulos disponibles según las preferencias', () => {
    const modulo = crearModuloEspia('difuminarNombres');
    const gestor = new GestorModulos({
      modulos: [modulo],
      documento: document,
      senal: new AbortController().signal,
      esDisponible: disponibles('difuminarNombres'),
    });

    gestor.aplicar(preferenciasCon({ difuminarNombres: true }));
    gestor.aplicar(preferenciasCon({ difuminarNombres: true }));
    expect(modulo.activar).toHaveBeenCalledTimes(1);
    const contexto = modulo.activar.mock.calls[0]?.[0] as { senal: AbortSignal } | undefined;
    expect(contexto?.senal.aborted).toBe(false);

    gestor.aplicar(PREFERENCIAS_PREDETERMINADAS);
    expect(modulo.desactivar).toHaveBeenCalledTimes(1);
    expect(contexto?.senal.aborted).toBe(true);
    expect(gestor.activos.size).toBe(0);
  });

  it('aísla los errores de un módulo', () => {
    const defectuoso = crearModuloEspia('difuminarNombres');
    defectuoso.activar.mockImplementation(() => {
      throw new Error('fallo');
    });
    const sano = crearModuloEspia('difuminarFotos');
    const registrarError = vi.fn();
    const gestor = new GestorModulos({
      modulos: [defectuoso, sano],
      documento: document,
      senal: new AbortController().signal,
      registrarError,
      esDisponible: disponibles('difuminarNombres', 'difuminarFotos'),
    });

    gestor.aplicar(preferenciasCon({ difuminarNombres: true, difuminarFotos: true }));
    expect(registrarError).toHaveBeenCalledOnce();
    expect([...gestor.activos]).toEqual(['difuminarFotos']);
  });

  it('detiene todos los módulos al invalidarse el contexto', () => {
    const modulo = crearModuloEspia('difuminarFotos');
    const controlador = new AbortController();
    const gestor = new GestorModulos({
      modulos: [modulo],
      documento: document,
      senal: controlador.signal,
      esDisponible: disponibles('difuminarFotos'),
    });

    gestor.aplicar(preferenciasCon({ difuminarFotos: true }));
    gestor.detenerTodo();
    controlador.abort();
    gestor.aplicar(preferenciasCon({ difuminarFotos: true }));

    expect(modulo.desactivar).toHaveBeenCalledOnce();
    expect(modulo.activar).toHaveBeenCalledOnce();
  });
});

describe('intensidad común del difuminado', () => {
  const hoja = () => document.querySelector('style[data-veilix-intensidad]');
  const crear = () =>
    new GestorModulos({ modulos: [crearModuloEspia('difuminarNombres')], documento: document, senal: new AbortController().signal, esDisponible: disponibles('difuminarNombres') });

  it('solo existe con algún módulo activo, y define la variable con la intensidad elegida', () => {
    const gestor = crear();
    gestor.aplicar(preferenciasCon({}));
    expect(hoja()).toBeNull();
    gestor.aplicar({ ...preferenciasCon({ difuminarNombres: true }), intensidad: 14 });
    expect(hoja()?.textContent).toBe(':root {\n  --veilix-desenfoque: 14px;\n}');
    gestor.aplicar({ ...preferenciasCon({ difuminarNombres: true }), intensidad: 30 });
    expect(document.querySelectorAll('style[data-veilix-intensidad]')).toHaveLength(1);
    expect(hoja()?.textContent).toContain('--veilix-desenfoque: 30px;');
    gestor.aplicar(preferenciasCon({}));
    expect(hoja()).toBeNull();
  });

  it('normaliza una intensidad no válida y se retira al detenerlo todo', () => {
    const gestor = crear();
    gestor.aplicar({ ...preferenciasCon({ difuminarNombres: true }), intensidad: 500 });
    expect(hoja()?.textContent).toContain('--veilix-desenfoque: 30px;');
    gestor.detenerTodo();
    expect(hoja()).toBeNull();
  });
});
