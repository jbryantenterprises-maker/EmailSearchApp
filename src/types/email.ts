/**
 * Type definitions for Email data
 */

export interface Email {
  id: number;
  email_id: string;                    // Subject/title
  nature: string;                      // "Personal", "Business / Professional", "JEL"
  economics_related: number;           // 0 or 1 (SQLite BOOLEAN)
  economics_category: string[];        // Parsed JSON array of JEL codes
  rationale: Rationale;                // Parsed JSON object
  confidence: number;                  // 0.0 to 1.0
  classification_method: string;
  date: string;                        // Original date string
  parsed_date: string;                 // Formatted timestamp
  email_content: string;
  headers: EmailHeaders;               // Parsed JSON object
}

export interface Rationale {
  nature?: string;
  economics_related?: string;
  category?: string | null;
  [key: string]: string | undefined | null;
}

export interface EmailHeaders {
  from?: string;
  to?: string[] | string;
  subject?: string;
  date?: string;
  [key: string]: string | string[] | undefined;
}

/**
 * Raw database row before JSON parsing
 */
export interface RawEmailRow {
  id: number;
  email_id: string;
  nature: string;
  economics_related: number;
  economics_category: string;          // JSON string
  rationale: string;                   // JSON string
  confidence: number;
  classification_method: string;
  date: string;
  parsed_date: string;
  email_content: string;
  headers: string;                     // JSON string
}

/**
 * Parameters for inline edit
 */
export interface EmailEdit {
  id: number;
  nature: string;
  jelCodes: string;  // Comma-separated input
}
