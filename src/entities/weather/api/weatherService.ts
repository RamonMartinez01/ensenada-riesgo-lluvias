import {
  adaptOpenMeteoResponse,
  type OpenMeteoRawResponse,
} from './openMeteoAdapter';
import type { WeatherForecastResponse } from '../model/types';

const OPEN_METEO_ENDPOINT = 'https://api.open-meteo.com/v1/forecast';
const ENSENADA_COORDS = {
  lat: 31.8667,
  lng: -116.5964,
} as const;

const DAILY_FIELDS = [
  'weather_code',
  'temperature_2m_max',
  'temperature_2m_min',
  'precipitation_sum',
  'precipitation_probability_max',
  'wind_speed_10m_max',
  'wind_gusts_10m_max',
].join(',');

const REQUEST_TIMEOUT_MS = 8000;

export interface FetchForecastOptions {
  readonly signal?: AbortSignal;
  readonly forecastDays?: number;
}

function isValidOpenMeteoResponse(
  payload: unknown,
): payload is OpenMeteoRawResponse {
  if (typeof payload !== 'object' || payload === null) return false;
  const candidate = payload as Partial<OpenMeteoRawResponse>;
  return (
    typeof candidate.timezone === 'string' &&
    typeof candidate.daily === 'object' &&
    candidate.daily !== null &&
    Array.isArray(candidate.daily.time)
  );
}

export async function getEnsenadaForecast(
  options: FetchForecastOptions = {},
): Promise<WeatherForecastResponse> {
  const { signal: externalSignal, forecastDays = 8 } = options;

  const params = new URLSearchParams({
    latitude: String(ENSENADA_COORDS.lat),
    longitude: String(ENSENADA_COORDS.lng),
    daily: DAILY_FIELDS,
    timezone: 'America/Tijuana',
    forecast_days: String(forecastDays),
  });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutId);
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  try {
    const response = await fetch(`${OPEN_METEO_ENDPOINT}?${params.toString()}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error(
        `Error al consultar Open-Meteo (HTTP ${response.status}).`,
      );
    }

    const payload: unknown = await response.json();

    if (!isValidOpenMeteoResponse(payload)) {
      throw new Error('La respuesta del servicio meteorológico no tiene el formato esperado.');
    }

    return adaptOpenMeteoResponse(payload);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error(
        'La consulta del pronóstico excedió el tiempo de espera o fue cancelada.',
      );
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}