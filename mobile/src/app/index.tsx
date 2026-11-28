import { Redirect } from 'expo-router'
import { useAuth } from '../lib/auth'

export default function Index() {
  const { user } = useAuth()
  if (!user) return <Redirect href="/ingresar" />
  if (user.checkin) return <Redirect href="/(main)/feed" />
  return <Redirect href="/(main)/lugares" />
}
