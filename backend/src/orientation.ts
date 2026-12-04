import type { Gender } from './rules'

/**
 * Orientation replaces the free "interested in" picker.
 * Each orientation names the genders that person is open to.
 * A profile appears only when both people are in each other's set.
 *
 * - gay: men
 * - lesbiana: women
 * - bisexual: men, women, and otro
 * - heterosexual: the other binary gender. Gender otro is open to men and women, not to other otro.
 *
 * Gender otro has no single opposite, so gay/lesbiana still mean "men" and "women".
 * An otro person who picks gay is open to men, but gay men only see men, so they meet
 * bisexual men (who are open to otro) and not gay men. Heterosexual otro meets bisexual
 * men and women, not straight men or women, because straight feeds stay on the opposite binary gender.
 * Accounts with no orientation keep the stored interest list.
 */
export const ORIENTATIONS = ['gay', 'lesbiana', 'bisexual', 'heterosexual'] as const

export type Orientation = (typeof ORIENTATIONS)[number]

export function isOrientation(value: unknown): value is Orientation {
  return typeof value === 'string' && (ORIENTATIONS as readonly string[]).includes(value)
}

export function attractedTo(gender: Gender, orientation: Orientation): Gender[] {
  if (orientation === 'gay') return ['hombre']
  if (orientation === 'lesbiana') return ['mujer']
  if (orientation === 'bisexual') return ['hombre', 'mujer', 'otro']
  if (gender === 'hombre') return ['mujer']
  if (gender === 'mujer') return ['hombre']
  return ['hombre', 'mujer']
}

export function mutuallyCompatible(
  a: { gender: Gender; orientation: Orientation | null; interestedIn: Gender[] },
  b: { gender: Gender; orientation: Orientation | null; interestedIn: Gender[] },
): boolean {
  if (a.orientation && b.orientation) {
    return attractedTo(a.gender, a.orientation).includes(b.gender) && attractedTo(b.gender, b.orientation).includes(a.gender)
  }
  return a.interestedIn.includes(b.gender) && b.interestedIn.includes(a.gender)
}
