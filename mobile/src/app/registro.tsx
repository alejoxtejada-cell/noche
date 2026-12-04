import { useState } from 'react'
import { Image, Platform, Pressable, StyleSheet, View } from 'react-native'
import { Redirect, router } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import { LanguageOptions } from '../components/LanguageOptions'
import { Button, Chip, Field, Notice, Screen, Text, Title } from '../components/ui'
import { useI18n } from '../i18n'
import { translateApiError } from '../i18n/errors'
import { API_URL, api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { colors, font } from '../lib/theme'
import { GENDERS, genderLabel, type Gender, type Orientation } from '../lib/types'

const ORIENTATIONS: Orientation[] = ['gay', 'lesbiana', 'bisexual', 'heterosexual']
import { SIGN_GLYPH, SIGNS, ageOn, parseBirthDate, signFromDate, type Sign } from '../lib/zodiac'

type LocalPhoto = { uri: string; name: string; type: string; file?: Blob }

export default function Registro() {
  const { user, register, reload } = useAuth()
  const { t, locale, preview, commit } = useI18n()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [sign, setSign] = useState<Sign | null>(null)
  const [gender, setGender] = useState<Gender | null>(null)
  const [orientation, setOrientation] = useState<Orientation | null>(null)
  const [bio, setBio] = useState('')
  const [photos, setPhotos] = useState<LocalPhoto[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState<'lang' | 'zodiac' | 'form' | 'orient'>('lang')
  const [savingLang, setSavingLang] = useState(false)

  if (user && user.photos.length > 0) {
    return <Redirect href={user.checkin ? '/(main)/feed' : '/(main)/lugares'} />
  }

  async function pick() {
    if (photos.length >= 6) return
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 })
    if (result.canceled) return
    const asset = result.assets[0]
    setPhotos((current) => [
      ...current,
      {
        uri: asset.uri,
        name: asset.fileName || `foto-${current.length + 1}.jpg`,
        type: asset.mimeType || 'image/jpeg',
        file: asset.file,
      },
    ])
  }

  async function ejemplo() {
    if (photos.length >= 6 || Platform.OS !== 'web') return
    const response = await fetch(`${API_URL}/uploads/seed/ejemplo.jpg`)
    const blob = await response.blob()
    const file = new File([blob], 'ejemplo.jpg', { type: 'image/jpeg' })
    setPhotos((current) => [...current, { uri: URL.createObjectURL(file), name: 'ejemplo.jpg', type: 'image/jpeg', file }])
  }

  async function submit() {
    setError('')
    if (!birthDate || !sign) return setError(t('errors.FECHA'))
    if (name.trim().length < 2) return setError(t('errors.NOMBRE'))
    if (!email.includes('@')) return setError(t('errors.CORREO'))
    if (password.length < 8) return setError(t('errors.CLAVE_MIN'))
    if (!gender) return setError(t('errors.GENERO'))
    if (!orientation) return setError(t('errors.ORIENTACION'))
    if (bio.trim().length < 1) return setError(t('errors.BIO'))
    if (photos.length < 1) return setError(t('errors.PHOTOS_RANGE'))

    setBusy(true)
    try {
      const token = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        birthDate,
        zodiac: sign,
        orientation,
        gender,
        bio: bio.trim(),
      })
      for (const photo of photos) {
        const form = new FormData()
        if (photo.file) form.append('foto', photo.file, photo.name)
        else {
          form.append('foto', { uri: photo.uri, name: photo.name, type: photo.type } as unknown as Blob)
        }
        await api.foto(token, form)
      }
      await reload(token)
      router.replace('/(main)/lugares')
    } catch (err) {
      setError(translateApiError(err, t, 'register.fail'))
    } finally {
      setBusy(false)
    }
  }

  async function continueLang() {
    setSavingLang(true)
    try {
      await commit()
      setStep('zodiac')
    } finally {
      setSavingLang(false)
    }
  }

  if (step === 'lang') {
    return (
      <Screen scroll testID="pantalla-idioma">
        <Pressable onPress={() => router.back()} testID="lang-back">
          <Text style={styles.back}>{t('common.back')}</Text>
        </Pressable>
        <Title>{t('register.title')}</Title>
        <Text style={styles.lead}>{t('lang.title')}</Text>
        <Text style={styles.hint}>{t('lang.subtitle')}</Text>
        <LanguageOptions selected={locale} onSelect={preview} />
        <View style={{ height: 16 }} />
        <Button label={t('lang.continue')} onPress={continueLang} disabled={savingLang} testID="lang-continue" />
      </Screen>
    )
  }

  const parsedBirth = parseBirthDate(birthDate)
  const derivedAge = parsedBirth ? ageOn(parsedBirth) : null

  function onBirth(value: string) {
    setBirthDate(value)
    const parsed = parseBirthDate(value)
    if (parsed) setSign(signFromDate(parsed))
  }

  function continueZodiac() {
    if (!parsedBirth || !sign) return setError(t('errors.FECHA'))
    if (derivedAge === null || derivedAge < 18) return setError(t('errors.EDAD'))
    setError('')
    setStep('form')
  }

  function continueForm() {
    if (name.trim().length < 2) return setError(t('errors.NOMBRE'))
    if (!email.includes('@')) return setError(t('errors.CORREO'))
    if (password.length < 8) return setError(t('errors.CLAVE_MIN'))
    if (!gender) return setError(t('errors.GENERO'))
    if (bio.trim().length < 1) return setError(t('errors.BIO'))
    if (photos.length < 1) return setError(t('errors.PHOTOS_RANGE'))
    setError('')
    setStep('orient')
  }

  if (step === 'zodiac') {
    return (
      <Screen scroll testID="pantalla-zodiaco">
        <Pressable onPress={() => setStep('lang')} testID="zodiac-back">
          <Text style={styles.back}>{t('common.back')}</Text>
        </Pressable>
        <Title>{t('register.title')}</Title>
        <Text style={styles.lead}>{t('zodiac.lead')}</Text>
        <Field
          label={t('zodiac.birth')}
          testID="zodiac-date"
          autoCapitalize="none"
          value={birthDate}
          onChangeText={onBirth}
          placeholder={t('zodiac.birthPlaceholder')}
        />
        {derivedAge !== null ? <Text style={styles.hint}>{t('profile.years', { age: derivedAge })}</Text> : null}
        <Text style={styles.hint}>{t('register.adults')}</Text>
        <Text style={styles.group}>{t('zodiac.sign')}</Text>
        <View style={styles.row}>
          {SIGNS.map((item) => (
            <Chip
              key={item}
              label={`${SIGN_GLYPH[item]} ${t(`zodiac.signs.${item}`)}`}
              selected={sign === item}
              onPress={() => setSign(item)}
              testID={`zodiac-${item}`}
            />
          ))}
        </View>
        {error ? <Notice tone="bad">{error}</Notice> : null}
        <View style={{ height: 16 }} />
        <Button label={t('lang.continue')} onPress={continueZodiac} testID="zodiac-continue" />
      </Screen>
    )
  }

  if (step === 'orient') {
    return (
      <Screen scroll testID="pantalla-orientacion">
        <Pressable onPress={() => setStep('form')} testID="orient-back">
          <Text style={styles.back}>{t('common.back')}</Text>
        </Pressable>
        <Title>{t('register.title')}</Title>
        <Text style={styles.lead}>{t('orient.lead')}</Text>
        <View style={styles.row}>
          {ORIENTATIONS.map((item) => (
            <Chip
              key={item}
              label={t(`orient.${item}`)}
              selected={orientation === item}
              onPress={() => setOrientation(item)}
              testID={`orient-${item}`}
            />
          ))}
        </View>
        {error ? <Notice tone="bad">{error}</Notice> : null}
        <View style={{ height: 16 }} />
        <Button label={busy ? t('register.creating') : t('register.submit')} onPress={submit} disabled={busy} testID="reg-submit" />
      </Screen>
    )
  }

  return (
    <Screen scroll testID="pantalla-registro">
      <Pressable onPress={() => setStep('zodiac')}>
        <Text style={styles.back}>{t('common.back')}</Text>
      </Pressable>
      <Title>{t('register.title')}</Title>
      <Text style={styles.lead}>{t('register.lead')}</Text>
      <Field label={t('register.name')} testID="reg-name" value={name} onChangeText={setName} placeholder={t('register.namePlaceholder')} />
      <Field
        label={t('register.email')}
        testID="reg-email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
        placeholder={t('register.emailPlaceholder')}
      />
      <Field
        label={t('register.password')}
        testID="reg-password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        placeholder={t('register.passwordPlaceholder')}
      />
      <Text style={styles.group}>{t('register.gender')}</Text>
      <View style={styles.row}>
        {GENDERS.map((item) => (
          <Chip
            key={item}
            label={genderLabel(item, t)}
            selected={gender === item}
            onPress={() => setGender(item)}
            testID={`gender-${item}`}
          />
        ))}
      </View>
      <Field
        label={t('register.bio')}
        testID="reg-bio"
        value={bio}
        onChangeText={setBio}
        placeholder={t('register.bioPlaceholder')}
        multiline
        style={{ minHeight: 88, textAlignVertical: 'top' }}
      />
      <Text style={styles.group}>{t('register.photos', { n: photos.length })}</Text>
      <View style={styles.photos}>
        {photos.map((photo, index) => (
          <Pressable key={photo.uri} onPress={() => setPhotos((current) => current.filter((_, i) => i !== index))}>
            <Image source={{ uri: photo.uri }} style={styles.thumb} />
            <Text style={styles.remove}>{t('common.remove')}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.photoActions}>
        <Button label={t('register.pick')} kind="ghost" onPress={pick} testID="add-photo" />
        {Platform.OS === 'web' ? (
          <Button label={t('register.example')} kind="ghost" onPress={ejemplo} testID="example-photo" />
        ) : null}
      </View>
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <View style={{ height: 16 }} />
      <Button label={t('lang.continue')} onPress={continueForm} testID="reg-continue" />
    </Screen>
  )
}

const styles = StyleSheet.create({
  back: { fontFamily: font.medium, color: colors.gold, marginBottom: 12, letterSpacing: 0.6 },
  lead: { fontFamily: font.text, color: colors.dim, fontSize: 16, lineHeight: 23, marginTop: 8, marginBottom: 6 },
  hint: { fontFamily: font.text, color: colors.mute, marginTop: 6 },
  group: {
    fontFamily: font.medium,
    color: colors.gold,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    fontSize: 11,
    marginTop: 18,
    marginBottom: 10,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  thumb: { width: 84, height: 112, borderRadius: 2, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  remove: { fontFamily: font.medium, color: colors.mute, fontSize: 12, textAlign: 'center', marginTop: 4 },
  photoActions: { gap: 10, marginTop: 12 },
})
