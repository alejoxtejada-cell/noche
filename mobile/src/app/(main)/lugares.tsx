import { useCallback, useState } from 'react'
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { router, useFocusEffect } from 'expo-router'
import * as Location from 'expo-location'
import { ApiError, api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { cierreEn } from '../../lib/format'
import { colors, font } from '../../lib/theme'
import type { Venue } from '../../lib/types'
import { Button, Chip, Notice, Screen, Spinner, Title } from '../../components/ui'

const ORDER = [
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

const PINS: Record<string, { x: number; y: number }> = {
  'Cercado de Lima': { x: 48, y: 12 },
  Lince: { x: 60, y: 26 },
  'Jesús María': { x: 38, y: 28 },
  'Pueblo Libre': { x: 24, y: 34 },
  'La Molina': { x: 86, y: 30 },
  'San Isidro': { x: 54, y: 42 },
  'Magdalena del Mar': { x: 26, y: 48 },
  'San Borja': { x: 72, y: 44 },
  Miraflores: { x: 48, y: 58 },
  'Santiago de Surco': { x: 74, y: 62 },
  Barranco: { x: 46, y: 74 },
  Chorrillos: { x: 40, y: 90 },
}

type Fase = 'elegir' | 'pidiendo' | 'denegado' | 'lejos'

export default function Lugares() {
  const { token, user, reload } = useAuth()
  const [locales, setLocales] = useState<Venue[]>([])
  const [aviso, setAviso] = useState('')
  const [district, setDistrict] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [venue, setVenue] = useState<Venue | null>(null)
  const [fase, setFase] = useState<Fase>('elegir')
  const [lejos, setLejos] = useState('')

  const load = useCallback(async () => {
    try {
      const data = await api.locales()
      setLocales(data.locales)
      setAviso(data.aviso)
      setError('')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos cargar los locales')
    } finally {
      setLoading(false)
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      load()
      if (token) reload().catch(() => undefined)
    }, [load, reload, token]),
  )

  const districts = [...new Set(locales.map((item) => item.district))].sort((a, b) => {
    const ia = ORDER.indexOf(a)
    const ib = ORDER.indexOf(b)
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
  })
  const visible = locales.filter((item) => !district || item.district === district)

  async function verificar() {
    if (!venue || !token) return
    setFase('pidiendo')
    setLejos('')
    try {
      const perm = await Location.requestForegroundPermissionsAsync()
      if (perm.status !== 'granted') {
        setFase('denegado')
        return
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
      await enviar({ latitude: pos.coords.latitude, longitude: pos.coords.longitude })
    } catch (err) {
      if (err instanceof ApiError) return
      setFase('denegado')
    }
  }

  async function manual() {
    await enviar({ manual: true })
  }

  async function enviar(extra: { latitude?: number; longitude?: number; manual?: boolean }) {
    if (!venue || !token) return
    try {
      await api.checkin(token, { venueId: venue.id, ...extra })
      await reload(token)
      setVenue(null)
      setFase('elegir')
      router.push('/(main)/feed')
    } catch (err) {
      if (err instanceof ApiError && err.code === 'LEJOS') {
        setFase('lejos')
        setLejos(err.message)
        return
      }
      setFase('elegir')
      setError(err instanceof ApiError ? err.message : 'No pudimos hacer check-in')
    }
  }

  if (loading) return <Spinner label="Cargando locales…" />

  return (
    <Screen scroll testID="pantalla-lugares">
      <Text style={styles.kicker}>Check-in</Text>
      <Title>¿Dónde estás esta noche?</Title>
      <Text style={styles.lead}>
        El feed solo muestra a los lobitos y las lobitas con check-in en el mismo local. La noche cierra a las 6:00 a. m.
      </Text>
      {user?.checkin ? (
        <View style={styles.current}>
          <Text style={styles.currentName}>{user.checkin.venueName}</Text>
          <Text style={styles.currentMeta}>
            {user.checkin.etiqueta} · {cierreEn(user.checkin.expira)}
          </Text>
        </View>
      ) : null}
      <Text style={styles.aviso}>{aviso}</Text>
      <Text style={styles.mapCaption}>
        Mapa referencial · no usa tu ubicación{district ? ` · ${district}` : ''}
      </Text>
      <View style={styles.map} testID="mapa-referencial">
        <View style={styles.ocean} />
        {districts.map((name) => {
          const pin = PINS[name]
          if (!pin) return null
          const on = district === name
          return (
            <Pressable
              key={name}
              onPress={() => setDistrict(on ? null : name)}
              style={[styles.dotHit, { left: `${pin.x}%`, top: `${pin.y}%` }]}
              accessibilityLabel={name}
            >
              <View style={[styles.dot, on && styles.dotOn]} />
            </Pressable>
          )
        })}
      </View>
      <View style={styles.filters}>
        <Chip label="Todos" selected={!district} onPress={() => setDistrict(null)} testID="distrito-todos" />
        {districts.map((name) => (
          <Chip key={name} label={name} selected={district === name} onPress={() => setDistrict(name)} />
        ))}
      </View>
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <View style={{ height: 8 }} />
      {visible.map((item) => {
        const here = user?.checkin?.venueId === item.id
        return (
          <View key={item.id} style={styles.card} testID={`venue-${item.id}`}>
            <View style={styles.badgeRow}>
              <Text style={styles.badge}>Ejemplo</Text>
              <Text style={styles.district}>{item.district}</Text>
            </View>
            <Text style={styles.venue}>{item.name}</Text>
            <Text style={styles.blurb}>{item.blurb}</Text>
            <Text style={styles.address}>{item.address}</Text>
            <Button
              label={here ? 'Volver a la noche' : 'Estoy aquí'}
              kind={here ? 'bone' : 'primary'}
              onPress={() => {
                if (here) router.push('/(main)/feed')
                else {
                  setVenue(item)
                  setFase('elegir')
                  setLejos('')
                }
              }}
              testID={`checkin-${item.id}`}
            />
          </View>
        )
      })}

      <Modal visible={!!venue} transparent animationType="slide" onRequestClose={() => setVenue(null)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetKicker}>Local ficticio</Text>
            <Text style={styles.sheetTitle}>{venue?.name}</Text>
            <Text style={styles.lead}>
              La ubicación se pide solo ahora, en primer plano, para comprobar que estás a menos de 150 m. Nadie ve tus
              coordenadas.
            </Text>
            {fase === 'denegado' ? (
              <Notice>Permiso denegado. Puedes entrar igual, marcado como sin verificar.</Notice>
            ) : null}
            {fase === 'lejos' ? <Notice tone="bad">{lejos}</Notice> : null}
            <View style={{ height: 14 }} />
            <Button
              label={fase === 'pidiendo' ? 'Confirmando…' : 'Verificar ubicación'}
              onPress={verificar}
              disabled={fase === 'pidiendo'}
              testID="checkin-verify"
            />
            {fase === 'denegado' ? (
              <>
                <View style={{ height: 10 }} />
                <Button label="Continuar sin verificar" kind="ghost" onPress={manual} testID="checkin-manual" />
              </>
            ) : null}
            <Pressable onPress={() => setVenue(null)} style={styles.cancel}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </Screen>
  )
}

const styles = StyleSheet.create({
  kicker: { fontFamily: font.medium, color: colors.stamp, letterSpacing: 2, textTransform: 'uppercase', fontSize: 12 },
  lead: { fontFamily: font.text, color: colors.dim, fontSize: 16, lineHeight: 22, marginTop: 8 },
  aviso: { fontFamily: font.text, color: colors.mute, marginTop: 12, fontSize: 13, lineHeight: 18 },
  current: { marginTop: 16, padding: 14, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  currentName: { fontFamily: font.semibold, color: colors.bone, fontSize: 16 },
  currentMeta: { fontFamily: font.text, color: colors.stamp, marginTop: 4 },
  mapCaption: { fontFamily: font.text, color: colors.mute, marginTop: 16, fontSize: 13 },
  map: {
    marginTop: 8,
    height: 168,
    borderRadius: 20,
    backgroundColor: '#141A22',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.line,
  },
  ocean: { position: 'absolute', left: 0, top: 0, bottom: 0, width: '16%', backgroundColor: '#0C2430' },
  dotHit: { position: 'absolute', width: 28, height: 28, marginLeft: -14, marginTop: -14, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.bone, borderWidth: 2, borderColor: colors.ink },
  dotOn: { backgroundColor: colors.stamp, width: 16, height: 16, borderRadius: 8 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  card: {
    marginTop: 12,
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.line,
  },
  badgeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: {
    fontFamily: font.semibold,
    color: colors.ink,
    backgroundColor: colors.stamp,
    overflow: 'hidden',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    fontSize: 11,
  },
  district: { fontFamily: font.medium, color: colors.mute, fontSize: 12 },
  venue: { fontFamily: font.display, color: colors.bone, fontSize: 26, lineHeight: 30 },
  blurb: { fontFamily: font.text, color: colors.dim, fontSize: 15 },
  address: { fontFamily: font.text, color: colors.mute, fontSize: 13 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.62)' },
  sheet: {
    backgroundColor: colors.card,
    padding: 22,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingBottom: 24,
    maxHeight: '88%',
  },
  sheetKicker: { fontFamily: font.medium, color: colors.stamp, letterSpacing: 1.4, textTransform: 'uppercase', fontSize: 12 },
  sheetTitle: { fontFamily: font.display, color: colors.bone, fontSize: 28, lineHeight: 32, marginTop: 6 },
  cancel: { alignItems: 'center', paddingTop: 16 },
  cancelText: { fontFamily: font.medium, color: colors.mute },
})
