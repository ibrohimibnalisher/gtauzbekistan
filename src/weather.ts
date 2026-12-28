/** The weather over the city: what it does to the road and to the light, and what it is in Tashkent now. */
export type Weather = 'clear' | 'cloudy' | 'rain' | 'snow' | 'fog';
/** What the player picks: a weather, or Tashkent's own. */
export type WeatherChoice = 'real' | 'clear' | 'rain' | 'snow' | 'fog';
/**
 * `grip`: share of the tyres' grip that is left. `cloud`: how much of the sky is covered. `haze`: added to the density
 * of the fog. `wet` and `snow`: how much of it lies on the ground. `drops`: how thickly it falls. All but the haze from 0 to 1.
 */
export const WEATHER: Record<Weather, { grip: number; cloud: number; haze: number; wet: number; snow: number; drops: number }> = {
  clear: { grip: 1, cloud: 0, haze: 0, wet: 0, snow: 0, drops: 0 },
  cloudy: { grip: 1, cloud: 0.75, haze: 0.0002, wet: 0, snow: 0, drops: 0 },
  rain: { grip: 0.8, cloud: 1, haze: 0.0012, wet: 1, snow: 0, drops: 1 },
  snow: { grip: 0.62, cloud: 0.95, haze: 0.0022, wet: 0.3, snow: 1, drops: 1 },
  fog: { grip: 0.95, cloud: 0.8, haze: 0.0105, wet: 0.25, snow: 0, drops: 0 },
};

/** Our weather for a WMO code, as Open-Meteo gives it, and the share of the sky under cloud in per cent. */
export function weatherOf(code: number, cloudCover: number): Weather {
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 51) return 'rain';
  if (code === 45 || code === 48) return 'fog';
  return cloudCover >= 60 ? 'cloudy' : 'clear';
}
export const FORECAST = 'https://api.open-meteo.com/v1/forecast?latitude=41.31&longitude=69.28&current=weather_code,cloud_cover';
/** The weather in Tashkent now; null when it cannot be had. The wait is long because it also counts the seconds in which a slow computer is busy building the city. */
export async function tashkentWeather(get: typeof fetch = (...a) => fetch(...a)): Promise<Weather | null> {
  try {
    const r = await get(FORECAST, { signal: AbortSignal.timeout(30000), referrerPolicy: 'no-referrer' }); if (!r.ok) return null;
    const { weather_code: code, cloud_cover: cover } = (await r.json()).current; return Number.isFinite(code) && Number.isFinite(cover) ? weatherOf(code, cover) : null;
  } catch { return null; }
}
