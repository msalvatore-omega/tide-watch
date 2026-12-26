// Units, clock and light or dark, in one place on the Info page. Remembered on this device.
function Choice({ label, options, value, onChange }) {
  return (
    <div className="setting">
      <span>{label}</span>
      <div className="seg small" role="radiogroup" aria-label={label}>
        {options.map(([v, text, said]) => (
          <button key={text} type="button" role="radio" aria-checked={value === v} aria-label={said} className={value === v ? 'on' : ''} onClick={() => value !== v && onChange(v)}>{text}</button>
        ))}
      </div>
    </div>
  )
}

/** `theme` is the one chosen, or null when following the device. */
export default function Settings({ metric, toggleUnits, clock24, toggleClock, theme, setTheme }) {
  return (
    <div className="settings">
      <Choice label="Units" value={metric} onChange={toggleUnits} options={[[false, 'ft · °F', 'Feet and Fahrenheit'], [true, 'm · °C', 'Metres and Celsius']]} />
      <Choice label="Clock" value={clock24} onChange={toggleClock} options={[[true, '24-hour'], [false, '12-hour']]} />
      <Choice label="Appearance" value={theme} onChange={setTheme} options={[[null, 'Auto', 'Same as this device'], ['light', 'Light'], ['dark', 'Dark']]} />
    </div>
  )
}
