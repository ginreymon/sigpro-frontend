// Header look of the SKU tables (integration matrix and production orders grid): one source so both match.
export const TABLE_HEAD = {
  // thead / sticky header cells background + text color
  bg: 'bg-slate-100 dark:bg-slate-800',
  text: 'text-slate-600 dark:text-slate-300',
  // every header cell: compact padding, small semibold type
  cell: 'px-2 py-1.5 text-xs font-semibold',
} as const;

// Full class string of a header cell (background and text come from the thead).
export const TABLE_HEAD_CELL = TABLE_HEAD.cell;
export const TABLE_HEAD_ROW = `${TABLE_HEAD.bg} ${TABLE_HEAD.text}`;
// Frame around the table, same as the integration matrix.
export const TABLE_FRAME = 'rounded-md border border-slate-200 dark:border-slate-700';
