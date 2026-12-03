import type {
  DailyForecast,
  RainAlertLevel,
  WeatherCondition,
  WeatherForecastResponse,
} from '../model/types';

export interface OpenMeteoRawResponse {
  readonly timezone: string;
  readonly daily: {
    readonly time: readonly string[];
    readonly weather_code: readonly (number | null)[];
    readonly temperature_2m_max: readonly (number | null)[];
    readonly temperature_2m_min: readonly (number | null)[];
    readonly precipitation_sum: readonly (number | null)[];
    readonly precipitation_probability_max: readonly (number | null)[];
    readonly wind_speed_10m_max: readonly (number | null)[];
    readonly wind_gusts_10m_max: readonly (number | null)[];
  };
}

interface ConditionMapping {
  readonly condition: WeatherCondition;
  readonly label: string;
}

function mapWmoCode(code: number | null): ConditionMapping {
  if (code === null) {
    return { condition: 'unknown', label: 'Sin datos' };
  }

  if (code === 0) return { condition: 'clear', label: 'Despejado' };
  if (code === 1 || code === 2) {
    return { condition: 'partly-cloudy', label: 'Parcialmente nublado' };
  }
  if (code === 3) return { condition: 'cloudy', label: 'Nublado' };
  if (code === 45 || code === 48) return { condition: 'fog', label: 'Niebla' };
  if (code >= 51 && code <= 57) {
    return { condition: 'drizzle', label: 'Llovizna' };
  }
  if (code === 61 || code === 63 || code === 80 || code === 81) {
    return { condition: 'rain', label: 'Lluvia' };
  }
  if (code === 65 || code === 66 || code === 67 || code === 82) {
    return { condition: 'heavy-rain', label: 'Lluvia fuerte' };
  }
  if (code >= 95 && code <= 99) {
    return { condition: 'storm', label: 'Tormenta eléctrica' };
  }

  return { condition: 'unknown', label: 'Variable' };
}

function calculateAlertLevel(
  precipitationMm: number,
  precipitationProbability: number,
  windGustsMaxKmh: number,
): RainAlertLevel {
  if (precipitationMm >= 15 || windGustsMaxKmh >= 50) {
    return 'high';
  }
  if (precipitationMm >= 5 || windGustsMaxKmh >= 35) {
    return 'moderate';
  }
  if (precipitationMm >= 0.5 || precipitationProbability >= 40) {
    return 'low';
  }
  return 'none';
}

export function adaptOpenMeteoResponse(
  raw: OpenMeteoRawResponse,
): WeatherForecastResponse {
  const { daily } = raw;

  const data: DailyForecast[] = daily.time.map((date, index) => {
    const wmoCode = daily.weather_code[index] ?? null;
    const { condition, label } = mapWmoCode(wmoCode);

    const precipitationMm = Number((daily.precipitation_sum[index] ?? 0).toFixed(1));
    const precipitationProbability = Math.round(
      daily.precipitation_probability_max[index] ?? 0,
    );
    const tempMax = Math.round(daily.temperature_2m_max[index] ?? 0);
    const tempMin = Math.round(daily.temperature_2m_min[index] ?? 0);
    const windSpeedMaxKmh = Math.round(daily.wind_speed_10m_max[index] ?? 0);
    const windGustsMaxKmh = Math.round(daily.wind_gusts_10m_max[index] ?? 0);

    return {
      date,
      condition,
      conditionLabel: label,
      precipitationProbability,
      precipitationMm,
      tempMax,
      tempMin,
      windSpeedMaxKmh,
      windGustsMaxKmh,
      alertLevel: calculateAlertLevel(
        precipitationMm,
        precipitationProbability,
        windGustsMaxKmh,
      ),
    };
  });

  return {
    data,
    meta: {
      city: 'Ensenada, B.C.',
      timezone: raw.timezone,
      fetchedAt: new Date().toISOString(),
      provider: 'Open-Meteo',
      attributionUrl: 'https://open-meteo.com/',
    },
  };
}