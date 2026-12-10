/**
 * Moves keyboard focus to the first invalid field inside `root` and scrolls it into view.
 * Call it after a failed submit, once the controls are marked as touched.
 */
export function focusFirstInvalid(root: ParentNode = document): void {
  const target = root.querySelector<HTMLElement>('[aria-invalid="true"], .ng-invalid:is(input, select, textarea)');
  if (!target) return;
  target.scrollIntoView({ block: 'center', behavior: 'smooth' });
  target.focus({ preventScroll: true });
}
