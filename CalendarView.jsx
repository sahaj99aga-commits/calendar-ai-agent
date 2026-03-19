import { Calendar, momentLocalizer, Views } from 'react-big-calendar'
import moment from 'moment'
import 'react-big-calendar/lib/css/react-big-calendar.css'
import { useState } from 'react'

const localizer = momentLocalizer(moment)

/**
 * Returns a color based on event duration.
 * < 30 min  → green  (short)
 * 30–90 min → yellow (medium)
 * > 90 min  → red    (long)
 */
function getEventColor(event) {
  if (event.allDay) return { bg: '#6366f1', border: '#4f46e5', text: '#fff' } // indigo for all-day

  const durationMs = new Date(event.end) - new Date(event.start)
  const durationMin = durationMs / 60000

  if (durationMin < 30) return { bg: '#22c55e', border: '#16a34a', text: '#fff' }     // green - short
  if (durationMin <= 90) return { bg: '#eab308', border: '#ca8a04', text: '#000' }    // yellow - medium
  return { bg: '#ef4444', border: '#dc2626', text: '#fff' }                            // red - long
}

function eventStyleGetter(event) {
  const { bg, border, text } = getEventColor(event)
  return {
    style: {
      backgroundColor: bg,
      borderLeft: `4px solid ${border}`,
      borderRadius: '6px',
      color: text,
      fontSize: '0.75rem',
      fontWeight: '600',
      padding: '2px 6px',
      boxShadow: `0 2px 8px ${bg}40`,
    },
  }
}

export default function CalendarView({ events }) {
  const [currentView, setCurrentView] = useState(Views.WEEK)
  const [currentDate, setCurrentDate] = useState(new Date())

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {/* Legend */}
      <div className="flex-none flex items-center gap-4 px-4 py-2 border-b border-white/10">
        <span className="text-xs text-gray-400 font-medium">Duration:</span>
        {[
          { color: '#22c55e', label: '< 30 min' },
          { color: '#eab308', label: '30–90 min' },
          { color: '#ef4444', label: '> 90 min' },
          { color: '#6366f1', label: 'All day' },
        ].map((l) => (
          <span key={l.label} className="flex items-center gap-1 text-xs text-gray-400">
            <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: l.color }} />
            {l.label}
          </span>
        ))}
      </div>

      {/* Calendar */}
      <div className="flex-1 p-3 overflow-hidden calendar-dark-theme">
        <Calendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          titleAccessor="title"
          allDayAccessor="allDay"
          defaultView={Views.WEEK}
          view={currentView}
          onView={setCurrentView}
          date={currentDate}
          onNavigate={setCurrentDate}
          eventPropGetter={eventStyleGetter}
          style={{ height: '100%' }}
          popup
          showMultiDayTimes
          views={[Views.MONTH, Views.WEEK, Views.DAY, Views.AGENDA]}
          tooltipAccessor={(event) =>
            `${event.title}${event.description ? '\n' + event.description : ''}`
          }
        />
      </div>
    </div>
  )
}
