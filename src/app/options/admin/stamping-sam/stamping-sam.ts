import { Component, signal } from '@angular/core';
import { WorkSpaceLayout } from '../../../layouts/work-space-layout/work-space-layout';
import { DataTable } from '../../../shared/components/table/data-table/data-table';
import { UiErrorMessage } from '../../../shared/elements/ui-error-message/ui-error-message';
import { Metadata } from '../../../shared/components/widgets/metadata/metadata';
import { AdminOnlyCrudPage } from '../../../common/classes/admin-only-crud-page';
import { StampingReferenceSam } from '../../../models/stamping/stamping-reference-sam';
import { ModalLayout } from '../../../shared/components/layout/modal-layout/modal-layout';
import { SideModalLayout } from '../../../shared/components/layout/side-modal-layout/side-modal-layout';
import { ReactiveFormsModule, Validators } from '@angular/forms';
import { distinctUntilChanged, finalize, Subscription } from 'rxjs';
import { StampingReferenceSamService } from '../../../services/stamping/stamping-reference-sam-service';
import { UiFormField } from '../../../shared/elements/ui-form-field/ui-form-field';
import { UiFormSection } from '../../../shared/elements/ui-form-section/ui-form-section';
import { UiInfoPanel } from '../../../shared/elements/ui-info-panel/ui-info-panel';
import { UiInput } from '../../../shared/elements/ui-input/ui-input';
import { UiSelect } from '../../../shared/elements/ui-select/ui-select';
import { UiCombobox } from '../../../shared/elements/ui-combobox/ui-combobox';
import { UiIcon } from '../../../shared/elements/ui-icon/ui-icon';
import { UiIconStateDirective } from '../../../directives/ui-icon-state-directive';
import { UiCheckbox } from '../../../shared/elements/ui-checkbox/ui-checkbox';
import { TableTemplate } from '../../../directives/table-template';
import { CharSquare } from '../../../shared/components/widgets/char-square/char-square';
import { TableColumn } from '../../../common/interfaces/table-column';
import { TableToolsButtons } from '../../../common/interfaces/table-tools-buttons';
import { UiTabs, TabItem } from '../../../shared/elements/ui-tabs/ui-tabs';
import { SamTargetCalculator } from '../../../shared/components/production/widgets/sam-target-calculator/sam-target-calculator';
import { SamTargetCalculatorPanel } from '../../../shared/components/production/widgets/sam-target-calculator/sam-target-calculator-panel';
import { SamCalculatorStateService } from '../../../shared/components/production/widgets/sam-target-calculator/sam-calculator-state';
import { calcSamTarget } from '../../../shared/components/production/widgets/sam-target-calculator/sam-target-formula';
import { TableActions } from '../../../common/interfaces/table-actions';
import { TableActionEvent } from '../../../common/interfaces/table-action-event';
import { Reference } from '../../../models/stamping/reference';
import { ReferencesService } from '../../../services/stamping/references-service';
import { StampingMachineType } from '../../../models/stamping/stamping-machine-type';
import { StampingMachineTypeService } from '../../../services/stamping/stamping-machine-type-service';
import { StampingPiece } from '../../../models/stamping/stamping-piece';
import { StampingPieceService } from '../../../services/stamping/stamping-piece-service';
import { StampingLocation } from '../../../models/stamping/stamping-location';
import { StampingLocationService } from '../../../services/stamping/stamping-location-service';
import { StampingStampTypeDescription } from '../../../models/stamping/stamping-stamp-type-description';
import { StampingStampTypeDescriptionService } from '../../../services/stamping/stamping-stamp-type-description-service';
import { StampingFabricType } from '../../../models/stamping/stamping-fabric-type';
import { StampingFabricTypeService } from '../../../services/stamping/stamping-fabric-type-service';
import { StampingTechnique } from '../../../models/stamping/stamping-technique';
import { StampingTechniqueService } from '../../../services/stamping/stamping-technique-service';
import { StampingLayoutForm } from '../../../models/stamping/stamping-layout-form';
import { StampingLayoutFormService } from '../../../services/stamping/stamping-layout-form-service';

const TABS: TabItem[] = [
  { key: 'identification', label: 'Código' },
  { key: 'production', label: 'Producción' },
  { key: 'sam', label: 'SAM' },
  { key: 'process', label: 'Proceso' },
];

