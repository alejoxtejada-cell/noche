export function horaLima(iso: string): string {
  return new Intl.DateTimeFormat('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'America/Lima',
  }).format(new Date(iso))
}

export function cierreEn(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now()
  if (ms <= 0) return 'La noche ya cerró'
  const hours = Math.floor(ms / 3_600_000)
  const minutes = Math.floor((ms % 3_600_000) / 60_000)
  if (hours <= 0) return `Cierra en ${minutes} min`
  return `Cierra en ${hours} h ${minutes} min`
}

export function pistaMatch(input: {
  esperandoElla: boolean
  puedesEscribir: boolean
  tieneMensajes: boolean
  soyMujer: boolean
  otraGenero?: 'mujer' | 'hombre' | 'otro'
}): string {
  if (input.esperandoElla) return 'Esperando que la lobita escriba'
  if (!input.tieneMensajes && input.puedesEscribir && input.soyMujer) {
    if (input.otraGenero === 'hombre') return 'Escríbele al lobito primero'
    if (input.otraGenero === 'mujer') return 'Escríbele a la lobita primero'
    return 'Escribe primero'
  }
  if (!input.tieneMensajes && input.puedesEscribir) return 'Puedes empezar la conversación'
  return ''
}
