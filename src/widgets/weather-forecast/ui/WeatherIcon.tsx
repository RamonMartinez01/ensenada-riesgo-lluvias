import type { WeatherCondition } from '@/entities/weather';

interface WeatherIconProps {
  readonly condition: WeatherCondition;
  readonly className?: string;
}

export function WeatherIcon({
  condition,
  className = 'h-6 w-6',
}: WeatherIconProps) {
  const baseProps = {
    className,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };

  switch (condition) {
    case 'clear':
      return (
        <svg {...baseProps}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
        </svg>
      );

    case 'partly-cloudy':
      return (
        <svg {...baseProps}>
          <path d="M12 3v1.5M5.64 5.64l1.06 1.06M3 12h1.5M18.36 5.64l-1.06 1.06" />
          <path d="M9.5 11a3.5 3.5 0 0 1 6.72-1.36" />
          <path d="M8 19h9a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 8 11a4 4 0 0 0 0 8z" />
        </svg>
      );

    case 'cloudy':
      return (
        <svg {...baseProps}>
          <path d="M6.5 19h11a4 4 0 0 0 .72-7.93A5.5 5.5 0 0 0 7.6 9.5a4.5 4.5 0 0 0-1.1 9.5z" />
        </svg>
      );

    case 'fog':
      return (
        <svg {...baseProps}>
          <path d="M5 10h14M3 14h18M6 18h12" />
        </svg>
      );

    case 'drizzle':
      return (
        <svg {...baseProps}>
          <path d="M6.5 15h11a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 8 7.5a4 4 0 0 0-1.5 7.5z" />
          <path d="M9 18.5v1.5M15 18.5v1.5" />
        </svg>
      );

    case 'rain':
      return (
        <svg {...baseProps}>
          <path d="M6.5 14.5h11a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 8 7a4 4 0 0 0-1.5 7.5z" />
          <path d="M8.5 18l-1 3M12.5 18l-1 3M16.5 18l-1 3" />
        </svg>
      );

    case 'heavy-rain':
      return (
        <svg {...baseProps}>
          <path d="M6.5 14h11a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 8 6.5a4 4 0 0 0-1.5 7.5z" />
          <path d="M7.5 17.5l-1.5 4M11.5 17.5l-1.5 4M15.5 17.5l-1.5 4M19 17.5l-1.5 4" />
        </svg>
      );

    case 'storm':
      return (
        <svg {...baseProps}>
          <path d="M6.5 14h11a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 8 6.5a4 4 0 0 0-1.5 7.5z" />
          <path d="M13 14l-2.5 4.5h3L11.5 22" />
        </svg>
      );

    case 'unknown':
    default:
      return (
        <svg {...baseProps}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9.5a2.5 2.5 0 0 1 4.8.8c0 1.7-2.3 2-2.3 3.2M12 17h.01" />
        </svg>
      );
  }
}