const TAB_FIELDS: Record<string, string[]> = {
  identification: ['no_reference', 'rowid_item', 'reference_code'],
  production: ['location', 'machine_type', 'piece', 'task_people_count', 'stamped_pieces', 'pieces_per_board', 'fabric_type'],
  process: ['stamp_type_description', 'technique', 'frames', 'inks', 'prints', 'layout_form', 'pre_dried'],
  sam: ['sam', 'is_active'],
};

// Configuration copied when duplicating a row (ids, audit, is_active and derived fields are excluded).
const DUPLICATE_FIELDS: (keyof StampingReferenceSam)[] = [
  'rowid_item', 'machine_type', 'task_people_count', 'piece', 'stamped_pieces', 'sam', 'location',
  'stamp_type_description', 'technique', 'fabric_type', 'frames', 'inks', 'prints',
  'pieces_per_board', 'layout_form', 'pre_dried',
];

@Component({
  selector: 'app-stamping-sam',
  imports: [
    WorkSpaceLayout,
    DataTable,
    UiErrorMessage,
    Metadata,
    ModalLayout,
    SideModalLayout,
    ReactiveFormsModule,
    UiFormField,
    UiFormSection,
    UiInfoPanel,
    UiInput,
    UiCheckbox,
    UiIcon,
    UiIconStateDirective,
    TableTemplate,
    CharSquare,
    UiTabs,
    UiSelect,
    UiCombobox,
    SamTargetCalculator,
    SamTargetCalculatorPanel,
  ],
  providers: [SamCalculatorStateService],
  templateUrl: './stamping-sam.html',
  styleUrl: './stamping-sam.css',
})
export class StampingSam extends AdminOnlyCrudPage<StampingReferenceSam> {
  protected override entityName: string = 'SAM';

  // Also embedded as a tab inside stamping/machines-config (module 'stamping'),
  // not just its standalone route under admin — CRUD stays enabled there too.
  protected override get isAdminModule(): boolean {
    const moduleUrl = this.routeContext.currentModule?.url;
    return moduleUrl === 'admin' || moduleUrl === 'stamping';
  }

  protected override tableToolsButtons: TableToolsButtons = {
    filter: { enabled: false },
    columns: { enabled: false },
    export: { enabled: false },
    addItem: { enabled: this.isAdminModule },
  };

  tabs = TABS;
  activeTab = signal('identification');
  references = signal<Reference[]>([]);
  referencesLoading = signal(false);
  referencesError = signal<string | null>(null);
  machineTypes = signal<StampingMachineType[]>([]);
  pieces = signal<StampingPiece[]>([]);
  locations = signal<StampingLocation[]>([]);
  stampTypeDescriptions = signal<StampingStampTypeDescription[]>([]);
  fabricTypes = signal<StampingFabricType[]>([]);
  techniques = signal<StampingTechnique[]>([]);
  layoutForms = signal<StampingLayoutForm[]>([]);

  // Modal titles for this page: "Nuevo" (create and duplicate) / "Editar".
  protected override get actions(): TableActions {
    const base = super.actions;
    return {
      ...base,
      create: { ...base.create, title: 'Nuevo' },
      edit: { ...base.edit, title: 'Editar' },
    };
  }

  onTabChange(key: string): void {
    this.activeTab.set(key);
  }

  // Vista previa en el form (sin id todavía) — replica exactamente la
  // fórmula de StampingReferenceSam.tasks_per_hour: round(60 * task_people_count / sam).
  protected calcTasksPerHour(sam: string | number | null, taskPeopleCount: string | number | null): string | null {
    const people = Number(taskPeopleCount);
    if (!people || people <= 0) return null;
    return calcSamTarget(sam, 60, people);
  }

  get tabsView(): TabItem[] {
    return this.tabs.map((tab) => ({ ...tab, hasError: this.tabHasError(tab.key) }));
  }

  private tabHasError(key: string): boolean {
    return (TAB_FIELDS[key] ?? []).some((name) => {
      const control = this.modelForm.get(name);
      return !!control && control.invalid && control.touched;
    });
  }

  private noReferenceSub?: Subscription;

