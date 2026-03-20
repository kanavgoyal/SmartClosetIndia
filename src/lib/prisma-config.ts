import { env } from "@/lib/env";

export function resolveDatabaseUrl(processEnv: NodeJS.ProcessEnv = process.env): string {
  return processEnv.DATABASE_URL ?? env.DATABASE_URL;
}

export function applyPrismaRuntimeEnvDefaults(processEnv: NodeJS.ProcessEnv = process.env): void {
  processEnv.DATABASE_URL ??= resolveDatabaseUrl(processEnv);
}
