import { useState, useEffect } from "react";
import { loadDatabase, getDatabase, getDatabaseStats } from "@/lib/db/sql";

/**
 * Initialize database on app start
 * Returns loading state and any error
 */
export function useDbInitialization() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Prevent multiple initializations
    if (getDatabase()) {
      console.log('[DB Init] Database already initialized, skipping');
      setIsInitialized(true);
      setIsLoading(false);
      return;
    }

    async function init() {
      try {
        setIsLoading(true);
        console.log('[DB Init] Starting database initialization...');
        await loadDatabase();
        console.log('[DB Init] Database loaded successfully');

        // Log database stats
        const stats = getDatabaseStats();
        console.log('[DB Init] Database stats:', stats);

        if (stats.emailCount === 0) {
          console.warn('[DB Init] WARNING: Database has 0 emails!');
        } else {
          console.log(`[DB Init] Database contains ${stats.emailCount} emails`);
        }

        setIsInitialized(true);
      } catch (err) {
        console.error("Failed to initialize database:", err);
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setIsLoading(false);
      }
    }

    init();
  }, []);

  return { isInitialized, isLoading, error };
}
