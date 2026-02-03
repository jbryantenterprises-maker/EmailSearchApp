/**
 * Safely parse JSON with a fallback value
 */
export function safeJSONParse<T>(json: string | null | undefined, fallback: T): T {
  if (!json) return fallback;
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
}

/**
 * Safely stringify JSON, returns empty string on error
 */
export function safeJSONStringify(obj: any): string {
  try {
    return JSON.stringify(obj);
  } catch {
    return "";
  }
}

/**
 * Format JEL codes for display
 */
export function formatJelCodes(codes: string[]): string {
  if (!codes || codes.length === 0) return "None";
  return codes.join(", ");
}

/**
 * Parse JEL codes from comma-separated input
 */
export function parseJelCodes(input: string): string[] {
  if (!input || !input.trim()) return [];
  return input
    .split(",")
    .map(s => s.trim().toUpperCase())
    .filter(s => s.length > 0);
}
