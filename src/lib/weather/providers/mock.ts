import type { WeatherLookupInput, WeatherProvider, WeatherSnapshot } from "@/lib/weather/types";

function hashCity(city: string) {
  return city
    .trim()
    .toLowerCase()
    .split("")
    .reduce((total, character) => total + character.charCodeAt(0), 0);
}

function inferSeason(today = new Date()) {
  const month = today.getMonth() + 1;

  if (month >= 3 && month <= 6) {
    return "summer";
  }

  if (month >= 7 && month <= 9) {
    return "monsoon";
  }

  if (month >= 10 && month <= 11) {
    return "autumn";
  }

  return "winter";
}

export class MockWeatherProvider implements WeatherProvider {
  name = "mock";

  async getCurrentWeather(input: WeatherLookupInput): Promise<WeatherSnapshot> {
    const cityHash = hashCity(input.city);
    const season = inferSeason();
    const variant = cityHash % 4;

    const conditionsBySeason = {
      summer: [
        { temperatureC: 32, condition: "warm", precipitation: false },
        { temperatureC: 34, condition: "sunny", precipitation: false },
        { temperatureC: 30, condition: "humid", precipitation: false },
        { temperatureC: 29, condition: "breezy", precipitation: false },
      ],
      monsoon: [
        { temperatureC: 27, condition: "rainy", precipitation: true },
        { temperatureC: 26, condition: "showers", precipitation: true },
        { temperatureC: 25, condition: "cloudy", precipitation: true },
        { temperatureC: 28, condition: "humid", precipitation: true },
      ],
      autumn: [
        { temperatureC: 24, condition: "mild", precipitation: false },
        { temperatureC: 23, condition: "clear", precipitation: false },
        { temperatureC: 22, condition: "breezy", precipitation: false },
        { temperatureC: 25, condition: "warm", precipitation: false },
      ],
      winter: [
        { temperatureC: 17, condition: "cool", precipitation: false },
        { temperatureC: 15, condition: "crisp", precipitation: false },
        { temperatureC: 19, condition: "clear", precipitation: false },
        { temperatureC: 16, condition: "overcast", precipitation: false },
      ],
    } as const;

    const base = conditionsBySeason[season][variant];

    return {
      city: input.city,
      temperatureC: base.temperatureC,
      condition: base.condition,
      precipitation: base.precipitation,
      fetchedAt: new Date(),
      provider: this.name,
      stale: false,
    };
  }
}

