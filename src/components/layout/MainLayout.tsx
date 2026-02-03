import { useState, useMemo, useEffect } from "react";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { SearchBar } from "../filters/SearchBar";
import { EmailList } from "../email/EmailList";
import { EmailDetail } from "../email/EmailDetail";
import { useDbInitialization } from "@/lib/hooks/useDbInitialization";
import { useEmailSearch } from "@/lib/hooks/useEmailSearch";
import { useEmailActions } from "@/lib/hooks/useEmailActions";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { initialFilters, SearchFilters } from "@/types/filters";
import { Email } from "@/types/email";
import { exportToCSV } from "@/lib/utils/exportUtils";

export function MainLayout() {
  // Database initialization
  const { isLoading: isDbLoading, error: dbError } = useDbInitialization();

  // Filter state
  const [filters, setFilters] = useState<SearchFilters>(initialFilters);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 300);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  // Detail modal state
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  // Email actions
  const { saveEmail, isSaving, deleteEmail, isDeleting } = useEmailActions();

  // Update filters with debounced search
  const activeFilters = useMemo(
    () => ({
      ...filters,
      searchQuery: debouncedSearch,
    }),
    [filters, debouncedSearch]
  );

  // Fetch emails
  const { data, isLoading, error } = useEmailSearch(activeFilters, currentPage);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [activeFilters]);

  // Loading state
  if (isDbLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg font-semibold mb-2">Loading Database...</div>
          <div className="text-sm text-muted-foreground">
            This may take a moment on first load
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (dbError) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center text-destructive">
          <div className="text-lg font-semibold mb-2">Database Error</div>
          <div className="text-sm">{dbError}</div>
        </div>
      </div>
    );
  }

  const totalCount = data?.totalCount ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const emails = data?.emails ?? [];

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value === "" ? null : value,
    }));
  };

  const handleViewDetails = (email: Email) => {
    setSelectedEmail(email);
    setDetailOpen(true);
  };

  const handleSave = (id: number, nature: string, jelCodes: string) => {
    saveEmail({ id, nature, jelCodes });
  };

  const handleDelete = (id: number) => {
    deleteEmail(id);
    setDetailOpen(false);
  };

  const handleExport = () => {
    exportToCSV(emails);
  };

  return (
    <div className="flex flex-col h-screen">
      <Header
        totalCount={totalCount}
        page={currentPage}
        pageSize={50}
      />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          filters={filters}
          onFilterChange={handleFilterChange}
          onExport={handleExport}
        />

        <main className="flex-1 flex flex-col overflow-hidden bg-background">
          <div className="p-8">
            <SearchBar value={searchQuery} onChange={setSearchQuery} />
          </div>

          {isLoading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-muted-foreground">Loading...</div>
            </div>
          ) : error ? (
            <div className="flex-1 flex items-center justify-center text-destructive">
              Error: {error.message}
            </div>
          ) : (
            <EmailList
              emails={emails}
              totalCount={totalCount}
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              onViewDetails={handleViewDetails}
            />
          )}
        </main>
      </div>

      <EmailDetail
        email={selectedEmail}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onSave={handleSave}
        onDelete={handleDelete}
        isSaving={isSaving}
        isDeleting={isDeleting}
      />
    </div>
  );
}
