import { GoogleLogin } from '@react-oauth/google'

export default function Login({ onLogin }) {
  const handleSuccess = (credentialResponse) => {
    // credentialResponse.access_token is available when using useGoogleLogin flow
    // However, GoogleLogin returns credential (id_token). We'll use implicit flow via useGoogleLogin for access_token.
    // Here we store the credential as a fallback, but access token requires useGoogleLogin.
    console.log('Login response:', credentialResponse)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-indigo-950 flex items-center justify-center relative overflow-hidden">
      {/* Animated background blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-purple-600/20 rounded-full blur-3xl animate-pulse delay-1000" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-3xl" />

      <div className="relative z-10 flex flex-col items-center gap-8 px-6">
        {/* Logo / Icon */}
        <div className="flex flex-col items-center gap-4">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-2xl shadow-indigo-500/30 animate-bounce-slow">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="text-center">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-indigo-200 to-purple-300 bg-clip-text text-transparent">
              Calendar AI Agent
            </h1>
            <p className="text-gray-400 mt-2 text-lg">Your intelligent scheduling companion</p>
          </div>
        </div>

        {/* Features preview */}
        <div className="grid grid-cols-3 gap-3 w-full max-w-sm">
          {[
            { icon: '🗓️', label: 'Smart Calendar' },
            { icon: '🤖', label: 'AI Assistant' },
            { icon: '⚡', label: 'Instant Insights' },
          ].map((f) => (
            <div key={f.label} className="flex flex-col items-center gap-1 bg-white/5 border border-white/10 rounded-xl p-3 backdrop-blur-sm">
              <span className="text-2xl">{f.icon}</span>
              <span className="text-xs text-gray-400 text-center">{f.label}</span>
            </div>
          ))}
        </div>

        {/* Login Card */}
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8 w-full max-w-sm shadow-2xl">
          <h2 className="text-xl font-semibold text-white text-center mb-2">Welcome back</h2>
          <p className="text-gray-400 text-sm text-center mb-6">
            Sign in with Google to access your calendar and start chatting with your AI assistant.
          </p>

          <GoogleSignInButton onLogin={onLogin} />

          <p className="text-xs text-gray-500 text-center mt-4">
            By signing in, you agree to allow this app to read your Google Calendar events.
            No data is stored on any server.
          </p>
        </div>
      </div>
    </div>
  )
}

// Separate component that uses useGoogleLogin for access_token flow
import { useGoogleLogin } from '@react-oauth/google'

function GoogleSignInButton({ onLogin }) {
  const login = useGoogleLogin({
    onSuccess: (tokenResponse) => {
      localStorage.setItem('google_access_token', tokenResponse.access_token)
      onLogin()
    },
    onError: (error) => {
      console.error('Login failed:', error)
      alert('Login failed. Please try again.')
    },
    scope: 'https://www.googleapis.com/auth/calendar.readonly',
  })

  return (
    <button
      onClick={() => login()}
      id="google-signin-btn"
      className="w-full flex items-center justify-center gap-3 bg-white text-gray-800 font-semibold py-3 px-6 rounded-xl hover:bg-gray-50 active:scale-95 transition-all duration-150 shadow-lg hover:shadow-xl"
    >
      <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
      </svg>
      Sign in with Google
    </button>
  )
}
