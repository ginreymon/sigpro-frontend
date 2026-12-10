// Labels and looks of the SKU cells, shared by the integration matrix and the production orders grid,
// so a color always means the same state in both.

// Matrix cell state, from the SKU quantities of the integration endpoint (recordedQuantity,
// integratedQuantity, tepProcessedAndComplete). "To integrate" = recorded - integrated:
//   integrated = tepProcessedAndComplete (ordered = integrated),
//   ready      = recorded = ordered with something left to integrate: integrating completes the SKU
//                (selectable),
//   partial    = 0 < recorded < ordered: integrating leaves the SKU incomplete (selectable when
//                there is something left to integrate; 'danger' intent),
//   complete   = nothing to integrate and produced (completed + rejected + scrap) = ordered ('cancel' intent),
//   open       = has open records                                    ('action' intent),
//   warning    = completed units but no records (quantities only from the ERP, nothing to
//                integrate; informative only, no hover; 'warning' intent),
//   none       = nothing produced (outline only: gray border, no fill).
export type SkuCellState = 'integrated' | 'ready' | 'complete' | 'open' | 'partial' | 'warning' | 'none';

export const CELL_STATE_LABELS: Record<SkuCellState, string> = {
  integrated: 'Integrado',
  ready: 'Por integrar',
  complete: 'Completo',
  open: 'Registros abiertos',
  partial: 'Parcial',
  warning: 'Error',
  none: 'Sin producción',
};

// Tailwind classes of each matrix cell (background, text and border). Intent colors come from ButtonBase.
export const CELL_STATE_CLASSES: Record<SkuCellState, string> = {
  integrated: 'bg-success-soft text-success border-green-500 dark:bg-green-900/40 dark:text-green-300 dark:border-green-600',
  ready:
    'bg-brand-100 border-brand-300 cursor-pointer duration-200 font-semibold hover:bg-brand-200 hover:text-brand-900 dark:bg-brand-900/40 dark:border-brand-700 dark:text-brand-100',
  complete: 'text-gray-600 border-transparent hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-slate-800',
  open: 'text-gray-700 bg-gray-200 border-transparent hover:bg-gray-300 dark:bg-slate-700 dark:text-slate-100',
  partial: 'text-danger bg-danger-soft border-red-300 hover:bg-red-200 dark:bg-red-900/40 dark:text-red-300 dark:border-red-700',
  warning: 'text-warning bg-warning-soft border-amber-300 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-700',
  none: 'bg-transparent text-slate-500 border-slate-300 dark:text-slate-400 dark:border-slate-600',
};

// Replaces the `ready` look once the user picked the cell.
export const CELL_SELECTED_CLASSES = 'bg-brand-500 text-white border-brand-500';

// Same, for a picked partial cell: it keeps the red of its state.
export const CELL_SELECTED_PARTIAL_CLASSES = 'bg-red-500 text-white border-red-500';
