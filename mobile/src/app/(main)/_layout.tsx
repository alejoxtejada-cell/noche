import { Redirect, Tabs } from 'expo-router'
import { useAuth } from '../../lib/auth'
import { colors, font } from '../../lib/theme'

export default function MainLayout() {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Redirect href="/ingresar" />

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.ink,
          borderTopColor: colors.line,
          height: 62,
          paddingTop: 6,
        },
        tabBarActiveTintColor: colors.stamp,
        tabBarInactiveTintColor: colors.mute,
        tabBarLabelStyle: { fontFamily: font.medium, fontSize: 11 },
      }}
    >
      <Tabs.Screen name="feed" options={{ title: 'Noche', tabBarButtonTestID: 'tab-feed' }} />
      <Tabs.Screen name="lugares" options={{ title: 'Lugares', tabBarButtonTestID: 'tab-lugares' }} />
      <Tabs.Screen name="chats" options={{ title: 'Chats', tabBarButtonTestID: 'tab-chats' }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil', tabBarButtonTestID: 'tab-perfil' }} />
    </Tabs>
  )
}
