import { useCallback, useEffect, useRef, useState } from 'react'
import { Image, PanResponder, Platform, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router, useFocusEffect } from 'expo-router'
import { Button, Notice, Screen, Spinner, Text } from '../../components/ui'
import { useI18n } from '../../i18n'
import { translateApiError } from '../../i18n/errors'
import { api, mediaUrl } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { cierreEn, pistaMatch } from '../../lib/format'
import { colors, font, glassSurface } from '../../lib/theme'
import { buscaLabel, lemas, type Match, type Person } from '../../lib/types'
import { SIGN_GLYPH } from '../../lib/zodiac'

export default function Feed() {
  const insets = useSafeAreaInsets()
  const { token, user } = useAuth()
  const { t } = useI18n()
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
      setError(translateApiError(err, t, 'feed.fail'))
    } finally {
      setLoading(false)
    }
  }, [token, t])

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
      setError(translateApiError(err, t, 'feed.decisionFail'))
    } finally {
      setBusy(false)
    }
  }

  if (!user?.checkin) {
    return (
      <Screen testID="pantalla-feed">
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>{lemas(user?.interestedIn ?? null, t).join('. ')}.</Text>
          <Text style={styles.emptyBody}>{t('feed.needCheckin')}</Text>
          <Button label={t('feed.choose')} onPress={() => router.push('/(main)/lugares')} testID="feed-elegir" />
        </View>
      </Screen>
    )
  }

  if (loading) return <Spinner label={t('feed.loading')} />

  const person = people[index]
  const shot = person?.photos[photo]
  const slogans = lemas(user.interestedIn, t)
  const emptyTitle =
    slogans.length === 1 && user.interestedIn.includes('mujer')
      ? t('feed.emptyLobitas')
      : slogans.length === 1
        ? t('feed.emptyLobitos')
        : t('feed.emptyBoth')

  return (
    <View style={styles.root} testID="pantalla-feed" {...pan.panHandlers}>
      {person && shot ? (
        <Image source={{ uri: mediaUrl(shot.url) }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.fallback]} />
      )}
      <View style={[styles.top, { paddingTop: insets.top + 10 }]}>
        <Text style={styles.place} numberOfLines={1}>
          {localName}
        </Text>
        <Text style={styles.meta}>{expira ? cierreEn(expira, t) : t('feed.until6')}</Text>
        <Text style={styles.lema}>{slogans.join(' · ')}</Text>
      </View>
      {error ? (
        <View style={styles.errorBox}>
          <Notice tone="bad">{error}</Notice>
        </View>
      ) : null}
      {!person ? (
        <View style={styles.emptyOver}>
          <Text style={styles.emptyTitle}>{emptyTitle}</Text>
          <Text style={styles.emptyBody}>{t('feed.stay')}</Text>
          <Button label={t('feed.venues')} kind="bone" onPress={() => router.push('/(main)/lugares')} />
        </View>
      ) : (
        <>
          <Pressable style={styles.leftZone} onPress={() => setPhoto((current) => Math.max(0, current - 1))} />
          <Pressable
            style={styles.rightZone}
            onPress={() => setPhoto((current) => Math.min(person.photos.length - 1, current + 1))}
          />
          <View style={styles.bottom}>
            {person.zodiac ? (
              <View style={styles.compat} testID="feed-compat">
                <Text style={styles.glyph}>{SIGN_GLYPH[person.zodiac]}</Text>
                <Text style={styles.compatText}>{t('zodiac.badge', { percent: person.compatibilidad })}</Text>
              </View>
            ) : null}
            <Text style={styles.count}>
              {t('feed.count', { n: index + 1, total: people.length })}
              {person.photos.length > 1 ? ` · ${t('feed.photo', { n: photo + 1, total: person.photos.length })}` : ''}
            </Text>
            <Text style={styles.name} testID="feed-name">
              {person.name}, {person.age}
            </Text>
            <View style={styles.nameRule} />
            <Text style={styles.bio}>{person.bio}</Text>
            <View style={styles.pills}>
              <Text style={[styles.pill, person.verificado ? styles.pillGold : styles.pillWhite]}>
                {person.verificado ? t('feed.verified') : t('feed.unverified')}
              </Text>
              <Text style={[styles.pill, styles.pillWhite]}>{t('feed.looking', { who: buscaLabel(person.interestedIn, t) })}</Text>
            </View>
            <Text style={styles.hint}>
              {person.gender === 'mujer' ? t('feed.swipeLobita') : person.gender === 'hombre' ? t('feed.swipeLobito') : t('feed.swipeOther')}
            </Text>
            <View style={styles.actions}>
              <Button label={t('feed.pass')} kind="ghost" onPress={() => decidir('pass')} disabled={busy} testID="feed-pass" style={styles.action} />
              <Button label={t('feed.like')} kind="clay" onPress={() => decidir('like')} disabled={busy} testID="feed-like" style={styles.action} />
            </View>
          </View>
        </>
      )}
      {match ? (
        <View style={styles.match} testID="pantalla-match">
          <Text style={styles.matchKicker}>{t('feed.matchKicker')}</Text>
          <Text style={styles.matchTitle} testID="match-title">
            {t('feed.matchTitle')}
          </Text>
          <View style={styles.nameRule} />
          <Text style={styles.matchName}>{match.otraPersona.name}</Text>
          <Text style={styles.matchHint}>
            {pistaMatch(
              {
                esperandoElla: match.esperandoElla,
                puedesEscribir: match.puedesEscribir,
                tieneMensajes: false,
                soyMujer: user.gender === 'mujer',
                otraGenero: match.otraPersona.gender,
              },
              t,
            )}
          </Text>
          <Button label={t('feed.openChat')} onPress={() => router.push(`/chat/${match.id}`)} testID="match-chat" />
          <View style={{ height: 10 }} />
          <Button label={t('feed.keepLooking')} kind="ghost" onPress={() => setMatch(null)} testID="match-seguir" />
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.ink },
  fallback: { backgroundColor: colors.ink },
  top: { paddingHorizontal: 20, paddingBottom: 8 },
  place: { fontFamily: font.semibold, color: colors.white, fontSize: 15, letterSpacing: 0.3 },
  meta: { fontFamily: font.medium, color: colors.gold, marginTop: 2, fontSize: 13 },
  lema: { fontFamily: font.italic, color: colors.white, marginTop: 4, fontSize: 16 },
  errorBox: { marginHorizontal: 18, marginTop: 8 },
  bottom: {
    marginTop: 'auto',
    padding: 18,
    paddingBottom: 16,
    gap: 8,
    ...glassSurface({ borderRadius: 0 }),
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  compat: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  glyph: {
    color: colors.gold,
    fontSize: 22,
    lineHeight: 26,
    fontFamily: 'Georgia, "Times New Roman", serif',
    ...(Platform.OS === 'web' ? { fontVariantEmoji: 'text' as const } : null),
  },
  compatText: { fontFamily: font.medium, color: colors.gold, fontSize: 12, letterSpacing: 1.2 },
  count: { fontFamily: font.medium, color: colors.gold, fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase' },
  name: { fontFamily: font.display, color: colors.white, fontSize: 44, lineHeight: 46 },
  nameRule: { width: 48, height: 1, backgroundColor: colors.gold },
  bio: { fontFamily: font.text, color: colors.white, fontSize: 16, lineHeight: 22 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    fontFamily: font.medium,
    borderRadius: 2,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 5,
    fontSize: 12,
  },
  pillGold: { color: colors.ink, backgroundColor: colors.gold },
  pillWhite: { color: colors.ink, backgroundColor: colors.white },
  hint: { fontFamily: font.text, color: 'rgba(255,255,255,0.78)', fontSize: 13 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  action: { flex: 1 },
  leftZone: { position: 'absolute', left: 0, top: 90, bottom: 280, width: '35%' },
  rightZone: { position: 'absolute', right: 0, top: 90, bottom: 280, width: '35%' },
  empty: { flex: 1, justifyContent: 'center', gap: 14 },
  emptyOver: { flex: 1, justifyContent: 'center', padding: 24, gap: 14 },
  emptyTitle: { fontFamily: font.display, color: colors.white, fontSize: 36, lineHeight: 40 },
  emptyBody: { fontFamily: font.text, color: colors.dim, fontSize: 16, lineHeight: 22 },
  match: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.94)',
    justifyContent: 'center',
    padding: 28,
    gap: 10,
  },
  matchKicker: { fontFamily: font.medium, color: colors.gold, letterSpacing: 3, textTransform: 'uppercase', fontSize: 12 },
  matchTitle: { fontFamily: font.italic, color: colors.white, fontSize: 52, lineHeight: 56 },
  matchName: { fontFamily: font.display, color: colors.white, fontSize: 28 },
  matchHint: { fontFamily: font.text, color: colors.dim, fontSize: 16, marginBottom: 12 },
})
