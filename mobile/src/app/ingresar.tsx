import { createElement, useState } from 'react'
import { Image, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Redirect, router } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button, Field, Notice, Text, Title } from '../components/ui'
import { useI18n } from '../i18n'
import { translateApiError } from '../i18n/errors'
import { mediaUrl } from '../lib/api'
import { useAuth } from '../lib/auth'
import { colors, font } from '../lib/theme'

const heroVideo = require('../../assets/wolf-hero.mp4')
const heroPoster = require('../../assets/wolf-poster.jpg')

function assetUri(asset: unknown) {
  if (typeof asset === 'string') return asset
  if (asset && typeof asset === 'object' && 'uri' in asset && typeof asset.uri === 'string') return asset.uri
  return ''
}

function Hero() {
  const { t } = useI18n()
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
  return <Image source={heroPoster} style={styles.photo} resizeMode="cover" accessibilityLabel={t('login.heroA11y')} />
}

export default function Ingresar() {
  const { user, login } = useAuth()
  const { t } = useI18n()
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
      setError(translateApiError(err, t, 'login.fail'))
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
            <View style={styles.heroRule} pointerEvents="none" />
          </View>
          <Text style={styles.kicker}>{t('brand.city')}</Text>
          <Title italic>Noche</Title>
          <Text style={styles.slogan}>{t('brand.sloganLobita')}</Text>
          <Text style={styles.slogan}>{t('brand.sloganLobito')}</Text>
          <Text style={styles.lead}>{t('login.lead')}</Text>
          <View style={styles.form}>
            <Field
              label={t('login.email')}
              testID="login-email"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              placeholder={t('login.emailPlaceholder')}
            />
            <Field
              label={t('login.password')}
              testID="login-password"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              placeholder={t('login.passwordPlaceholder')}
            />
            {error ? <Notice tone="bad">{error}</Notice> : null}
            <View style={styles.gap} />
            <Button label={busy ? t('login.entering') : t('login.enter')} onPress={() => submit()} disabled={busy} testID="login-submit" />
            <Pressable testID="link-registro" onPress={() => router.push('/registro')} style={styles.linkWrap}>
              <Text style={styles.link}>{t('login.create')}</Text>
            </Pressable>
          </View>
          <View style={styles.demo}>
            <Text style={styles.demoLabel}>{t('login.demo')}</Text>
            <View style={styles.demoRow}>
              <Pressable testID="demo-lucia" style={styles.demoChip} onPress={() => submit('lucia@noche.demo', 'noche1234')}>
                <Image source={{ uri: mediaUrl('/uploads/seed/lucia.jpg') }} style={styles.demoAvatar} />
                <Text style={styles.demoName}>Lucía</Text>
              </Pressable>
              <Pressable testID="demo-mateo" style={styles.demoChip} onPress={() => submit('mateo@noche.demo', 'noche1234')}>
                <Image source={{ uri: mediaUrl('/uploads/seed/eduard.jpg') }} style={styles.demoAvatar} />
                <Text style={styles.demoName}>Eduard</Text>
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
  scroll: { paddingHorizontal: 22, paddingBottom: 36 },
  hero: { height: 390, marginHorizontal: -22, marginBottom: 22, backgroundColor: colors.ink },
  photo: { width: '100%', height: '100%' },
  dim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.18)' },
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 150,
    backgroundColor: 'rgba(5,5,5,0.92)',
    ...(Platform.OS === 'web'
      ? { backgroundColor: 'transparent', backgroundImage: 'linear-gradient(to bottom, rgba(5,5,5,0), #050505)' }
      : null),
  },
  heroRule: { position: 'absolute', left: 22, right: 22, bottom: 0, height: 1, backgroundColor: colors.gold },
  kicker: {
    fontFamily: font.medium,
    color: colors.gold,
    letterSpacing: 4,
    textTransform: 'uppercase',
    fontSize: 12,
    marginBottom: 4,
  },
  slogan: { fontFamily: font.italic, color: colors.white, fontSize: 26, lineHeight: 32 },
  lead: {
    fontFamily: font.text,
    color: colors.dim,
    fontSize: 16,
    lineHeight: 23,
    marginTop: 12,
  },
  form: { marginTop: 8 },
  gap: { height: 18 },
  linkWrap: { alignItems: 'center', paddingVertical: 16 },
  link: { fontFamily: font.medium, color: colors.white, fontSize: 15, letterSpacing: 0.4, textDecorationLine: 'underline' },
  demo: { marginTop: 4, gap: 8 },
  demoLabel: { fontFamily: font.text, color: colors.mute, fontSize: 11 },
  demoRow: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  demoChip: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  demoAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
  },
  demoName: { fontFamily: font.medium, color: colors.dim, fontSize: 12 },
})
