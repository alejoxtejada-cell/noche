import { useCallback, useState } from 'react'
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native'
import { router, useFocusEffect } from 'expo-router'
import * as Location from 'expo-location'
import { Button, Chip, Notice, Screen, Spinner, Text, Title } from '../../components/ui'
import { useI18n } from '../../i18n'
import { translateApiError, translateEtiqueta } from '../../i18n/errors'
import { ApiError, api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { cierreEn } from '../../lib/format'
import { colors, font, glassSurface } from '../../lib/theme'
import type { Venue } from '../../lib/types'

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
  const { t } = useI18n()
  const [locales, setLocales] = useState<Venue[]>([])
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
      setError('')
    } catch (err) {
      setError(translateApiError(err, t, 'venues.fail'))
    } finally {
      setLoading(false)
    }
  }, [t])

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
        setLejos(translateApiError(err, t, 'venues.checkinFail'))
        return
      }
      setFase('elegir')
      setError(translateApiError(err, t, 'venues.checkinFail'))
    }
  }

  if (loading) return <Spinner label={t('venues.loading')} />

  const mapLocked = Platform.OS === 'web' ? { dir: 'ltr' as const } : {}

  return (
    <Screen scroll testID="pantalla-lugares">
      <Text style={styles.kicker}>{t('venues.kicker')}</Text>
      <Title>{t('venues.title')}</Title>
      <Text style={styles.lead}>{t('venues.lead')}</Text>
      {user?.checkin ? (
        <View style={styles.current}>
          <Text style={styles.currentName}>{user.checkin.venueName}</Text>
          <Text style={styles.currentMeta}>
            {translateEtiqueta(user.checkin.etiqueta, t)} · {cierreEn(user.checkin.expira, t)}
          </Text>
        </View>
      ) : null}
      <Text style={styles.aviso}>{t('venues.disclaimer')}</Text>
      <Text style={styles.mapCaption}>
        {district ? t('venues.mapWithDistrict', { district }) : t('venues.mapCaption')}
      </Text>
      <View style={styles.map} testID="mapa-referencial" {...mapLocked}>
        <View style={styles.coast} />
        {[25, 50, 75].map((top) => (
          <View key={top} style={[styles.gridH, { top: `${top}%` }]} />
        ))}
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
        <Chip label={t('venues.all')} selected={!district} onPress={() => setDistrict(null)} testID="distrito-todos" />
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
              <Text style={styles.badge}>{t('venues.example')}</Text>
              <Text style={styles.district}>{item.district}</Text>
            </View>
            <Text style={styles.venue}>{item.name}</Text>
            <Text style={styles.blurb}>{item.blurb}</Text>
            <Text style={styles.address}>{item.address}</Text>
            <Button
              label={here ? t('venues.backToNight') : t('venues.here')}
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

      <Modal visible={!!venue} transparent animationType="fade" onRequestClose={() => setVenue(null)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetKicker}>{t('venues.sheetKicker')}</Text>
            <Text style={styles.sheetTitle}>{venue?.name}</Text>
            <View style={styles.sheetRule} />
            <Text style={styles.lead}>{t('venues.sheetBody')}</Text>
            {fase === 'denegado' ? <Notice>{t('venues.denied')}</Notice> : null}
            {fase === 'lejos' ? <Notice tone="bad">{lejos}</Notice> : null}
            <View style={{ height: 14 }} />
            <Button
              label={fase === 'pidiendo' ? t('venues.confirming') : t('venues.verify')}
              onPress={verificar}
              disabled={fase === 'pidiendo'}
              testID="checkin-verify"
            />
            {fase === 'denegado' ? (
              <>
                <View style={{ height: 10 }} />
                <Button label={t('venues.manual')} kind="ghost" onPress={manual} testID="checkin-manual" />
              </>
            ) : null}
            <Pressable onPress={() => setVenue(null)} style={styles.cancel}>
              <Text style={styles.cancelText}>{t('common.cancel')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </Screen>
  )
}

const styles = StyleSheet.create({
  kicker: { fontFamily: font.medium, color: colors.gold, letterSpacing: 2.4, textTransform: 'uppercase', fontSize: 11, marginBottom: 6 },
  lead: { fontFamily: font.text, color: colors.dim, fontSize: 16, lineHeight: 23, marginTop: 8 },
  aviso: { fontFamily: font.text, color: colors.mute, marginTop: 14, fontSize: 13, lineHeight: 18 },
  current: { ...glassSurface({ borderRadius: 2 }), marginTop: 16, padding: 14 },
  currentName: { fontFamily: font.display, color: colors.white, fontSize: 22 },
  currentMeta: { fontFamily: font.text, color: colors.gold, marginTop: 4 },
  mapCaption: { fontFamily: font.text, color: colors.mute, marginTop: 18, fontSize: 13 },
  map: {
    marginTop: 8,
    height: 176,
    borderRadius: 2,
    backgroundColor: '#070707',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.line,
  },
  coast: { position: 'absolute', left: 0, top: 0, bottom: 0, width: '14%', borderRightWidth: 1, borderRightColor: colors.line },
  gridH: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: 'rgba(201,165,76,0.12)' },
  dotHit: { position: 'absolute', width: 28, height: 28, marginLeft: -14, marginTop: -14, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.gold },
  dotOn: { backgroundColor: colors.gold, width: 12, height: 12, borderColor: colors.white },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  card: { ...glassSurface({ borderRadius: 2 }), marginTop: 12, padding: 16, gap: 8 },
  badgeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: {
    fontFamily: font.semibold,
    color: colors.ink,
    backgroundColor: colors.gold,
    overflow: 'hidden',
    borderRadius: 2,
    paddingHorizontal: 8,
    paddingVertical: 3,
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  district: { fontFamily: font.medium, color: colors.mute, fontSize: 12, letterSpacing: 0.4 },
  venue: { fontFamily: font.display, color: colors.white, fontSize: 28, lineHeight: 32 },
  blurb: { fontFamily: font.text, color: colors.dim, fontSize: 15, lineHeight: 21 },
  address: { fontFamily: font.text, color: colors.mute, fontSize: 13 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.72)' },
  sheet: {
    ...glassSurface({ borderRadius: 0 }),
    backgroundColor: '#0A0A0A',
    padding: 22,
    paddingBottom: 28,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  sheetKicker: { fontFamily: font.medium, color: colors.gold, letterSpacing: 1.8, textTransform: 'uppercase', fontSize: 11 },
  sheetTitle: { fontFamily: font.display, color: colors.white, fontSize: 30, lineHeight: 34, marginTop: 8 },
  sheetRule: { width: 48, height: 1, backgroundColor: colors.gold, marginTop: 10 },
  cancel: { alignItems: 'center', paddingTop: 16 },
  cancelText: { fontFamily: font.medium, color: colors.mute },
})
