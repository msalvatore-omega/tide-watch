// Plain-English definitions of the nautical terms Tidely uses, and a short "how to read
// this" for each panel. Shown by the ? buttons and in the glossary (ⓘ → Glossary).

export const TERMS = {
  'height of tide': 'How high the water surface is above chart datum at a given moment. It is not the depth: depth is the charted depth plus the height of tide.',
  'chart datum': 'The low-water level that depths on a nautical chart are measured from. In the US it is MLLW, the average of the lower of each day\'s two low waters, so the tide is rarely below it.',
  MLLW: 'Mean Lower Low Water: the average height of the lower low water of each day. US charts and tide tables use it as zero.',
  'high water': 'The highest level the tide reaches before it starts to fall. Written HW.',
  'low water': 'The lowest level the tide reaches before it starts to rise. Written LW.',
  flood: 'The rising tide, and the current that flows in with it. (Coastal flooding is a different thing: see flood stage.)',
  ebb: 'The falling tide, and the current that flows out with it.',
  stand: 'The short pause at high or low water when the level is neither rising nor falling.',
  'tidal range': 'The difference in height between one high water and the next low water. A large range means a lot of water moving.',
  springs: 'Spring tides: the larger ranges that come every two weeks, around new and full moon. Nothing to do with the season.',
  neaps: 'Neap tides: the smaller ranges that come around the half moons, between springs.',
  observed: 'Measured by a tide gauge in the water. Shows what wind and weather are actually doing to the level.',
  predicted: 'Calculated in advance from the moon and sun. It does not include the effect of wind or storms.',
  surge: 'Water pushed above the prediction by wind and low pressure (or below it, when an offshore wind blows the water out).',
  'flood stage': 'The height at which water starts to come over the land at this place. NOAA publishes minor, moderate and major stages.',
  'slack water': 'The moment the current stops before it turns. It often does not happen at the same time as high or low water.',
  knot: 'One nautical mile per hour, about 1.15 mph.',
  'nautical mile': 'One minute of latitude: 1,852 metres, about 1.15 statute miles.',
  'Beaufort force': 'A 0 to 12 scale of wind strength. Force 4 (11 to 16 knots) is a moderate breeze; force 6 a strong breeze; force 8 a gale.',
  barometer: 'Air pressure. A falling barometer usually means weather is on the way; a fast fall, strong wind.',
  'charted depth': 'The depth printed on the chart at a spot: the depth when the tide is at chart datum.',
  'small craft advisory': 'A National Weather Service warning that wind or waves are hazardous to small boats (typically winds of about 20 to 33 knots).',
}

