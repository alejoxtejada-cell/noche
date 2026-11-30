import { useEffect } from 'react'
import { Image, Platform, StyleSheet, View } from 'react-native'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useFonts } from 'expo-font'
import { Fraunces_600SemiBold, Fraunces_600SemiBold_Italic } from '@expo-google-fonts/fraunces'
import { Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold } from '@expo-google-fonts/outfit'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthProvider, useAuth } from '../lib/auth'
import { colors, font } from '../lib/theme'
import { Text } from 'react-native'

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Fraunces_600SemiBold,
    Fraunces_600SemiBold_Italic,
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
  })

  useEffect(() => {
    if (Platform.OS === 'web') document.title = 'Noche · Lima'
  }, [])

  if (!loaded && !error) {
    return <View style={styles.stage} />
  }

  return (
    <SafeAreaProvider>
      <View style={styles.stage}>
        <View style={styles.device}>
          <AuthProvider>
            <StatusBar style="light" />
            <Gate />
          </AuthProvider>
        </View>
      </View>
    </SafeAreaProvider>
  )
}

function Gate() {
  const { loading } = useAuth()
  if (loading) {
    return (
      <View style={styles.splash}>
        <Image source={require('../../assets/wolf-poster.jpg')} style={styles.markImage} resizeMode="cover" accessibilityLabel="Lobo entre la hierba" />
        <View style={styles.splashDim} />
        <Text style={styles.mark}>Noche</Text>
        <Text style={styles.city}>Lima</Text>
      </View>
    )
  }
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
  splashDim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(5,5,5,0.45)' },
  mark: { fontFamily: font.italic, color: colors.bone, fontSize: 64 },
  city: { fontFamily: font.medium, color: colors.stamp, letterSpacing: 4, textTransform: 'uppercase', marginTop: 6 },
})
