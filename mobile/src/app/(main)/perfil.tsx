import { useState } from 'react'
import { Image, Platform, Pressable, StyleSheet, View } from 'react-native'
import { router } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import { LanguageOptions } from '../../components/LanguageOptions'
import { Button, Chip, Field, Notice, Screen, Text, Title } from '../../components/ui'
import { useI18n } from '../../i18n'
import { translateApiError, translateEtiqueta } from '../../i18n/errors'
import { api, mediaUrl } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { cierreEn } from '../../lib/format'
import { colors, font, glassSurface } from '../../lib/theme'
import { GENDERS, genderLabel, type Gender, type Orientation } from '../../lib/types'

const ORIENTATIONS: Orientation[] = ['gay', 'lesbiana', 'bisexual', 'heterosexual']
import { ELEMENTS, SIGN_GLYPH, SIGNS, type ElementName, type Sign } from '../../lib/zodiac'

export default function Perfil() {
  const { token, user, logout, setUser } = useAuth()
  const { t, locale, commit } = useI18n()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(user?.name ?? '')
  const [bio, setBio] = useState(user?.bio ?? '')
  const [age, setAge] = useState(String(user?.age ?? ''))
  const [gender, setGender] = useState<Gender>(user?.gender ?? 'otro')
  const [orientation, setOrientation] = useState<Orientation | null>(user?.orientation ?? null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!user || !token) return null

  function toggle<T extends string>(list: T[], item: T): T[] {
    return list.includes(item) ? list.filter((value) => value !== item) : [...list, item]
  }

  async function patch(body: Parameters<typeof api.update>[1]) {
    setError('')
    try {
      const res = await api.update(token!, body)
      setUser(res.usuario)
    } catch (err) {
      setError(translateApiError(err, t, 'profile.failSave'))
    }
  }

  async function save() {
    const parsed = Number(age)
    if (!Number.isInteger(parsed) || parsed < 18) {
      setError(t('errors.EDAD'))
      return
    }
    if (!orientation) {
      setError(t('errors.ORIENTACION'))
      return
    }
    setBusy(true)
    setError('')
    try {
      const res = await api.update(token!, { name, bio, age: parsed, gender, orientation })
      setUser(res.usuario)
      setEditing(false)
    } catch (err) {
      setError(translateApiError(err, t, 'profile.failSave'))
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
      setError(translateApiError(err, t, 'profile.failPhoto'))
    }
  }

  async function removePhoto(id: string) {
    try {
      const res = await api.borrarFoto(token!, id)
      setUser(res.usuario)
    } catch (err) {
      setError(translateApiError(err, t, 'profile.failDelete'))
    }
  }

  async function salir() {
    try {
      const res = await api.salir(token!)
      setUser(res.usuario)
      router.push('/(main)/lugares')
    } catch (err) {
      setError(translateApiError(err, t, 'profile.failLeave'))
    }
  }

  return (
    <Screen scroll testID="pantalla-perfil">
      <Title>{user.name}</Title>
      <Text style={styles.meta} testID="perfil-orientacion">
        {t('profile.years', { age: user.age })} · {genderLabel(user.gender, t)}
        {user.orientation ? ` · ${t(`orient.${user.orientation}`)}` : ''}
      </Text>
      {!editing ? <Text style={styles.bio}>{user.bio}</Text> : null}
      <View style={styles.photos}>
        {user.photos.map((photo) => (
          <View key={photo.id}>
            <Image source={{ uri: mediaUrl(photo.url) }} style={styles.thumb} />
            <Text style={styles.remove} onPress={() => removePhoto(photo.id)}>
              {t('common.remove')}
            </Text>
          </View>
        ))}
      </View>
      <Button label={t('profile.addPhoto')} kind="ghost" onPress={addPhoto} testID="perfil-foto" />
      {user.photos.length === 0 ? <Notice>{t('profile.noPhotos')}</Notice> : null}
      <View style={styles.card} testID="perfil-zodiaco">
        <Text style={styles.cardLabel}>{t('zodiac.sign')}</Text>
        {user.zodiac ? (
          <View style={styles.signRow}>
            <Text style={styles.glyph}>{SIGN_GLYPH[user.zodiac]}</Text>
            <Text style={styles.cardTitle}>{t(`zodiac.signs.${user.zodiac}`)}</Text>
          </View>
        ) : (
          <Text style={styles.cardMeta}>{t('zodiac.none')}</Text>
        )}
        {user.birthDate ? <Text style={styles.cardMeta}>{user.birthDate}</Text> : null}
        <Pressable
          testID="perfil-priority"
          onPress={() =>
            patch({ zodiacPriority: !user.zodiacPriority })
          }
          style={[styles.priority, user.zodiacPriority && styles.priorityOn]}
        >
          <Text style={[styles.priorityText, user.zodiacPriority && styles.priorityTextOn]}>{t('zodiac.prioritize')}</Text>
        </Pressable>
        <Text style={styles.group}>{t('zodiac.elementsLabel')}</Text>
        <View style={styles.row}>
          {ELEMENTS.map((item) => (
            <Chip
              key={item}
              label={t(`zodiac.elements.${item}`)}
              selected={user.zodiacElements.includes(item)}
              onPress={() => patch({ zodiacElements: toggle(user.zodiacElements, item) })}
              testID={`perfil-element-${item}`}
            />
          ))}
        </View>
        <Text style={styles.group}>{t('zodiac.favoritesLabel')}</Text>
        <View style={styles.row}>
          {SIGNS.map((item) => (
            <Chip
              key={item}
              label={`${SIGN_GLYPH[item]} ${t(`zodiac.signs.${item}`)}`}
              selected={user.zodiacSigns.includes(item)}
              onPress={() => patch({ zodiacSigns: toggle(user.zodiacSigns, item) })}
              testID={`perfil-sign-${item}`}
            />
          ))}
        </View>
      </View>
      <View style={styles.card}>
        <Text style={styles.cardLabel}>{t('profile.tonight')}</Text>
        {user.checkin ? (
          <>
            <Text style={styles.cardTitle}>{user.checkin.venueName}</Text>
            <Text style={styles.cardMeta}>
              {translateEtiqueta(user.checkin.etiqueta, t)} · {cierreEn(user.checkin.expira, t)}
            </Text>
            <View style={{ height: 10 }} />
            <Button label={t('profile.leave')} kind="ghost" onPress={salir} testID="salir-lugar" />
          </>
        ) : (
          <Text style={styles.cardMeta}>{t('profile.notInside')}</Text>
        )}
      </View>
      {editing ? (
        <View>
          <Field label={t('profile.name')} value={name} onChangeText={setName} />
          <Field label={t('profile.age')} value={age} onChangeText={setAge} keyboardType="number-pad" />
          <Text style={styles.group}>{t('profile.gender')}</Text>
          <View style={styles.row}>
            {GENDERS.map((item) => (
              <Chip key={item} label={genderLabel(item, t)} selected={gender === item} onPress={() => setGender(item)} />
            ))}
          </View>
          <Text style={styles.group}>{t('orient.section')}</Text>
          <View style={styles.row}>
            {ORIENTATIONS.map((item) => (
              <Chip
                key={item}
                label={t(`orient.${item}`)}
                selected={orientation === item}
                onPress={() => setOrientation(item)}
                testID={`edit-orient-${item}`}
              />
            ))}
          </View>
          <Field label={t('profile.bio')} value={bio} onChangeText={setBio} multiline style={{ minHeight: 88, textAlignVertical: 'top' }} />
          {error ? <Notice tone="bad">{error}</Notice> : null}
          <View style={{ height: 12 }} />
          <Button label={busy ? t('profile.saving') : t('profile.save')} onPress={save} disabled={busy} />
        </View>
      ) : (
        <View style={{ marginTop: 12 }}>
          <Button
            label={t('profile.edit')}
            kind="ghost"
            onPress={() => {
              setName(user.name)
              setBio(user.bio)
              setAge(String(user.age))
              setGender(user.gender)
              setOrientation(user.orientation)
              setEditing(true)
            }}
            testID="editar-perfil"
          />
        </View>
      )}
      <Text style={styles.group}>{t('lang.section')}</Text>
      <LanguageOptions selected={locale} onSelect={(next) => void commit(next)} />
      {!editing && error ? <Notice tone="bad">{error}</Notice> : null}
      <View style={{ height: 16 }} />
      <Button
        label={t('profile.logout')}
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
  meta: { fontFamily: font.medium, color: colors.gold, marginTop: 8 },
  bio: { fontFamily: font.text, color: colors.white, fontSize: 17, lineHeight: 24, marginTop: 12 },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginVertical: 16 },
  thumb: { width: 92, height: 122, borderRadius: 2, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  remove: { fontFamily: font.medium, color: colors.mute, textAlign: 'center', marginTop: 4 },
  card: { ...glassSurface({ borderRadius: 2 }), marginTop: 16, padding: 16 },
  cardLabel: { fontFamily: font.medium, color: colors.gold, letterSpacing: 1.6, textTransform: 'uppercase', fontSize: 11 },
  cardTitle: { fontFamily: font.display, color: colors.white, fontSize: 26, marginTop: 6 },
  cardMeta: { fontFamily: font.text, color: colors.dim, marginTop: 4 },
  signRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  glyph: {
    color: colors.gold,
    fontSize: 36,
    lineHeight: 40,
    fontFamily: 'Georgia, "Times New Roman", serif',
    ...(Platform.OS === 'web' ? { fontVariantEmoji: 'text' as const } : null),
  },
  priority: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  priorityOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  priorityText: { fontFamily: font.medium, color: colors.white, fontSize: 14 },
  priorityTextOn: { color: colors.ink },
  group: {
    fontFamily: font.medium,
    color: colors.gold,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    fontSize: 11,
    marginTop: 18,
    marginBottom: 8,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
})
