import { useState, useRef, useEffect } from 'react'
import { askGemini } from '../services/geminiAgent'

function TypingIndicator() {
  return (
    <div className="flex items-end gap-2 mb-4">
      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center flex-shrink-0 text-xs">
        🤖
      </div>
      <div className="bg-gray-800 border border-white/10 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1">
        <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
        <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
        <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
    </div>
  )
}

/** Renders a single chat bubble — user right, AI left */
function Message({ msg }) {
  const isUser = msg.role === 'user'
  const isEvent = msg.role === 'event'

  if (isEvent) {
    return (
      <div className="flex justify-center mb-4">
        <div className="bg-emerald-500/15 border border-emerald-500/40 rounded-2xl px-4 py-3 max-w-[85%] text-sm">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold mb-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Event Created on Calendar!
          </div>
          <p className="text-white font-medium">📅 {msg.eventData.title}</p>
          <p className="text-gray-400 text-xs mt-1">
            {new Date(msg.eventData.start).toLocaleString()} →{' '}
            {new Date(msg.eventData.end).toLocaleString()}
          </p>
          {msg.eventData.description && (
            <p className="text-gray-400 text-xs mt-1">📝 {msg.eventData.description}</p>
          )}
          {msg.eventData.location && (
            <p className="text-gray-400 text-xs mt-1">📍 {msg.eventData.location}</p>
          )}
          <p className="text-xs text-gray-500 mt-1">{msg.timestamp}</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`flex items-end gap-2 mb-4 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar */}
      <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs ${
        isUser
          ? 'bg-gradient-to-br from-blue-500 to-cyan-600'
          : 'bg-gradient-to-br from-indigo-500 to-purple-600'
      }`}>
        {isUser ? '👤' : '🤖'}
      </div>

      {/* Bubble */}
      <div
        className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
          isUser
            ? 'bg-gradient-to-br from-indigo-600 to-blue-600 text-white rounded-br-sm'
            : 'bg-gray-800 border border-white/10 text-gray-200 rounded-bl-sm'
        }`}
      >
        {msg.content}
        <div className={`text-xs mt-1 ${isUser ? 'text-indigo-200' : 'text-gray-500'}`}>
          {msg.timestamp}
        </div>
      </div>
    </div>
  )
}

const SUGGESTED_PROMPTS = [
  "📅 What's on my calendar this week?",
  '⏰ When am I free today?',
  '📧 Draft an email to reschedule my next meeting',
  '➕ Schedule a team standup tomorrow at 9am for 30 minutes',
]

export default function ChatInterface({ events, onEventCreate }) {
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'ai',
      content: `👋 Hi! I'm your AI calendar assistant powered by Groq (Llama 3.3-70B).\n\nI can see your calendar events and help you:\n• Analyze your schedule and find free slots\n• **Create new events directly on your calendar**\n• Draft emails for meetings\n• Suggest productivity improvements\n\nTry: "Schedule a meeting tomorrow at 2pm for 1 hour"`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  const sendMessage = async (text) => {
    const trimmed = (text || input).trim()
    if (!trimmed || isLoading) return

    const userMsg = {
      id: Date.now(),
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }

    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setIsLoading(true)

    try {
      const result = await askGemini(trimmed, events)

      // ── Function call: AI wants to create a calendar event ──
      if (result.functionCall?.name === 'createCalendarEvent') {
        const { args } = result.functionCall

        /**
         * Bug 2 + 3 safety layer:
         * args.start / args.end are already Date objects (fixed by parseAndFixDate in geminiAgent).
         * This helper handles both cases (Date or string) and applies a final year correction
         * as a second safety net in case any string slips through.
         */
        const currentYear = new Date().getFullYear()
        const toSafeDate = (val) => {
          // Already a proper Date object from geminiAgent's parseAndFixDate
          if (val instanceof Date && !isNaN(val.getTime())) return val
          // Fallback: fix year in whatever string we received
          const fixed = String(val).replace(/^\d{4}/, String(currentYear))
          const d = new Date(fixed)
          return isNaN(d.getTime()) ? new Date() : d
        }

        const startDate = toSafeDate(args.start)
        const endDate = toSafeDate(args.end)

        // Bug 2 fix: immutable spread so React detects the state change
        // Bug 3 fix: start/end are guaranteed proper Date objects
        const newEvent = {
          id: `local-${Date.now()}`,
          title: args.title,
          start: startDate,   // real Date object, correct year
          end: endDate,       // real Date object, correct year
          description: args.description || '',
          location: args.location || '',
          allDay: false,
        }

        // Push event to calendar via immutable update in Dashboard
        if (onEventCreate) onEventCreate(newEvent)

        // Show success confirmation bubble in chat
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            role: 'event',
            eventData: newEvent,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ])
      } else {
        // ── Regular text response ──
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            role: 'ai',
            content: result.text,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ])
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'ai',
          content: `❌ Error: ${err.message}\n\nPlease check your VITE_GROQ_API_KEY in .env and restart the dev server.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ])
    } finally {
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Chat header */}
      <div className="flex-none flex items-center gap-3 px-4 py-3 border-b border-white/10 bg-gray-900/50">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-sm">
          🤖
        </div>
        <div>
          <p className="text-white text-sm font-semibold">Groq AI Assistant</p>
          <p className="text-xs text-gray-400 flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
            {events.length > 0 ? `${events.length} events • Can create events` : 'Ready to help'}
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 min-h-0">
        {messages.map((msg) => (
          <Message key={msg.id} msg={msg} />
        ))}
        {isLoading && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* Suggested prompts */}
      {messages.length === 1 && !isLoading && (
        <div className="flex-none px-4 pb-2 flex flex-col gap-2">
          <p className="text-xs text-gray-500 font-medium">Try asking</p>
          <div className="grid grid-cols-1 gap-1.5">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                onClick={() => sendMessage(prompt)}
                className="text-left text-xs text-gray-300 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg px-3 py-2 transition-all hover:border-indigo-500/50 hover:text-indigo-300"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="flex-none px-4 pb-4 pt-2 border-t border-white/10">
        <div className="flex items-end gap-2 bg-gray-800 border border-white/10 rounded-xl p-2 focus-within:border-indigo-500/50 transition-colors">
          <textarea
            ref={inputRef}
            id="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder='Ask or say "Create a meeting tomorrow at 3pm"...'
            rows={1}
            className="flex-1 bg-transparent text-white text-sm resize-none outline-none placeholder-gray-500 max-h-32 overflow-y-auto py-1 px-1"
            style={{ minHeight: '24px' }}
            disabled={isLoading}
          />
          <button
            onClick={() => sendMessage()}
            id="send-message-btn"
            disabled={isLoading || !input.trim()}
            className="flex-none w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-lg flex items-center justify-center hover:opacity-90 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            )}
          </button>
        </div>
        <p className="text-xs text-gray-600 mt-1.5 text-center">Enter to send · Shift+Enter for newline</p>
      </div>
    </div>
  )
}