  private wireNoReferenceDependency(): void {
    this.noReferenceSub?.unsubscribe();
    // `validateModelForm()` (base-crud-page.ts) calls `updateValueAndValidity({
    // emitEvent: true })` on every control on submit — Angular re-emits
    // `valueChanges` unconditionally from that call, even when the value
    // didn't change. `distinctUntilChanged()` alone doesn't cover this:
    // `prepareFormForAction()` rebuilds modelForm (and re-subscribes here)
    // on every modal open, so on the FIRST save of an edit session there's no
    // prior value yet to dedupe against — that first spurious emission still
    // got through and wiped `reference_code`/`rowid_item` right before the
    // form's own values were read for the request. `no_reference` is only
    // ever user-togglable while creating (disabled during edit — see
    // actionHandler), so skip the reset whenever it's disabled: any emission
    // while disabled is necessarily this spurious re-validation echo, not a
    // real change.
    this.noReferenceSub = this.noReference!.valueChanges.pipe(distinctUntilChanged()).subscribe((requiresReference) => {
      if (this.noReference?.disabled) return;
      this.rowidItem?.setValue(null);
      this.referenceCode?.setValue(null);
      this.syncRowidItemValidator(requiresReference);
    });
  }

  private syncRowidItemValidator(requiresReference = !!this.noReference?.value): void {
    this.rowidItem?.setValidators(requiresReference ? [Validators.required] : []);
    this.rowidItem?.updateValueAndValidity({ emitEvent: false });
  }

  protected override closeModelForm(): void {
    this.activeTab.set('identification');
    super.closeModelForm();
  }

  constructor(
    stampingReferenceSamService: StampingReferenceSamService,
    private referencesService: ReferencesService,
    private stampingMachineTypeService: StampingMachineTypeService,
    private stampingPieceService: StampingPieceService,
    private stampingLocationService: StampingLocationService,
    private stampingStampTypeDescriptionService: StampingStampTypeDescriptionService,
    private stampingFabricTypeService: StampingFabricTypeService,
    private stampingTechniqueService: StampingTechniqueService,
    private stampingLayoutFormService: StampingLayoutFormService,
  ) {
    super(stampingReferenceSamService);
  }

  ngOnInit(): void {
    this.wslService.start();
    this.referencesLoading.set(true);
    this.referencesError.set(null);
    this.referencesService.getAll()
      .pipe(finalize(() => {
        this.referencesLoading.set(false);
        this.wslService.end();
      }))
      .subscribe({
        next: (references) => {
          this.references.set(references);
          this.referencesError.set(null);
        },
        error: (err) => {
          this.references.set([]);
          // The endpoint answers 404 when there are no references yet: that is an empty list, not a failure.
          if (err?.status === 404) return;
          this.referencesError.set('No se pudieron cargar las referencias.');
        },
      });

    this.loadList(this.stampingMachineTypeService, this.machineTypes);
    this.loadList(this.stampingPieceService, this.pieces);
    this.loadList(this.stampingLocationService, this.locations);
    this.loadList(this.stampingStampTypeDescriptionService, this.stampTypeDescriptions);
    this.loadList(this.stampingFabricTypeService, this.fabricTypes);
    this.loadList(this.stampingTechniqueService, this.techniques);
    this.loadList(this.stampingLayoutFormService, this.layoutForms);
  }

  protected override actionHandler(event: TableActionEvent<StampingReferenceSam>): void {
    super.actionHandler(event);
    this.autoFilledCode = null;
    if (event.type === 'edit') {
      this.modelForm.patchValue(
        {
          ...event.obj,
          no_reference: !!event.obj.rowid_item,
        },
        { emitEvent: false },
      );
      this.syncRowidItemValidator();
      this.noReference?.disable({ emitEvent: false });
      // `actionType` is only set after the form is built, so the edit-only validator is applied here.
      this.isActive?.setValidators([Validators.required]);
      this.isActive?.updateValueAndValidity({ emitEvent: false });
    }
  }

  /**
   * Opens the create modal pre-filled with the configuration of an existing row.
   * The source record is never modified; `reference_code` is left empty because it must be unique.
   */
  protected duplicateRow(row: StampingReferenceSam): void {
    this.actionHandler({ obj: {} as StampingReferenceSam, type: 'create', action: this.actions.create });
    const values: Partial<Record<keyof StampingReferenceSam, unknown>> = {};
    for (const field of DUPLICATE_FIELDS) values[field] = row[field] ?? null;
    this.modelForm.patchValue(
      { ...values, reference_code: null, no_reference: !!row.rowid_item },
      { emitEvent: false },
    );
    this.syncRowidItemValidator();
  }

  // Last reference code written automatically from a SIESA selection (never a user-typed one).
  private autoFilledCode: string | null = null;

