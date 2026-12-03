import { useEffect, useState } from 'react';
import {
  getEnsenadaForecast,
  type DailyForecast,
  type RainAlertLevel,
  type WeatherForecastResponse,
} from '@/entities/weather';
import { WeatherIcon } from './WeatherIcon';

type FetchState =
  | { readonly status: 'loading' }
  | { readonly status: 'error'; readonly message: string }
  | { readonly status: 'success'; readonly response: WeatherForecastResponse };

interface AlertStyle {
  readonly label: string;
  readonly cardBorder: string;
  readonly badgeClass: string;
  readonly iconClass: string;
}

const ALERT_STYLES: Record<RainAlertLevel, AlertStyle> = {
  high: {
    label: 'Alerta alta',
    cardBorder: 'border-risk-high/50 bg-risk-high/5',
    badgeClass: 'bg-risk-high/15 text-red-300 ring-1 ring-risk-high/40',
    iconClass: 'text-red-300',
  },
  moderate: {
    label: 'Precaución',
    cardBorder: 'border-risk-moderate/45 bg-risk-moderate/5',
    badgeClass: 'bg-risk-moderate/15 text-risk-moderate ring-1 ring-risk-moderate/35',
    iconClass: 'text-risk-moderate',
  },
  low: {
    label: 'Lluvia probable',
    cardBorder: 'border-sky-500/35 bg-surface-card/80',
    badgeClass: 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30',
    iconClass: 'text-sky-300',
  },
  none: {
    label: 'Estable',
    cardBorder: 'border-slate-800 bg-surface-card/70',
    badgeClass: 'bg-slate-800/80 text-slate-400 ring-1 ring-slate-700/70',
    iconClass: 'text-slate-300',
  },
};

function formatForecastDate(isoDate: string, index: number): {
  weekday: string;
  dayMonth: string;
} {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return { weekday: isoDate, dayMonth: '' };
  }

  const [year, month, day] = parts;
  const localDate = new Date(year, month - 1, day);

  const dayMonth = new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'short',
  }).format(localDate);

  if (index === 0) return { weekday: 'Hoy', dayMonth };
  if (index === 1) return { weekday: 'Mañana', dayMonth };

  const rawWeekday = new Intl.DateTimeFormat('es-MX', {
    weekday: 'short',
  }).format(localDate);

  const weekday = rawWeekday.charAt(0).toUpperCase() + rawWeekday.slice(1).replace(/\.$/, '');
  return { weekday, dayMonth };
}

function formatUpdatedTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function ForecastSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Cargando pronóstico meteorológico"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-xl border border-slate-800 bg-surface-card/60 p-4"
        >
          <div className="flex items-center justify-between">
            <div className="h-4 w-20 rounded bg-slate-700/70" />
            <div className="h-5 w-16 rounded-full bg-slate-700/60" />
          </div>
          <div className="mt-4 flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-slate-700/70" />
            <div className="space-y-2">
              <div className="h-4 w-24 rounded bg-slate-700/70" />
              <div className="h-3 w-16 rounded bg-slate-800" />
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-800/80 pt-3">
            <div className="h-8 rounded bg-slate-800/80" />
            <div className="h-8 rounded bg-slate-800/80" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ForecastCard({
  day,
  index,
}: {
  readonly day: DailyForecast;
  readonly index: number;
}) {
  const style = ALERT_STYLES[day.alertLevel];
  const { weekday, dayMonth } = formatForecastDate(day.date, index);

  return (
    <article
      className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${style.cardBorder}`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-100">{weekday}</h3>
            <p className="text-xs text-slate-400">{dayMonth}</p>
          </div>
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${style.badgeClass}`}
          >
            {style.label}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-deep/70 ${style.iconClass}`}
          >
            <WeatherIcon condition={day.condition} className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-100">
              {day.conditionLabel}
            </p>
            <p className="font-mono text-xs text-slate-300">
              <span className="font-semibold text-slate-100">{day.tempMax}°</span>
              {' / '}
              <span className="text-slate-400">{day.tempMin}°C</span>
            </p>
          </div>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-800/80 pt-3 text-xs">
        <div className="rounded-lg bg-surface-deep/50 px-2.5 py-1.5">
          <dt className="text-[11px] text-slate-400">Lluvia</dt>
          <dd className="mt-0.5 font-mono font-semibold text-slate-100">
            {day.precipitationProbability}% · {day.precipitationMm} mm
          </dd>
        </div>
        <div className="rounded-lg bg-surface-deep/50 px-2.5 py-1.5">
          <dt className="text-[11px] text-slate-400">Viento / rachas</dt>
          <dd className="mt-0.5 font-mono font-semibold text-slate-100">
            {day.windSpeedMaxKmh}–{day.windGustsMaxKmh} km/h
          </dd>
        </div>
      </dl>
    </article>
  );
}

export function WeatherForecast() {
  const [state, setState] = useState<FetchState>({ status: 'loading' });
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });

    getEnsenadaForecast({ signal: controller.signal, forecastDays: 8 })
      .then((response) => {
        if (!controller.signal.aborted) {
          setState({ status: 'success', response });
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message =
          error instanceof Error
            ? error.message
            : 'No fue posible obtener el pronóstico meteorológico.';
        setState({ status: 'error', message });
      });

    return () => controller.abort();
  }, [retryCount]);

  const handleRetry = () => {
    setRetryCount((prev) => prev + 1);
  };

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-risk-moderate">
            Pronóstico en vivo · 8 días
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-100 sm:text-3xl">
            Lluvia y viento en Ensenada
          </h2>
          <p className="mt-2 text-sm text-slate-300 sm:text-base">
            Precipitación acumulada, probabilidad de lluvia y rachas de viento consultadas en
            tiempo real.
          </p>
        </div>

        {state.status === 'success' && (
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span>
              Actualizado: <strong className="font-medium text-slate-300">{formatUpdatedTime(state.response.meta.fetchedAt)}</strong>
            </span>
            <button
              type="button"
              onClick={handleRetry}
              className="rounded-lg border border-slate-700 bg-surface-card px-2.5 py-1.5 font-semibold text-slate-200 transition-colors hover:border-slate-500 hover:text-slate-100"
            >
              Actualizar
            </button>
          </div>
        )}
      </div>

      {state.status === 'loading' && <ForecastSkeleton />}

      {state.status === 'error' && (
        <div
          role="alert"
          className="rounded-xl border border-risk-high/40 bg-risk-high/10 p-5 text-sm text-slate-200"
        >
          <p className="font-semibold text-red-300">
            No se pudo cargar el pronóstico en este momento
          </p>
          <p className="mt-1 text-slate-300">{state.message}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-4 inline-flex items-center rounded-lg bg-surface-card px-3.5 py-2 text-xs font-semibold text-slate-100 ring-1 ring-slate-700 transition-colors hover:bg-slate-800"
          >
            Reintentar consulta
          </button>
        </div>
      )}

      {state.status === 'success' && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {state.response.data.map((day, index) => (
              <ForecastCard key={day.date} day={day} index={index} />
            ))}
          </div>

          <p className="mt-4 text-xs text-slate-400">
            Fuente:{' '}
            <a
              href={state.response.meta.attributionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-300 underline decoration-slate-600 underline-offset-2 transition-colors hover:text-risk-moderate"
            >
              {state.response.meta.provider}
            </a>{' '}
            · Zona horaria: {state.response.meta.timezone}
          </p>
        </>
      )}
    </div>
  );
}