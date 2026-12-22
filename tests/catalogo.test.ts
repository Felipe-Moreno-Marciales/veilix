import { describe, expect, it } from 'vitest';
import {
  CATALOGO_FUNCIONALIDADES,
  CATEGORIAS,
  IDS_FUNCIONALIDADES,
  esIdFuncionalidad,
  estaDisponible,
  obtenerDefinicion,
} from '@/funcionalidades/catalogo';

describe('catálogo de funcionalidades', () => {
  it('contiene exactamente las diez funcionalidades aprobadas', () => {
    expect(IDS_FUNCIONALIDADES).toHaveLength(10);
    expect(CATALOGO_FUNCIONALIDADES.map((f) => f.id).sort()).toEqual([...IDS_FUNCIONALIDADES].sort());
  });

  it('no repite identificadores', () => {
    expect(new Set(CATALOGO_FUNCIONALIDADES.map((f) => f.id)).size).toBe(10);
  });

  it('asigna cada funcionalidad a una categoría existente', () => {
    const categorias = new Set(CATEGORIAS.map((c) => c.id));
    for (const funcionalidad of CATALOGO_FUNCIONALIDADES) {
      expect(categorias.has(funcionalidad.categoria)).toBe(true);
    }
  });

  it('tiene disponibles solo las seis funcionalidades de difuminado (fase 2 y «Difuminar llamadas»)', () => {
    const disponibles = IDS_FUNCIONALIDADES.filter((id) => estaDisponible(id));
    expect(disponibles.sort()).toEqual(
      [
        'difuminarCampoEntrada',
        'difuminarFotos',
        'difuminarLlamadas',
        'difuminarMensajesConversacion',
        'difuminarMensajesRecientes',
        'difuminarNombres',
      ].sort(),
    );
    for (const id of ['ocultarEscritura', 'verEstadosPrivado', 'ocultarEnLinea', 'restaurarMensajesEliminados'] as const) {
      expect(obtenerDefinicion(id).estado).toBe('pendiente');
    }
  });

  it('«Difuminar llamadas» es de difuminado y va después de las cinco de la fase 2', () => {
    expect(obtenerDefinicion('difuminarLlamadas').categoria).toBe('difuminado');
    const difuminado = CATALOGO_FUNCIONALIDADES.filter((f) => f.categoria === 'difuminado').map((f) => f.id);
    expect(difuminado.at(-1)).toBe('difuminarLlamadas');
  });

  it('valida identificadores', () => {
    expect(esIdFuncionalidad('difuminarNombres')).toBe(true);
    expect(esIdFuncionalidad('desconocida')).toBe(false);
    expect(esIdFuncionalidad(42)).toBe(false);
  });
});
