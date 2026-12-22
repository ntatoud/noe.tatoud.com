import { SEASON_KEY } from './season'

// The other half of `layout/season-picker.tsx`. The light of the room is computed once, hence the reload.
export function setUpSeasonPicker() {
  const picker = document.querySelector<HTMLSelectElement>(
    '[data-slot=season-picker] select',
  )
  if (!picker) return
  picker.value = localStorage.getItem(SEASON_KEY) ?? ''
  picker.addEventListener('change', () => {
    if (picker.value) localStorage.setItem(SEASON_KEY, picker.value)
    else localStorage.removeItem(SEASON_KEY)
    location.reload()
  })
}
