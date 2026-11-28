export const GENDERS = ['mujer', 'hombre', 'otro'] as const
export type Gender = (typeof GENDERS)[number]

export function isGender(value: unknown): value is Gender {
  return typeof value === 'string' && (GENDERS as readonly string[]).includes(value)
}

/**
 * Both people can like. The first message is restricted:
 * if the match includes a woman, only a woman may send it.
 * Matches with no woman (hombre/hombre, hombre/otro, otro/otro) can be opened by either person.
 * Once any message exists, both can write.
 */
export function canSendMessage(sender: Gender, other: Gender, hasMessages: boolean): boolean {
  if (hasMessages) return true
  const hasWoman = sender === 'mujer' || other === 'mujer'
  if (!hasWoman) return true
  return sender === 'mujer'
}

export function waitingForHer(sender: Gender, other: Gender, hasMessages: boolean): boolean {
  return !hasMessages && !canSendMessage(sender, other, false)
}
