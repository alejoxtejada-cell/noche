import { useEffect } from 'react'
import { Image, Platform, StyleSheet, View } from 'react-native'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useFonts } from 'expo-font'
import {
  CormorantGaramond_600SemiBold,
  CormorantGaramond_600SemiBold_Italic,
} from '@expo-google-fonts/cormorant-garamond'
import { Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold } from '@expo-google-fonts/manrope'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { Idioma } from '../components/Idioma'
import { Text } from '../components/ui'
import { I18nProvider, useI18n } from '../i18n'
import { AuthProvider, useAuth } from '../lib/auth'
import { colors, font } from '../lib/theme'

export default function RootLayout() {
  const [loaded, error] = useFonts({
    CormorantGaramond_600SemiBold,
    CormorantGaramond_600SemiBold_Italic,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
  })

  useEffect(() => {
    if (Platform.OS === 'web') {
      document.title = 'Noche · Lima'
      document.body.style.backgroundColor = '#000000'
    }
  }, [])

  if (!loaded && !error) {
    return <View style={styles.stage} />
  }

  return (
    <SafeAreaProvider>
      <I18nProvider>
        <Shell />
      </I18nProvider>
    </SafeAreaProvider>
  )
}

function Shell() {
  const { rtl, locale } = useI18n()
  const direction = Platform.OS === 'web' ? { dir: rtl ? 'rtl' : 'ltr', lang: locale } : {}
  return (
    <View style={styles.stage}>
      <View style={styles.device} {...direction}>
        <AuthProvider>
          <StatusBar style="light" />
          <Gate />
        </AuthProvider>
      </View>
    </View>
  )
}

function Gate() {
  const { loading } = useAuth()
  const { ready, chosen, t } = useI18n()
  if (!ready || loading) {
    return (
      <View style={styles.splash}>
        <Image source={require('../../assets/wolf-poster.jpg')} style={styles.markImage} resizeMode="cover" accessibilityLabel={t('login.heroA11y')} />
        <View style={styles.splashDim} />
        <Text style={styles.mark}>Noche</Text>
        <View style={styles.splashRule} />
        <Text style={styles.city}>Lima</Text>
      </View>
    )
  }
  if (!chosen) return <Idioma />
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.ink },
        animation: 'fade',
      }}
    />
  )
}

const styles = StyleSheet.create({
  stage: {
    flex: 1,
    backgroundColor: colors.stage,
    alignItems: 'center',
  },
  device: {
    flex: 1,
    width: '100%',
    maxWidth: 440,
    backgroundColor: colors.ink,
  },
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.ink },
  markImage: { ...StyleSheet.absoluteFill },
  splashDim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.55)' },
  mark: { fontFamily: font.italic, color: colors.white, fontSize: 68, lineHeight: 72 },
  splashRule: { width: 56, height: 1, backgroundColor: colors.gold, marginTop: 8 },
  city: { fontFamily: font.medium, color: colors.gold, letterSpacing: 4, textTransform: 'uppercase', marginTop: 10 },
})
