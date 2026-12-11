import { TableRow } from '../../../../common/interfaces/table-row';

export class TableFilterState<T> {
  private activeFilters = new Map<string, Set<any>>();
  private rangeFilters = new Map<string, { min: string; max: string }>();
  private currentSearchTerm = '';
  private getters = new Map<string, (obj: T) => any>();

  setValueGetters(getters: Map<string, (obj: T) => any>): void {
    this.getters = getters;
  }

  private valueOf(field: string, obj: T): any {
    return this.getters.get(field)?.(obj) ?? (obj as any)[field];
  }

  isFilterActive(field: string): boolean {
    return (this.activeFilters.get(field)?.size ?? 0) > 0 || this.rangeFilters.has(field);
  }

  getRange(field: string): { min: string; max: string } {
    return this.rangeFilters.get(field) ?? { min: '', max: '' };
  }

  setRange(field: string, min: string, max: string): void {
    if (!min && !max) this.rangeFilters.delete(field);
    else this.rangeFilters.set(field, { min, max });
  }

  isValueChecked(field: string, value: any): boolean {
    return this.activeFilters.get(field)?.has(value) ?? false;
  }

  toggleFilterValue(field: string, value: any): void {
    if (!this.activeFilters.has(field)) {
      this.activeFilters.set(field, new Set());
    }
    const vals = this.activeFilters.get(field)!;
    if (vals.has(value)) vals.delete(value);
    else vals.add(value);
    if (vals.size === 0) this.activeFilters.delete(field);
  }

  clearFilter(field: string): void {
    this.activeFilters.delete(field);
    this.rangeFilters.delete(field);
  }

  get activeCount(): number {
    return new Set([...this.activeFilters.keys(), ...this.rangeFilters.keys()]).size;
  }

  clearAll(): void {
    this.activeFilters.clear();
    this.rangeFilters.clear();
  }

  setSearchTerm(term: string): void {
    this.currentSearchTerm = term;
  }

  getUniqueValues(field: string, rows: TableRow<T>[]): any[] {
    const seen = new Set<any>();
    const result: any[] = [];
    for (const row of rows) {
      const val = this.valueOf(field, row.obj);
      if (!seen.has(val)) {
        seen.add(val);
        result.push(val);
      }
    }
    return result.sort((a, b) => {
      if (a == null) return 1;
      if (b == null) return -1;
      return String(a).localeCompare(String(b), undefined, { numeric: true });
    });
  }

  // Compares numerically when both bounds/values are numbers, otherwise lexically (ISO dates sort correctly).
  private inRange(value: any, min: string, max: string): boolean {
    if (value == null || value === '') return false;
    const numeric = !Number.isNaN(Number(value)) && (!min || !Number.isNaN(Number(min))) && (!max || !Number.isNaN(Number(max)));
    const v = numeric ? Number(value) : String(value);
    if (min && v < (numeric ? Number(min) : min)) return false;
    if (max && v > (numeric ? Number(max) : max)) return false;
    return true;
  }

  apply(rows: TableRow<T>[], searchEnabled: boolean, columnFilterEnabled: boolean): TableRow<T>[] {
    let filtered = rows;

    if (searchEnabled) {
      const term = this.currentSearchTerm.toLowerCase().trim();
      if (term) {
        filtered = filtered.filter((row) =>
          Object.values(row.obj as object).some((v) => String(v ?? '').toLowerCase().includes(term)),
        );
      }
    }

    if (columnFilterEnabled) {
      for (const [field, values] of this.activeFilters) {
        if (values.size > 0) {
          filtered = filtered.filter((row) => values.has(this.valueOf(field, row.obj)));
        }
      }
      for (const [field, { min, max }] of this.rangeFilters) {
        filtered = filtered.filter((row) => this.inRange(this.valueOf(field, row.obj), min, max));
      }
    }

    return filtered;
  }
}
