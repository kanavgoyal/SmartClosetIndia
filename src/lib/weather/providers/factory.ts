import { MockWeatherProvider } from "@/lib/weather/providers/mock";
import { OpenMeteoWeatherProvider } from "@/lib/weather/providers/open-meteo";
import type { WeatherProvider } from "@/lib/weather/types";

export type WeatherProviderName = "mock" | "open-meteo" | "none";

export function createWeatherProvider(name: string): WeatherProvider | null {
  switch (name as WeatherProviderName) {
    case "open-meteo":
      return new OpenMeteoWeatherProvider();
    case "none":
      return null;
    case "mock":
    default:
      return new MockWeatherProvider();
  }
}
