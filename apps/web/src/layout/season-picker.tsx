import { SEASON_LABELS } from '@/lib/season'

// Only on the dev server: visitors get the season of the day.
export function SeasonPicker() {
  return (
    <label className="season-picker" data-slot="season-picker">
      Season
      <select autoComplete="off">
        <option value="">From the date</option>
        {Object.entries(SEASON_LABELS).map(([name, label]) => (
          <option key={name} value={name}>
            {label}
          </option>
        ))}
      </select>
    </label>
  )
}
