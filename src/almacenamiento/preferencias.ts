/**
 * Modelo de preferencias del usuario y su validación.
 *
 * Todo valor leído del almacenamiento se considera no confiable y se
 * normaliza antes de usarse: los campos desconocidos se descartan y las
 * funcionalidades pendientes se fuerzan a `false`.
 */
import { IDS_FUNCIONALIDADES, estaDisponible, type IdFuncionalidad } from '@/funcionalidades/catalogo';

export const TEMAS = ['sistema', 'claro', 'oscuro'] as const;
export type Tema = (typeof TEMAS)[number];

export type EstadoFuncionalidades = Readonly<Record<IdFuncionalidad, boolean>>;

/**
 * Intensidad del difuminado, en píxeles, común a todas las protecciones
 * (desde 0.1.9-beta.2). El panel la elige con un deslizador de 1 en 1 px.
 */
export const INTENSIDAD_MINIMA = 6;
export const INTENSIDAD_MAXIMA = 30;
export const INTENSIDAD_PREDETERMINADA = INTENSIDAD_MINIMA;

export interface Preferencias {
  readonly tema: Tema;
  /** Píxeles de difuminado, entero entre `INTENSIDAD_MINIMA` e `INTENSIDAD_MAXIMA`. */
  readonly intensidad: number;
  readonly funcionalidades: EstadoFuncionalidades;
}

/** Funcionalidades que protegían el panel de las llamadas antes de «Difuminar llamadas». */
const IDS_HEREDAN_LLAMADAS: readonly IdFuncionalidad[] = ['difuminarNombres', 'difuminarFotos', 'difuminarMensajesConversacion'];

function crearEstadoInicialFuncionalidades(): EstadoFuncionalidades {
  return Object.fromEntries(IDS_FUNCIONALIDADES.map((id) => [id, false])) as Record<
    IdFuncionalidad,
    boolean
  >;
}

export const PREFERENCIAS_PREDETERMINADAS: Preferencias = Object.freeze({
  tema: 'sistema',
  intensidad: INTENSIDAD_PREDETERMINADA,
  funcionalidades: Object.freeze(crearEstadoInicialFuncionalidades()),
});

export function esTema(valor: unknown): valor is Tema {
  return typeof valor === 'string' && (TEMAS as readonly string[]).includes(valor);
}

/**
 * Intensidad válida a partir de un valor no confiable: un número finito se
 * redondea y se acota al intervalo; cualquier otra cosa da la predeterminada.
 */
export function normalizarIntensidad(valor: unknown): number {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return INTENSIDAD_PREDETERMINADA;
  return Math.min(INTENSIDAD_MAXIMA, Math.max(INTENSIDAD_MINIMA, Math.round(valor)));
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

/** Devuelve siempre un objeto de preferencias válido y completo. */
export function normalizarPreferencias(valor: unknown): Preferencias {
  if (!esObjeto(valor)) {
    return PREFERENCIAS_PREDETERMINADAS;
  }

  const tema = esTema(valor['tema']) ? valor['tema'] : PREFERENCIAS_PREDETERMINADAS.tema;
  const origen = esObjeto(valor['funcionalidades']) ? valor['funcionalidades'] : {};
  const funcionalidades = crearEstadoInicialFuncionalidades() as Record<IdFuncionalidad, boolean>;

  for (const id of IDS_FUNCIONALIDADES) {
    funcionalidades[id] = origen[id] === true && estaDisponible(id);
  }

  // «Difuminar llamadas» (desde 0.1.9-beta.1) asumió la protección del panel de
  // las llamadas que antes daban RF-01, RF-02 y RF-04. Mientras las preferencias
  // guardadas no la mencionen (porque vienen de una versión anterior), se activa
  // si alguna de esas tres lo estaba, para que nadie pierda protección al
  // actualizar. En cuanto se guarda un cambio, queda registrada y se respeta.
  if (!('difuminarLlamadas' in origen)) {
    funcionalidades.difuminarLlamadas =
      estaDisponible('difuminarLlamadas') && IDS_HEREDAN_LLAMADAS.some((id) => funcionalidades[id]);
  }

  return { tema, intensidad: normalizarIntensidad(valor['intensidad']), funcionalidades };
}
