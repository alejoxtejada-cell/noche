import { useCallback, useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router'
import { ApiError, api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { horaLima } from '../../lib/format'
import { joinMatch, onRealtime } from '../../lib/realtime'
import { colors, font } from '../../lib/theme'
import type { ChatMessage, Match } from '../../lib/types'
import { Button, Notice } from '../../components/ui'

const MOTIVOS = ['Spam', 'Acoso o insultos', 'Perfil falso', 'Contenido inapropiado']

export default function Chat() {
  const params = useLocalSearchParams<{ id: string }>()
  const id = Array.isArray(params.id) ? params.id[0] : params.id
  const { token, user } = useAuth()
  const [match, setMatch] = useState<Match | null>(null)
  const [mensajes, setMensajes] = useState<ChatMessage[]>([])
  const [texto, setTexto] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const [reporte, setReporte] = useState(false)
  const [motivo, setMotivo] = useState(MOTIVOS[0])
  const [bloqueo, setBloqueo] = useState(false)

  const load = useCallback(async () => {
    if (!token || !id) return
    try {
      const data = await api.match(token, id)
      setMatch(data.match)
      setMensajes(data.mensajes)
      setError('')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos abrir el chat')
    }
  }, [token, id])

  useFocusEffect(
    useCallback(() => {
      if (id) joinMatch(id)
      load()
      const off = onRealtime((event, payload) => {
        if (event !== 'mensaje') return
        const message = payload as ChatMessage
        if (message.matchId !== id) return
        setMensajes((current) => (current.some((item) => item.id === message.id) ? current : [...current, message]))
        setMatch((current) => (current ? { ...current, puedesEscribir: true, esperandoElla: false, estado: 'activo' } : current))
      })
      const timer = setInterval(load, 3000)
      return () => {
        off()
        clearInterval(timer)
      }
    }, [id, load]),
  )

  async function enviar() {
    if (!token || !id || !texto.trim() || !match?.puedesEscribir) return
    const body = texto.trim()
    setBusy(true)
    setError('')
    try {
      const res = await api.mensaje(token, id, body)
      setTexto('')
      setMatch(res.match)
      setMensajes((current) => (current.some((item) => item.id === res.mensaje.id) ? current : [...current, res.mensaje]))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se envió')
    } finally {
      setBusy(false)
    }
  }

  async function bloquear() {
    if (!token || !match) return
    await api.bloquear(token, match.otraPersona.id)
    router.back()
  }

  async function reportar() {
    if (!token || !match) return
    setBusy(true)
    try {
      const res = await api.reportar(token, match.otraPersona.id, motivo)
      setInfo(res.mensaje)
      setReporte(false)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos enviar el reporte')
    } finally {
      setBusy(false)
    }
  }

  const disabled = !match?.puedesEscribir
  const placeholder = match?.esperandoElla
    ? 'Esperando que la lobita escriba'
    : match?.estado === 'expirado'
      ? 'Este match expiró'
      : 'Escribe un mensaje'

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined} testID="pantalla-chat">
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} testID="chat-back">
          <Text style={styles.back}>Volver</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{match?.otraPersona.name ?? 'Chat'}</Text>
          <Text style={styles.where} numberOfLines={1}>
            {match?.local}
          </Text>
        </View>
        <Pressable onPress={() => setBloqueo(true)} testID="bloquear">
          <Text style={styles.action}>Bloquear</Text>
        </Pressable>
        <Pressable onPress={() => setReporte(true)} testID="reportar">
          <Text style={styles.action}>Reportar</Text>
        </Pressable>
      </View>
      {match?.esperandoElla ? (
        <Text style={styles.banner} testID="chat-banner">
          Esperando que la lobita escriba
        </Text>
      ) : null}
      {match?.estado === 'expirado' ? (
        <Text style={styles.banner} testID="chat-banner">
          Este match expiró porque nadie escribió en 24 horas
        </Text>
      ) : null}
      {info ? <Notice tone="good">{info}</Notice> : null}
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <ScrollView contentContainerStyle={styles.thread} testID="chat-thread">
        {mensajes.length === 0 ? <Text style={styles.empty}>Todavía no hay mensajes.</Text> : null}
        {mensajes.map((message) => {
          const mine = message.senderId === user?.id
          return (
            <View key={message.id} style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
              <Text style={[styles.body, mine && styles.mineText]}>{message.body}</Text>
              <Text style={[styles.time, mine && styles.mineTime]}>{horaLima(message.createdAt)}</Text>
            </View>
          )
        })}
      </ScrollView>
      <View style={styles.composer}>
        {disabled ? (
          <View testID="chat-input" style={[styles.input, styles.inputOff]}>
            <Text style={styles.locked}>{placeholder}</Text>
          </View>
        ) : (
          <TextInput
            testID="chat-input"
            value={texto}
            onChangeText={setTexto}
            placeholder={placeholder}
            placeholderTextColor={colors.mute}
            style={styles.input}
          />
        )}
        <Pressable
          testID="chat-send"
          onPress={enviar}
          disabled={disabled || busy || texto.trim().length === 0}
          style={styles.send}
        >
          <Text style={[styles.sendText, disabled && styles.locked]}>Enviar</Text>
        </Pressable>
      </View>
      {reporte ? (
        <View style={styles.modal}>
          <Text style={styles.modalTitle}>Reportar a {match?.otraPersona.name}</Text>
          {MOTIVOS.map((item) => (
            <Pressable key={item} onPress={() => setMotivo(item)} style={[styles.motivo, motivo === item && styles.motivoOn]}>
              <Text style={[styles.motivoText, motivo === item && styles.motivoTextOn]}>{item}</Text>
            </Pressable>
          ))}
          <Button label={busy ? 'Enviando…' : 'Enviar reporte'} onPress={reportar} disabled={busy} testID="reporte-enviar" />
          <Pressable onPress={() => setReporte(false)} style={styles.cancel}>
            <Text style={styles.back}>Cancelar</Text>
          </Pressable>
        </View>
      ) : null}
      {bloqueo ? (
        <View style={styles.modal}>
          <Text style={styles.modalTitle}>¿Bloquear a {match?.otraPersona.name}?</Text>
          <Text style={styles.empty}>Dejan de verse en el feed y no pueden escribirse.</Text>
          <Button label="Bloquear" kind="clay" onPress={bloquear} testID="bloqueo-confirmar" />
          <Pressable onPress={() => setBloqueo(false)} style={styles.cancel}>
            <Text style={styles.back}>Cancelar</Text>
          </Pressable>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.ink, paddingTop: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 10 },
  back: { fontFamily: font.medium, color: colors.mute },
  name: { fontFamily: font.semibold, color: colors.bone, fontSize: 18 },
  where: { fontFamily: font.text, color: colors.mute, fontSize: 12 },
  action: { fontFamily: font.medium, color: colors.bone, fontSize: 13 },
  banner: {
    marginHorizontal: 16,
    marginBottom: 8,
    color: colors.ink,
    backgroundColor: colors.stamp,
    fontFamily: font.semibold,
    padding: 10,
    borderRadius: 12,
    overflow: 'hidden',
  },
  thread: { padding: 16, gap: 8, flexGrow: 1 },
  empty: { fontFamily: font.text, color: colors.mute, marginBottom: 8 },
  bubble: { maxWidth: '82%', borderRadius: 16, padding: 12 },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.stamp },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.card },
  body: { fontFamily: font.text, color: colors.bone, fontSize: 16 },
  mineText: { color: colors.ink },
  time: { fontFamily: font.text, color: colors.mute, fontSize: 11, marginTop: 4 },
  mineTime: { color: 'rgba(14,13,12,0.6)' },
  composer: { flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: colors.line },
  input: {
    flex: 1,
    backgroundColor: colors.card,
    color: colors.bone,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: font.text,
    fontSize: 16,
  },
  inputOff: { justifyContent: 'center' },
  locked: { fontFamily: font.text, color: colors.mute, fontSize: 15 },
  send: { justifyContent: 'center', paddingHorizontal: 8 },
  sendText: { fontFamily: font.semibold, color: colors.stamp },
  modal: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(8,7,6,0.94)',
    padding: 22,
    justifyContent: 'center',
    gap: 10,
  },
  modalTitle: { fontFamily: font.display, color: colors.bone, fontSize: 32, lineHeight: 36, marginBottom: 8 },
  motivo: { borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 12 },
  motivoOn: { backgroundColor: colors.stamp, borderColor: colors.stamp },
  motivoText: { fontFamily: font.medium, color: colors.bone },
  motivoTextOn: { color: colors.ink },
  cancel: { alignItems: 'center', padding: 10 },
})
