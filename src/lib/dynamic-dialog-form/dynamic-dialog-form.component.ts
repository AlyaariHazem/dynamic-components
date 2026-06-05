import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { BadgeModule } from 'primeng/badge';
import { ButtonModule } from 'primeng/button';
import { CalendarModule } from 'primeng/calendar';
import { CheckboxModule } from 'primeng/checkbox';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { FileUploadModule } from 'primeng/fileupload';
import { InputTextModule } from 'primeng/inputtext';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { RadioButtonModule } from 'primeng/radiobutton';
import { LocalizedInputsModule } from '../localized-inputs/localized-inputs.module';
import { LookupSelectModule } from '../lookup-select/lookup-select';
import {
  GenericFormCustomFieldsConfig,
  GenericFormField,
  GenericFormOption,
  GenericFormValue,
} from './generic-form-field.model';

@Component({
  selector: 'app-dynamic-dialog-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TranslateModule,
    DialogModule,
    InputTextModule,
    InputTextareaModule,
    DropdownModule,
    CalendarModule,
    ButtonModule,
    BadgeModule,
    CheckboxModule,
    RadioButtonModule,
    FileUploadModule,
    LocalizedInputsModule,
    LookupSelectModule,
  ],
  templateUrl: './dynamic-dialog-form.component.html',
  styleUrls: ['./dynamic-dialog-form.component.scss'],
})
export class DynamicDialogFormComponent implements OnChanges {
  @Input() visible = false;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Input() editMode = false;
  @Input() editData: Record<string, unknown> | null = null;
  @Input() fields: GenericFormField[] = [];
  @Input() dialogTitle = '';
  @Input() dialogWidth = '30vw';
  @Input() updateWorkflowStatus?: string;
  @Input() customFieldsConfig?: GenericFormCustomFieldsConfig;
  @Input() newRecordDefaults?: GenericFormValue;

  @Output() closeDialog = new EventEmitter<void>();
  @Output() save = new EventEmitter<GenericFormValue>();
  @Output() update = new EventEmitter<GenericFormValue>();

  form!: FormGroup;
  private builtFieldSignature = '';

  constructor(private readonly formBuilder: FormBuilder) {
    this.form = this.formBuilder.group({});
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['fields'] || changes['customFieldsConfig']) {
      this.ensureFormStructure();
    }

    if (changes['editMode'] || changes['editData']) {
      if (this.editMode && this.editData) {
        this.patchEditData();
      } else if (changes['editMode'] && !this.editMode) {
        this.applyNewRecordDefaults();
      }
    }