  onReferenceSelect(event: { index: number; value: Reference }): void {
    const currentCode = this.referenceCode?.value;
    const codeIsAuto = !currentCode || currentCode === this.autoFilledCode;
    if (!event.value) {
      // Selection cleared: drop rowid_item and the code we filled in ourselves.
      this.rowidItem?.setValue(null);
      if (codeIsAuto) this.referenceCode?.setValue(null);
      this.autoFilledCode = null;
      return;
    }
    this.rowidItem?.setValue(event.value.rowid_item);
    if (codeIsAuto) {
      this.referenceCode?.setValue(event.value.reference);
      this.autoFilledCode = event.value.reference;
    }
  }

  protected override get columns(): TableColumn<StampingReferenceSam>[] {
    return [
      { field: 'reference_code', label: 'Código' },
      {
        type: 'template',
        label: 'Referencia',
        templateName: 'referenceTemplate',
        // Enables the column filter on the displayed SIESA reference.
        filterValue: (row) => row.reference?.reference ?? '',
      },
      { field: 'machine_type_name', label: 'Tipo de Máquina' },
      { field: 'stamped_pieces', label: 'Piezas Estampadas', align: 'center' },
      { field: 'task_people_count', label: 'Personas por Tarea', align: 'center' },
      { type: 'template', label: 'Tarea por hora', templateName: 'tasksPerHourTemplate', align: 'center' },
      { type: 'template', label: 'SAM', templateName: 'samTemplate', align: 'center' },
    ];
  }

  protected override initializeModelForm(): void {
    this.modelForm = this.fb.group({
      no_reference: [true],
      rowid_item: [null, [Validators.required]],
      reference_code: [null, [Validators.required, Validators.minLength(2)]],
      machine_type: [null, [Validators.required]],
      task_people_count: [null, [Validators.required, Validators.min(1)]],
      piece: [null, [Validators.required]],
      stamped_pieces: [null, [Validators.required, Validators.min(1)]],
      sam: [null, [Validators.required, Validators.min(0.0001)]],
      is_active: [null],
      location: [null],
      stamp_type_description: [null],
      technique: [null],
      fabric_type: [null],
      frames: [null],
      inks: [null],
      prints: [null],
      pieces_per_board: [null],
      layout_form: [null],
      pre_dried: [null],
    });
    this.wireNoReferenceDependency();
  }

  get noReference() { return this.modelForm.get('no_reference'); }
  get rowidItem() { return this.modelForm.get('rowid_item'); }
  get referenceCode() { return this.modelForm.get('reference_code'); }
  get machineType() { return this.modelForm.get('machine_type'); }
  get taskPeopleCount() { return this.modelForm.get('task_people_count'); }
  get piece() { return this.modelForm.get('piece'); }
  get stampedPieces() { return this.modelForm.get('stamped_pieces'); }
  get location() { return this.modelForm.get('location'); }
  get stampTypeDescription() { return this.modelForm.get('stamp_type_description'); }
  get technique() { return this.modelForm.get('technique'); }
  get fabricType() { return this.modelForm.get('fabric_type'); }
  get frames() { return this.modelForm.get('frames'); }
  get inks() { return this.modelForm.get('inks'); }
  get prints() { return this.modelForm.get('prints'); }
  get piecesPerBoard() { return this.modelForm.get('pieces_per_board'); }
  get layoutForm() { return this.modelForm.get('layout_form'); }
  get preDried() { return this.modelForm.get('pre_dried'); }
  get sam() { return this.modelForm.get('sam'); }
  get isActive() { return this.modelForm.get('is_active'); }

  protected override submit(): void {
    const { no_reference, ...formValue } = this.modelForm.value;
    const normalized = Object.fromEntries(
      Object.entries(formValue).map(([key, value]) => [key, value === '' ? null : value]),
    );
    const reference: Partial<StampingReferenceSam> = {
      ...normalized,
      is_active: this.isActive?.value ?? true,
    };
    super.submit(reference, undefined, (err) => {
      const hasFieldErrors = this.markServerFieldErrors(err);
      this.errorMessage.set(
        hasFieldErrors
          ? 'Uno o varios campos tienen errores. Revisa los campos marcados.'
          : 'Ocurrió un error. Intente nuevamente.',
      );
      // Surface the first tab holding a server error (e.g. duplicated reference_code).
      const tab = this.tabs.find((t) => (TAB_FIELDS[t.key] ?? []).some((name) => this.modelForm.get(name)?.hasError('serverError')));
      if (tab) this.activeTab.set(tab.key);
    });
  }
}
