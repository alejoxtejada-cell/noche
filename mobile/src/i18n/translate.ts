export type Vars = Record<string, string | number>
export type TFunction = (key: string, vars?: Vars) => string
export type Dictionary = { [key: string]: string | Dictionary }

export function lookup(dict: Dictionary, key: string): string | undefined {
  const parts = key.split('.')
  let current: string | Dictionary | undefined = dict
  for (const part of parts) {
    if (!current || typeof current === 'string') return undefined
    current = current[part]
  }
  return typeof current === 'string' ? current : undefined
}

export function fill(text: string, vars?: Vars): string {
  if (!vars) return text
  return Object.entries(vars).reduce((acc, [key, value]) => acc.split(`{${key}}`).join(String(value)), text)
}

export function translate(dict: Dictionary, fallback: Dictionary, key: string, vars?: Vars): string {
  const text = lookup(dict, key) ?? lookup(fallback, key) ?? key
  return fill(text, vars)
}
