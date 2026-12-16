/** Username suggested from the satellite's company name: first two words, lowercase, joined by "_". */
export function satelliteUsername(companyName: string | null | undefined): string {
  return (companyName ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 2).join('_').toLowerCase();
}
