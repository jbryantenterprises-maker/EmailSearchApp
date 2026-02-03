import { parse, format, isValid } from "date-fns";

/**
 * Parse date string from JSONL format to SQLite timestamp
 * Handles multiple date formats from the Python app
 */
export function parseDateToJsonString(dateStr: string): string {
  if (!dateStr) return "";

  try {
    // Try ISO format first
    const date = new Date(dateStr);
    if (isValid(date)) {
      return format(date, "yyyy-MM-dd HH:mm:ss");
    }

    // Try parsing with various formats
    const formats = [
      "M/d/yyyy h:mm:ss a",      // 1/21/2022 9:31:22 AM
      "yyyy-MM-dd'T'HH:mm:ss",   // ISO without timezone
      "yyyy-MM-dd",              // Simple date
    ];

    for (const fmt of formats) {
      const parsed = parse(dateStr, fmt, new Date());
      if (isValid(parsed)) {
        return format(parsed, "yyyy-MM-dd HH:mm:ss");
      }
    }

    return "";
  } catch {
    return "";
  }
}

/**
 * Format parsed date for display
 */
export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return "Unknown";

  try {
    const date = new Date(dateStr);
    if (isValid(date)) {
      return format(date, "MMM d, yyyy");
    }
    return dateStr;
  } catch {
    return dateStr;
  }
}

/**
 * Validate date string in YYYY-MM-DD format
 */
export function isValidDateString(dateStr: string): boolean {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }

  const date = new Date(dateStr);
  return isValid(date);
}