    if (changes['newRecordDefaults'] && !this.editMode) {
      this.applyNewRecordDefaults();
    }
  }

  get displayFields(): GenericFormField[] {
    return this.fields.filter((f) => f.type !== 'localized');
  }

  get localizedFieldConfig(): GenericFormField | undefined {
    return this.fields.find((f) => f.type === 'localized');
  }

  get effectiveCustomFieldsConfig(): GenericFormCustomFieldsConfig | undefined {
    if (this.customFieldsConfig) {
      return this.customFieldsConfig;
    }
    const localized = this.localizedFieldConfig;
    if (!localized) {
      return undefined;
    }
    return {
      labelPrefix: localized.label,
      columnClass: localized.columnClass,
      placeholder: localized.placeholder,
      endpoint: undefined,
    };
  }

  get hasCustomFields(): boolean {
    return !!this.effectiveCustomFieldsConfig;
  }

  onCloseDialog(): void {
    this.visible = false;
    this.visibleChange.emit(false);
    this.resetForm();
    this.closeDialog.emit();
  }

  isDisabled(): boolean {
    return this.updateWorkflowStatus === 'Submitted';
  }

  isFieldDisabled(field: GenericFormField): boolean {
    return this.isDisabled() || !!field.disabled;
  }

  showRequiredError(field: GenericFormField): boolean {
    return !!field.required && this.isRequiredInvalid(field.name);
  }

  onSubmit(): void {
    if (this.form.invalid || this.isDisabled()) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue() as GenericFormValue;
    if (this.editMode) {
      this.update.emit(value);
    } else {
      this.save.emit(value);
    }
  }

  control(name: string): AbstractControl | null {
    return this.form.get(name);
  }

  isRequiredInvalid(name: string): boolean {
    const ctrl = this.control(name);
    return !!(ctrl?.touched && ctrl?.errors?.['required']);
  }

  onNumericInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/[^0-9]/g, '');
  }

  getFieldOptions(field: GenericFormField): GenericFormOption[] {
    return (field.options ?? []) as GenericFormOption[];
  }

  getOptionLabel(option: GenericFormOption, field: GenericFormField): string {
    const key = field.optionLabel ?? 'label';
    const raw = option[key];
    return raw != null ? String(raw) : '';
  }

  getOptionValue(option: GenericFormOption, field: GenericFormField): unknown {
    const key = field.optionValue ?? 'value';
    return option[key];
  }

  onFileSelect(event: { files?: File[] }, controlName: string): void {
    const field = this.fields.find((f) => f.name === controlName);
    const files = event.files ?? [];
    const value = field?.multiple ? [...files] : (files[0] ?? null);
    this.control(controlName)?.setValue(value);
    this.control(controlName)?.markAsDirty();
    this.control(controlName)?.updateValueAndValidity();
  }

  onFileClear(controlName: string): void {
    const field = this.fields.find((f) => f.name === controlName);
    const empty = field?.multiple ? [] : null;
    this.control(controlName)?.setValue(empty);
    this.control(controlName)?.markAsDirty();
    this.control(controlName)?.updateValueAndValidity();
  }

  getFileDisplayName(field: GenericFormField): string {
    const value = this.control(field.name)?.value;
    if (!value) {
      return '';
    }
    if (Array.isArray(value)) {
      return value
        .map((f) => (f instanceof File ? f.name : String(f)))
        .join(', ');
    }
    if (value instanceof File) {
      return value.name;
    }
    return String(value);
  }

  trackByFieldName(_index: number, field: GenericFormField): string {
    return field.name;
  }

  private ensureFormStructure(): void {
    const signature = this.buildFieldSignature(this.fields);
    if (signature === this.builtFieldSignature && this.form) {
      return;
    }

    this.builtFieldSignature = signature;
    const group: Record<string, FormControl> = {};

    for (const field of this.fields) {
      if (field.type === 'localized') {
        continue;
      }
      group[field.name] = this.createControlForField(field);
    }

    if (this.effectiveCustomFieldsConfig) {
      group['customFields'] = new FormControl<Record<string, string>>({});
    }

    this.form = this.formBuilder.group(group);

    if (this.editMode && this.editData) {
      this.patchEditData();
    } else {
      this.applyNewRecordDefaults();
    }
  }

  private createControlForField(field: GenericFormField): FormControl {
    const validators = this.buildValidators(field);
    const defaultValue = this.resolveDefaultValue(field);

    return new FormControl(
      {
        value: defaultValue,
        disabled: !!field.disabled,
      },
      validators
    );
  }

  private buildValidators(field: GenericFormField): ValidatorFn[] {
    const validators: ValidatorFn[] = [];
    if (!field.required) {
      return validators;
    }

    if (field.type === 'file') {
      validators.push(this.fileRequiredValidator(!!field.multiple));
    } else if (field.type === 'checkbox' && field.binary !== false) {
      validators.push(Validators.requiredTrue);
    } else {
      validators.push(Validators.required);
    }
    return validators;
  }

  private fileRequiredValidator(multiple: boolean): ValidatorFn {
    return (ctrl: AbstractControl) => {
      const value = ctrl.value;
      if (multiple) {
        return Array.isArray(value) && value.length > 0
          ? null
          : { required: true };
      }
      return value ? null : { required: true };
    };
  }

  private resolveDefaultValue(field: GenericFormField): unknown {
    if (field.defaultValue !== undefined) {
      return field.defaultValue;
    }
    switch (field.type) {
      case 'checkbox':
        return field.binary !== false ? false : null;
      case 'file':
        return field.multiple ? [] : null;
      default:
        return null;
    }
  }

  private buildFieldSignature(fields: GenericFormField[]): string {
    const fieldsPart = fields
      .map((f) => {
        const optionsLen = Array.isArray(f.options) ? f.options.length : 0;
        const lookupKey =
          f.type === 'lookup'
            ? `${f.entity ?? ''}:${f.module ?? ''}:${f.version ?? ''}`
            : '';
        return `${f.name}:${f.type}:${f.required ? 1 : 0}:${f.disabled ? 1 : 0}:${optionsLen}:${lookupKey}`;
      })
      .join('|');
    const customPart = this.customFieldsConfig
      ? `custom:${this.customFieldsConfig.labelPrefix}`
      : '';
    return `${fieldsPart}#${customPart}`;
  }

  private patchEditData(): void {
    if (!this.editData || !this.form) {
      return;
    }

    const patch: GenericFormValue = {};
    for (const field of this.fields) {
      if (field.type === 'localized') {
        continue;
      }
      const key = field.editKey ?? field.name;
      if (Object.prototype.hasOwnProperty.call(this.editData, key)) {
        patch[field.name] = this.editData[key];
        continue;
      }
      if (field.type === 'dropdown' || field.type === 'lookup') {
        const relationKey = field.name.endsWith('Id')
          ? field.name.slice(0, -2)
          : null;
        if (relationKey && this.editData[relationKey]) {
          const relation = this.editData[relationKey] as { id?: unknown };
          if (relation && typeof relation === 'object' && 'id' in relation) {
            patch[field.name] = relation.id;
          }
        }
      }
    }

    if (this.effectiveCustomFieldsConfig) {
      patch['customFields'] =
        (this.editData['customFields'] as Record<string, string>) ?? {};
    }

    this.form.patchValue(patch);
  }

  private applyNewRecordDefaults(): void {
    if (!this.newRecordDefaults || !this.form || this.editMode) {
      return;
    }
    this.form.patchValue(this.newRecordDefaults);
  }

  private resetForm(): void {
    if (!this.form) {
      return;
    }
    this.form.reset();
    for (const field of this.fields) {
      if (field.type === 'localized') {
        continue;
      }
      const ctrl = this.form.get(field.name);
      if (ctrl) {
        ctrl.setValue(this.resolveDefaultValue(field));
      }
    }
    if (this.effectiveCustomFieldsConfig) {
      this.form.get('customFields')?.setValue({});
    }
  }
}
