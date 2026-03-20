import { PrismaClient } from "@prisma/client";
import { applyPrismaRuntimeEnvDefaults, resolveDatabaseUrl } from "@/lib/prisma-config";

declare global {
  var prisma: PrismaClient | undefined;
}

applyPrismaRuntimeEnvDefaults();

export const db =
  global.prisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: resolveDatabaseUrl(),
      },
    },
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  global.prisma = db;
}
