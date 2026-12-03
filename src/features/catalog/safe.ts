import "server-only";
import { CatalogUnavailableError } from "./jamendo";

/** Runs a catalog call and returns null instead of throwing when Jamendo is unavailable. */
export async function safeCatalog<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch (error) {
    if (error instanceof CatalogUnavailableError) return null;
    throw error;
  }
}
