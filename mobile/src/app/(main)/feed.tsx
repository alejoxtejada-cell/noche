import { useCallback, useEffect, useRef, useState } from 'react'
import { Image, PanResponder, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router, useFocusEffect } from 'expo-router'
import { ApiError, api, mediaUrl } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { cierreEn, pistaMatch } from '../../lib/format'
import { colors, font } from '../../lib/theme'
import { buscaLabel, lemas, type Match, type Person } from '../../lib/types'
import { Button, Notice, Screen, Spinner } from '../../components/ui'

export default function Feed() {
  const insets = useSafeAreaInsets()
  const { token, user } = useAuth()
  const [people, setPeople] = useState<Person[]>([])
  const [localName, setLocalName] = useState('')
  const [expira, setExpira] = useState<string | null>(null)
  const [index, setIndex] = useState(0)
  const [photo, setPhoto] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [match, setMatch] = useState<Match | null>(null)
  const peopleRef = useRef(people)
  const indexRef = useRef(index)
  peopleRef.current = people
  indexRef.current = index

  const load = useCallback(async () => {
    if (!token) return
    try {
      const data = await api.feed(token)
      setPeople(data.gente)
      setLocalName(data.local?.name ?? '')
      setExpira(data.local?.expira ?? null)
      setError('')
      setIndex(0)
      setPhoto(0)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos cargar la noche')
    } finally {
      setLoading(false)
    }
  }, [token])

  useFocusEffect(
    useCallback(() => {
      setLoading(true)
      load()
    }, [load]),
  )

  useEffect(() => {
    if (Platform.OS !== 'web') return
    const onKey = (event: KeyboardEvent) => {
      const total = peopleRef.current.length
      if (event.key === 'ArrowDown') setIndex((current) => Math.min(total - 1, current + 1))
      if (event.key === 'ArrowUp') setIndex((current) => Math.max(0, current - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 18 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
      onPanResponderRelease: (_, gesture) => {
        const total = peopleRef.current.length
        if (gesture.dy < -70) setIndex((current) => Math.min(total - 1, current + 1))
        else if (gesture.dy > 70) setIndex((current) => Math.max(0, current - 1))
        setPhoto(0)
      },
    }),
  ).current

  async function decidir(action: 'like' | 'pass') {
    const person = people[index]
    if (!person || !token || busy) return
    setBusy(true)
    try {
      const result = await api.swipe(token, person.id, action)
      const next = people.filter((item) => item.id !== person.id)
      setPeople(next)
      setIndex((current) => Math.max(0, Math.min(current, next.length - 1)))
      setPhoto(0)
      if (result.match) setMatch(result.match)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos guardar tu decisión')
    } finally {
      setBusy(false)
    }
  }

  if (!user?.checkin) {
    return (
      <Screen testID="pantalla-feed">
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>{lemas(user?.interestedIn ?? null).join('. ')}.</Text>
          <Text style={styles.emptyBody}>Elige el local de esta noche. Sin check-in no ves lobitos ni lobitas.</Text>
          <Button label="Elegir un lugar" onPress={() => router.push('/(main)/lugares')} testID="feed-elegir" />
        </View>
      </Screen>
    )
  }

  if (loading) return <Spinner label="Buscando lobitos y lobitas…" />

  const person = people[index]
  const shot = person?.photos[photo]

  return (
    <View style={styles.root} testID="pantalla-feed" {...pan.panHandlers}>
      {person && shot ? (
        <Image source={{ uri: mediaUrl(shot.url) }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.fallback]} />
      )}
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <Text style={styles.place} numberOfLines={1}>
          {localName}
        </Text>
        <Text style={styles.meta}>{expira ? cierreEn(expira) : 'Hasta las 6:00 a. m.'}</Text>
        <Text style={styles.lema}>{lemas(user.interestedIn).join(' · ')}</Text>
      </View>
      {error ? (
        <View style={styles.errorBox}>
          <Notice tone="bad">{error}</Notice>
        </View>
      ) : null}
      {!person ? (
        <View style={styles.emptyOver}>
          <Text style={styles.emptyTitle}>
            {lemas(user.interestedIn).length === 1 && user.interestedIn.includes('mujer')
              ? 'No hay más lobitas en este local por ahora.'
              : lemas(user.interestedIn).length === 1
                ? 'No hay más lobitos en este local por ahora.'
                : 'No hay más lobitos ni lobitas en este local por ahora.'}
          </Text>
          <Text style={styles.emptyBody}>Quédate: la noche es larga. O pasa a otro lugar.</Text>
          <Button label="Ver locales" kind="bone" onPress={() => router.push('/(main)/lugares')} />
        </View>
      ) : (
        <>
          <Pressable style={styles.leftZone} onPress={() => setPhoto((current) => Math.max(0, current - 1))} />
          <Pressable
            style={styles.rightZone}
            onPress={() => setPhoto((current) => Math.min(person.photos.length - 1, current + 1))}
          />
          <View style={styles.bottom}>
            <Text style={styles.count}>
              {index + 1} de {people.length}
              {person.photos.length > 1 ? ` · foto ${photo + 1}/${person.photos.length}` : ''}
            </Text>
            <Text style={styles.name} testID="feed-name">
              {person.name}, {person.age}
            </Text>
            <Text style={styles.bio}>{person.bio}</Text>
            <View style={styles.pills}>
              <Text style={styles.pill}>{person.verificado ? 'Ubicación verificada' : 'Sin verificar'}</Text>
              <Text style={styles.pill}>Busca {buscaLabel(person.interestedIn)}</Text>
            </View>
            <Text style={styles.hint}>
              {person.gender === 'mujer'
                ? 'Desliza hacia arriba para ver a otra lobita'
                : person.gender === 'hombre'
                  ? 'Desliza hacia arriba para ver a otro lobito'
                  : 'Desliza hacia arriba para ver a alguien más'}
            </Text>
            <View style={styles.actions}>
              <Button label="Pasar" kind="ghost" onPress={() => decidir('pass')} disabled={busy} testID="feed-pass" style={styles.action} />
              <Button label="Me gusta" kind="clay" onPress={() => decidir('like')} disabled={busy} testID="feed-like" style={styles.action} />
            </View>
          </View>
        </>
      )}
      {match ? (
        <View style={styles.match} testID="pantalla-match">
          <Text style={styles.matchKicker}>Esta noche</Text>
          <Text style={styles.matchTitle} testID="match-title">
            Hicieron match
          </Text>
          <Text style={styles.matchName}>{match.otraPersona.name}</Text>
          <Text style={styles.matchHint}>
            {pistaMatch({
              esperandoElla: match.esperandoElla,
              puedesEscribir: match.puedesEscribir,
              tieneMensajes: false,
              soyMujer: user.gender === 'mujer',
              otraGenero: match.otraPersona.gender,
            })}
          </Text>
          <Button label="Ir al chat" onPress={() => router.push(`/chat/${match.id}`)} testID="match-chat" />
          <View style={{ height: 10 }} />
          <Button label="Seguir viendo" kind="ghost" onPress={() => setMatch(null)} testID="match-seguir" />
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.ink },
  fallback: { backgroundColor: colors.card },
  top: { paddingHorizontal: 18, paddingBottom: 8 },
  place: { fontFamily: font.semibold, color: colors.bone, fontSize: 16 },
  meta: { fontFamily: font.text, color: colors.stamp, marginTop: 2 },
  lema: { fontFamily: font.medium, color: colors.bone, marginTop: 4, fontSize: 13 },
  errorBox: { marginHorizontal: 18, marginTop: 8 },
  bottom: {
    marginTop: 'auto',
    padding: 18,
    paddingBottom: 14,
    gap: 8,
    backgroundColor: 'rgba(14,13,12,0.92)',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  count: { fontFamily: font.medium, color: colors.bone, fontSize: 12, letterSpacing: 0.6 },
  name: { fontFamily: font.display, color: colors.bone, fontSize: 40, lineHeight: 44 },
  bio: { fontFamily: font.text, color: colors.bone, fontSize: 16, lineHeight: 22 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    fontFamily: font.medium,
    color: colors.ink,
    backgroundColor: colors.bone,
    borderRadius: 999,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 5,
    fontSize: 12,
  },
  hint: { fontFamily: font.text, color: 'rgba(244,239,230,0.8)', fontSize: 13 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  action: { flex: 1 },
  leftZone: { position: 'absolute', left: 0, top: 90, bottom: 230, width: '35%' },
  rightZone: { position: 'absolute', right: 0, top: 90, bottom: 230, width: '35%' },
  empty: { flex: 1, justifyContent: 'center', gap: 12 },
  emptyOver: { flex: 1, justifyContent: 'center', padding: 24, gap: 12 },
  emptyTitle: { fontFamily: font.display, color: colors.bone, fontSize: 36, lineHeight: 40 },
  emptyBody: { fontFamily: font.text, color: colors.dim, fontSize: 16, lineHeight: 22 },
  match: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(8,7,6,0.92)',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  matchKicker: { fontFamily: font.medium, color: colors.stamp, letterSpacing: 2, textTransform: 'uppercase' },
  matchTitle: { fontFamily: font.italic, color: colors.bone, fontSize: 52, lineHeight: 56 },
  matchName: { fontFamily: font.display, color: colors.bone, fontSize: 28 },
  matchHint: { fontFamily: font.text, color: colors.dim, fontSize: 16, marginBottom: 12 },
})
