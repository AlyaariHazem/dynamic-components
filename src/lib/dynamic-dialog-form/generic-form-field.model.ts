/** Lookup display modes for `app-lookup-select`. */
export type GenericFormLookupDisplayType = 'id-name' | 'text' | 'id' | 'name';

/** All supported dynamic form field types. */
export type GenericFormFieldType =
  | 'text'
  | 'number'
  | 'dropdown'
  | 'date'
  | 'lookup'
  | 'localized'
  | 'radio'
  | 'checkbox'
  | 'textarea'
  | 'file';

/** Option shape for dropdown / radio fields. */
export interface GenericFormOption {
  label?: string;
  value?: unknown;
  disabled?: boolean;
  [key: string]: unknown;
}

/**
 * Strongly typed configuration for one field in `app-dynamic-dialog-form`.
 */
export interface GenericFormField {
  name: string;
  label: string;
  type: GenericFormFieldType;
  required?: boolean;
  columnClass?: string;
  placeholder?: string;
  disabled?: boolean;
  defaultValue?: unknown;
  /** Patch from `editData[editKey]` instead of `editData[name]`. */
  editKey?: string;

  // text / number
  numericOnly?: boolean;

  // dropdown
  options?: GenericFormOption[] | unknown[];
  optionLabel?: string;
  optionValue?: string;
  filter?: boolean;
  showClear?: boolean;
  filterBy?: string;

  // date
  dateFormat?: string;
  showTime?: boolean;

  // lookup (`app-lookup-select`)
  entity?: string;
  module?: string;
  version?: string;
  lookupType?: GenericFormLookupDisplayType;
  styleClass?: string;
  appendTo?: string;
  sReadOnly?: boolean;
  getAll?: boolean;
  functionName?: string;
  query?: Record<string, unknown>;
  selectFirstOnLoad?: boolean;
  searchDebounce?: number;

  // radio
  radioLayout?: 'horizontal' | 'vertical';

  // checkbox
  /** PrimeNG binary mode (default: true). */
  binary?: boolean;
  checkboxLabel?: string;

  // textarea
  rows?: number;
  autoResize?: boolean;

  // file upload
  accept?: string;
  multiple?: boolean;
  maxFileSize?: number;
  chooseLabel?: string;
}

export interface GenericFormCustomFieldsConfig {
  labelPrefix: string;
  columnClass?: string;
  excludeLangNames?: string[];
  placeholder?: string;
  endpoint?: string;
}

export type GenericFormValue = Record<string, unknown>;

/** @deprecated Use `GenericFormField`. */
export type DynamicDialogFormFieldConfig = GenericFormField;

/** @deprecated Use `GenericFormFieldType`. */
export type DynamicDialogFieldType = GenericFormFieldType;

/** @deprecated Use `GenericFormLookupDisplayType`. */
export type DynamicDialogLookupDisplayType = GenericFormLookupDisplayType;

/** @deprecated Use `GenericFormCustomFieldsConfig`. */
export type DynamicDialogCustomFieldsConfig = GenericFormCustomFieldsConfig;

/** @deprecated Use `GenericFormValue`. */
export type DynamicDialogFormValue = GenericFormValue;
