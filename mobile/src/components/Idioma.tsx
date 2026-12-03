import { useState } from 'react'
import { Image, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useI18n } from '../i18n'
import { colors, font } from '../lib/theme'
import { LanguageOptions } from './LanguageOptions'
import { Button, GoldRule, Text } from './ui'

export function Idioma() {
  const { locale, preview, commit, t } = useI18n()
  const [saving, setSaving] = useState(false)

  async function go() {
    setSaving(true)
    try {
      await commit()
    } finally {
      setSaving(false)
    }
  }

  return (
    <View style={styles.root} testID="pantalla-idioma">
      <Image source={require('../../assets/wolf-poster.jpg')} style={StyleSheet.absoluteFill} resizeMode="cover" />
      <View style={styles.dim} />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.kicker}>{t('brand.city')}</Text>
          <Text style={styles.wordmark}>Noche</Text>
          <GoldRule width={72} />
          <Text style={styles.title}>{t('lang.title')}</Text>
          <Text style={styles.sub}>{t('lang.subtitle')}</Text>
          <LanguageOptions selected={locale} onSelect={preview} />
        </ScrollView>
        <View style={styles.footer}>
          <Button label={t('lang.continue')} onPress={go} disabled={saving} testID="lang-continue" />
        </View>
      </SafeAreaView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.ink },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.84)' },
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 22, paddingTop: 28, paddingBottom: 24 },
  kicker: {
    fontFamily: font.medium,
    color: colors.gold,
    letterSpacing: 4,
    textTransform: 'uppercase',
    fontSize: 12,
  },
  wordmark: { fontFamily: font.italic, color: colors.white, fontSize: 64, lineHeight: 68, marginTop: 8 },
  title: { fontFamily: font.display, color: colors.white, fontSize: 28, lineHeight: 32, marginTop: 22 },
  sub: { fontFamily: font.text, color: colors.dim, fontSize: 15, lineHeight: 22, marginTop: 8 },
  footer: { paddingHorizontal: 22, paddingBottom: 12, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.line },
})
