/** Module data shown in the home "module info" strip, taken from the module-shift-summary row. */
export interface ModuleInfo {
  module_id: number;
  location: string | null;
  description: string | null;
  started_at: string | null;
  failed?: boolean;
}
