import { ReactNode, useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text as RNText,
  TextInput,
  View,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useI18n } from '../i18n'
import { colors, font, glassSurface } from '../lib/theme'

export function Text({ style, ...props }: TextProps) {
  const { systemFont, rtl } = useI18n()
  const direction = rtl ? styles.rtlText : null
  if (!systemFont) return <RNText {...props} style={[style, direction]} />
  const flat = StyleSheet.flatten(style) || {}
  const { fontFamily: _family, ...rest } = flat
  return <RNText {...props} style={[rest, direction]} />
}

export function Screen({
  children,
  scroll,
  testID,
  padded = true,
}: {
  children: ReactNode
  scroll?: boolean
  testID?: string
  padded?: boolean
}) {
  const opacity = useRef(new Animated.Value(0)).current
  const shift = useRef(new Animated.Value(10)).current
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 460, useNativeDriver: true }),
      Animated.timing(shift, { toValue: 0, duration: 460, useNativeDriver: true }),
    ]).start()
  }, [opacity, shift])

  const motion = (
    <Animated.View style={[scroll ? styles.stack : styles.fill, { opacity, transform: [{ translateY: shift }] }]}>
      {children}
    </Animated.View>
  )

  if (scroll) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']} testID={testID}>
        <ScrollView contentContainerStyle={[styles.scroll, !padded && styles.unpadded]} keyboardShouldPersistTaps="handled">
          {motion}
        </ScrollView>
      </SafeAreaView>
    )
  }
  return (
    <SafeAreaView style={styles.screen} edges={['top']} testID={testID}>
      <View style={[styles.fill, padded && styles.pad]}>{motion}</View>
    </SafeAreaView>
  )
}

export function GoldRule({ width = 56 }: { width?: number }) {
  const glow = useRef(new Animated.Value(0.45)).current
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 1600, useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0.4, duration: 1600, useNativeDriver: true }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [glow])
  return <Animated.View style={[styles.rule, { width, opacity: glow }]} />
}

export function Title({ children, italic }: { children: string; italic?: boolean }) {
  return (
    <View style={styles.titleWrap}>
      <Text style={[styles.title, italic && styles.italic]}>{children}</Text>
      <GoldRule />
    </View>
  )
}

export function Sub({ children }: { children: string }) {
  return <Text style={styles.sub}>{children}</Text>
}

export function Field({
  label,
  testID,
  style,
  onFocus,
  onBlur,
  ...props
}: { label: string; testID?: string } & TextInputProps) {
  const { systemFont, rtl } = useI18n()
  const [focus, setFocus] = useState(false)
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        testID={testID}
        placeholderTextColor={colors.mute}
        style={[styles.input, focus && styles.inputOn, systemFont && styles.systemInput, rtl && styles.rtlText, style]}
        onFocus={(event) => {
          setFocus(true)
          onFocus?.(event)
        }}
        onBlur={(event) => {
          setFocus(false)
          onBlur?.(event)
        }}
        {...props}
      />
    </View>
  )
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled,
  testID,
  style,
}: {
  label: string
  onPress: () => void
  kind?: 'primary' | 'ghost' | 'clay' | 'bone'
  disabled?: boolean
  testID?: string
  style?: ViewStyle
}) {
  const scale = useRef(new Animated.Value(1)).current
  function pressIn() {
    Animated.spring(scale, { toValue: 0.98, useNativeDriver: true, speed: 40, bounciness: 0 }).start()
  }
  function pressOut() {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 40, bounciness: 0 }).start()
  }
  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        style={({ pressed }) => [
          styles.button,
          kind === 'primary' && styles.primary,
          kind === 'ghost' && styles.ghost,
          kind === 'clay' && styles.clay,
          kind === 'bone' && styles.bone,
          pressed && styles.pressed,
          disabled && styles.disabled,
        ]}
      >
        <Text
          style={[
            styles.buttonText,
            kind === 'primary' && styles.primaryText,
            kind === 'ghost' && styles.ghostText,
            kind === 'clay' && styles.clayText,
            kind === 'bone' && styles.boneText,
          ]}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  )
}

export function Chip({
  label,
  selected,
  onPress,
  testID,
}: {
  label: string
  selected?: boolean
  onPress: () => void
  testID?: string
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.chip, selected && styles.chipOn]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  )
}

export function Notice({ children, tone = 'neutral' }: { children: string; tone?: 'neutral' | 'bad' | 'good' }) {
  return (
    <Text style={[styles.notice, tone === 'bad' && styles.bad, tone === 'good' && styles.good]} testID="form-error">
      {children}
    </Text>
  )
}

export function Spinner({ label }: { label?: string }) {
  return (
    <View style={styles.spinner}>
      <ActivityIndicator color={colors.gold} />
      {label ? <Text style={styles.sub}>{label}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  fill: { flex: 1 },
  pad: { paddingHorizontal: 22, paddingBottom: 18 },
  scroll: { padding: 22, paddingBottom: 56, gap: 8 },
  unpadded: { padding: 0 },
  stack: { gap: 8 },
  rtlText: { writingDirection: 'rtl' },
  titleWrap: { gap: 10 },
  title: {
    fontFamily: font.display,
    color: colors.white,
    fontSize: 42,
    lineHeight: 46,
    letterSpacing: -0.6,
  },
  italic: { fontFamily: font.italic },
  rule: { height: 1, backgroundColor: colors.gold, marginTop: 2 },
  sub: {
    fontFamily: font.text,
    color: colors.dim,
    fontSize: 16,
    lineHeight: 23,
  },
  field: { gap: 8, marginTop: 16 },
  label: {
    fontFamily: font.medium,
    color: colors.gold,
    fontSize: 11,
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  input: {
    ...glassSurface({ borderRadius: 2 }),
    color: colors.white,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: font.text,
    fontSize: 16,
  },
  inputOn: { borderColor: colors.gold },
  systemInput: { fontFamily: undefined },
  button: {
    minHeight: 52,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    width: '100%',
  },
  primary: {
    backgroundColor: colors.gold,
    ...(Platform.OS === 'web'
      ? ({ backgroundImage: 'linear-gradient(155deg, #F3E6C0 0%, #D4AF37 38%, #C9A54C 68%, #8C6B2F 130%)' } as ViewStyle)
      : null),
  },
  ghost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.line },
  clay: { backgroundColor: colors.gold },
  bone: { backgroundColor: colors.white },
  pressed: { opacity: 0.86 },
  disabled: { opacity: 0.38 },
  buttonText: { fontFamily: font.semibold, fontSize: 15, letterSpacing: 0.6 },
  primaryText: { color: colors.ink },
  ghostText: { color: colors.white },
  clayText: { color: colors.ink },
  boneText: { color: colors.ink },
  chip: {
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: 'transparent',
  },
  chipOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  chipText: { fontFamily: font.medium, color: colors.white, fontSize: 14 },
  chipTextOn: { color: colors.ink },
  notice: {
    fontFamily: font.text,
    color: colors.dim,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
  bad: { color: colors.goldBright },
  good: { color: colors.white },
  spinner: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: colors.ink },
})
