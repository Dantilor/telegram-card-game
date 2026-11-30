/** `YYYY-MM-DD.N` legal editions compare chronologically. Non-matching input never satisfies a minimum. */
export function isLegalVersionAtLeast(version: string, minimum: string): boolean {
  const parse = (v: string): [string, number] | null => {
    const m = /^(\d{4}-\d{2}-\d{2})\.(\d+)$/.exec(v)
    return m ? [m[1], Number(m[2])] : null
  }
  const a = parse(version)
  const b = parse(minimum)
  if (!a || !b) return false
  if (a[0] !== b[0]) return a[0] > b[0]
  return a[1] >= b[1]
}
