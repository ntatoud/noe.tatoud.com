import { Image } from '@ntatoud/effect-collections'

import { Effect, Schema } from 'effect'

import { DateString } from './date.ts'

// From 0, without any of it, to 1, as the room usually is.
const Dial = Schema.optionalKey(
  Schema.Number.check(Schema.isBetween({ minimum: 0, maximum: 1 })),
)

// How the room differs from its usual self while a section is read (`apps/web/src/game/dials.ts`).
const SceneSchema = Schema.Struct({
  // The anchor of a heading of the post.
  at: Schema.String,
  // `room`, `sheet` or the path of a Station.
  look: Schema.optionalKey(Schema.String),
  outlines: Dial,
  lamps: Dial,
  light: Dial,
  paint: Dial,
  folds: Dial,
  curves: Dial,
  night: Dial,
})

export const BlogPostSchema = Schema.Struct({
  title: Schema.String,
  description: Schema.optionalKey(Schema.String),
  author: Schema.String,
  date: DateString,
  published: Schema.Boolean.pipe(
    Schema.withDecodingDefaultTypeKey(Effect.succeed(false)),
  ),
  translations: Schema.optionalKey(
    Schema.Array(Schema.Struct({ lang: Schema.String, url: Schema.String })),
  ),
  tags: Schema.optionalKey(Schema.Array(Schema.String)),
  externalUrl: Schema.optionalKey(Schema.String),
  hero: Schema.optionalKey(Image),
  prompt: Schema.optionalKey(Schema.String),
  scenes: Schema.optionalKey(Schema.Array(SceneSchema)),
  startHere: Schema.Boolean.pipe(
    Schema.withDecodingDefaultTypeKey(Effect.succeed(false)),
  ),
})
