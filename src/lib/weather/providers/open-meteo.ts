import type { WeatherLookupInput, WeatherProvider, WeatherSnapshot } from "@/lib/weather/types";

type OpenMeteoGeocodeResponse = {
  results?: Array<{
    latitude: number;
    longitude: number;
    name: string;
  }>;
};

type OpenMeteoForecastResponse = {
  current?: {
    temperature_2m?: number;
    weather_code?: number;
    rain?: number;
    showers?: number;
  };
};

function getWeatherCondition(weatherCode: number | undefined) {
  if (weatherCode == null) {
    return "unknown";
  }

  if ([61, 63, 65, 80, 81, 82].includes(weatherCode)) {
    return "rainy";
  }

  if ([0, 1].includes(weatherCode)) {
    return "clear";
  }

  if ([2, 3, 45, 48].includes(weatherCode)) {
    return "cloudy";
  }

  if ([51, 53, 55].includes(weatherCode)) {
    return "drizzle";
  }

  if ([71, 73, 75].includes(weatherCode)) {
    return "cold";
  }

  return "mixed";
}

export class OpenMeteoWeatherProvider implements WeatherProvider {
  name = "open-meteo";

  async getCurrentWeather(input: WeatherLookupInput): Promise<WeatherSnapshot> {
    const geocodeUrl = new URL("https://geocoding-api.open-meteo.com/v1/search");
    geocodeUrl.searchParams.set("name", input.city);
    geocodeUrl.searchParams.set("count", "1");

    const geocodeResponse = await fetch(geocodeUrl, {
      cache: "no-store",
    });

    if (!geocodeResponse.ok) {
      throw new Error("Weather geocoding failed.");
    }

    const geocodeJson = (await geocodeResponse.json()) as OpenMeteoGeocodeResponse;
    const location = geocodeJson.results?.[0];

    if (!location) {
      throw new Error("No weather location match found.");
    }

    const forecastUrl = new URL("https://api.open-meteo.com/v1/forecast");
    forecastUrl.searchParams.set("latitude", String(location.latitude));
    forecastUrl.searchParams.set("longitude", String(location.longitude));
    forecastUrl.searchParams.set("current", "temperature_2m,weather_code,rain,showers");

    const forecastResponse = await fetch(forecastUrl, {
      cache: "no-store",
    });

    if (!forecastResponse.ok) {
      throw new Error("Weather forecast request failed.");
    }

    const forecastJson = (await forecastResponse.json()) as OpenMeteoForecastResponse;
    const current = forecastJson.current;

    if (!current) {
      throw new Error("Weather forecast was empty.");
    }

    return {
      city: location.name,
      temperatureC: current.temperature_2m ?? null,
      condition: getWeatherCondition(current.weather_code),
      precipitation: Boolean((current.rain ?? 0) > 0 || (current.showers ?? 0) > 0),
      fetchedAt: new Date(),
      provider: this.name,
      stale: false,
    };
  }
}

