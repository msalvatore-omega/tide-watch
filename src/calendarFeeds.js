// Stations whose tide calendar is rebuilt every day and published with the site
// (scripts/build-calendars.mjs, run by the deploy workflow each morning), so a calendar
// app can subscribe to it and stay up to date. Add a station's NOAA id to publish it.
export const CALENDAR_FEEDS = [
  '8574680', // Baltimore (Fort McHenry), MD
  '8575512', // Annapolis (US Naval Academy), MD
  '8573364', // Tolchester Beach, MD
  '8570283', // Ocean City Inlet, MD
]

export const FEED_DAYS = 30 // how far ahead each feed runs (the predictions loaded reach past it: see fetchHiLo)
export const FEED_REFRESH_HOURS = 12 // asked of calendar apps; Outlook checks on its own schedule

/** Where a station's feed is published, relative to the site root. */
export const feedPath = (id) => `calendars/${id}.ics`
