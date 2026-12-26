export function formatMonth(yearMonth: string): string {
  return yearMonth.replace('-', '.')
}

export function formatYearRange(startYear: number, endYear: number): string {
  return startYear === endYear ? String(startYear) : `${startYear} — ${endYear}`
}
