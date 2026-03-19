export const env = {
  NODE_ENV: process.env.NODE_ENV ?? "development",
  DATABASE_URL:
    process.env.DATABASE_URL ??
    "postgresql://postgres:postgres@localhost:5432/smart_closet_ai?schema=public",
  AUTH_SECRET: process.env.AUTH_SECRET ?? "dev-secret-change-me-before-production",
  AUTH_URL: process.env.AUTH_URL ?? "http://localhost:3000",
  DEMO_USER_EMAIL: process.env.DEMO_USER_EMAIL ?? "demo@smartcloset.ai",
  DEMO_USER_PASSWORD: process.env.DEMO_USER_PASSWORD ?? "ChangeMe123!",
  STORAGE_PROVIDER: process.env.STORAGE_PROVIDER ?? "local",
  WARDROBE_IMAGE_MAX_BYTES: Number(process.env.WARDROBE_IMAGE_MAX_BYTES ?? "5242880"),
  CLOTHING_TAGGER_PROVIDER: process.env.CLOTHING_TAGGER_PROVIDER ?? "mock",
  LOOK_REVIEW_PROVIDER: process.env.LOOK_REVIEW_PROVIDER ?? "mock",
  WEATHER_PROVIDER: process.env.WEATHER_PROVIDER ?? "mock",
  WEATHER_FALLBACK_PROVIDER: process.env.WEATHER_FALLBACK_PROVIDER ?? "mock",
  WEATHER_CACHE_TTL_SECONDS: Number(process.env.WEATHER_CACHE_TTL_SECONDS ?? "1800"),
};