export const EXPLAIN = {
  scene: {
    title: 'The tide now',
    how: [
      'Any warning for these waters comes first, in the yellow bar at the top: tap it for the National Weather Service\'s words. The big figure is the height of tide now, with tonight\'s moon at the right of the same line; with it are the time of the reading, how far the gauge is running above or below the prediction, and whether the tide is flooding, ebbing or at stand. The wind is in large figures: the arrow points the way it is blowing, with its direction, speed, gusts and Beaufort force. It turns amber from Force 6 and red from Force 8.',
      'The curve runs from a day ago to 7 days ahead, and opens with the last 9 hours on the left. Slide it sideways with your thumb (on a computer, drag it with the mouse) to look back over the past day or into the coming week, and press Now to come back. The striped scale beneath, like the border of a chart, is the whole span in miniature, one block for every 6 hours: the framed window marks the part on screen and the orange line is now. Drag the window, or tap the scale to jump. The blue dashed line over the shaded water is the prediction, the solid red line is what the gauge has measured, and the orange line is now. Drag the round handle at the top of the now line back through the past day: a card shows the height observed and predicted at that moment, and how far apart they were. Tap × to come back to now. Filled dots mark high water and open dots low water; nights are shaded. Heights above chart datum are marked down the left, with faint lines across, and stay in place as you slide the curve. Flood stage is drawn in once the water comes near it; until then a tag at the top says where it is.',
      'Beneath the curve, the bar shows how far through this flood or ebb the tide has run, then the next high and low water, the barometer and sea and air temperature at the gauge, and sunrise, sunset and the next moonrise or moonset. Near new and full moon the tides are springs, with larger ranges.',
    ],
    terms: ['height of tide', 'high water', 'low water', 'flood', 'ebb', 'observed', 'predicted', 'flood stage', 'springs', 'neaps', 'chart datum', 'knot', 'barometer'],
  },
  map: {
    title: 'The map',
    how: [
      'Filled dots are tide gauges. Each is labelled with the height of tide it is reading now and an arrow: up for rising, down for falling, a diamond for steady. Readings refresh every 6 minutes.',
      'The colour of a dot shows how the water stands against the prediction: grey is close to it, light to dark orange is higher than predicted (wind or storm surge pushing water in), light to dark blue is lower. A white dot has no reading yet. The colour bar under the map runs from below the prediction to above it.',
      'Choose Wind above the map to label the gauges with the wind instead: the arrow points the way it is blowing, with the speed in knots, amber from Force 6 and red from Force 8. Switch off Gauges only to add the stations that have predictions but no gauge.',
      'Tap any station for its reading, the next high and low water, and the wind and temperatures where the gauge measures them. From there you can make it your station or star it as a favorite.',
      'Where gauges crowd together some labels are left off so they do not overlap: zoom in, or tap the gauge. The dark ring marks your current station, and the round button shows where you are.',
    ],
    terms: ['height of tide', 'observed', 'predicted', 'high water', 'low water', 'chart datum', 'knot'],
  },
  dial: {
    title: 'The tide dial',
    how: [
      'The arc runs from low water on the left to high water on the right. The marker shows how far through this tide the water is: red when measured by the gauge, dark when predicted.',
      'The middle gives the height and whether the tide is flooding or ebbing. The ends give the next low and high water with the time remaining; the one coming first is in bold.',
    ],
    terms: ['height of tide', 'flood', 'ebb', 'stand', 'observed', 'predicted', 'chart datum'],
  },
  chart: {
    title: 'The tide curve',
    how: [
      'The dashed blue line is the predicted tide, from 9 hours ago to 24 hours ahead. The red line is what the gauge has measured.',
      'A gap between the two is the effect of wind and weather. Dots mark high and low water; the orange line is flood stage.',
    ],
    terms: ['observed', 'predicted', 'surge', 'flood stage', 'high water', 'low water'],
  },
  history: {
    title: 'History',
    how: [
      'The bar runs from the lowest water ever measured here to the highest. The orange marker is the height now; the hatched part is above flood stage.',
      'Open it for when the water was last this high or low, and when it last reached flood stage.',
    ],
    terms: ['observed', 'flood stage', 'chart datum'],
  },
  ranges: {
    title: 'Large ranges',
    how: [
      'These are the unusually large rises and falls of the coming week: more water moving than usual, so stronger currents and bigger changes in depth.',
      'Each row gives the size, how it compares with the usual range here, and the low and high water it runs between.',
    ],
    terms: ['tidal range', 'springs', 'neaps'],
  },
  sun: {
    title: 'Sun and moon',
    how: [
      'The bar is the 24 hours of today: the pale part is daylight, the dark parts are night and the orange marker is now. The moon is drawn as it looks tonight, with today\'s moonrise and moonset beneath (about once a month a day has no moonrise, or no moonset).',
      'Around new and full moon the tides are springs, with larger ranges; around the half moons they are neaps.',
    ],
    terms: ['springs', 'neaps'],
  },
  week: {
    title: 'The week',
    how: [
      'Each row is one day from midnight to midnight, with the tide drawn as a curve. Light shading is night. Today\'s row is tinted, with an orange line at now. Yesterday is the row above it. On those two rows the solid red line is what the gauge measured and the blue dashed line the prediction. Drag the round handle on the now line back through today, or the one at the end of yesterday back through that day, to compare the height the gauge observed with the height predicted; a red arrow instead of a red dot means the water stood above or below the scale of the row. Tap × to close.',
      'Filled dots are high water and open dots low water, with the time above and the height below. An orange ring marks the end of an unusually large range. On a phone, the figure on the right is the day\'s range, the difference between its highest and lowest water, with a bar to compare the days.',
    ],
    terms: ['high water', 'low water', 'tidal range', 'chart datum'],
  },
  marine: {
    title: 'Marine warnings and forecast',
    how: [
      'Warnings and advisories in force for these waters, and the marine forecast, from the National Weather Service.',
      'Tap a warning for what it means and what mariners are advised to do.',
    ],
    terms: ['small craft advisory', 'knot', 'Beaufort force'],
  },
}
