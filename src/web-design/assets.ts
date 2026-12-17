const artwork = import.meta.glob<string>('./art/*.webp', { eager: true, import: 'default' })

export function asset(path: string) {
  return artwork['.' + path]
}
