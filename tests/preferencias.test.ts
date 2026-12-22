import { describe, expect, it } from 'vitest';
import { IDS_FUNCIONALIDADES } from '@/funcionalidades/catalogo';
import {
  INTENSIDAD_MAXIMA,
  INTENSIDAD_MINIMA,
  PREFERENCIAS_PREDETERMINADAS,
  esTema,
  normalizarIntensidad,
  normalizarPreferencias,
} from '@/almacenamiento/preferencias';

describe('normalizarPreferencias', () => {
  it('usa los valores predeterminados ante datos inválidos', () => {
    for (const valor of [undefined, null, 'texto', 3, [], true]) {
      expect(normalizarPreferencias(valor)).toEqual(PREFERENCIAS_PREDETERMINADAS);
    }
  });

  it('desactiva todas las funcionalidades por defecto', () => {
    for (const id of IDS_FUNCIONALIDADES) {
      expect(PREFERENCIAS_PREDETERMINADAS.funcionalidades[id]).toBe(false);
    }
  });

  it('conserva un tema válido y descarta uno inválido', () => {
    expect(normalizarPreferencias({ tema: 'oscuro' }).tema).toBe('oscuro');
    expect(normalizarPreferencias({ tema: 'rosa' }).tema).toBe('sistema');
  });

  it('fuerza a falso las funcionalidades pendientes', () => {
    const resultado = normalizarPreferencias({
      funcionalidades: { ocultarEscritura: true, ocultarEnLinea: true },
    });
    expect(resultado.funcionalidades.ocultarEscritura).toBe(false);
    expect(resultado.funcionalidades.ocultarEnLinea).toBe(false);
  });

  it('conserva las funcionalidades disponibles activadas', () => {
    const resultado = normalizarPreferencias({
      funcionalidades: { difuminarNombres: true, difuminarFotos: false },
    });
    expect(resultado.funcionalidades.difuminarNombres).toBe(true);
    expect(resultado.funcionalidades.difuminarFotos).toBe(false);
  });

  it('descarta claves desconocidas y valores no booleanos', () => {
    const resultado = normalizarPreferencias({
      tema: 'claro',
      extra: 'x',
      funcionalidades: { desconocida: true, difuminarFotos: 'sí' },
    });
    expect(Object.keys(resultado).sort()).toEqual(['funcionalidades', 'intensidad', 'tema']);
    expect(Object.keys(resultado.funcionalidades).sort()).toEqual([...IDS_FUNCIONALIDADES].sort());
  });

  describe('«Difuminar llamadas» al actualizar desde una versión anterior', () => {
    /** Preferencias guardadas por 0.1.8: las nueve funcionalidades, sin `difuminarLlamadas`. */
    const anteriores = (activas: string[]) => ({
      tema: 'sistema',
      funcionalidades: Object.fromEntries(
        IDS_FUNCIONALIDADES.filter((id) => id !== 'difuminarLlamadas').map((id) => [id, activas.includes(id)]),
      ),
    });

    it('se activa si estaba activa «Nombres», «Fotografías» o «Mensajes de conversaciones»', () => {
      for (const id of ['difuminarNombres', 'difuminarFotos', 'difuminarMensajesConversacion']) {
        expect(normalizarPreferencias(anteriores([id])).funcionalidades.difuminarLlamadas, id).toBe(true);
      }
    });

    it('no se activa si solo estaban las otras dos, o ninguna', () => {
      expect(normalizarPreferencias(anteriores(['difuminarMensajesRecientes', 'difuminarCampoEntrada'])).funcionalidades.difuminarLlamadas).toBe(false);
      expect(normalizarPreferencias(anteriores([])).funcionalidades.difuminarLlamadas).toBe(false);
    });

    it('una vez guardada, se respeta aunque las otras estén activas', () => {
      const guardadas = anteriores(['difuminarNombres', 'difuminarFotos', 'difuminarMensajesConversacion']);
      const apagada = { ...guardadas, funcionalidades: { ...guardadas.funcionalidades, difuminarLlamadas: false } };
      expect(normalizarPreferencias(apagada).funcionalidades.difuminarLlamadas).toBe(false);
      expect(normalizarPreferencias(normalizarPreferencias(apagada)).funcionalidades.difuminarLlamadas).toBe(false);
    });

    it('en una instalación nueva empieza desactivada, como las demás', () => {
      expect(PREFERENCIAS_PREDETERMINADAS.funcionalidades.difuminarLlamadas).toBe(false);
      expect(normalizarPreferencias(PREFERENCIAS_PREDETERMINADAS).funcionalidades.difuminarLlamadas).toBe(false);
      expect(normalizarPreferencias({ tema: 'oscuro' }).funcionalidades.difuminarLlamadas).toBe(false);
    });

    it('no cambia las demás funcionalidades', () => {
      const resultado = normalizarPreferencias(anteriores(['difuminarNombres']));
      expect(Object.entries(resultado.funcionalidades).filter(([, activa]) => activa).map(([id]) => id).sort()).toEqual(['difuminarLlamadas', 'difuminarNombres']);
    });
  });

  describe('intensidad del difuminado', () => {
    it('va de 6 a 30 px y empieza en 6 px', () => {
      expect([INTENSIDAD_MINIMA, INTENSIDAD_MAXIMA]).toEqual([6, 30]);
      expect(PREFERENCIAS_PREDETERMINADAS.intensidad).toBe(6);
    });

    it('las preferencias de una versión anterior, sin intensidad, quedan en 6 px', () => {
      expect(normalizarPreferencias({ tema: 'oscuro', funcionalidades: { difuminarNombres: true } }).intensidad).toBe(6);
    });

    it('conserva un entero válido, redondea y acota al intervalo', () => {
      expect(normalizarIntensidad(18)).toBe(18);
      expect(normalizarIntensidad(6)).toBe(6);
      expect(normalizarIntensidad(30)).toBe(30);
      expect(normalizarIntensidad(12.6)).toBe(13);
      expect(normalizarIntensidad(2)).toBe(6);
      expect(normalizarIntensidad(-5)).toBe(6);
      expect(normalizarIntensidad(99)).toBe(30);
    });

    it('descarta valores no numéricos o no finitos', () => {
      for (const valor of ['20', '20px', null, undefined, Number.NaN, Number.POSITIVE_INFINITY, {}, true]) {
        expect(normalizarIntensidad(valor), typeof valor).toBe(6);
      }
      expect(normalizarPreferencias({ intensidad: '30px' }).intensidad).toBe(6);
    });
  });

  it('reconoce los temas admitidos', () => {
    expect(esTema('sistema')).toBe(true);
    expect(esTema('claro')).toBe(true);
    expect(esTema('oscuro')).toBe(true);
    expect(esTema('azul')).toBe(false);
  });
});
