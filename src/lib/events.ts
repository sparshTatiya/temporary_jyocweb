// Helpers for reading events. Each event is its own JSON file in src/content/events/,
// checked against the rules in src/content.config.ts. Used by the Home, Events, and Sign Up pages.
//
// Dates: each event has
//   event_date  "2026-11-22"  (required)
//   start_time  "10:00"       (optional, 24-hour, always Eastern time)
//
// Note: the get...Events() functions are "async" (reading the collection takes a moment at build
// time), so callers use `await`, e.g.  const events = await getUpcomingEvents(3);
import { getCollection } from 'astro:content';
import type { FormField } from './forms';

// One event: everything in its JSON file, plus `slug` (the file name, e.g. "diwali-2022").
export type JyocEvent = Awaited<ReturnType<typeof getCollection<'events'>>>[number]['data'] & {
  slug: string;
  form_schema_json: FormField[];
};
type EventDate = Pick<JyocEvent, 'event_date' | 'start_time'>;

// JYOC is in the DC area, so all dates and times are Eastern time.
const TIME_ZONE = 'America/New_York';

// How far Eastern time is from UTC at a given moment, in minutes (e.g. -300 in winter, -240 in summer).
function easternOffsetMinutes(at: Date): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: TIME_ZONE, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    }).formatToParts(at).map((p) => [p.type, p.value]),
  );
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
  return Math.round((asUtc - at.getTime()) / 60000);
}

// The moment an event starts. Without a start time, noon is used so the date never shifts a day.
export function eventStart(event: EventDate): Date {
  const [y, m, d] = event.event_date.split('-').map(Number);
  const [hour, minute] = (event.start_time || '12:00').split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, hour, minute); // pretend the Eastern time is UTC...
  return new Date(guess - easternOffsetMinutes(new Date(guess)) * 60000); // ...then correct for the offset
}

// "December 6, 2026"  (+ " · 2:00 PM" when a start time is set)
export function formatEventDate(event: EventDate): string {
  const start = eventStart(event);
  const day = start.toLocaleDateString('en-US', { timeZone: TIME_ZONE, month: 'long', day: 'numeric', year: 'numeric' });
  if (!event.start_time) return day;
  const time = start.toLocaleTimeString('en-US', { timeZone: TIME_ZONE, hour: 'numeric', minute: '2-digit' });
  return `${day} · ${time}`;
}

// Pieces for a calendar-style date tile: { month: "DEC", day: "11", weekday: "Friday" }
export function getDateParts(event: EventDate): { month: string; day: string; weekday: string } {
  const start = eventStart(event);
  const part = (opts: Intl.DateTimeFormatOptions) => start.toLocaleDateString('en-US', { timeZone: TIME_ZONE, ...opts });
  return { month: part({ month: 'short' }).toUpperCase(), day: part({ day: 'numeric' }), weekday: part({ weekday: 'long' }) };
}

// "8:57 PM" (empty if the event has no start time)
export function formatStartTime(event: EventDate): string {
  if (!event.start_time) return '';
  return eventStart(event).toLocaleTimeString('en-US', { timeZone: TIME_ZONE, hour: 'numeric', minute: '2-digit' });
}

// "2023"
export function getEventYear(event: EventDate): string {
  return event.event_date.slice(0, 4);
}

// "October 2023"
export function formatMonthYear(event: EventDate): string {
  return eventStart(event).toLocaleDateString('en-US', { timeZone: TIME_ZONE, month: 'long', year: 'numeric' });
}

// All events, with the file name added as `slug`.
export async function getAllEvents(): Promise<JyocEvent[]> {
  const entries = await getCollection('events');
  return entries.map((entry) => ({ ...entry.data, slug: entry.id }) as JyocEvent);
}

// NOTE: "upcoming" is decided when the site is built. Every CMS edit rebuilds the site,
// and a scheduled daily rebuild (set up with hosting) keeps it accurate on quiet days.
const now = new Date();

// Soonest first.
export async function getUpcomingEvents(limit?: number): Promise<JyocEvent[]> {
  const list = (await getAllEvents())
    .filter((e) => eventStart(e) >= now)
    .sort((a, b) => eventStart(a).getTime() - eventStart(b).getTime());
  return limit ? list.slice(0, limit) : list;
}

// Most recent first.
export async function getPastEvents(limit?: number): Promise<JyocEvent[]> {
  const list = (await getAllEvents())
    .filter((e) => eventStart(e) < now)
    .sort((a, b) => eventStart(b).getTime() - eventStart(a).getTime());
  return limit ? list.slice(0, limit) : list;
}

// Past events tagged as Buddy Program events, most recent first.
export async function getPastBuddyEvents(limit?: number): Promise<JyocEvent[]> {
  const list = (await getPastEvents()).filter((e) => e.is_buddy_event);
  return limit ? list.slice(0, limit) : list;
}
