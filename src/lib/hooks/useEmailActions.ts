import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getDatabase, persistDatabase } from "@/lib/db/sql";
import { updateEmail, deleteEmail, getEmailById } from "@/lib/db/queries";
import { Email, EmailEdit } from "@/types/email";
import { parseJelCodes } from "@/lib/utils/jsonUtils";

/**
 * Email actions hook for edit/delete operations
 * Uses mutations with optimistic updates
 */
export function useEmailActions() {
  const queryClient = useQueryClient();

  const saveMutation = useMutation({
    mutationFn: async ({ id, nature, jelCodes }: EmailEdit) => {
      const db = getDatabase();
      if (!db) {
        throw new Error("Database not initialized");
      }

      const jelList = parseJelCodes(jelCodes);
      updateEmail(db, id, nature, jelList);
      await persistDatabase();

      return { id, nature, jelCodes: jelList };
    },
    onSuccess: () => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ["emails"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const db = getDatabase();
      if (!db) {
        throw new Error("Database not initialized");
      }

      deleteEmail(db, id);
      await persistDatabase();

      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["emails"] });
    },
  });

  const getEmailMutation = useMutation({
    mutationFn: async (id: number): Promise<Email | null> => {
      const db = getDatabase();
      if (!db) {
        throw new Error("Database not initialized");
      }

      return getEmailById(db, id);
    },
  });

  return {
    saveEmail: saveMutation.mutate,
    isSaving: saveMutation.isPending,
    saveError: saveMutation.error,

    deleteEmail: deleteMutation.mutate,
    isDeleting: deleteMutation.isPending,
    deleteError: deleteMutation.error,

    getEmail: getEmailMutation.mutate,
    isLoadingEmail: getEmailMutation.isPending,
  };
}
