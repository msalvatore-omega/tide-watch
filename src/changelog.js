// Tidely's version history, shown to users in the "What's new" window (the 🕘 button
// at the bottom of every page).
//
// RULE: every change that users can see or feel gets an entry here, in the same commit.
//   1. Add a new object at the TOP of this list (newest first).
//   2. Bump "version" in package.json to match (test/changelog.test.js checks this).
//   3. Write for a boater, not a programmer: what changed and why it helps them.
// Version numbers: first number for a redesign, second for new features, third for fixes.
// Each change has a kind: 'new' (something added), 'improved' (something changed or
// made better), or 'fixed' (something that was wrong).

export const CHANGELOG = [
  {
    version: '3.13.0',
    date: '2026-12-26',
    title: 'Clearer pages, and wind on the map',
    changes: [
      { kind: 'new', text: 'Choose Wind above the map to see it at every gauge: an arrow the way it blows and the speed in knots.' },
      { kind: 'new', text: 'The Week page draws the water observed in red for yesterday and today, over the prediction, and names those two rows.' },
      { kind: 'new', text: 'Settings on the Info page: feet or metres, 24 or 12-hour clock, and light, dark or automatic. The light and dark button has moved there from the top of the page.' },
      { kind: 'improved', text: 'On a phone the tide graph sits much higher, so you see it without scrolling. How far the water is off the prediction is now in the line above the height.' },
      { kind: 'improved', text: 'Times on the graph no longer run into the red line, the now line or the flood stage label.' },
      { kind: 'improved', text: 'Barometer, sea and air share one row.' },
      { kind: 'fixed', text: 'On phones, a long height such as one in metres no longer runs into the moon.' },
      { kind: 'improved', text: 'The map has one short "Gauges only" switch and a simple colour bar in place of the long key.' },
      { kind: 'improved', text: 'The marine forecast shows today\'s words straight away, with the days ahead one tap below.' },
    ],
  },
  {
    version: '3.12.1',
    date: '2026-12-26',
    title: 'Steadier when a source fails',
    changes: [
      { kind: 'fixed', text: 'If marine warnings or coastal flood levels cannot be checked, the page now says so and keeps trying every minute. Before, a failed check looked the same as "no warnings".' },
      { kind: 'fixed', text: 'The wind at the top of the page now says when it was read at another station, and how far away that is, and shows the time of the reading once it is more than half an hour old.' },
      { kind: 'fixed', text: 'Looking back along the graph no longer shows an observed height for times when the gauge was silent, and the red line now has a gap there.' },
      { kind: 'fixed', text: 'Wind, barometer and temperatures stay on the page when one update fails, instead of disappearing until the next.' },
      { kind: 'fixed', text: 'The Map page no longer takes the whole app down if the map cannot be loaded, and says so when the list of tide gauges is missing. Its location button also works every time you tap it.' },
      { kind: 'fixed', text: 'When NOAA has trouble, the tides saved on your device are used, the graph stays up without its finest predictions, and the station search recovers by itself or with Try again.' },
      { kind: 'fixed', text: 'History counts flooding that happened today, and says when the water is at flood stage now.' },
      { kind: 'fixed', text: 'An app left open for weeks keeps a full week ahead on the Week page, and a 30-day calendar now always covers 30 days.' },
      { kind: 'fixed', text: '"Start over" after an error opens the app afresh instead of returning to the station that failed.' },
    ],
  },
  {
    version: '3.12.0',
    date: '2026-12-26',
    title: 'Yesterday on the Week page',
    changes: [
      { kind: 'new', text: 'The Week page now has yesterday as a row above today, with its own round handle at the end of the day. Drag it back to compare the height observed with the height predicted at any time yesterday, right back to midnight.' },
      { kind: 'fixed', text: 'Stations without a tide gauge, such as Havre de Grace, could fail to open with "Something went wrong". They open normally again.' },
    ],
  },
  {
    version: '3.11.0',
    date: '2026-12-26',
    title: 'Wind at the top, and look back on the Week page',
    changes: [
      { kind: 'improved', text: 'The wind has moved to the top of the Now page, in large figures beside or beneath the height of tide: an arrow showing the way it is blowing, its direction and speed, gusts and Beaufort force. It turns amber from Force 6 and red from Force 8.' },
      { kind: 'new', text: 'The Week page has the look-back handle too. Drag the now line back through today to see the height the gauge observed, the height predicted and how far apart they were.' },
      { kind: 'improved', text: 'Today\'s curve on the Week page is now drawn from NOAA\'s 6-minute predictions, the same as the Now graph.' },
    ],
  },
  {
    version: '3.10.0',
    date: '2026-12-26',
    title: 'Look back along the graph',
    changes: [
      { kind: 'new', text: 'The now line on the tide graph has a round handle at the top. Drag it back through the past day and a card shows, for that moment, the height the gauge measured, the height that was predicted, and how far above or below the prediction the water was. Tap × to come back to now.' },
    ],
  },
  {
    version: '3.9.0',
    date: '2026-12-22',
    title: 'Self-updating tide calendars for more stations',
    changes: [
      { kind: 'new', text: 'Annapolis, Tolchester Beach and Ocean City Inlet now have tide calendars that keep themselves up to date, as Baltimore does. Choose the station, then on the Week page tap Calendar and subscribe in Outlook, Apple Calendar or Google Calendar.' },
    ],
  },
  {
    version: '3.8.0',
    date: '2026-12-22',
    title: 'A tide calendar that keeps itself up to date',
    changes: [
      { kind: 'new', text: 'Subscribe to the tides at Baltimore in Outlook, Apple Calendar or Google Calendar, and they stay up to date by themselves: no more downloading again. On the Week page, tap Calendar, then the button for your calendar. It always holds the next 30 days of high and low water, rebuilt every morning with that day\'s sea temperature.' },
      { kind: 'improved', text: 'The download option is still there for any station, for a one-off copy with your choice of days and reminders.' },
    ],
  },
  {
    version: '3.7.0',
    date: '2026-12-20',
    title: 'Tides in your calendar, and a chart scale to steer by',
    changes: [
      { kind: 'new', text: 'Put the tides in Outlook, Apple Calendar or Google Calendar: on the Week page, tap Calendar, choose 7, 14 or 30 days, high water, low water or both, and a reminder if you want one, then download. Each tide comes with its height, whether it is in daylight, sunrise and sunset, the moon and the sea temperature, and a negative low tide or flood stage is flagged.' },
      { kind: 'new', text: 'Under the tide graph on the Now page is a striped scale, like the border of a chart, showing the whole span from a day back to a week ahead. A framed window marks the part on screen and an orange line marks now: drag the window, or tap the scale to jump to any day.' },
      { kind: 'improved', text: 'The calendar file for large ranges is now written in the stricter form Outlook expects.' },
    ],
  },
  {
    version: '3.6.0',
    date: '2026-12-20',
    title: 'Look back a whole day on the graph',
    changes: [
      { kind: 'new', text: 'The tide graph on the Now page now reaches back a full day, with the gauge\'s measured water the whole way, instead of only 9 hours. It still opens on the last 9 hours: slide it to the right to look further back, and press Now to return.' },
      { kind: 'improved', text: 'On a computer you can drag the graph sideways with the mouse, and a thin scroll bar beneath it shows that it moves. Before, it could only be moved with a trackpad or the keyboard.' },
      { kind: 'fixed', text: 'The Now button no longer covers the flood-stage note at the top of the graph.' },
    ],
  },
  {
    version: '3.5.0',
    date: '2026-12-02',
    title: 'Light or dark, your choice',
    changes: [
      { kind: 'new', text: 'A moon or sun button at the top of every page switches Tidely between dark and light, whatever your phone or computer is set to. Your choice is remembered on this device.' },
      { kind: 'new', text: 'To follow your device\'s own light or dark setting again, open ⓘ at the foot of the page and choose "Match my device\'s light or dark setting".' },
    ],
  },
  {
    version: '3.4.2',
    date: '2026-12-02',
    title: 'Red for observed, blue for predicted',
    changes: [
      { kind: 'improved', text: 'On the tide graph the water measured at the gauge is now a red line and the prediction a blue one, so the two are easy to tell apart at a glance. The orange line still marks now.' },
      { kind: 'improved', text: 'The word "observed" or "predicted" above the height of tide, and the dots on your favorite stations, are now red or blue to match, and the Week curves are drawn in the same blue.' },
    ],
  },
  {
    version: '3.4.1',
    date: '2026-12-01',
    title: 'Ten small fixes',
    changes: [
      { kind: 'fixed', text: 'Sharing from an iPhone or iPad could fail with "Couldn\'t share". The picture is now made ahead of time, so the share sheet opens straight away.' },
      { kind: 'fixed', text: 'On a wide screen the Week page could give a day\'s daylight as "12h 60m" instead of "13h 00m".' },
      { kind: 'fixed', text: 'When the tide gauge had stopped sending readings, Large ranges said it was unreachable. It now says the gauge is not reporting, and how long ago it last did, as the Now page does.' },
      { kind: 'fixed', text: 'If Tidely could not fetch the next month of predictions in the background, a red error could appear above tides that were still good. It now keeps the tides on screen and tries again later.' },
      { kind: 'fixed', text: 'Where NOAA\'s checked records are many months behind, History could say the water was the highest "since" a date years ago without having looked at the months in between. It now says "since at least" the earliest month it could check.' },
      { kind: 'fixed', text: 'A weather warning issued with no end time read "until Invalid Date". It now says the warning is in force.' },
      { kind: 'fixed', text: 'The moon could say "full tomorrow" when the full moon was two days off, or "today" when it was tomorrow. It now counts by the station\'s calendar.' },
      { kind: 'fixed', text: 'The Summary under Quick answers now mentions a Force 4 wind of 11 or 12 knots, as it does for stronger winds.' },
      { kind: 'fixed', text: 'Station names that contain an apostrophe now read properly, for example St. Mary\'s River instead of St. Mary\'S River.' },
      { kind: 'improved', text: 'Screen readers now read out each day\'s range on the Week page and the 7-day cards, and say "high water" or "low water" for the arrows in Large ranges.' },
    ],
  },
  {
    version: '3.4.0',
    date: '2026-12-01',
    title: 'The moon beside the height',
    changes: [
      { kind: 'improved', text: 'The moon\'s phase now sits on the same line as the height of tide, at the right, with springs or neaps and the days to the next full or new moon, so you can see at a glance why the tides are large or small.' },
      { kind: 'improved', text: 'The row beneath the weather now gives sunrise, sunset and the next moonrise or moonset.' },
    ],
  },
  {
    version: '3.3.0',
    date: '2026-12-01',
    title: 'Heights down the side of the graph',
    changes: [
      { kind: 'new', text: 'The tide graph on the Now page has a height scale down its left side, with faint lines across, so you can read the height of the water at any time, as on a NOAA chart. The scale stays in place while you slide the graph through the week, and follows your choice of feet or metres.' },
    ],
  },
  {
    version: '3.2.0',
    date: '2026-11-30',
    title: 'The new look, everywhere',
    changes: [
      { kind: 'improved', text: 'The Info page now matches the rest of Tidely: clearer section titles, the marine warnings in the same amber as the warning bar, plain rows for large ranges, and figures in the same narrow face as the Now page.' },
      { kind: 'improved', text: 'The daylight bar under Sun and moon is now a dark night with a pale band of daylight and an orange mark for now, and the History scale marks the height now in orange, the same as the graph.' },
      { kind: 'improved', text: 'The Week table, the station search, the tour and What\'s new use the new look too.' },
      { kind: 'improved', text: 'The picture made by the share button is redrawn in the new look: the height of tide in large figures over a band of water, with the next high and low water beneath.' },
      { kind: 'improved', text: 'Tidely has a new icon for your home screen and browser tab: two waves on navy. If you have added Tidely to your home screen, the new icon may take a little while to appear.' },
      { kind: 'fixed', text: 'The help for the Week page, the History scale and the daylight bar now describes the colours as they are drawn.' },
    ],
  },
  {
    version: '3.1.0',
    date: '2026-11-30',
    title: 'The map in the new look',
    changes: [
      { kind: 'improved', text: 'The Map page now matches the rest of Tidely: the street map is quietened to fog grey (a dark night chart in dark mode) so the tide gauges stand out, and the readings, pop-ups and buttons use the same figures and colours as the Now page.' },
      { kind: 'improved', text: 'Gauges are now coloured from light to dark orange when the water is higher than predicted, grey when close to it, and light to dark blue when lower. Each step is lighter or darker as well as a different colour, so the key can be read without colour vision, and red is kept for coastal flooding.' },
      { kind: 'improved', text: 'Your own position on the map is now a dark dot, so it can no longer be mistaken for a gauge reading below prediction.' },
    ],
  },
  {
    version: '3.0.0',
    date: '2026-11-30',
    title: 'A new look: the chart room',
    changes: [
      { kind: 'improved', text: 'Tidely has a new look, made to read like an instrument: sea-fog paper, navy ink, and narrow figures for heights and times so they line up and can be read at arm\'s length. Dark mode follows the same look.' },
      { kind: 'improved', text: 'Gale warnings, small craft advisories and coastal flood warnings now sit in one bar at the very top of the Now page instead of under the graph, so they are the first thing you see. Tap the bar for the details.' },
      { kind: 'improved', text: 'How far the gauge is running above or below the prediction now sits beside the height of tide, where it is easy to see.' },
      { kind: 'improved', text: 'The tide graph has a single orange line for now, a solid dark line for the water measured at the gauge, and a dashed line over shaded water for the prediction. High water is a filled dot and low water an open one, so they can be told apart without colour.' },
      { kind: 'improved', text: 'The graph is scaled to the tide itself, so the curve is larger. Flood stage is drawn in once the water comes near it; until then a tag at the top of the graph says where it is.' },
      { kind: 'improved', text: 'The level gauge beside the graph and the row of sunrise and sunset times beneath it are gone: the figures on the curve and the shaded nights already say the same, and the graph is less crowded.' },
      { kind: 'new', text: 'A bar under the graph shows how far through this flood or ebb the tide has run, above the next high and low water.' },
      { kind: 'improved', text: 'Wind, barometer, sea and air are now four tiles, and the wind is given as a Beaufort force too. The moon, sunrise and sunset share one row beneath them.' },
      { kind: 'improved', text: 'On a phone the Now, Week, Map and Info tabs are along the bottom of the screen, in easy reach of your thumb.' },
      { kind: 'improved', text: 'On the Week page the nights are shaded more lightly, and on a phone each day shows its range on the right, with a large range in orange.' },
      { kind: 'new', text: 'On a computer or other wide screen the Now page shows the next seven days under the graph, each with its curve, range and times of high and low water. Tap Open the week for the full Week page.' },
      { kind: 'fixed', text: 'Marine forecast periods on the Info page read normally ("This afternoon") instead of in capitals on every word.' },
    ],
  },
  {
    version: '2.14.1',
    date: '2026-11-30',
    title: 'Tap the logo to go home',
    changes: [
      { kind: 'improved', text: 'Tapping the Tidely logo and name at the top of any page now takes you back to the Now page, closing the station search if it is open.' },
    ],
  },
  {
    version: '2.14.0',
    date: '2026-11-30',
    title: 'A fuller week on a wide screen',
    changes: [
      { kind: 'new', text: 'On a computer or other wide screen, each day of the Week page now has its figures alongside the curve: the highest and lowest water, the range between them, sunrise, sunset and hours of daylight, and a flag when a high water reaches flood stage or a large range ends that day.' },
      { kind: 'improved', text: 'On a wide screen the week\'s curves are taller and the moon phase is named for each day, so the seven days fill the page.' },
      { kind: 'improved', text: 'On a wide screen the Week table shows its days as cards side by side instead of one long list.' },
    ],
  },
  {
    version: '2.13.0',
    date: '2026-11-30',
    title: 'Made for bigger screens too',
    changes: [
      { kind: 'new', text: 'On a computer or other wide screen Tidely now spreads out: the tide graph is larger and sits beside the next high and low water and the weather, and the tabs share a row with your favorite stations.' },
      { kind: 'new', text: 'On a wide screen the Map page lists every gauge in view beside the map, with its reading and how it stands against the prediction. Tap one to find it on the map.' },
      { kind: 'improved', text: 'On a wide screen the Info page shows its sections as cards in two columns, already open.' },
      { kind: 'improved', text: 'On tablets and computers the tide graph is taller, shows more hours across, and its figures are larger. Phones look the same as before.' },
    ],
  },
  {
    version: '2.12.0',
    date: '2026-11-28',
    title: 'A simpler Now page, and a new Info page',
    changes: [
      { kind: 'improved', text: 'The Now page is now just the tide: the height, the graph, the next high and low water, the weather at the gauge and any warnings.' },
      { kind: 'new', text: 'A new Info page holds everything that used to sit beneath: the marine forecast, sun and moon, quick answers, records and large ranges.' },
      { kind: 'improved', text: 'The Plan page, with tidal windows, My berth and By your rules, has been taken out to keep the app simpler. The four pages are now Now, Week, Map and Info.' },
    ],
  },
  {
    version: '2.11.1',
    date: '2026-11-28',
    title: 'Tighter top of the main picture',
    changes: [
      { kind: 'improved', text: 'The top of the main picture is more compact. The moon now shares a row with the big height figure, with its phase, days to full or new, and next moonrise or moonset written beside it instead of underneath, and flood or ebb runs in one band below.' },
    ],
  },
  {
    version: '2.11.0',
    date: '2026-11-28',
    title: 'Sunrise and sunset on the tide graph',
    changes: [
      { kind: 'new', text: 'Sunrise and sunset are now marked on the tide graph itself: a sun icon with the exact time beneath, at the right place along the foot of the graph, for every day as you slide ahead. Night-time is lightly shaded.' },
      { kind: 'improved', text: 'On a phone the top of the main picture is tidier: flood or ebb and the gauge reading now sit straight under the big height figure, with the moon alongside, instead of leaving an empty corner.' },
      { kind: 'improved', text: 'The sunrise and sunset times that sat beside the wind and temperatures have moved to the graph, so that row is back to a single line.' },
    ],
  },
  {
    version: '2.10.0',
    date: '2026-11-28',
    title: 'Surge colours, favorites at a glance, sunrise and sunset',
    changes: [
      { kind: 'new', text: 'On the Map page each tide gauge is now coloured by how the water stands against the prediction: green when close to it, amber to dark red when higher, blue when lower. A storm pushing water up a bay shows at a glance, and the key is under the map.' },
      { kind: 'new', text: 'Tap a gauge on the map and it also says how far the water is above or below prediction.' },
      { kind: 'new', text: 'Your favorite stations along the top now each show the height of tide there and whether it is rising or falling, so you can compare your spots without switching. A filled dot means observed by a gauge, a hollow one means predicted.' },
      { kind: 'new', text: 'Sunrise and sunset icons with today\'s exact times now sit on the main picture, beside the wind and temperatures.' },
    ],
  },
  {
    version: '2.9.0',
    date: '2026-11-28',
    title: 'Currents page removed',
    changes: [
      { kind: 'improved', text: 'The Currents page has been taken out to keep the app simpler. The four pages are now Now, Week, Plan and Map.' },
    ],
  },
  {
    version: '2.8.0',
    date: '2026-11-28',
    title: 'A Map page of its own',
    changes: [
      { kind: 'new', text: 'There is now a Map page alongside Now, Week, Plan and Currents, showing the height of tide each gauge is reading right now.' },
      { kind: 'new', text: 'Tap a station on the map for its reading, the next high and low water, and the wind and temperatures where the gauge measures them. From there you can make it your station or star it as a favorite.' },
      { kind: 'fixed', text: 'Labels on the map no longer overlap when zoomed out. Where gauges crowd together a label moves to the other side of its dot or is left off, and the line under the map says how many.' },
      { kind: 'improved', text: 'The map is no longer opened inside the station search; the Map button there now takes you to the Map page. Your current station is ringed on the map.' },
    ],
  },
  {
    version: '2.7.0',
    date: '2026-11-28',
    title: 'Height of tide on the map',
    changes: [
      { kind: 'new', text: 'The station map now shows the height of tide each gauge is reading right now, with an arrow for rising, falling or steady, so you can compare the water up and down the coast at a glance.' },
      { kind: 'new', text: 'Tap a gauge on the map to see its reading and how many minutes ago it was taken. Readings refresh every 6 minutes while the map is open.' },
    ],
  },
  {
    version: '2.6.2',
    date: '2026-11-28',
    title: 'Fixes from a full check of the app',
    changes: [
      { kind: 'fixed', text: 'After a long spell offline the page could fail with "Something went wrong" when the saved tides were nearly or fully used up. It now shows what it still has, or the message asking you to reconnect.' },
      { kind: 'fixed', text: 'On the Plan page, a tidal window you tapped could deselect itself within half a minute. Your choice now stays put.' },
      { kind: 'fixed', text: 'The minutes for "Fish the turn" and the heights in your own rules can now be typed normally; before, the figure changed under your fingers as you typed.' },
      { kind: 'fixed', text: 'With metres chosen, the printed tide table, the Plan controls and the depth at current stations no longer say feet.' },
      { kind: 'fixed', text: 'A tide gauge that is only temporarily out of action is now described as "not reporting" instead of the station being said to have no gauge.' },
      { kind: 'fixed', text: 'The Currents page left open for a day or more no longer runs out of predictions; it fetches fresh ones every few hours.' },
      { kind: 'improved', text: 'The history search at some stations could download a very large amount of gauge data. It now looks back no more than about four months of unverified readings, saving time and mobile data.' },
    ],
  },
  {
    version: '2.6.1',
    date: '2026-11-28',
    title: 'Moon picture fixes',
    changes: [
      { kind: 'fixed', text: 'A thin crescent moon was drawn too faint to see (it is now always drawn wide enough to notice), and every phase had a grey ring inside its bright edge. The bright edge is now crisp and only the shadow edge is soft.' },
      { kind: 'fixed', text: 'On narrow phones the larger moon could squeeze the flood or ebb wording beside it. The moon is a little smaller there and the wording sits on its own line beneath.' },
      { kind: 'fixed', text: 'For stations south of the equator the moon is now drawn the way it looks from there, the other way up and lit on the other side.' },
      { kind: 'fixed', text: 'The small moons in the week view and the sun and moon row are back to their simple, clear look, which also makes those pages lighter on older phones.' },
    ],
  },
  {
    version: '2.6.0',
    date: '2026-11-27',
    title: 'A better picture of the moon',
    changes: [
      { kind: 'improved', text: 'The moon on the main picture is larger and drawn like the real thing, with its dark seas and bright craters, a soft edge to the shadow, and the unlit part faintly visible.' },
    ],
  },
  {
    version: '2.5.0',
    date: '2026-11-27',
    title: 'The moon phase, named',
    changes: [
      { kind: 'new', text: 'The moon on the main picture now has its phase written underneath, such as "Waxing gibbous", so you can tell where the moon is in its cycle at a glance.' },
      { kind: 'new', text: 'Beneath the phase it says how many days until the next full or new moon, and whether tides are springs or neaps.' },
    ],
  },
  {
    version: '2.4.0',
    date: '2026-11-27',
    title: 'Slide the tide graph into the coming week',
    changes: [
      { kind: 'new', text: 'The main tide graph now slides sideways: drag it with your thumb to see high and low water for the next 7 days, with each day marked along the bottom.' },
      { kind: 'new', text: 'A Now button appears once you have slid ahead, to bring the graph straight back to the present.' },
      { kind: 'improved', text: 'The height gauge stays in place at the left while the graph slides, so heights can always be read off the same scale.' },
    ],
  },
  {
    version: '2.3.0',
    date: '2026-11-26',
    title: 'Moonrise and moonset',
    changes: [
      { kind: 'new', text: 'Moonrise and moonset times. The next one shows under the moon on the main graphic, and both of today\'s are in the Sun and moon row, with whether the moon is up now.' },
    ],
  },
  {
    version: '2.2.0',
    date: '2026-11-26',
    title: 'Plain line icons',
    changes: [
      { kind: 'improved', text: 'The colourful emoji are replaced throughout by plain line icons that match the rest of the page and look the same on every phone.' },
    ],
  },
  {
    version: '2.1.0',
    date: '2026-11-26',
    title: 'The moon on the main graphic',
    changes: [
      { kind: 'new', text: 'Tonight\'s moon is drawn at its true phase at the top of the main graphic, with a note when the tides are springs or neaps.' },
    ],
  },
  {
    version: '2.0.0',
    date: '2026-11-26',
    title: 'A calmer, simpler Tidely',
    changes: [
      { kind: 'improved', text: 'The Now page is rebuilt around one clear graphic: the height of tide in large figures, a level gauge, and the tide curve beside it on the same scale, with the measured water, the prediction and flood stage.' },
      { kind: 'improved', text: 'The beach picture and the dial are retired. Everything they showed is in the new graphic, so the same facts are no longer drawn three times.' },
      { kind: 'improved', text: 'Next high and low water sit side by side beneath the graphic, soonest first, with the wind, temperatures and barometer on one line below.' },
      { kind: 'improved', text: 'All warnings are in one row: coastal flooding, surge, large ranges and National Weather Service warnings. Tap one for the detail.' },
      { kind: 'improved', text: 'Everything else is folded into single rows you open when you want them: marine forecast, sun and moon, your rules, quick answers, history and large ranges. The page is about a third shorter.' },
      { kind: 'improved', text: 'Plan now opens on the tidal windows, with My berth and your rules folded beneath.' },
    ],
  },
  {
    version: '1.17.0',
    date: '2026-11-26',
    title: 'Find yourself on the station map',
    changes: [
      { kind: 'new', text: 'The station map can show where you are: tap the target button on the map (or 📍 Nearest) and a blue dot marks your position, with the nearest stations listed beneath.' },
      { kind: 'improved', text: 'The map follows your search: type a port or station name and it frames the matches, or enter a zip code and it moves there.' },
    ],
  },
  {
    version: '1.16.0',
    date: '2026-11-26',
    title: 'Easier to read, and more to go on',
    changes: [
      { kind: 'improved', text: 'The picture is easier to read: a numbered tide staff, a red tag with the height now, and dashed lines showing where the next high and low water will reach.' },
      { kind: 'new', text: 'Wind, air and sea temperature and the barometer now run across the top of the picture, so the present conditions are in one glance.' },
      { kind: 'new', text: 'Marine warnings in force (gale, small craft, coastal flood and the rest) and the marine forecast for your waters, from the National Weather Service. Tap a warning for the detail and the advice to mariners.' },
      { kind: 'new', text: 'A ? on every panel explains how to read it and what its terms mean. Underlined words explain themselves, and the full glossary is under ⓘ at the foot of the page.' },
      { kind: 'new', text: 'A short tour on your first visit. Skip it if you like, and find it again under ⓘ.' },
      { kind: 'new', text: 'The height in context: a line under the dial says how the water now compares with a usual high and low water here.' },
      { kind: 'new', text: 'My berth, on the Plan tab: enter the charted depth at your dock, mooring or ramp and your draft to see the depth of water there now, the clearance under your keel, and when you are predicted to touch bottom.' },
      { kind: 'new', text: 'By your rules: three lights for launching, fishing the turn of the tide and walking the flats, each driven by figures you set. They describe the tide only; whether to go is still your call.' },
      { kind: 'new', text: 'A map for choosing a station. Filled red markers have a tide gauge; hollow blue ones give predictions only.' },
      { kind: 'new', text: 'A confidence note under the tide curve tells you how closely the gauge has followed the predictions over the last 24 hours.' },
      { kind: 'new', text: 'Wind against tide: the Currents tab warns when the wind is blowing against the current, which makes for a short, steep sea.' },
      { kind: 'new', text: 'Share button beside the station name: send the present tide as a picture and a link, or copy it where sharing is not available.' },
      { kind: 'new', text: 'Choice of units under ⓘ: feet and °F, or metres and °C. Speeds stay in knots.' },
      { kind: 'improved', text: 'Every chart now has a legend beneath it saying what each line and dot means.' },
    ],
  },
  {
    version: '1.15.0',
    date: '2026-11-26',
    title: 'Version history',
    changes: [
      { kind: 'new', text: 'This window. Tap the 🕘 button at the bottom of any page to see what has changed in Tidely, version by version. A dot on the button tells you when there is something new since you last looked.' },
    ],
  },
  {
    version: '1.14.0',
    date: '2026-11-26',
    title: 'A visual redesign: instruments in place of text',
    changes: [
      { kind: 'new', text: 'Tide dial: one arc from low water to high water with a marker for the height of tide now, flood or ebb, and the next low and high water with countdowns.' },
      { kind: 'new', text: 'Instruments for conditions: a wind compass, sea and air temperature, a barometer with a rising or falling arrow, a daylight bar, and the moon drawn at its true phase.' },
      { kind: 'improved', text: 'Warnings for coastal flooding, surge and large ranges now sit on the picture as badges you can tap, and the flood-stage mark is drawn on the tide pole.' },
      { kind: 'improved', text: 'Week is now a tide curve for each day, with night shaded. The full table is one tap away and is what prints.' },
      { kind: 'improved', text: 'Plan is now a timeline: drag a line on the tide curve to set a height, and each day shows its usable windows as bars.' },
      { kind: 'improved', text: 'Currents shows a compass dial for set and drift, and a flood and ebb curve for the next 24 hours.' },
      { kind: 'improved', text: 'History is a single scale from the lowest to the highest water on record, with today and flood stage marked.' },
      { kind: 'improved', text: 'About half the words are gone from every page. The written summary and answers appear only when you ask for them.' },
    ],
  },
  {
    version: '1.13.0',
    date: '2026-11-25',
    title: 'Mariners\' language and units',
    changes: [
      { kind: 'improved', text: 'Tidely now speaks like a tide table: high water and low water, flood and ebb, springs and neaps, tidal range, observed and predicted, heights above chart datum.' },
      { kind: 'improved', text: 'Wind is in knots with Beaufort force, currents give set and drift, and distances are in nautical miles.' },
      { kind: 'new', text: '24-hour clock by default, with a 12-hour option under the ⓘ button.' },
    ],
  },
  {
    version: '1.12.0',
    date: '2026-11-25',
    title: 'Tidal summary and quick answers',
    changes: [
      { kind: 'new', text: 'A plain-English summary of the tide right now, and one-tap answers: lowest water this weekend, any coastal flooding this week, the week\'s extremes, and the next daylight low water. These work offline.' },
      { kind: 'improved', text: 'History folds down to one line and opens by itself when the water level is unusual.' },
    ],
  },
  {
    version: '1.11.0',
    date: '2026-11-25',
    title: 'Tidal currents',
    changes: [
      { kind: 'new', text: 'Currents tab: slack water, maximum flood and maximum ebb at the nearest NOAA current station, with an estimate of what the current is doing now. You can choose among the five nearest stations.' },
    ],
  },
  {
    version: '1.10.0',
    date: '2026-11-25',
    title: 'Easier to read, and alert levels for each station',
    changes: [
      { kind: 'improved', text: 'Better contrast throughout, in light and dark mode, and clear outlines when using a keyboard. The app now works properly with screen readers.' },
      { kind: 'improved', text: 'Alert levels for large ranges and surge are remembered separately for each station, since a large range in one place is ordinary in another.' },
    ],
  },
  {
    version: '1.9.0',
    date: '2026-11-25',
    title: 'Works offline',
    changes: [
      { kind: 'new', text: 'Tidely keeps the tide predictions for stations you have opened, and for your favorites, so the Now, Week and Plan tabs work with no signal.' },
      { kind: 'fixed', text: 'A tide could be shown with the wrong time when two tides in a row had exactly the same height.' },
      { kind: 'fixed', text: 'Times in the planner and week view could be an hour off around a daylight-saving change.' },
      { kind: 'fixed', text: 'The Plan tab could crash on older iPhones.' },
      { kind: 'fixed', text: 'After a failed station change, the header could still show the previous station\'s name.' },
      { kind: 'fixed', text: 'Typing in the search box while a zip-code lookup was under way could show results for the wrong place.' },
    ],
  },
  {
    version: '1.8.0',
    date: '2026-11-25',
    title: 'Baltimore by default',
    changes: [
      { kind: 'improved', text: 'New visitors start at Baltimore (Fort McHenry) instead of San Francisco.' },
      { kind: 'improved', text: 'The tide calculations are now checked automatically before every update goes out.' },
    ],
  },
  {
    version: '1.7.0',
    date: '2026-11-25',
    title: 'Flood stages and history',
    changes: [
      { kind: 'new', text: 'NOAA\'s flood stages are drawn on the chart, with a warning when the water is at flood stage or the next high water is likely to reach it.' },
      { kind: 'new', text: 'History: the last time the water stood this high or low, the last time it reached flood stage, and the highest and lowest water on record (back to 1902 at Baltimore).' },
    ],
  },
  {
    version: '1.6.0',
    date: '2026-11-25',
    title: 'Better station search',
    changes: [
      { kind: 'new', text: 'Each station in the search shows whether it has a tide gauge (observed water level) or predictions only, and you can filter to gauges.' },
      { kind: 'new', text: 'Tap the ☆ beside any search result to save it as a favorite without leaving the search.' },
    ],
  },
  {
    version: '1.5.0',
    date: '2026-11-25',
    title: 'Week, Plan, conditions and favorites',
    changes: [
      { kind: 'new', text: 'Week tab: every high and low water for seven days, with sunrise, sunset and the moon. It can be printed.' },
      { kind: 'new', text: 'Plan tab: find the times when the height of tide is above or below a level you choose, optionally in daylight only.' },
      { kind: 'new', text: 'Conditions at the gauge: wind, sea and air temperature and barometer, plus sunrise, sunset and moon phase.' },
      { kind: 'new', text: 'Favorite stations, one tap away under the header.' },
      { kind: 'improved', text: 'No more switching between predicted and observed: Tidely uses the tide gauge whenever a station has one, and shows it against the prediction.' },
    ],
  },
  {
    version: '1.4.0',
    date: '2026-11-25',
    title: 'A shorter page',
    changes: [
      { kind: 'improved', text: 'The picture is smaller and the page about a third shorter, with settings tucked away until needed.' },
      { kind: 'improved', text: 'Phone notifications were built in this period and then put on hold. Warnings still appear in the app, and large ranges can be added to your calendar.' },
    ],
  },
  {
    version: '1.3.0',
    date: '2026-11-25',
    title: 'Tidely',
    changes: [
      { kind: 'improved', text: 'The app is now called Tidely (it began as Tide Watch).' },
    ],
  },
  {
    version: '1.2.0',
    date: '2026-11-25',
    title: 'Surge warnings you can set',
    changes: [
      { kind: 'new', text: 'Choose how far the observed water must be from the prediction before Tidely warns you of a surge: from half a foot to three feet, or off.' },
    ],
  },
  {
    version: '1.1.0',
    date: '2026-11-25',
    title: 'Observed water levels',
    changes: [
      { kind: 'new', text: 'Readings from NOAA\'s tide gauges, updated every six minutes, alongside the predictions, with a warning when wind or a storm pushes the water well above or below what was predicted.' },
    ],
  },
  {
    version: '1.0.0',
    date: '2026-11-25',
    title: 'First version',
    changes: [
      { kind: 'new', text: 'A picture of where the tide is right now, with the next high and low water and a 24-hour tide curve, from NOAA predictions.' },
      { kind: 'new', text: 'Find a station by zip code, by name, or nearest to you.' },
      { kind: 'new', text: 'Alerts for unusually large tidal ranges, which you can add to your calendar.' },
    ],
  },
]

export const CURRENT_VERSION = CHANGELOG[0].version
