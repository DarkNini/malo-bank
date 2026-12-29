export function Construido({ nivel, className = '' }: { nivel: number; className?: string }) {
  if (nivel === 0) return null;
  const hotel = nivel === 5;
  return (
    <span className={`flex items-end justify-center gap-px ${className}`} aria-label={hotel ? 'Hotel' : `${nivel} casas`}>
      {Array.from({ length: hotel ? 1 : nivel }, (_, i) => (
        <svg key={i} viewBox={hotel ? '0 0 20 12' : '0 0 12 12'} className="h-full" aria-hidden>
          <path
            d={hotel ? 'M1 12V5l9-4.5L19 5v7Z' : 'M1 12V5.5l5-5 5 5V12Z'}
            fill={hotel ? '#d3281e' : '#1f8a45'}
            stroke="#fff"
            strokeWidth="1.2"
          />
        </svg>
      ))}
    </span>
  );
}
