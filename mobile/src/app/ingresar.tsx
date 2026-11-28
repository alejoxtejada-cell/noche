import { useState } from 'react'
import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { Redirect, router } from 'expo-router'
import { ApiError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { colors, font } from '../lib/theme'
import { Button, Field, Notice, Screen, Title } from '../components/ui'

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
    <Screen scroll testID="pantalla-ingreso">
      <Image source={require('../../assets/icon.png')} style={styles.hero} accessibilityLabel="Lobo de Noche" />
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
    </Screen>
  )
}

const styles = StyleSheet.create({
  hero: { width: '100%', height: 280, borderRadius: 28, marginBottom: 16, backgroundColor: colors.card },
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
