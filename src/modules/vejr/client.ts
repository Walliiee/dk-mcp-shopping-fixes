/**
 * Danish weather forecast powered by DMI's official Harmonie model via Open-Meteo (`dmi_seamless`).
 * Free, zero API key, zero PII — safe for local and hosted read-only mode.
 */

import { AdresserClient } from '../adresser/client.js';

const ENDPOINT = 'https://api.open-meteo.com/v1/forecast';

const DK_CITIES: Record<string, { name: string; lat: number; lon: number }> = {
  københavn: { name: 'København', lat: 55.6761, lon: 12.5683 },
  copenhagen: { name: 'København', lat: 55.6761, lon: 12.5683 },
  aarhus: { name: 'Aarhus', lat: 56.1629, lon: 10.2039 },
  århus: { name: 'Aarhus', lat: 56.1629, lon: 10.2039 },
  odense: { name: 'Odense', lat: 55.4038, lon: 10.4024 },
  aalborg: { name: 'Aalborg', lat: 57.0488, lon: 9.9217 },
  ålborg: { name: 'Aalborg', lat: 57.0488, lon: 9.9217 },
  esbjerg: { name: 'Esbjerg', lat: 55.4765, lon: 8.4594 },
  roskilde: { name: 'Roskilde', lat: 55.6415, lon: 12.0804 },
  vejle: { name: 'Vejle', lat: 55.7093, lon: 9.5357 },
  kolding: { name: 'Kolding', lat: 55.4904, lon: 9.4722 },
  horsens: { name: 'Horsens', lat: 55.8607, lon: 9.8503 },
  randers: { name: 'Randers', lat: 56.4607, lon: 10.0364 },
  herning: { name: 'Herning', lat: 56.1393, lon: 8.9738 },
  silkeborg: { name: 'Silkeborg', lat: 56.1697, lon: 9.5451 },
  helsingør: { name: 'Helsingør', lat: 56.0361, lon: 12.6136 },
  bornholm: { name: 'Rønne (Bornholm)', lat: 55.1009, lon: 14.7066 },
};

const WMO: Record<number, string> = {
  0: 'Klart vejr',
  1: 'Mest klart',
  2: 'Delvist skyet',
  3: 'Overskyet',
  45: 'Tåge',
  48: 'Rimtåge',
  51: 'Let finregn',
  53: 'Finregn',
  55: 'Tæt finregn',
  61: 'Let regn',
  63: 'Regn',
  65: 'Kraftig regn',
  71: 'Let sne',
  73: 'Sne',
  75: 'Kraftig sne',
  80: 'Regnbyger',
  81: 'Kraftige byger',
  82: 'Skybrud',
  95: 'Tordenvejr',
};

export interface WeatherForecast {
  place: string;
  lat: number;
  lon: number;
  current?: {
    time: string;
    tempC: number;
    feelsLikeC?: number;
    windMs: number;
    precipMm: number;
    condition: string;
  };
  daily: {
    date: string;
    minC: number;
    maxC: number;
    precipMm: number;
    maxWindMs: number;
    condition: string;
  }[];
}

export class VejrClient {
  constructor(
    private readonly fetchImpl: typeof fetch = fetch,
    private readonly adresser: AdresserClient = new AdresserClient(fetchImpl),
  ) {}

  async resolvePlace(place: string): Promise<{ name: string; lat: number; lon: number }> {
    const key = place.trim().toLowerCase();
    const known = DK_CITIES[key];
    if (known) return known;

    const hits = await this.adresser.search(place, 5);
    const withHn = hits.find((h) => h.husnummerId);
    if (withHn?.husnummerId) {
      const details = await this.adresser.houseNumber(withHn.husnummerId);
      if (details.wgs84) {
        return { name: details.label || withHn.titel, lat: details.wgs84.lat, lon: details.wgs84.lon };
      }
    }
    throw new Error(`Could not resolve Danish location "${place}". Try a Danish city name or full address.`);
  }

  async forecast(place: string, days = 3): Promise<WeatherForecast> {
    const loc = await this.resolvePlace(place);
    const qs = new URLSearchParams({
      latitude: String(loc.lat),
      longitude: String(loc.lon),
      models: 'dmi_seamless',
      timezone: 'Europe/Copenhagen',
      wind_speed_unit: 'ms',
      forecast_days: String(Math.min(Math.max(days, 1), 7)),
      current: 'temperature_2m,apparent_temperature,precipitation,wind_speed_10m,weather_code',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max',
    });
    const res = await this.fetchImpl(`${ENDPOINT}?${qs}`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) throw new Error(`DMI/Open-Meteo answered HTTP ${res.status}`);
    const data = (await res.json()) as {
      current?: {
        time: string;
        temperature_2m: number;
        apparent_temperature?: number;
        precipitation?: number;
        wind_speed_10m: number;
        weather_code: number;
      };
      daily?: {
        time: string[];
        weather_code: number[];
        temperature_2m_max: number[];
        temperature_2m_min: number[];
        precipitation_sum: number[];
        wind_speed_10m_max: number[];
      };
    };

    const daily = (data.daily?.time ?? []).map((date, i) => ({
      date,
      minC: data.daily!.temperature_2m_min[i] ?? 0,
      maxC: data.daily!.temperature_2m_max[i] ?? 0,
      precipMm: data.daily!.precipitation_sum[i] ?? 0,
      maxWindMs: data.daily!.wind_speed_10m_max[i] ?? 0,
      condition: WMO[data.daily!.weather_code[i] ?? -1] ?? `WMO ${data.daily!.weather_code[i]}`,
    }));

    return {
      place: loc.name,
      lat: loc.lat,
      lon: loc.lon,
      current: data.current
        ? {
            time: data.current.time,
            tempC: data.current.temperature_2m,
            feelsLikeC: data.current.apparent_temperature,
            windMs: data.current.wind_speed_10m,
            precipMm: data.current.precipitation ?? 0,
            condition: WMO[data.current.weather_code] ?? `WMO ${data.current.weather_code}`,
          }
        : undefined,
      daily,
    };
  }
}

export function renderForecast(f: WeatherForecast): string {
  const lines = [`DMI Harmonie forecast for ${f.place} (${f.lat}, ${f.lon}):`];
  if (f.current) {
    lines.push(
      `Now (${f.current.time}): ${f.current.tempC}°C` +
        (f.current.feelsLikeC !== undefined ? ` (feels like ${f.current.feelsLikeC}°C)` : '') +
        ` | ${f.current.condition} | Wind ${f.current.windMs} m/s | Rain ${f.current.precipMm} mm`,
    );
  }
  if (f.daily.length) {
    lines.push('', 'Daily:');
    for (const d of f.daily) {
      lines.push(`- ${d.date}: ${d.minC}..${d.maxC}°C | ${d.condition} | Rain ${d.precipMm} mm | Max wind ${d.maxWindMs} m/s`);
    }
  }
  return lines.join('\n');
}
