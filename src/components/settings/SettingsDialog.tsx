import { useState } from "react";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Upload, Trash2 } from "lucide-react";
import { importFromJSONL } from "@/lib/db/migrations";
import { getDatabase, persistDatabase, resetDatabase } from "@/lib/db/sql";

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportComplete: () => void;
}

export function SettingsDialog({
  open,
  onOpenChange,
  onImportComplete,
}: SettingsDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    imported: number;
    errors: number;
  } | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setImportResult(null);
    }
  };

  const handleImport = async () => {
    if (!file) return;

    setIsImporting(true);
    try {
      const db = getDatabase();
      if (!db) {
        throw new Error("Database not initialized");
      }

      console.log("Starting JSONL import...");
      const result = await importFromJSONL(db, file);
      console.log("Import result:", result);

      console.log("Persisting database...");
      const persistedCount = await persistDatabase();
      console.log("Database persisted with", persistedCount, "emails");

      // Verify the persisted count matches the imported count
      if (persistedCount !== result.imported) {
        throw new Error(
          `Verification failed: imported ${result.imported} emails but persisted ${persistedCount}`
        );
      }

      setImportResult(result);

      // Only reload if import was successful
      if (result.imported > 0) {
        console.log("Import successful, reloading page...");
        alert(`Successfully imported ${result.imported} emails. Reloading...`);
        onImportComplete();
      } else {
        alert("No emails were imported. Please check your file format.");
      }
    } catch (error) {
      console.error("Import failed:", error);
      alert("Import failed: " + (error instanceof Error ? error.message : "Unknown error"));
    } finally {
      setIsImporting(false);
    }
  };

  const handleResetDatabase = async () => {
    if (!confirm("Are you sure you want to reset the database? This will clear all imported data and reload the original database.")) {
      return;
    }

    try {
      console.log("Resetting database...");
      await resetDatabase();
      alert("Database reset successfully. Reloading...");
      onImportComplete();
    } catch (error) {
      console.error("Reset failed:", error);
      alert("Reset failed: " + (error instanceof Error ? error.message : "Unknown error"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader>
        <DialogTitle>Settings</DialogTitle>
      </DialogHeader>

      <DialogContent>
        <div className="space-y-4">
          <div>
            <Label htmlFor="import-file" className="font-bold mb-2 block">
              Import Data (JSONL):
            </Label>
            <p className="text-sm text-muted-foreground mb-2">
              Import a JSONL file to populate the database. This will overwrite
              existing data.
            </p>
            <Input
              id="import-file"
              type="file"
              accept=".jsonl"
              onChange={handleFileChange}
            />
            {file && (
              <p className="text-sm text-muted-foreground mt-2">
                Selected: {file.name}
              </p>
            )}
          </div>

          <div className="border-t pt-4">
            <Label className="font-bold mb-2 block">
              Database Management:
            </Label>
            <p className="text-sm text-muted-foreground mb-2">
              Reset the database to clear all imported data and start fresh with the original database.
            </p>
            <Button
              variant="destructive"
              onClick={handleResetDatabase}
              className="w-full"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Reset Database
            </Button>
          </div>

          {importResult && (
            <div className="bg-muted rounded-md p-3 text-sm">
              <p>Import complete:</p>
              <p>✓ Imported: {importResult.imported} emails</p>
              {importResult.errors > 0 && (
                <p>✗ Errors: {importResult.errors}</p>
              )}
            </div>
          )}
        </div>
      </DialogContent>

      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Close
        </Button>
        <Button
          onClick={handleImport}
          disabled={!file || isImporting}
        >
          <Upload className="h-4 w-4 mr-2" />
          {isImporting ? "Importing..." : "Import"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
