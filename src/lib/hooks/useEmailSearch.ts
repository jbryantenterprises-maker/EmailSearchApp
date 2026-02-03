import { useQuery } from "@tanstack/react-query";
import { getDatabase } from "@/lib/db/sql";
import { executeSearch } from "@/lib/db/queries";
import { SearchFilters } from "@/types/filters";
import { Email } from "@/types/email";

interface EmailSearchResult {
  emails: Email[];
  totalCount: number;
  totalPages: number;
}

/**
 * Main search hook using TanStack Query
 * Handles filter state, pagination, and caching
 */
export function useEmailSearch(filters: SearchFilters, page: number) {
  return useQuery<EmailSearchResult, Error>({
    queryKey: ["emails", filters, page],
    queryFn: async () => {
      const db = getDatabase();
      if (!db) {
        throw new Error("Database not initialized");
      }

      return executeSearch(db, filters, page);
    },
    enabled: getDatabase() !== null,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}
