export type VenueSeed = {
  id: string
  name: string
  district: string
  address: string
  lat: number
  lng: number
  blurb: string
}

/**
 * Fictional venues for the prototype. Coordinates sit in real Lima districts
 * so a phone that is actually there can pass the 150 m check.
 * Every row is an example, not a real business.
 */
export const VENUES: VenueSeed[] = [
  {
    id: 'bruma-barranco',
    name: 'Bruma Social Club (ejemplo)',
    district: 'Barranco',
    address: 'Av. Ejemplo 120, Barranco',
    lat: -12.1497,
    lng: -77.0219,
    blurb: 'Pista chica y luces bajas. Local ficticio.',
  },
  {
    id: 'niebla-barranco',
    name: 'Sala Niebla (ejemplo)',
    district: 'Barranco',
    address: 'Jr. Ficticio 48, Barranco',
    lat: -12.1555,
    lng: -77.0245,
    blurb: 'Sala de demostración a unas cuadras del malecón.',
  },
  {
    id: 'azotea-miraflores',
    name: 'Azotea Malecón Demo (ejemplo)',
    district: 'Miraflores',
    address: 'Malecón Ejemplo 800, Miraflores',
    lat: -12.1318,
    lng: -77.0304,
    blurb: 'Terraza de mentira con vista al mar.',
  },
  {
    id: 'patio-oro-miraflores',
    name: 'Patio Oro (ejemplo)',
    district: 'Miraflores',
    address: 'Calle Demo 210, Miraflores',
    lat: -12.1219,
    lng: -77.03,
    blurb: 'Patio interior ficticio, cerca del parque.',
  },
  {
    id: 'salon-280-san-isidro',
    name: 'Salón 280 (ejemplo)',
    district: 'San Isidro',
    address: 'Av. Ejemplo 280, San Isidro',
    lat: -12.097,
    lng: -77.0364,
    blurb: 'Salón de demostración, música baja.',
  },
  {
    id: 'nave-san-isidro',
    name: 'Nave Isidro (ejemplo)',
    district: 'San Isidro',
    address: 'Calle Ficticia 15, San Isidro',
    lat: -12.1052,
    lng: -77.0388,
    blurb: 'Club ficticio con barra larga.',
  },
  {
    id: 'jardin-surco',
    name: 'Jardín Luciérnaga (ejemplo)',
    district: 'Santiago de Surco',
    address: 'Av. Demo 1500, Santiago de Surco',
    lat: -12.138,
    lng: -76.992,
    blurb: 'Jardín nocturno de ejemplo.',
  },
  {
    id: 'terraza-surco',
    name: 'Terraza Surco Demo (ejemplo)',
    district: 'Santiago de Surco',
    address: 'Calle Ejemplo 90, Santiago de Surco',
    lat: -12.1245,
    lng: -76.9985,
    blurb: 'Terraza ficticia, copas y sillas bajas.',
  },
  {
    id: 'sala-lince',
    name: 'Sala Lince Norte (ejemplo)',
    district: 'Lince',
    address: 'Av. Ejemplo 640, Lince',
    lat: -12.0838,
    lng: -77.0368,
    blurb: 'Sala de demostración en Lince.',
  },
  {
    id: 'bodega-lince',
    name: 'Bodega Nocturna (ejemplo)',
    district: 'Lince',
    address: 'Jr. Ficticio 22, Lince',
    lat: -12.0892,
    lng: -77.0315,
    blurb: 'Bodega-bar inventada para la demo.',
  },
  {
    id: 'club-molina',
    name: 'Club La Molina Ficticio (ejemplo)',
    district: 'La Molina',
    address: 'Av. Demo 300, La Molina',
    lat: -12.0795,
    lng: -76.918,
    blurb: 'Club de ejemplo al este de la ciudad.',
  },
  {
    id: 'patio-jesus-maria',
    name: 'Patio Jesús María (ejemplo)',
    district: 'Jesús María',
    address: 'Calle Ejemplo 77, Jesús María',
    lat: -12.0762,
    lng: -77.0465,
    blurb: 'Patio ficticio, barrio residencial.',
  },
  {
    id: 'salon-magdalena',
    name: 'Salón Magdalena (ejemplo)',
    district: 'Magdalena del Mar',
    address: 'Av. Ejemplo 410, Magdalena del Mar',
    lat: -12.0955,
    lng: -77.071,
    blurb: 'Salón de demostración cerca del mar.',
  },
  {
    id: 'mirador-chorrillos',
    name: 'Mirador Chorrillos Demo (ejemplo)',
    district: 'Chorrillos',
    address: 'Malecón Ficticio 12, Chorrillos',
    lat: -12.1685,
    lng: -77.0255,
    blurb: 'Mirador inventado, viento y luces.',
  },
  {
    id: 'galeria-san-borja',
    name: 'Galería San Borja (ejemplo)',
    district: 'San Borja',
    address: 'Av. Demo 520, San Borja',
    lat: -12.1085,
    lng: -77.0025,
    blurb: 'Galería-bar de ejemplo.',
  },
  {
    id: 'azotea-cercado',
    name: 'Azotea Cercado (ejemplo)',
    district: 'Cercado de Lima',
    address: 'Jirón Ejemplo 300, Cercado de Lima',
    lat: -12.0464,
    lng: -77.0428,
    blurb: 'Azotea ficticia en el centro.',
  },
  {
    id: 'club-pueblo-libre',
    name: 'Club Pueblo Libre (ejemplo)',
    district: 'Pueblo Libre',
    address: 'Av. Ficticia 180, Pueblo Libre',
    lat: -12.0775,
    lng: -77.0635,
    blurb: 'Club de demostración, cuadra tranquila.',
  },
]

export const DISTRICT_ORDER = [
  'Barranco',
  'Miraflores',
  'San Isidro',
  'Santiago de Surco',
  'Lince',
  'La Molina',
  'Jesús María',
  'Magdalena del Mar',
  'San Borja',
  'Pueblo Libre',
  'Cercado de Lima',
  'Chorrillos',
]
