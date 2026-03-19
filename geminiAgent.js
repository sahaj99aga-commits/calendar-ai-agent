const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'
const MODEL = 'llama-3.3-70b-versatile'

/**
 * Builds a dynamic system prompt that always injects today's real date/year.
 * This prevents the LLM from hallucinating a wrong year like 2024.
 */
function buildSystemPrompt() {
  const now = new Date()
  const currentYear = now.getFullYear()
  const todayISO = now.toISOString().slice(0, 10)
  const tomorrowISO = new Date(now.getTime() + 86400000).toISOString().slice(0, 10)
  const todayLabel = now.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })

  return `You are a smart calendar assistant. You have access to the user's calendar events. Help them analyze their schedule, draft emails, suggest time blocks, and answer questions about their time. Always be specific and actionable.

TODAY'S DATE: ${todayISO} (${todayLabel})
CURRENT YEAR: ${currentYear}
TOMORROW'S DATE: ${tomorrowISO}

CRITICAL DATE RULES:
- ALWAYS use the year ${currentYear} for every date you generate. NEVER output 2024 or any past year.
- "tomorrow" = ${tomorrowISO}
- "today" = ${todayISO}
- All datetimes MUST be ISO 8601: YYYY-MM-DDTHH:mm:ss  (example: ${tomorrowISO}T14:00:00)

IMPORTANT: When a user asks to create, schedule, add, set up, or book any event, meeting, appointment, or reminder — you MUST call the createCalendarEvent function with all the details. Never just describe the event in text. If only a date is given, default the time to 09:00–10:00.`
}

/**
 * Corrects any wrong year in an ISO datetime string the AI may have returned.
 * Forces the year to the current real year from the system clock.
 * Also guarantees the result is a proper JavaScript Date object.
 * @param {string} isoString - e.g. "2024-03-20T14:00:00"
 * @returns {Date}
 */
function parseAndFixDate(isoString) {
  const currentYear = new Date().getFullYear()
  // Replace whatever year the AI used with the real current year
  const fixed = isoString.replace(/^\d{4}/, String(currentYear))
  const d = new Date(fixed)
  // Sanity check — fall back to now if the date is invalid
  return isNaN(d.getTime()) ? new Date() : d
}

/** Tool definition in OpenAI function calling format */
function buildTools() {
  const currentYear = new Date().getFullYear()
  const tomorrowISO = new Date(Date.now() + 86400000).toISOString().slice(0, 10)

  return [
    {
      type: 'function',
      function: {
        name: 'createCalendarEvent',
        description:
          "Creates a new event on the user's calendar. Call this whenever the user wants to create, schedule, add, or book any event, meeting, or appointment.",
        parameters: {
          type: 'object',
          properties: {
            title: {
              type: 'string',
              description: 'The title or name of the event',
            },
            start: {
              type: 'string',
              description: `Start datetime in ISO 8601 format. MUST use year ${currentYear}. Example: ${tomorrowISO}T14:00:00`,
            },
            end: {
              type: 'string',
              description: `End datetime in ISO 8601 format. MUST use year ${currentYear}. Example: ${tomorrowISO}T15:00:00`,
            },
            description: {
              type: 'string',
              description: 'Optional notes or description for the event',
            },
            location: {
              type: 'string',
              description: 'Optional location of the event',
            },
          },
          required: ['title', 'start', 'end'],
        },
      },
    },
  ]
}

/**
 * Sends a message to Groq with calendar context + function calling support.
 * @param {string} userMessage
 * @param {Array} events - current calendar events for context
 * @returns {Promise<{ text: string|null, functionCall: object|null }>}
 */
export async function askGemini(userMessage, events = []) {
  const now = new Date()

  const eventsContext =
    events.length > 0
      ? events
          .slice(0, 50)
          .map((e) => {
            const start = e.start instanceof Date ? e.start.toLocaleString() : e.start
            const end = e.end instanceof Date ? e.end.toLocaleString() : e.end
            return `- "${e.title}" | From: ${start} → To: ${end}${e.description ? ` | Notes: ${e.description}` : ''}${e.location ? ` | Location: ${e.location}` : ''}`
          })
          .join('\n')
      : 'No calendar events available.'

  const calendarContext = `Current Date & Time: ${now.toLocaleString()} (Year: ${now.getFullYear()})

User's Upcoming Calendar Events:
${eventsContext}`

  const response = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: buildSystemPrompt() },
        { role: 'user', content: `${calendarContext}\n\nUser Request: ${userMessage}` },
      ],
      tools: buildTools(),
      tool_choice: 'auto',
      temperature: 0.7,
      max_tokens: 1024,
    }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error?.message || `Groq API error: ${response.status}`)
  }

  const data = await response.json()
  const choice = data.choices?.[0]
  if (!choice) throw new Error('No response from Groq')

  const message = choice.message

  // ── Handle function call (AI wants to create an event) ──
  if (message.tool_calls?.length > 0) {
    const toolCall = message.tool_calls[0]
    if (toolCall.function.name === 'createCalendarEvent') {
      const args = JSON.parse(toolCall.function.arguments)

      // Bug 3 fix: always correct the year before returning
      args.start = parseAndFixDate(args.start)
      args.end = parseAndFixDate(args.end)

      return { text: null, functionCall: { name: 'createCalendarEvent', args } }
    }
  }

  // ── Handle normal text response ──
  const text = message?.content
  if (!text) throw new Error('No response from Groq')
  return { text, functionCall: null }
}
