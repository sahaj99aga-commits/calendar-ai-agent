import { useState, useEffect, useCallback } from 'react'
import CalendarView from '../components/CalendarView'
import ChatInterface from '../components/ChatInterface'
import { fetchCalendarEvents } from '../services/calendarApi'

export default function Dashboard({ onLogout }) {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('calendar') // for mobile

  const loadEvents = useCallback(async () => {
    const token = localStorage.getItem('google_access_token')
    if (!token) {
      onLogout()
      return
    }
    try {
      setLoading(true)
      setError(null)
      const data = await fetchCalendarEvents(token)
      setEvents(data)
    } catch (err) {
      console.error('Failed to fetch events:', err)
      if (err.message.includes('Invalid Credentials') || err.message.includes('401')) {
        onLogout()
      } else {
        setError(err.message)
      }
    } finally {
      setLoading(false)
    }
  }, [onLogout])

  /** Called by ChatInterface when AI creates an event via function calling */
  const handleEventCreate = useCallback((newEvent) => {
    setEvents((prev) => [...prev, newEvent].sort((a, b) => new Date(a.start) - new Date(b.start)))
  }, [])

  useEffect(() => {
    loadEvents()
  }, [loadEvents])

  return (
    <div className="flex flex-col h-screen bg-gray-950 overflow-hidden">
      {/* Header */}
      <header className="flex-none flex items-center justify-between px-4 md:px-6 py-3 bg-gray-900/80 backdrop-blur-sm border-b border-white/10 z-10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <h1 className="text-white font-bold text-lg">Calendar AI Agent</h1>
        </div>

        <div className="flex items-center gap-3">
          {/* Event count badge */}
          {!loading && (
            <span className="hidden md:inline-flex items-center gap-1 bg-indigo-500/20 text-indigo-300 text-xs px-3 py-1 rounded-full border border-indigo-500/30">
              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-pulse" />
              {events.length} events loaded
            </span>
          )}

          {/* Refresh Button */}
          <button
            onClick={loadEvents}
            className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-all"
            title="Refresh events"
          >
            <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>

          {/* Logout Button */}
          <button
            onClick={onLogout}
            id="logout-btn"
            className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white text-sm px-3 py-1.5 rounded-lg transition-all"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* Mobile tab switcher */}
      <div className="flex-none md:hidden flex border-b border-white/10 bg-gray-900">
        <button
          onClick={() => setActiveTab('calendar')}
          className={`flex-1 py-2.5 text-sm font-medium transition-all ${activeTab === 'calendar' ? 'text-indigo-400 border-b-2 border-indigo-400' : 'text-gray-400'}`}
        >
          🗓️ Calendar
        </button>
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex-1 py-2.5 text-sm font-medium transition-all ${activeTab === 'chat' ? 'text-indigo-400 border-b-2 border-indigo-400' : 'text-gray-400'}`}
        >
          🤖 AI Chat
        </button>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="flex-none mx-4 mt-3 flex items-center gap-3 bg-red-500/10 border border-red-500/30 text-red-300 text-sm px-4 py-3 rounded-xl">
          <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-200">✕</button>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 overflow-hidden flex flex-col md:flex-row gap-0 md:gap-4 md:p-4 min-h-0">
        {/* Calendar Panel */}
        <div className={`flex-1 md:flex min-h-0 flex-col ${activeTab === 'calendar' ? 'flex' : 'hidden md:flex'}`}>
          <div className="flex-1 bg-gray-900 md:rounded-2xl border border-white/10 overflow-hidden min-h-0">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-full gap-4">
                <div className="w-12 h-12 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin" />
                <p className="text-gray-400 text-sm">Loading your calendar...</p>
              </div>
            ) : (
              <CalendarView events={events} />
            )}
          </div>
        </div>

        {/* Chat Panel */}
        <div className={`w-full md:w-96 lg:w-[420px] flex-none min-h-0 flex flex-col ${activeTab === 'chat' ? 'flex' : 'hidden md:flex'}`}>
          <div className="flex-1 bg-gray-900 md:rounded-2xl border border-white/10 overflow-hidden flex flex-col min-h-0">
            <ChatInterface events={events} onEventCreate={handleEventCreate} />
          </div>
        </div>
      </main>
    </div>
  )
}
