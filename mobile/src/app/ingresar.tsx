import { createElement, useState } from 'react'
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Redirect, router } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ApiError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { colors, font } from '../lib/theme'
import { Button, Field, Notice, Title } from '../components/ui'

const heroVideo = require('../../assets/wolf-hero.mp4')
const heroPoster = require('../../assets/wolf-poster.jpg')

function assetUri(asset: unknown) {
  if (typeof asset === 'string') return asset
  if (asset && typeof asset === 'object' && 'uri' in asset && typeof asset.uri === 'string') return asset.uri
  return ''
}

function Hero() {
  if (Platform.OS === 'web') {
    return createElement('video', {
      autoPlay: true,
      muted: true,
      loop: true,
      playsInline: true,
      poster: assetUri(heroPoster),
      src: assetUri(heroVideo),
      style: {
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        objectPosition: 'center 46%',
      },
    })
  }
  return <Image source={heroPoster} style={styles.photo} resizeMode="cover" accessibilityLabel="Lobo entre la hierba" />
}

export default function Ingresar() {
  const { user, login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Redirect href={user.checkin ? '/(main)/feed' : '/(main)/lugares'} />

  async function submit(nextEmail = email, nextPassword = password) {
    setError('')
    setBusy(true)
    try {
      await login(nextEmail.trim(), nextPassword)
      router.replace('/')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos entrar')
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={styles.root} testID="pantalla-ingreso">
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <View style={styles.hero}>
        <Hero />
        <View style={styles.dim} pointerEvents="none" />
        <View style={styles.fade} pointerEvents="none" />
      </View>
      <Text style={styles.kicker}>Lima</Text>
      <Title italic>Noche</Title>
      <Text style={styles.slogan}>Encuentra tu lobita</Text>
      <Text style={styles.slogan}>Encuentra tu lobito</Text>
      <Text style={styles.lead}>Esta noche, en este lugar. Solo ves a los lobitos y las lobitas del mismo local.</Text>
      <Field
        label="Correo"
        testID="login-email"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
        placeholder="tunombre@correo.com"
      />
      <Field
        label="Contraseña"
        testID="login-password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        placeholder="Mínimo 8 caracteres"
      />
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <View style={styles.gap} />
      <Button label={busy ? 'Entrando…' : 'Entrar'} onPress={() => submit()} disabled={busy} testID="login-submit" />
      <Pressable testID="link-registro" onPress={() => router.push('/registro')} style={styles.linkWrap}>
        <Text style={styles.link}>Crear cuenta</Text>
      </Pressable>
      <View style={styles.demo}>
        <Text style={styles.demoLabel}>Cuentas de prueba · clave noche1234</Text>
        <View style={styles.demoRow}>
          <Pressable testID="demo-lucia" style={styles.demoBtn} onPress={() => submit('lucia@noche.demo', 'noche1234')}>
            <Text style={styles.demoName}>Lucía</Text>
            <Text style={styles.demoMeta}>lobita</Text>
          </Pressable>
          <Pressable testID="demo-mateo" style={styles.demoBtn} onPress={() => submit('mateo@noche.demo', 'noche1234')}>
            <Text style={styles.demoName}>Mateo</Text>
            <Text style={styles.demoMeta}>lobito</Text>
          </Pressable>
        </View>
      </View>
      </ScrollView>
      </SafeAreaView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.ink },
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingBottom: 32 },
  hero: { height: 420, marginHorizontal: -20, marginBottom: 18, backgroundColor: '#0B0B0C' },
  photo: { width: '100%', height: '100%' },
  dim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(5,5,5,0.28)' },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 110, backgroundColor: 'rgba(11,11,12,0.82)' },
  kicker: {
    fontFamily: font.medium,
    color: colors.stamp,
    letterSpacing: 3,
    textTransform: 'uppercase',
    fontSize: 12,
    marginBottom: 6,
  },
  slogan: { fontFamily: font.display, color: colors.bone, fontSize: 22, lineHeight: 28 },
  lead: {
    fontFamily: font.text,
    color: colors.dim,
    fontSize: 17,
    lineHeight: 24,
    marginTop: 10,
    maxWidth: 340,
  },
  gap: { height: 18 },
  linkWrap: { alignItems: 'center', paddingVertical: 16 },
  link: { fontFamily: font.medium, color: colors.bone, fontSize: 16, textDecorationLine: 'underline' },
  demo: { marginTop: 12, gap: 10 },
  demoLabel: { fontFamily: font.text, color: colors.mute, fontSize: 13 },
  demoRow: { flexDirection: 'row', gap: 10 },
  demoBtn: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
  },
  demoName: { fontFamily: font.semibold, color: colors.bone, fontSize: 16 },
  demoMeta: { fontFamily: font.text, color: colors.mute, marginTop: 2 },
})
