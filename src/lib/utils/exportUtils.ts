import { Email } from "@/types/email";
import { format } from "date-fns";

/**
 * Export emails to CSV file
 * Matches Python export logic (line 296-312)
 */
export function exportToCSV(emails: Email[]): void {
  if (emails.length === 0) {
    alert("No emails to export");
    return;
  }

  // Columns to export (matching Python line 309)
  const columns = [
    "email_id",
    "nature",
    "economics_related",
    "economics_category",
    "confidence",
    "date",
  ];

  // Build CSV rows
  const rows = emails.map((email) => {
    return columns.map((col) => {
      const val = email[col as keyof Email];

      // Handle JEL category array
      if (col === "economics_category" && Array.isArray(val)) {
        return `"${val.join(", ")}"`;
      }

      // Escape quotes and wrap in quotes
      const strVal = String(val ?? "").replace(/"/g, '""');
      return `"${strVal}"`;
    }).join(",");
  });

  // Combine header and rows
  const csv = [columns.join(","), ...rows].join("\n");

  // Create download link
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute(
    "download",
    `email_export_${format(new Date(), "yyyy-MM-dd")}.csv`
  );
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
