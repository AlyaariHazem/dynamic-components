import {
  Component,
  Input,
  Output,
  EventEmitter,
  ChangeDetectorRef,
  OnInit,
  OnChanges,
  SimpleChanges,
  forwardRef,
  NgModule,
  ViewChild,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  ControlValueAccessor,
  NG_VALUE_ACCESSOR,
  FormsModule,
} from "@angular/forms";

import { DropdownModule, Dropdown } from "primeng/dropdown";
import { TooltipModule } from "primeng/tooltip";
import { ScrollerOptions } from "primeng/api";

import { TranslateModule, TranslateService } from "@ngx-translate/core";
import { firstValueFrom } from "rxjs";

import { LookupListService } from "../service/lookup-list.service";
import { ApiMergedLocalePipe } from "../pipes/api-merged-locale.pipe";
import { InputTextModule } from "primeng/inputtext";
import { LookupItem, LookupOption, SanedList, SanedQuery, SanedResponse } from "./lookup-types";

@Component({
  selector: "app-lookup-select",
  templateUrl: "./lookup-select.component.html",
  styleUrls: ["./lookup-select.component.scss"],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      multi: true,
      useExisting: forwardRef(() => LookupSelectComponent),
    },
  ],
})
export class LookupSelectComponent
  implements OnInit, OnChanges, ControlValueAccessor
{
  /* ===== Inputs / Outputs ===== */
  @Input() isInvalid = false;
  @Input() session = false;

  @Input() entity!: string;
  @Input() module: string = "SanedSharedData";
  @Input() version: string = "v1.2";

  @Input() placeholder = "Select ...";
  @Input() styleClass = "w-100";

  /** Auto-select the first option once on initial load */
  @Input() selectFirstOnLoad = false;

  /** If true, service will fetch all */
  @Input() getAll = false;

  /** When set, POSTs to `.../{module}/{entity}/{version}/{functionName}` instead of `.../lookup/page`. */
  @Input() functionName?: string;

  // p-dropdown compatibility
  @Input() filterBy: string = "text";
  @Input() optionValue: string = "id";
  @Input() optionLabel: string = "text";
  @Input() appendTo: string = "body";

  @Input() query: any = {};
  @Input() editMode = false;
  /** Delay (ms) before triggering search after user stops typing */
  @Input() searchDebounce = 400;

  /**
   * type controls how the label is rendered:
   *  - 'id-name'  -> "EmployeeNumber-EnglishName"
   *  - 'text'     -> server 'text' field
   *  - 'id'       -> top-level id
   *  - 'name'     -> kv.EnglishName
   *  - undefined  -> localized kv then optionLabel/text
   */
  @Input() type?: "id-name" | "text" | "id" | "name";

  @Input() sReadOnly = false;

  @Output() valueCleared = new EventEmitter<void>();
  @Output() loockupValue = new EventEmitter<any>();
  @Output() valueDataChanged = new EventEmitter<any>();

  /* ===== Disabled ===== */
  private _disabled = false;
  @Input() set disabled(val: boolean) {
    this._disabled = val;
  }
  get disabled() {
    return this._disabled || this.sReadOnly;
  }

  /* ===== State ===== */
  options: LookupOption[] = [];
  value: any = null;
  selectedItem: LookupOption | null = null;

  isLoading = false;
  totalRecords = 0;

  pageSize = 20;
  pageIndex = 1;
  search = "";
  height = "110px";
  /** Handle for debounced search timer */
  private searchTimeout: any;

  /* Language / localization */
  selectedLang: any;

  /* Dropdown reference */
  @ViewChild('dropdown') dropdown!: Dropdown;

  /* Virtual Scroll */
  virtualScrollOptions: ScrollerOptions = {
    delay: 0,
    showLoader: false,
    itemSize: 50,
    onScrollIndexChange: this.loadLazy.bind(this),
    autoSize: false,
  };

  constructor(
    private lookupListService: LookupListService,
    private cdr: ChangeDetectorRef,
    private translate: TranslateService
  ) {}

  /* ===== Lifecycle ===== */
  ngOnInit(): void {
    this.selectedLang = JSON.parse(
      localStorage.getItem("selectedLanguage") || "{}"
    );

    this.translate.onLangChange.subscribe(() => {
      this.selectedLang = JSON.parse(
        localStorage.getItem("selectedLanguage") || "{}"
      );

      // Re-render already loaded options without refetch
      this.options = this.options.map((o) => ({
        ...o,
        displayText: this.buildDisplayText(o),
      }));
      if (this.selectedItem) {
        this.selectedItem = {
          ...this.selectedItem,
          displayText: this.buildDisplayText(this.selectedItem),
        };
      }
      this.cdr.markForCheck();
    });

    this.getOptions(true);
  }

  ngOnChanges(changes: SimpleChanges): void {
    const queryChanged = changes["query"] && !changes["query"].firstChange;
    const functionNameChanged =
      changes["functionName"] && !changes["functionName"].firstChange;

    if (queryChanged || functionNameChanged) {
      this.search = "";
      this.getOptions(true);
    }
  }

  /* ===== CVA ===== */
  onChange = (_: any) => {};
  onTouched = () => {};

  writeValue(value: any): void {
    this.value = value;

    if (value) this.fetchSelectedItem();
    else this.selectedItem = null;

    this.cdr.markForCheck();
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this._disabled = isDisabled;
    this.cdr.markForCheck();
  }

  /* ===== Display helpers ===== */

  /** When a type is set, always filter on computed displayText. */
  get effectiveFilterBy(): string {
    return this.type ? "displayText" : this.filterBy;
  }

  private isLookupItem(x: any): x is LookupItem {
    return !!x && typeof x.id === "string";
  }

  get isEmployeeCombined(): boolean {
    return this.type === 'id-name';
  }
  
  /** Parse "1234-Name" */
  private parseFromText(
    str?: string
  ): { emp?: string; name?: string } {
    if (!str) return {};
    const idx = str.indexOf("-");
    if (idx > -1) {
      return {
        emp: str.slice(0, idx).trim(),
        name: str.slice(idx + 1).trim(),
      };
    }
    return { name: str.trim() };
  }

  /** Localized label from kv using selectedLang.name; falls back to text/optionLabel. */
  private localizedLabel(option: LookupItem): string {
    const key = this.selectedLang?.name;
    const fromKv = key ? option?.kv?.[key] : undefined;
    return String(
      fromKv ?? option?.text ?? (option as any)?.[this.optionLabel] ?? ""
    );
  }

  /** Build final label (type-aware + language-aware fallback) */
  private buildDisplayText(
    option: LookupItem | null | undefined
  ): string {
    if (!option) return "";

    const empNo = option.kv?.EmployeeNumber;
    const nameKV = option.kv?.EnglishName;
    const fromText = this.parseFromText(option.text);

    switch (this.type) {
      case "id-name": {
        const left = empNo ?? fromText.emp ?? "";
        const right =
          nameKV ?? fromText.name ?? this.localizedLabel(option);
        if (left && right) return `${left}-${right}`;
        return left || right || "";
      }
      case "text":
        return String(option.text ?? "");
      case "id":
        return String(option.id ?? "");
      case "name":
        return String(nameKV ?? fromText.name ?? "");
      default:
        return this.localizedLabel(option);
    }
  }

  getOptionName(): string {
    if (!this.value) return "";

    const fromSelected =
      this.selectedItem &&
      (this.selectedItem as any)[this.optionValue] === this.value
        ? this.selectedItem
        : this.options.find(
            (o: any) => o[this.optionValue] == this.value
          );

    if (!fromSelected) return "Loading...";
    return this.buildDisplayText(fromSelected);
  }

  private findCurrentOption(): LookupOption | undefined {
    return (
      this.selectedItem ??
      this.options.find((o: any) => o[this.optionValue] == this.value)
    );
  }

  getSelectedEmployeeNumber(): string {
    const opt = this.findCurrentOption();
    return opt?.kv?.EmployeeNumber ?? this.parseFromText(opt?.text)?.emp ?? "";
  }

  getSelectedEmployeeName(): string {
    const opt = this.findCurrentOption();
    return (
      opt?.kv?.EnglishName ??
      this.parseFromText(opt?.text)?.name ??
      (opt as any)?.[this.optionLabel] ??
      ""
    );
  }

  getEmployeeNumber(option: any): string {
    return option?.kv?.EmployeeNumber ?? this.parseFromText(option?.text)?.emp ?? "";
  }

  getEmployeeName(option: any): string {
    return (
      option?.kv?.EnglishName ??
      this.parseFromText(option?.text)?.name ??
      option?.[this.optionLabel] ??
      ""
    );
  }

  /* ===== Events ===== */
  onClear(): void {
    // Handle PrimeNG dropdown clear event
    this.clearValue();
  }

  private clearValue(): void {
    if (this.disabled) return;
    this.value = null;
    this.selectedItem = null;
    
    // Clear search and reset to fetch fresh data
    this.search = "";
    
    // Clear dropdown's internal filter if available
    if (this.dropdown && (this.dropdown as any).filterValue !== undefined) {
      (this.dropdown as any).filterValue = "";
    }
    
    // Clear any pending search timeout
    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
      this.searchTimeout = null;
    }
    
    // Reset loading state to ensure getOptions can proceed
    this.isLoading = false;
    
    // Call endpoint to fetch fresh data
    this.getOptions(true);
    this.onChange(null);
    this.valueDataChanged.emit(null);
    this.valueCleared.emit();
  }

  onValueChange(e: any): void {
    if (this.disabled) return;

    this.value = e;

    if (e == null) {
      this.clearValue();
      return;
    }

    const option =
      this.options.find((co: any) => co[this.optionValue] == this.value) ??
      null;
    this.selectedItem = option;

    this.loockupValue.emit(option);
    this.valueDataChanged.emit(option);

    this.onChange(this.value);
  }

  onSearch(event: any) {
    // Handle PrimeNG onFilter event (has 'filter' property) or custom input event (has 'target.value')
    this.search = event?.filter ?? event?.target?.value ?? "";

    // Debounce search: wait for `searchDebounce` ms and only
    // fire the request for the last typed value.
    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }

    this.searchTimeout = setTimeout(() => {
      this.getOptions(true);
    }, this.searchDebounce);
  }

  /* ===== Data ===== */
  getOptions(reset = false): void {
    if (reset) {
      this.pageIndex = 1;
      this.options = [];
    }
    if (this.isLoading) return;

    this.isLoading = true;

    const queryParams: SanedQuery = {
      pageSize: this.pageSize,
      pageIndex: this.pageIndex,
      search: this.search || undefined,
      filters: this.query?.filters || undefined,
    };

    // Keep your latest behavior:
    // - 'id-name' -> mergedLocale false
    // - others    -> mergedLocale true
    const useMergedLocale = this.type === "id-name" ? false : true;

    const call$ =
      this.lookupListService.getLookupLists<
        SanedResponse<SanedList<LookupItem>>
      >(
        this.entity,
        false,
        this.module,
        this.version,
        queryParams,
        this.getAll,
        useMergedLocale,
        this.functionName
      );

    call$.subscribe({
      next: (response: any) => {
        const list = response?.data as SanedList<LookupItem>;
        const items: LookupItem[] = Array.isArray(list?.items) ? list.items : [];

        const mapped: LookupOption[] = items
          .filter(this.isLookupItem)
          .map((item) => ({ ...item, displayText: this.buildDisplayText(item) }));

        this.options = reset ? mapped : [...this.options, ...mapped];
        this.totalRecords = list?.pageInfo?.totalItems ?? this.options.length;

        // Auto-select first option once on initial load
        if (this.selectFirstOnLoad && !this.value && this.options.length > 0) {
          const first = this.options[0];
          this.value = (first as any)[this.optionValue];
          this.selectedItem = first;

          this.onChange(this.value);
          this.loockupValue.emit(first);
          this.valueDataChanged.emit(first);

          this.selectFirstOnLoad = false;
        }

        if (this.options.length > 2) this.height = "200px";

        const hasSelected =
          this.value != null &&
          this.options.some((it: any) => it[this.optionValue] === this.value);

        const finish = () => {
          this.isLoading = false;
          this.cdr.markForCheck();
        };

        if (!hasSelected && this.value != null) {
          this.fetchSelectedItem().finally(finish);
        } else {
          finish();
        }
      },
      error: () => {
        this.isLoading = false;
        this.cdr.markForCheck();
      },
    });
  }

  private async fetchSelectedItem(): Promise<void> {
    if (!this.value) return;

    const existing = this.options.find(
      (i: any) => i[this.optionValue] === this.value
    );
    if (existing) {
      this.selectedItem = existing;
      return;
    }

    try {
      const queryParams: SanedQuery = {
        pageSize: 1,
        pageIndex: 1,
        filters: { [this.optionValue]: { value: this.value } },
      };

      const useMergedLocale = this.type === "id-name" ? false : true;

      const response = await firstValueFrom(
        this.lookupListService.getLookupLists<
          SanedResponse<SanedList<LookupItem>>
        >(
          this.entity,
          false,
          this.module,
          this.version,
          queryParams,
          this.getAll,
          useMergedLocale,
          this.functionName
        )
      );

      const list = response?.data;
      const item = Array.isArray(list?.items) ? list.items[0] : undefined;

      if (item && this.isLookupItem(item)) {
        const withDisplay: LookupOption = {
          ...item,
          displayText: this.buildDisplayText(item),
        };
        this.selectedItem = withDisplay;

        if (!this.options.some((o: any) => o[this.optionValue] === this.value)) {
          this.options = [withDisplay, ...this.options];
          this.totalRecords =
            this.totalRecords || list?.pageInfo?.totalItems || this.options.length;
        }
      }
    } catch (err) {
      // keep non-fatal
      console.error("Failed to fetch selected item", err);
    }
  }

  /* ===== Virtual Scroll ===== */
  loadLazy(event: any) {
    const totalItems = this.options.length;
    const remaining = this.totalRecords - totalItems;

    if (remaining > 0 && !this.isLoading && totalItems === event.last) {
      this.pageIndex += 1;
      this.getOptions();
    }
  }
}



@NgModule({
  declarations: [LookupSelectComponent, ApiMergedLocalePipe],
  imports: [CommonModule, DropdownModule, FormsModule, TooltipModule, TranslateModule,InputTextModule],
  exports: [LookupSelectComponent],
})
export class LookupSelectModule {}