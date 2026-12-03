import { View } from 'react-native'
import { Redirect, Tabs } from 'expo-router'
import { useI18n } from '../../i18n'
import { useAuth } from '../../lib/auth'
import { colors, font } from '../../lib/theme'

export default function MainLayout() {
  const { user, loading } = useAuth()
  const { t } = useI18n()
  if (loading) return null
  if (!user) return <Redirect href="/ingresar" />

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.ink,
          borderTopColor: colors.line,
          borderTopWidth: 1,
          height: 64,
          paddingTop: 8,
        },
        tabBarActiveTintColor: colors.gold,
        tabBarInactiveTintColor: colors.mute,
        tabBarLabelStyle: { fontFamily: font.medium, fontSize: 10, letterSpacing: 1.3, textTransform: 'uppercase' },
        tabBarIcon: ({ focused }) => (
          <View style={{ width: 18, height: 1, backgroundColor: focused ? colors.gold : 'transparent' }} />
        ),
      }}
    >
      <Tabs.Screen name="feed" options={{ title: t('tabs.feed'), tabBarButtonTestID: 'tab-feed' }} />
      <Tabs.Screen name="lugares" options={{ title: t('tabs.places'), tabBarButtonTestID: 'tab-lugares' }} />
      <Tabs.Screen name="chats" options={{ title: t('tabs.chats'), tabBarButtonTestID: 'tab-chats' }} />
      <Tabs.Screen name="perfil" options={{ title: t('tabs.profile'), tabBarButtonTestID: 'tab-perfil' }} />
    </Tabs>
  )
}
