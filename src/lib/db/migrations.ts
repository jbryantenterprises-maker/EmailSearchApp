// Database migration and import/export functions
import { parseDateToJsonString } from "@/lib/utils/dateUtils";
import { saveJsonlData } from "@/lib/db/jsonlStore";

/**
 * Create the emails table if it doesn't exist
 */
export function createEmailsTable(db: any): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS emails (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email_id TEXT,
      nature TEXT,
      economics_related BOOLEAN,
      economics_category TEXT,
      rationale TEXT,
      confidence REAL,
      classification_method TEXT,
      date TEXT,
      parsed_date TIMESTAMP,
      email_content TEXT,
      headers TEXT
    )
  `);
}

/**
 * Import data from JSONL file
 * Matches Python migrate_to_sqlite.py logic
 */
export async function importFromJSONL(
  db: any,
  file: File
): Promise<{ imported: number; errors: number }> {
  console.log("[Import] Reading JSONL file:", file.name, "size:", file.size);
  const text = await file.text();
  const lines = text.split("\n").filter((line) => line.trim());
  console.log("[Import] Found", lines.length, "lines in JSONL file");

  // CRITICAL: Save the raw JSONL data for rebuilding (bypasses sql.js export bug)
  console.log("[Import] Saving raw JSONL data to IndexedDB...");
  await saveJsonlData(text);
  console.log("[Import] ✓ JSONL data saved");

  // Clear and recreate table
  console.log("[Import] Dropping and recreating table...");
  db.run("DROP TABLE IF EXISTS emails");
  createEmailsTable(db);
  console.log("[Import] Table recreated");

  let imported = 0;
  let errors = 0;

  // Use prepared statement
  const stmt = db.prepare(`
    INSERT INTO emails (
      email_id, nature, economics_related, economics_category,
      rationale, confidence, classification_method, date,
      parsed_date, email_content, headers
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    try {
      const record = JSON.parse(line);

      // Handle both field naming conventions
      const email_id = record.emailId || record.email_id || "";
      const nature = record.nature || "";
      const econ_related = (record.isEconomicsRelated ?? record.economics_related) ? 1 : 0;

      // Handle JEL codes
      let jelCodes = record.jelCodes || record.economics_category || [];
      if (Array.isArray(jelCodes) && jelCodes.length > 0 && typeof jelCodes[0] === 'object' && jelCodes[0]?.code) {
        jelCodes = jelCodes.map((j: any) => j.code);
      }
      const econ_cat = JSON.stringify(jelCodes);

      const rationale = JSON.stringify(record.rationale || {});
      const confidence = record.confidence ?? 0.0;
      const method = record.classificationMethod || record.classification_method || "";
      const date_str = record.date || "";
      const parsed_dt = parseDateToJsonString(date_str);
      const content = record.body || record.email_content || "";

      const headers = {
        from: record.from || "",
        to: record.to || [],
        subject: record.subject || "",
        filePath: record.filePath || "",
        fileName: record.fileName || "",
      };
      const headers_json = JSON.stringify(headers);

      stmt.run([
        email_id,
        nature,
        econ_related,
        econ_cat,
        rationale,
        confidence,
        method,
        date_str,
        parsed_dt,
        content,
        headers_json,
      ]);

      imported++;

      if (imported % 50 === 0) {
        console.log("[Import] Imported", imported, "emails so far...");
      }
    } catch (err) {
      console.error("[Import] Error processing line", i + 1, ":", err);
      errors++;
    }
  }

  stmt.free();

  // Verify
  const verifyResult = db.exec("SELECT COUNT(*) FROM emails");
  const actualCount = verifyResult[0]?.values[0]?.[0] ?? 0;
  console.log("[Import] ✓ Database has", actualCount, "rows after import");

  if (actualCount !== imported) {
    console.error("[Import] WARNING: Imported", imported, "but DB has", actualCount);
  }

  console.log("[Import] Import complete: imported =", imported, ", errors =", errors);

  return { imported, errors };
}

/**
 * Export database to JSONL format
 * Uses the same field format as the import expects
 */
export function exportToJSONL(db: any): string {
  const results = db.exec("SELECT * FROM emails ORDER BY id");

  if (results.length === 0) {
    return "";
  }

  const columns = results[0].columns;
  const lines: string[] = [];

  for (const row of results[0].values) {
    const record: Record<string, any> = {};

    columns.forEach((col: string, i: number) => {
      let value = row[i];

      // Parse JSON fields
      if (col === "economics_category" || col === "rationale" || col === "headers") {
        try {
          value = JSON.parse(value as string);
        } catch {
          // Keep as string if invalid JSON
        }
      }

      // Convert SQLite boolean to JS boolean
      if (col === "economics_related") {
        value = value === 1;
      }

      // Map database column names to JSONL field names
      if (col === "email_id") record.emailId = value;
      else if (col === "economics_related") record.isEconomicsRelated = value;
      else if (col === "economics_category") record.jelCodes = value;
      else if (col === "classification_method") record.classificationMethod = value;
      else if (col === "email_content") record.body = value;
      else record[col] = value;
    });

    lines.push(JSON.stringify(record));
  }

  return lines.join("\n");
}
