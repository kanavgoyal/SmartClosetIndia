import { env } from "@/lib/env";
import { LocalImageStorageProvider } from "@/lib/storage/local";
import type { ImageStorageProvider } from "@/lib/storage/types";

let provider: ImageStorageProvider | null = null;

export function getImageStorageProvider(): ImageStorageProvider {
  if (provider) {
    return provider;
  }

  switch (env.STORAGE_PROVIDER) {
    case "local":
      provider = new LocalImageStorageProvider();
      return provider;
    default:
      throw new Error(`Unsupported storage provider: ${env.STORAGE_PROVIDER}`);
  }
}
