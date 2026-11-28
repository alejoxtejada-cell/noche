import { ReactNode } from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors, font } from '../lib/theme'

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
  if (scroll) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']} testID={testID}>
        <ScrollView contentContainerStyle={[styles.scroll, !padded && styles.unpadded]} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </SafeAreaView>
    )
  }
  return (
    <SafeAreaView style={styles.screen} edges={['top']} testID={testID}>
      <View style={[styles.fill, padded && styles.pad]}>{children}</View>
    </SafeAreaView>
  )
}

export function Title({ children, italic }: { children: string; italic?: boolean }) {
  return <Text style={[styles.title, italic && styles.italic]}>{children}</Text>
}

export function Sub({ children }: { children: string }) {
  return <Text style={styles.sub}>{children}</Text>
}

export function Field({
  label,
  testID,
  style,
  ...props
}: { label: string; testID?: string } & TextInputProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput testID={testID} placeholderTextColor={colors.mute} style={[styles.input, style]} {...props} />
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
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        kind === 'primary' && styles.primary,
        kind === 'ghost' && styles.ghost,
        kind === 'clay' && styles.clay,
        kind === 'bone' && styles.bone,
        (disabled || pressed) && styles.pressed,
        disabled && styles.disabled,
        style,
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
      <ActivityIndicator color={colors.stamp} />
      {label ? <Text style={styles.sub}>{label}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  fill: { flex: 1 },
  pad: { paddingHorizontal: 20, paddingBottom: 16 },
  scroll: { padding: 20, paddingBottom: 48, gap: 8 },
  unpadded: { padding: 0 },
  title: {
    fontFamily: font.display,
    color: colors.bone,
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -0.8,
  },
  italic: { fontFamily: font.italic },
  sub: {
    fontFamily: font.text,
    color: colors.dim,
    fontSize: 16,
    lineHeight: 22,
  },
  field: { gap: 8, marginTop: 14 },
  label: {
    fontFamily: font.medium,
    color: colors.mute,
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: colors.card,
    color: colors.bone,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: font.text,
    fontSize: 16,
  },
  button: {
    minHeight: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  primary: { backgroundColor: colors.stamp },
  ghost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.line },
  clay: { backgroundColor: colors.clay },
  bone: { backgroundColor: colors.bone },
  pressed: { opacity: 0.82 },
  disabled: { opacity: 0.4 },
  buttonText: { fontFamily: font.semibold, fontSize: 16 },
  primaryText: { color: colors.ink },
  ghostText: { color: colors.bone },
  clayText: { color: colors.bone },
  boneText: { color: colors.ink },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: colors.card,
  },
  chipOn: { backgroundColor: colors.stamp, borderColor: colors.stamp },
  chipText: { fontFamily: font.medium, color: colors.bone, fontSize: 14 },
  chipTextOn: { color: colors.ink },
  notice: {
    fontFamily: font.text,
    color: colors.dim,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
  bad: { color: '#FFB4A8' },
  good: { color: colors.good },
  spinner: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
})
