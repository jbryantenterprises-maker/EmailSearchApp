import { useState } from "react";
import { Upload, Download } from "lucide-react";
import { importFromJSONL, exportToJSONL } from "@/lib/db/migrations";
import { getDatabase } from "@/lib/db/sql";

interface HeaderProps {
  totalCount: number;
  page: number;
  pageSize: number;
}

export function Header({ totalCount, page, pageSize }: HeaderProps) {
  const [isImporting, setIsImporting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const start = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(totalCount, page * pageSize);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setImportStatus("Importing...");

    try {
      const db = getDatabase();
      if (!db) {
        throw new Error("Database not initialized");
      }

      const result = await importFromJSONL(db, file);

      if (result.imported > 0) {
        setImportStatus(`✓ Imported ${result.imported} emails`);
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      } else {
        setImportStatus(`✗ No emails imported`);
      }
    } catch (error) {
      console.error("Import failed:", error);
      setImportStatus("✗ Import failed: " + (error instanceof Error ? error.message : "Unknown error"));
    } finally {
      setIsImporting(false);
      // Clear the file input
      e.target.value = "";
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    setImportStatus("Exporting...");

    try {
      const db = getDatabase();
      if (!db) {
        throw new Error("Database not initialized");
      }

      const jsonl = exportToJSONL(db);

      // Create a blob and download
      const blob = new Blob([jsonl], { type: 'application/jsonl+json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `emails_export_${new Date().toISOString().slice(0, 10)}.jsonl`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      const lines = jsonl.split('\n').filter(line => line.trim()).length;
      setImportStatus(`✓ Exported ${lines} emails`);
      setTimeout(() => setImportStatus(null), 3000);
    } catch (error) {
      console.error("Export failed:", error);
      setImportStatus("✗ Export failed: " + (error instanceof Error ? error.message : "Unknown error"));
      setTimeout(() => setImportStatus(null), 3000);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <header className="border-b border-border bg-card px-10 py-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Email Search Dashboard
          </h1>
          <p className="text-base text-muted-foreground mt-2">
            Showing {start}-{end} of {totalCount} emails
          </p>
        </div>

        <div className="flex items-center gap-4">
          {importStatus && (
            <span className={`text-base ${importStatus.startsWith("✓") ? "text-green-600" : "text-red-600"}`}>
              {importStatus}
            </span>
          )}

          <button
            onClick={handleExport}
            disabled={isExporting || isImporting}
            className="inline-flex items-center gap-2 px-5 py-3 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-lg"
          >
            <Download className="h-5 w-5" />
            <span>{isExporting ? "Exporting..." : "Export JSONL"}</span>
          </button>

          <label className="cursor-pointer inline-flex items-center gap-2 px-5 py-3 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-lg">
            <Upload className="h-5 w-5" />
            <span>{isImporting ? "Importing..." : "Import JSONL"}</span>
            <input
              type="file"
              accept=".jsonl"
              onChange={handleImport}
              disabled={isImporting || isExporting}
              className="hidden"
            />
          </label>
        </div>
      </div>
    </header>
  );
}
