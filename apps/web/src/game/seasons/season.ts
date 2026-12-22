import type { Actor } from '../actor'
import type { Part } from '../parts'
import type { Weather } from '../weather'

export type Planet = {
  ring: number
  // From top to bottom.
  bands: readonly [number, number, number]
}

// The moon the room stands on, and its craters.
type Ground = readonly [plain: number, crater: number]

// What the window shows. The skies go from the top down to the horizon.
export type View = {
  day: { sky: readonly [number, number, number, number]; ground: Ground }
  night: {
    sky: readonly [number, number, number]
    ground: Ground
    planet: Planet
  }
}

// Of the curtains, the rug and the cushion.
export type Fabric = { main: number; deep: number; trim: number; spark: number }

export type Season = {
  fabric: Fabric
  pennants: readonly number[]
  view: View
  // Stands in the corner next to the television.
  plant: () => Part[]
  // Worn by the dog, in its own axes: nose towards positive `y`, from the middle of its head for the hat.
  outfit: { head: readonly Part[]; neck?: readonly Part[] }
  // Mostly on the free floor in front of the door.
  decor: () => Actor[]
  weather: Weather
}
