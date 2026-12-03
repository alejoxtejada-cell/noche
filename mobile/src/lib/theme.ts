import { Platform, type ViewStyle } from 'react-native'

const serifFallback = 'Georgia, Palatino, "Songti SC", "Hiragino Mincho ProN", "Noto Serif SC", serif'
const sansFallback =
  'system-ui, "Segoe UI", "PingFang SC", "Hiragino Sans", "Noto Sans SC", "Noto Sans JP", "Noto Sans KR", "Noto Naskh Arabic", sans-serif'

function stack(face: string, fallback: string) {
  return Platform.OS === 'web' ? `${face}, ${fallback}` : face
}

export const colors = {
  ink: '#050505',
  stage: '#000000',
  card: 'rgba(255,255,255,0.04)',
  raised: 'rgba(255,255,255,0.08)',
  white: '#FFFFFF',
  bone: '#FFFFFF',
  dim: 'rgba(255,255,255,0.74)',
  mute: 'rgba(255,255,255,0.46)',
  gold: '#C9A54C',
  goldBright: '#D4AF37',
  goldSoft: 'rgba(201,165,76,0.14)',
  stamp: '#C9A54C',
  clay: '#C9A54C',
  line: 'rgba(201,165,76,0.42)',
  lineFaint: 'rgba(255,255,255,0.12)',
  good: '#FFFFFF',
  glass: 'rgba(5,5,5,0.66)',
}

export const font = {
  display: stack('CormorantGaramond_600SemiBold', serifFallback),
  italic: stack('CormorantGaramond_600SemiBold_Italic', serifFallback),
  text: stack('Manrope_400Regular', sansFallback),
  medium: stack('Manrope_500Medium', sansFallback),
  semibold: stack('Manrope_600SemiBold', sansFallback),
}

export function glassSurface(extra?: ViewStyle): ViewStyle {
  return {
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.line,
    ...(Platform.OS === 'web'
      ? ({ backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)' } as ViewStyle)
      : null),
    ...extra,
  }
}
