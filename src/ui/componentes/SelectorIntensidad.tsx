import { useId, useState } from 'react';
import { INTENSIDAD_MAXIMA, INTENSIDAD_MINIMA } from '@/almacenamiento/preferencias';

interface Propiedades {
  /** Intensidad guardada, en píxeles. */
  readonly intensidad: number;
  readonly alCambiar: (intensidad: number) => void;
}

/**
 * Deslizador de la intensidad común del difuminado, de 6 a 30 px, de 1 en 1.
 * Mientras se arrastra solo cambia el valor mostrado; se guarda al soltar el
 * puntero, al soltar una tecla o al perder el foco, para no escribir en el
 * almacenamiento en cada paso.
 */
export function SelectorIntensidad({ intensidad, alCambiar }: Propiedades) {
  const id = useId();
  const idNota = `${id}-nota`;
  const [valor, setValor] = useState(intensidad);
  // Hay un cambio de quien usa el panel que todavía no se ha mandado guardar.
  const [sinGuardar, setSinGuardar] = useState(false);
  // Si la intensidad guardada cambia (por ejemplo, desde la otra página del
  // panel), el valor mostrado la sigue, salvo a mitad de un cambio, para no
  // pisarlo; se ajusta durante el renderizado, como recomienda React, en lugar
  // de en un efecto.
  const [guardadaAnterior, setGuardadaAnterior] = useState(intensidad);
  if (intensidad !== guardadaAnterior) {
    setGuardadaAnterior(intensidad);
    if (!sinGuardar) setValor(intensidad);
  }

  const guardar = () => {
    // `intensidad` puede ir por detrás de lo último que se mandó guardar: la
    // comparación sola perdería una vuelta rápida al valor anterior.
    if (!sinGuardar && valor === intensidad) return;
    setSinGuardar(false);
    alCambiar(valor);
  };

  return (
    <div className="selector-intensidad">
      <div className="selector-intensidad__cabecera">
        <label htmlFor={id} className="selector-intensidad__etiqueta">
          Nivel de difuminado
        </label>
        <output htmlFor={id} className="selector-intensidad__valor">
          {valor} px
        </output>
      </div>
      <input
        id={id}
        className="selector-intensidad__deslizador"
        type="range"
        min={INTENSIDAD_MINIMA}
        max={INTENSIDAD_MAXIMA}
        step={1}
        value={valor}
        aria-valuetext={`${String(valor)} píxeles`}
        aria-describedby={idNota}
        onChange={(evento) => {
          setValor(Number(evento.currentTarget.value));
          setSinGuardar(true);
        }}
        onPointerUp={guardar}
        onKeyUp={guardar}
        onBlur={guardar}
      />
      <div className="selector-intensidad__extremos" aria-hidden="true">
        <span>Suave ({INTENSIDAD_MINIMA} px)</span>
        <span>Máximo ({INTENSIDAD_MAXIMA} px)</span>
      </div>
      <p id={idNota} className="selector-intensidad__nota">
        Se aplica a todas las protecciones activas, también a la imagen de las videollamadas.
      </p>
    </div>
  );
}
