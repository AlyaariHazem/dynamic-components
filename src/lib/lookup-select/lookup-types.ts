import { ColDef } from "ag-grid-community";

// types.ts
export interface LookupConfig {
  module: string;   // e.g. "SanedHR"
  entity: string;   // e.g. "Employees"
  version: string;  // e.g. "v1"
  optionValue?: string; // default 'id'
  optionLabel?: string; // default 'text'
  idField?: string;     // row field that has the id (default '<field>NameId' or 'employeeId')
}

export type LookupColDef = ColDef & { lookup?: LookupConfig };

export interface SanedQuery {
  pageSize?: number;
  pageIndex?: number;
  search?: string;
  filters?: { [key: string]: FilterValue };
  orders?: OrderQuery;
}
export interface FilterValue {
  value: any;
  level?: number;
  conOp?: SanedFilterConditionValue;
  logOp?: number;
}
export interface OrderQuery {
  [key: string]: 0 | 1;
}
export enum SanedFilterConditionValue {
  Equal = 0,
  GreaterThan = 1,
  GreaterThanOrEqual = 2,
  IN = 3,
  LessThen = 4,
  LessThenorEqual = 5,
  NotEqual = 6,
  NotIN = 7,
  REGEX = 8,
}
export interface SanedResponse<Type> {
  status: number;
  title: string;
  errors: SanedError;
  data: Type;
  lookupsV2: any;
  lookups: any;
}
export interface SanedList<Type> {
  items: Type[];
  page?: any;
  pageInfo: {
    totalPages: number;
    totalItems: number;
    pageIndex: number;
    pageSize: number;
  };
}
export interface SanedError {
  [key: string]: string[];
}

/** ---- Strong item typing (must have an id) ---- */
export type LookupItem = {
  id: string;
  text?: string;
  kv?: {
    EnglishName?: string;
    EmployeeNumber?: string;
    [k: string]: any; // includes localized fields by key
  };
  [k: string]: any;
};

export type LookupOption = LookupItem & { displayText: string };
