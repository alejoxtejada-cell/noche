import { useCallback, useState } from 'react'
import { Image, Pressable, StyleSheet, View } from 'react-native'
import { router, useFocusEffect } from 'expo-router'
import { Notice, Screen, Spinner, Text, Title } from '../../components/ui'
import { useI18n } from '../../i18n'
import { translateApiError } from '../../i18n/errors'
import { api, mediaUrl } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { horaLima, pistaMatch } from '../../lib/format'
import { onRealtime } from '../../lib/realtime'
import { colors, font } from '../../lib/theme'
import type { Match } from '../../lib/types'

export default function Chats() {
  const { token, user } = useAuth()
  const { t } = useI18n()
  const [matches, setMatches] = useState<Match[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!token) return
    try {
      const data = await api.matches(token)
      setMatches(data.matches)
      setError('')
    } catch (err) {
      setError(translateApiError(err, t, 'chats.fail'))
    } finally {
      setLoading(false)
    }
  }, [token, t])

  useFocusEffect(
    useCallback(() => {
      load()
      const off = onRealtime(() => load())
      const timer = setInterval(load, 4000)
      return () => {
        off()
        clearInterval(timer)
      }
    }, [load]),
  )

  if (loading) return <Spinner label={t('chats.loading')} />

  const activos = matches.filter((match) => match.estado === 'activo')
  const expirados = matches.filter((match) => match.estado === 'expirado')

  return (
    <Screen scroll testID="pantalla-chats">
      <Title>{t('chats.title')}</Title>
      <Text style={styles.lead}>{t('chats.lead')}</Text>
      {error ? <Notice tone="bad">{error}</Notice> : null}
      {activos.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>{t('chats.emptyTitle')}</Text>
          <Text style={styles.emptyBody}>{t('chats.emptyBody')}</Text>
        </View>
      ) : (
        activos.map((match) => <Row key={match.id} match={match} soyMujer={user?.gender === 'mujer'} />)
      )}
      {expirados.length > 0 ? (
        <>
          <Text style={styles.section}>{t('chats.expiredSection')}</Text>
          {expirados.map((match) => (
            <Row key={match.id} match={match} soyMujer={user?.gender === 'mujer'} />
          ))}
        </>
      ) : null}
    </Screen>
  )
}

function Row({ match, soyMujer }: { match: Match; soyMujer: boolean }) {
  const { t, locale } = useI18n()
  const photo = match.otraPersona.photos[0]
  const pista = pistaMatch(
    {
      esperandoElla: match.esperandoElla,
      puedesEscribir: match.puedesEscribir,
      tieneMensajes: Boolean(match.ultimo),
      soyMujer,
      otraGenero: match.otraPersona.gender,
    },
    t,
  )
  const preview = match.estado === 'expirado' ? t('match.expired') : match.ultimo?.body || pista
  return (
    <Pressable testID={`chat-row-${match.otraPersona.name}`} style={styles.row} onPress={() => router.push(`/chat/${match.id}`)}>
      {photo ? <Image source={{ uri: mediaUrl(photo.url) }} style={styles.avatar} /> : <View style={styles.avatar} />}
      <View style={styles.rowBody}>
        <View style={styles.rowTop}>
          <Text style={styles.name}>{match.otraPersona.name}</Text>
          {match.ultimo ? <Text style={styles.time}>{horaLima(match.ultimo.createdAt, locale)}</Text> : null}
        </View>
        <Text style={[styles.preview, match.esperandoElla && styles.wait]} numberOfLines={2}>
          {preview}
        </Text>
        <Text style={styles.where} numberOfLines={1}>
          {match.local}
        </Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  lead: { fontFamily: font.text, color: colors.dim, fontSize: 16, lineHeight: 23, marginTop: 8, marginBottom: 12 },
  empty: { marginTop: 28, gap: 8 },
  emptyTitle: { fontFamily: font.display, color: colors.white, fontSize: 32, lineHeight: 36 },
  emptyBody: { fontFamily: font.text, color: colors.dim, fontSize: 16 },
  section: {
    fontFamily: font.medium,
    color: colors.gold,
    marginTop: 22,
    marginBottom: 8,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    fontSize: 11,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  avatar: { width: 62, height: 78, borderRadius: 2, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  rowBody: { flex: 1, justifyContent: 'center', gap: 3 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  name: { fontFamily: font.semibold, color: colors.white, fontSize: 17 },
  time: { fontFamily: font.text, color: colors.mute, fontSize: 12 },
  preview: { fontFamily: font.text, color: colors.dim, fontSize: 14 },
  wait: { color: colors.gold },
  where: { fontFamily: font.text, color: colors.mute, fontSize: 12 },
})
