/**
 * Fetches upcoming events from the user's primary Google Calendar.
 * @param {string} accessToken - OAuth2 access token
 * @returns {Promise<Array>} - Cleaned array of calendar events
 */
export async function fetchCalendarEvents(accessToken) {
  const now = new Date().toISOString()
  const sixMonthsLater = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString()

  const url = new URL('https://www.googleapis.com/calendar/v3/calendars/primary/events')
  url.searchParams.set('timeMin', now)
  url.searchParams.set('timeMax', sixMonthsLater)
  url.searchParams.set('maxResults', '100')
  url.searchParams.set('singleEvents', 'true')
  url.searchParams.set('orderBy', 'startTime')

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error?.message || 'Failed to fetch calendar events')
  }

  const data = await response.json()

  return (data.items || []).map((event) => ({
    id: event.id,
    title: event.summary || '(No Title)',
    start: event.start?.dateTime
      ? new Date(event.start.dateTime)
      : new Date(event.start?.date),
    end: event.end?.dateTime
      ? new Date(event.end.dateTime)
      : new Date(event.end?.date),
    description: event.description || '',
    location: event.location || '',
    allDay: !event.start?.dateTime,
  }))
}
