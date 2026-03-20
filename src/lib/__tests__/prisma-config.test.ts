import { describe, expect, it } from "vitest";
import { applyPrismaRuntimeEnvDefaults, resolveDatabaseUrl } from "@/lib/prisma-config";

describe("prisma runtime config", () => {
  it("resolves the existing DATABASE_URL first", () => {
    const processEnv: NodeJS.ProcessEnv = {
      NODE_ENV: "test",
      DATABASE_URL: "postgresql://custom-user:custom-pass@localhost:5432/custom_db?schema=public",
    };

    expect(resolveDatabaseUrl(processEnv)).toBe(processEnv.DATABASE_URL);
  });

  it("applies the default DATABASE_URL when one is missing", () => {
    const processEnv: NodeJS.ProcessEnv = {
      NODE_ENV: "test",
    };

    applyPrismaRuntimeEnvDefaults(processEnv);

    expect(processEnv.DATABASE_URL).toBe(
      "postgresql://postgres:postgres@localhost:5432/smart_closet_ai?schema=public",
    );
  });
});
