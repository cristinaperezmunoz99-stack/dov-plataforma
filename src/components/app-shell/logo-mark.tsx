import { useId } from "react";

/**
 * Símbolo de Darle Otra Vuelta: cuatro óvalos que giran, de violeta a lavanda.
 * Redibujado en vectorial a partir del logotipo oficial (versión horizontal compacta).
 */
export function LogoMark({ className = "size-8" }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="198 94 476 436" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="210" y1="0" x2="662" y2="0">
          <stop offset="0" stopColor="#7461f9" />
          <stop offset="1" stopColor="#b897f1" />
        </linearGradient>
      </defs>
      <g fill="none" stroke={`url(#${id})`} strokeWidth="13">
        <ellipse cx="363" cy="311" rx="151" ry="206" />
        <ellipse cx="469" cy="311" rx="81" ry="206" />
        <ellipse cx="562" cy="311" rx="48" ry="206" />
        <ellipse cx="646" cy="311" rx="14" ry="206" />
      </g>
    </svg>
  );
}
