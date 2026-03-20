export function getDatabaseErrorMessage(error: unknown, fallbackMessage: string): string {
  if (!(error instanceof Error)) {
    return fallbackMessage;
  }

  const normalizedMessage = error.message.toLowerCase();

  if (normalizedMessage.includes("environment variable not found: database_url")) {
    return "Database is not configured. Set DATABASE_URL in your local environment.";
  }

  if (
    normalizedMessage.includes("can't reach database server") ||
    normalizedMessage.includes("failed to connect") ||
    normalizedMessage.includes("connection refused")
  ) {
    return "Database is unavailable right now. Check DATABASE_URL and make sure PostgreSQL is running.";
  }

  return fallbackMessage;
}
