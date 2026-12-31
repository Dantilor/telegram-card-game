/** Equal scores share a place. Keep the original order within a tie. */
export function standings<T>(entries: T[], compare: (a: T, b: T) => number) {
  const sorted = [...entries].sort(compare)
  let rank = 1
  return sorted.map((entry, index) => {
    if (index && compare(sorted[index - 1]!, entry) !== 0) rank = index + 1
    return { entry, rank }
  })
}

export function points(score: number) {
  const abs = Math.abs(score)
  const last = abs % 10
  const many = abs % 100 >= 11 && abs % 100 <= 14
  const word = many ? 'очков' : last === 1 ? 'очко' : last >= 2 && last <= 4 ? 'очка' : 'очков'
  return `${score} ${word}`
}
