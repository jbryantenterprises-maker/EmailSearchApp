// Query functions for the SQLite database
import { SearchFilters } from "@/types/filters";
import { Email, RawEmailRow } from "@/types/email";
import { safeJSONParse } from "@/lib/utils/jsonUtils";

/**
 * Build search query with filters
 * Must match Python filter logic exactly (search_app.py lines 193-231)
 */
export function buildSearchQuery(filters: SearchFilters): {
  countQuery: string;
  dataQuery: string;
  params: any[];
} {
  const where: string[] = ["WHERE 1=1"];
  const params: any[] = [];

  // Full-text search (line 194-195)
  if (filters.searchQuery) {
    where.push(
      "(LOWER(email_id) LIKE ? OR LOWER(rationale) LIKE ? OR LOWER(email_content) LIKE ?)"
    );
    const pattern = `%${filters.searchQuery.toLowerCase()}%`;
    params.push(pattern, pattern, pattern);
  }

  // Nature filter (line 197-199)
  if (filters.nature !== "All") {
    where.push("nature = ?");
    params.push(filters.nature);
  }

  // Economics filter (line 201-203)
  if (filters.economicsRelated !== "All") {
    where.push("economics_related = ?");
    params.push(filters.economicsRelated === "True" ? 1 : 0);
  }

  // JEL filter (line 205-210)
  if (filters.jelCategory === "Multi") {
    where.push("economics_category LIKE ?");
    params.push("%,%");
  } else if (filters.jelCategory !== "All") {
    where.push("economics_category LIKE ?");
    params.push(`%"${filters.jelCategory}"%`);
  }

  // Date range filter (line 214-231)
  if (filters.startDate) {
    where.push("parsed_date >= ?");
    params.push(`${filters.startDate} 00:00:00`);
  }
  if (filters.endDate) {
    where.push("parsed_date <= ?");
    params.push(`${filters.endDate} 23:59:59`);
  }

  const baseQuery = `FROM emails ${where.join(" AND ")}`;

  // Count query
  const countQuery = `SELECT COUNT(*) ${baseQuery}`;

  // Data query with pagination (line 241-243)
  const dataQuery = `SELECT * ${baseQuery} ORDER BY nature ASC, parsed_date ASC LIMIT ? OFFSET ?`;

  return { countQuery, dataQuery, params };
}

/**
 * Execute search query
 */
export function executeSearch(
  db: any,  // sql.js Database instance
  filters: SearchFilters,
  page: number,
  pageSize: number = 50
): { emails: Email[]; totalCount: number; totalPages: number } {
  const { countQuery, dataQuery, params } = buildSearchQuery(filters);

  console.log('[Search] Executing query with filters:', filters);
  console.log('[Search] Count query:', countQuery);
  console.log('[Search] Params:', params);

  // Get total count
  const countResults = db.exec(countQuery, params);
  console.log('[Search] Count results:', countResults);
  const totalCount = countResults[0]?.values[0]?.[0] as number ?? 0;
  console.log('[Search] Total count:', totalCount);

  // Get paginated results
  const offset = (page - 1) * pageSize;
  const dataResults = db.exec(dataQuery, [...params, pageSize, offset]);
  console.log('[Search] Data results length:', dataResults.length);
  console.log('[Search] Data results:', dataResults);

  // Parse results
  const emails: Email[] = [];

  if (dataResults.length > 0) {
    const columns = dataResults[0].columns;
    console.log('[Search] Columns:', columns);
    console.log('[Search] Rows count:', dataResults[0].values.length);

    for (const row of dataResults[0].values) {
      const rawRow: RawEmailRow = {} as RawEmailRow;

      columns.forEach((col: string, i: number) => {
        (rawRow as any)[col] = row[i];
      });

      emails.push(parseEmailRow(rawRow));
    }
  }

  console.log('[Search] Parsed', emails.length, 'emails');
  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  return { emails, totalCount, totalPages };
}

/**
 * Parse raw database row into Email type with JSON fields parsed
 */
function parseEmailRow(row: RawEmailRow): Email {
  return {
    id: row.id,
    email_id: row.email_id,
    nature: row.nature,
    economics_related: row.economics_related,
    economics_category: safeJSONParse<string[]>(
      row.economics_category,
      []
    ),
    rationale: safeJSONParse(row.rationale, {}),
    confidence: row.confidence,
    classification_method: row.classification_method,
    date: row.date,
    parsed_date: row.parsed_date,
    email_content: row.email_content,
    headers: safeJSONParse(row.headers, {}),
  };
}

/**
 * Get a single email by ID
 */
export function getEmailById(db: any, id: number): Email | null {
  const results = db.exec("SELECT * FROM emails WHERE id = ?", [id]);

  if (results.length === 0 || results[0].values.length === 0) {
    return null;
  }

  const columns = results[0].columns;
  const row = results[0].values[0];
  const rawRow: RawEmailRow = {} as RawEmailRow;

  columns.forEach((col: string, i: number) => {
    (rawRow as any)[col] = row[i];
  });

  return parseEmailRow(rawRow);
}

/**
 * Update email nature and JEL codes
 */
export function updateEmail(
  db: any,
  id: number,
  nature: string,
  jelCodes: string[]
): void {
  const jelJSON = JSON.stringify(jelCodes);
  db.run(
    "UPDATE emails SET nature = ?, economics_category = ? WHERE id = ?",
    [nature, jelJSON, id]
  );
}

/**
 * Delete email by ID
 */
export function deleteEmail(db: any, id: number): void {
  db.run("DELETE FROM emails WHERE id = ?", [id]);
}

/**
 * Get all unique JEL categories from the database
 */
export function getJelCategories(db: any): string[] {
  const results = db.exec(
    "SELECT DISTINCT economics_category FROM emails WHERE economics_category NOT IN ('[]', '[]')"
  );

  const categories = new Set<string>();

  if (results.length > 0) {
    for (const row of results[0].values) {
      const categoryStr = row[0] as string;
      try {
        const cats = JSON.parse(categoryStr) as string[];
        cats.forEach((c) => categories.add(c));
      } catch {
        // Skip invalid JSON
      }
    }
  }

  return Array.from(categories).sort();
}
