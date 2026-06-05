import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Input,
  OnChanges,
  OnInit,
  SimpleChanges,
  forwardRef,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { LanguageService, SystemLanguage } from './language.service';

@Component({
  selector: 'lib-localized-inputs',
  templateUrl: './localized-inputs.component.html',
  styleUrls: ['./localized-inputs.component.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => LocalizedInputsComponent),
      multi: true,
    },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LocalizedInputsComponent
  implements OnInit, OnChanges, ControlValueAccessor
{
  @Input() endpoint?: string;
  @Input() excludeLangNames: string[] = ['English'];
  @Input() placeholder = 'Enter localized name';
  @Input() labelPrefix = 'DepartmentName';
  @Input() disabled = false;
  @Input() columnClass = 'col-12 md:col-4';

  languages: SystemLanguage[] = [];
  value: Record<string, string> = {};

  onChange: (v: Record<string, string>) => void = () => {};
  onTouched: () => void = () => {};

  constructor(
    private readonly langService: LanguageService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadLanguages();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['endpoint'] && !changes['endpoint'].firstChange) {
      this.loadLanguages();
    }
  }

  private loadLanguages(): void {
    this.langService.getLanguages(this.endpoint).subscribe({
      next: (langs) => {
        const excludeSet = new Set(
          this.excludeLangNames.map((n) => (n || '').toLowerCase())
        );
        this.languages = langs.filter(
          (l) => !excludeSet.has((l.name || '').toLowerCase())
        );

        this.languages.forEach((l) => {
          if (this.value[l.name] === undefined) {
            this.value[l.name] = '';
          }
        });

        this.onChange(this.value);
        this.cdr.markForCheck();
      },
    });
  }

  writeValue(obj: Record<string, string> | null): void {
    this.value = { ...(obj || {}) };
    this.cdr.markForCheck();
  }

  registerOnChange(fn: (v: Record<string, string>) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
    this.cdr.markForCheck();
  }

  update(langName: string, v: string): void {
    this.value = { ...this.value, [langName]: v };
    this.onChange(this.value);
  }

  trackByLang = (_: number, l: SystemLanguage) => l.name;
}
