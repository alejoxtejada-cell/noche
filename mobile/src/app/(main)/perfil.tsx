import { useState } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'
import { router } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import { ApiError, api, mediaUrl } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { cierreEn } from '../../lib/format'
import { colors, font } from '../../lib/theme'
import { GENDERS, GENDER_LABEL, buscaLabel, type Gender } from '../../lib/types'
import { Button, Chip, Field, Notice, Screen, Title } from '../../components/ui'

export default function Perfil() {
  const { token, user, logout, reload, setUser } = useAuth()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(user?.name ?? '')
  const [bio, setBio] = useState(user?.bio ?? '')
  const [age, setAge] = useState(String(user?.age ?? ''))
  const [gender, setGender] = useState<Gender>(user?.gender ?? 'otro')
  const [interests, setInterests] = useState<Gender[]>(user?.interestedIn ?? [])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!user || !token) return null

  async function save() {
    const parsed = Number(age)
    if (!Number.isInteger(parsed) || parsed < 18) {
      setError('Tienes que tener 18 años o más')
      return
    }
    if (interests.length === 0) {
      setError('Elige a quién te interesa conocer')
      return
    }
    setBusy(true)
    setError('')
    try {
      const res = await api.update(token!, { name, bio, age: parsed, gender, interestedIn: interests })
      setUser(res.usuario)
      setEditing(false)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos guardar')
    } finally {
      setBusy(false)
    }
  }

  async function addPhoto() {
    if (user!.photos.length >= 6) return
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 })
    if (result.canceled) return
    const asset = result.assets[0]
    const form = new FormData()
    if (asset.file) form.append('foto', asset.file, asset.fileName || 'foto.jpg')
    else {
      form.append('foto', {
        uri: asset.uri,
        name: asset.fileName || 'foto.jpg',
        type: asset.mimeType || 'image/jpeg',
      } as unknown as Blob)
    }
    try {
      const res = await api.foto(token!, form)
      setUser(res.usuario)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos subir la foto')
    }
  }

  async function removePhoto(id: string) {
    try {
      const res = await api.borrarFoto(token!, id)
      setUser(res.usuario)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos borrar la foto')
    }
  }

  async function salir() {
    try {
      const res = await api.salir(token!)
      setUser(res.usuario)
      router.push('/(main)/lugares')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos salir del local')
    }
  }

  return (
    <Screen scroll testID="pantalla-perfil">
      <Title>{user.name}</Title>
      <Text style={styles.meta}>
        {user.age} años · {GENDER_LABEL[user.gender]} · Busca {buscaLabel(user.interestedIn)}
      </Text>
      {!editing ? <Text style={styles.bio}>{user.bio}</Text> : null}
      <View style={styles.photos}>
        {user.photos.map((photo) => (
          <View key={photo.id}>
            <Image source={{ uri: mediaUrl(photo.url) }} style={styles.thumb} />
            <Text style={styles.remove} onPress={() => removePhoto(photo.id)}>
              Quitar
            </Text>
          </View>
        ))}
      </View>
      <Button label="Agregar foto" kind="ghost" onPress={addPhoto} testID="perfil-foto" />
      {user.photos.length === 0 ? <Notice>Sin fotos no apareces en el feed.</Notice> : null}
      <View style={styles.card}>
        <Text style={styles.cardLabel}>Esta noche</Text>
        {user.checkin ? (
          <>
            <Text style={styles.cardTitle}>{user.checkin.venueName}</Text>
            <Text style={styles.cardMeta}>
              {user.checkin.etiqueta} · {cierreEn(user.checkin.expira)}
            </Text>
            <View style={{ height: 10 }} />
            <Button label="Salir del lugar" kind="ghost" onPress={salir} testID="salir-lugar" />
          </>
        ) : (
          <Text style={styles.cardMeta}>No estás en un local. La noche cierra a las 6:00 a. m.</Text>
        )}
      </View>
      {editing ? (
        <View>
          <Field label="Nombre" value={name} onChangeText={setName} />
          <Field label="Edad" value={age} onChangeText={setAge} keyboardType="number-pad" />
          <Text style={styles.group}>Género</Text>
          <View style={styles.row}>
            {GENDERS.map((item) => (
              <Chip key={item} label={GENDER_LABEL[item]} selected={gender === item} onPress={() => setGender(item)} />
            ))}
          </View>
          <Text style={styles.group}>Me interesan</Text>
          <View style={styles.row}>
            {GENDERS.map((item) => (
              <Chip
                key={item}
                label={GENDER_LABEL[item]}
                selected={interests.includes(item)}
                onPress={() =>
                  setInterests((current) => (current.includes(item) ? current.filter((value) => value !== item) : [...current, item]))
                }
              />
            ))}
          </View>
          <Field label="Bio" value={bio} onChangeText={setBio} multiline style={{ minHeight: 88, textAlignVertical: 'top' }} />
          {error ? <Notice tone="bad">{error}</Notice> : null}
          <View style={{ height: 12 }} />
          <Button label={busy ? 'Guardando…' : 'Guardar'} onPress={save} disabled={busy} />
        </View>
      ) : (
        <View style={{ marginTop: 12 }}>
          <Button
            label="Editar perfil"
            kind="ghost"
            onPress={() => {
              setName(user.name)
              setBio(user.bio)
              setAge(String(user.age))
              setGender(user.gender)
              setInterests(user.interestedIn)
              setEditing(true)
            }}
            testID="editar-perfil"
          />
        </View>
      )}
      {!editing && error ? <Notice tone="bad">{error}</Notice> : null}
      <View style={{ height: 12 }} />
      <Button
        label="Cerrar sesión"
        kind="ghost"
        onPress={async () => {
          await logout()
          router.replace('/ingresar')
        }}
        testID="logout"
      />
    </Screen>
  )
}

const styles = StyleSheet.create({
  meta: { fontFamily: font.medium, color: colors.stamp, marginTop: 6 },
  bio: { fontFamily: font.text, color: colors.bone, fontSize: 17, lineHeight: 24, marginTop: 12 },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginVertical: 16 },
  thumb: { width: 92, height: 122, borderRadius: 14, backgroundColor: colors.card },
  remove: { fontFamily: font.medium, color: colors.mute, textAlign: 'center', marginTop: 4 },
  card: { marginTop: 16, padding: 16, borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  cardLabel: { fontFamily: font.medium, color: colors.mute, letterSpacing: 1, textTransform: 'uppercase', fontSize: 12 },
  cardTitle: { fontFamily: font.display, color: colors.bone, fontSize: 24, marginTop: 6 },
  cardMeta: { fontFamily: font.text, color: colors.dim, marginTop: 4 },
  group: { fontFamily: font.medium, color: colors.mute, letterSpacing: 1, textTransform: 'uppercase', fontSize: 12, marginTop: 16, marginBottom: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
})
