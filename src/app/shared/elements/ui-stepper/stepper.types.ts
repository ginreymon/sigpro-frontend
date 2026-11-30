/** One step of a multi-step form. Completion and errors are set by the parent from real form state. */
export interface StepItem {
  key: string;
  label: string;
  /** Optional secondary line (shown in vertical layout only). */
  description?: string;
  disabled?: boolean;
  /** Step has validation errors. */
  hasError?: boolean;
  /** Step passed validation. Never inferred from navigation. */
  completed?: boolean;
}

export type StepState = 'active' | 'completed' | 'pending' | 'error' | 'disabled';
export type StepperOrientation = 'horizontal' | 'vertical';
export type StepperSize = 'normal' | 'small';
