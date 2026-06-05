import { GenericFormField } from './generic-form-field.model';

/**
 * Example field configurations for `app-dynamic-dialog-form`.
 * Copy and adapt for department, grade, or any entity dialog.
 */
export const GENERIC_FORM_FIELD_EXAMPLES: Record<string, GenericFormField> = {
  text: {
    name: 'code',
    label: 'DepartmentCode',
    type: 'text',
    required: true,
    numericOnly: true,
    columnClass: 'col-12 md:col-4',
    placeholder: 'Enter code',
  },

  dropdown: {
    name: 'divisionId',
    label: 'Parent Division',
    type: 'dropdown',
    columnClass: 'col-12 md:col-4',
    options: [],
    optionLabel: 'label',
    optionValue: 'value',
    filter: true,
    showClear: true,
    filterBy: 'label',
    placeholder: 'Select division',
  },

  lookup: {
    name: 'managerId',
    label: 'DepartmentManager',
    type: 'lookup',
    required: true,
    columnClass: 'col-12 md:col-4',
    entity: 'Employees',
    module: 'SanedHR',
    version: 'v1',
    lookupType: 'id-name',
    optionLabel: 'text',
    optionValue: 'id',
    appendTo: 'body',
    placeholder: 'Select manager',
    sReadOnly: false,
    getAll: false,
    functionName: undefined,
    query: {},
    selectFirstOnLoad: false,
    searchDebounce: 400,
  },

  radio: {
    name: 'status',
    label: 'Status',
    type: 'radio',
    required: true,
    columnClass: 'col-12 md:col-6',
    radioLayout: 'horizontal',
    optionLabel: 'label',
    optionValue: 'value',
    options: [
      { label: 'Active', value: 'active' },
      { label: 'Inactive', value: 'inactive' },
    ],
  },

  checkbox: {
    name: 'isPrimary',
    label: 'PrimaryDepartment',
    type: 'checkbox',
    columnClass: 'col-12 md:col-4',
    binary: true,
    checkboxLabel: 'Mark as primary',
    defaultValue: false,
  },

  textarea: {
    name: 'description',
    label: 'SecondDescription',
    type: 'textarea',
    required: true,
    columnClass: 'col-12',
    rows: 4,
    autoResize: true,
    placeholder: 'Enter description',
  },

  fileUpload: {
    name: 'attachment',
    label: 'Attachment',
    type: 'file',
    columnClass: 'col-12 md:col-6',
    accept: '.pdf,.doc,.docx',
    multiple: false,
    maxFileSize: 5_000_000,
    chooseLabel: 'Choose file',
  },

  date: {
    name: 'effectiveDate',
    label: 'EffectiveDate',
    type: 'date',
    columnClass: 'col-12 md:col-4',
    placeholder: 'Select date',
  },

  localized: {
    name: 'customFields',
    label: 'DepartmentName',
    type: 'localized',
    columnClass: 'col-12 md:col-4',
    placeholder: 'Enter name in',
  },
};

/** Example full dialog field list combining several types. */
export const SAMPLE_GENERIC_FORM_FIELDS: GenericFormField[] = [
  GENERIC_FORM_FIELD_EXAMPLES['text'],
  GENERIC_FORM_FIELD_EXAMPLES['dropdown'],
  GENERIC_FORM_FIELD_EXAMPLES['textarea'],
  GENERIC_FORM_FIELD_EXAMPLES['lookup'],
  GENERIC_FORM_FIELD_EXAMPLES['radio'],
  GENERIC_FORM_FIELD_EXAMPLES['checkbox'],
  GENERIC_FORM_FIELD_EXAMPLES['fileUpload'],
  GENERIC_FORM_FIELD_EXAMPLES['date'],
];
