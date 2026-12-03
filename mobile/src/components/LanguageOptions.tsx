import { Pressable, StyleSheet, View } from 'react-native'
import { Text } from './ui'
import { LOCALES, type Locale } from '../i18n/locales'
import { colors, font, glassSurface } from '../lib/theme'

export function LanguageOptions({ selected, onSelect }: { selected: Locale; onSelect: (locale: Locale) => void }) {
  return (
    <View style={styles.list}>
      {LOCALES.map((item) => {
        const on = item.id === selected
        return (
          <Pressable
            key={item.id}
            testID={`lang-${item.id}`}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onSelect(item.id)}
            style={[styles.row, on && styles.rowOn]}
          >
            <View style={[styles.mark, on && styles.markOn]} />
            <Text style={[styles.name, on && styles.nameOn]}>{item.native}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  list: { gap: 8, marginTop: 18 },
  row: {
    ...glassSurface({ borderRadius: 2 }),
    minHeight: 52,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowOn: { borderColor: colors.gold, backgroundColor: colors.goldSoft },
  mark: { width: 7, height: 7, borderWidth: 1, borderColor: colors.line },
  markOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  name: { fontFamily: font.medium, color: colors.white, fontSize: 16 },
  nameOn: { color: colors.white },
})
