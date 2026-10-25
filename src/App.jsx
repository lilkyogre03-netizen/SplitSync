import { AuthProvider } from './features/auth'
import { AppRouter } from './routes'

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  )
}
