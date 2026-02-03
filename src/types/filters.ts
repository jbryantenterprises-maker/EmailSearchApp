/**
 * Type definitions for search filters
 */

export type NatureOption = "All" | "Personal" | "Business / Professional" | "JEL";
export type EconOption = "All" | "True" | "False";
export type JelOption = "All" | "Multi" | string;  // string = single JEL letter A-Z

export interface SearchFilters {
  searchQuery: string;
  nature: NatureOption;
  economicsRelated: EconOption;
  jelCategory: JelOption;
  startDate: string | null;   // YYYY-MM-DD format
  endDate: string | null;     // YYYY-MM-DD format
}

/**
 * Initial filter state
 */
export const initialFilters: SearchFilters = {
  searchQuery: "",
  nature: "All",
  economicsRelated: "All",
  jelCategory: "All",
  startDate: null,
  endDate: null,
};

/**
 * Available filter options
 */
export const NATURE_OPTIONS: NatureOption[] = [
  "All",
  "Personal",
  "Business / Professional",
  "JEL",
];

export const ECON_OPTIONS: EconOption[] = ["All", "True", "False"];

// Generate JEL options: All, Multi, A-Z
export const JEL_OPTIONS: JelOption[] = [
  "All",
  "Multi",
  ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ",
];
