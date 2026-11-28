import { useCallback, useState } from 'react'
import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { router, useFocusEffect } from 'expo-router'
import { ApiError, api, mediaUrl } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { horaLima, pistaMatch } from '../../lib/format'
import { onRealtime } from '../../lib/realtime'
import { colors, font } from '../../lib/theme'
import type { Match } from '../../lib/types'
import { Notice, Screen, Spinner, Title } from '../../components/ui'

export default function Chats() {
  const { token, user } = useAuth()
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
      setError(err instanceof ApiError ? err.message : 'No pudimos cargar los chats')
    } finally {
      setLoading(false)
    }
  }, [token])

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

  if (loading) return <Spinner label="Buscando matches…" />

  const activos = matches.filter((match) => match.estado === 'activo')
  const expirados = matches.filter((match) => match.estado === 'expirado')

  return (
    <Screen scroll testID="pantalla-chats">
      <Title>Chats</Title>
      <Text style={styles.lead}>
        Si nadie escribe en 24 horas, el match expira. Si hay una lobita, la lobita escribe primero.
      </Text>
      {error ? <Notice tone="bad">{error}</Notice> : null}
      {activos.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Todavía no hay un match activo.</Text>
          <Text style={styles.emptyBody}>Un like mutuo entre lobitos y lobitas abre el chat.</Text>
        </View>
      ) : (
        activos.map((match) => <Row key={match.id} match={match} soyMujer={user?.gender === 'mujer'} />)
      )}
      {expirados.length > 0 ? (
        <>
          <Text style={styles.section}>Expirados</Text>
          {expirados.map((match) => (
            <Row key={match.id} match={match} soyMujer={user?.gender === 'mujer'} />
          ))}
        </>
      ) : null}
    </Screen>
  )
}

function Row({ match, soyMujer }: { match: Match; soyMujer: boolean }) {
  const photo = match.otraPersona.photos[0]
  const pista = pistaMatch({
    esperandoElla: match.esperandoElla,
    puedesEscribir: match.puedesEscribir,
    tieneMensajes: Boolean(match.ultimo),
    soyMujer,
    otraGenero: match.otraPersona.gender,
  })
  const preview = match.estado === 'expirado' ? 'Este match expiró' : match.ultimo?.body || pista
  return (
    <Pressable testID={`chat-row-${match.otraPersona.name}`} style={styles.row} onPress={() => router.push(`/chat/${match.id}`)}>
      {photo ? <Image source={{ uri: mediaUrl(photo.url) }} style={styles.avatar} /> : <View style={styles.avatar} />}
      <View style={styles.rowBody}>
        <View style={styles.rowTop}>
          <Text style={styles.name}>{match.otraPersona.name}</Text>
          {match.ultimo ? <Text style={styles.time}>{horaLima(match.ultimo.createdAt)}</Text> : null}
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
  lead: { fontFamily: font.text, color: colors.dim, fontSize: 16, lineHeight: 22, marginTop: 8, marginBottom: 12 },
  empty: { marginTop: 24, gap: 8 },
  emptyTitle: { fontFamily: font.display, color: colors.bone, fontSize: 30, lineHeight: 34 },
  emptyBody: { fontFamily: font.text, color: colors.dim, fontSize: 16 },
  section: { fontFamily: font.medium, color: colors.mute, marginTop: 22, marginBottom: 8, letterSpacing: 1, textTransform: 'uppercase', fontSize: 12 },
  row: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  avatar: { width: 62, height: 78, borderRadius: 14, backgroundColor: colors.card },
  rowBody: { flex: 1, justifyContent: 'center', gap: 3 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  name: { fontFamily: font.semibold, color: colors.bone, fontSize: 17 },
  time: { fontFamily: font.text, color: colors.mute, fontSize: 12 },
  preview: { fontFamily: font.text, color: colors.dim, fontSize: 14 },
  wait: { color: colors.stamp },
  where: { fontFamily: font.text, color: colors.mute, fontSize: 12 },
})
