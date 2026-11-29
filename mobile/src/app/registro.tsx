import { useState } from 'react'
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { Redirect, router } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import { API_URL, ApiError, api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { colors, font } from '../lib/theme'
import { GENDERS, GENDER_LABEL, type Gender } from '../lib/types'
import { Button, Chip, Field, Notice, Screen, Title } from '../components/ui'

type LocalPhoto = { uri: string; name: string; type: string; file?: Blob }

export default function Registro() {
  const { user, register, reload } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [age, setAge] = useState('')
  const [gender, setGender] = useState<Gender | null>(null)
  const [interests, setInterests] = useState<Gender[]>([])
  const [bio, setBio] = useState('')
  const [photos, setPhotos] = useState<LocalPhoto[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user && user.photos.length > 0) {
    return <Redirect href={user.checkin ? '/(main)/feed' : '/(main)/lugares'} />
  }

  function toggleInterest(value: Gender) {
    setInterests((current) => (current.includes(value) ? current.filter((item) => item !== value) : [...current, value]))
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
    const parsedAge = Number(age)
    if (name.trim().length < 2) return setError('Escribe tu nombre')
    if (!email.includes('@')) return setError('Correo inválido')
    if (password.length < 8) return setError('La contraseña debe tener al menos 8 caracteres')
    if (!Number.isInteger(parsedAge) || parsedAge < 18) return setError('Tienes que tener 18 años o más')
    if (!gender) return setError('Elige lobita, lobito u otro')
    if (interests.length === 0) return setError('Elige a quién te interesa conocer')
    if (bio.trim().length < 1) return setError('Escribe una bio corta')
    if (photos.length < 1) return setError('Agrega de 1 a 6 fotos')

    setBusy(true)
    try {
      const token = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        age: parsedAge,
        gender,
        bio: bio.trim(),
        interestedIn: interests,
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
      setError(err instanceof ApiError ? err.message : 'No pudimos crear la cuenta')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen scroll testID="pantalla-registro">
      <Pressable onPress={() => router.back()}>
        <Text style={styles.back}>Volver</Text>
      </Pressable>
      <Title>Crear cuenta</Title>
      <Text style={styles.lead}>Tu perfil lo ven los lobitos y las lobitas del local donde hagas check-in esta noche.</Text>
      <Field label="Nombre" testID="reg-name" value={name} onChangeText={setName} placeholder="Lucía Vega" />
      <Field
        label="Correo"
        testID="reg-email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
        placeholder="lucia@correo.com"
      />
      <Field
        label="Contraseña"
        testID="reg-password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        placeholder="Mínimo 8 caracteres"
      />
      <Field
        label="Edad"
        testID="reg-age"
        keyboardType="number-pad"
        value={age}
        onChangeText={setAge}
        placeholder="18 o más"
      />
      <Text style={styles.hint}>Solo mayores de 18.</Text>
      <Text style={styles.group}>Género</Text>
      <View style={styles.row}>
        {GENDERS.map((item) => (
          <Chip
            key={item}
            label={GENDER_LABEL[item]}
            selected={gender === item}
            onPress={() => setGender(item)}
            testID={`gender-${item}`}
          />
        ))}
      </View>
      <Text style={styles.group}>Me interesan</Text>
      <View style={styles.row}>
        {GENDERS.map((item) => (
          <Chip
            key={item}
            label={GENDER_LABEL[item]}
            selected={interests.includes(item)}
            onPress={() => toggleInterest(item)}
            testID={`interest-${item}`}
          />
        ))}
      </View>
      <Field
        label="Bio"
        testID="reg-bio"
        value={bio}
        onChangeText={setBio}
        placeholder="Una o dos frases. Nada de discurso."
        multiline
        style={{ minHeight: 88, textAlignVertical: 'top' }}
      />
      <Text style={styles.group}>Fotos · {photos.length}/6</Text>
      <View style={styles.photos}>
        {photos.map((photo, index) => (
          <Pressable key={photo.uri} onPress={() => setPhotos((current) => current.filter((_, i) => i !== index))}>
            <Image source={{ uri: photo.uri }} style={styles.thumb} />
            <Text style={styles.remove}>Quitar</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.photoActions}>
        <Button label="Elegir foto" kind="ghost" onPress={pick} testID="add-photo" />
        {Platform.OS === 'web' ? (
          <Button label="Usar foto de ejemplo" kind="ghost" onPress={ejemplo} testID="example-photo" />
        ) : null}
      </View>
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <View style={{ height: 16 }} />
      <Button label={busy ? 'Creando…' : 'Crear cuenta'} onPress={submit} disabled={busy} testID="reg-submit" />
    </Screen>
  )
}

const styles = StyleSheet.create({
  back: { fontFamily: font.medium, color: colors.mute, marginBottom: 8 },
  lead: { fontFamily: font.text, color: colors.dim, fontSize: 16, lineHeight: 22, marginTop: 8, marginBottom: 6 },
  hint: { fontFamily: font.text, color: colors.mute, marginTop: 6 },
  group: { fontFamily: font.medium, color: colors.mute, letterSpacing: 1.1, textTransform: 'uppercase', fontSize: 12, marginTop: 18, marginBottom: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  thumb: { width: 84, height: 112, borderRadius: 12, backgroundColor: colors.card },
  remove: { fontFamily: font.medium, color: colors.mute, fontSize: 12, textAlign: 'center', marginTop: 4 },
  photoActions: { gap: 10, marginTop: 12 },
})
