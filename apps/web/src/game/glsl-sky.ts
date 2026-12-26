import type { Kind } from '@ntatoud/sky/star'

import { STAR_PICTURES } from '@/lib/star-pictures'

import { BAYER } from './glsl'

const COLORS: Readonly<Record<Kind, string>> = {
  spark: '1.0, 0.98, 0.94',
  compass: '1.0, 0.86, 0.46',
  diamond: '0.6, 0.93, 1.0',
  twins: '1.0, 0.7, 0.85',
  cluster: '0.8, 0.75, 1.0',
  ringed: '1.0, 0.74, 0.5',
  pulsar: '0.6, 1.0, 0.78',
}

// A bird seen from below: wings up, level, down. The last one is the paper plane of an agent.
const BIRDS = [
  `
    .........
    .........
    .+.....+.
    ..+...+..
    ..++.++..
    ....+....
    .........
    .........
    .........`,
  `
    .........
    .........
    .........
    ..++.++..
    .+.+++.+.
    ....+....
    .........
    .........
    .........`,
  `
    .........
    .........
    .........
    ....+....
    ...+++...
    ..+...+..
    .+.....+.
    .........
    .........`,
  `
    .........
    .-.......
    .+--.....
    .++---...
    ..++++---
    .++--....
    .+-......
    .........
    .........`,
]

const KINDS = Object.keys(STAR_PICTURES) as Kind[]

export const kindNumber = (kind: Kind) => KINDS.indexOf(kind)

const SIDE = 9

// Two bits for each pixel, one number for each row.
const encode = (picture: string) =>
  picture
    .trim()
    .split(/\s+/)
    .map((row) =>
      [...row].reduce(
        (sum, pixel, index) => sum + ('.-+'.indexOf(pixel) << (index * 2)),
        0,
      ),
    )

const table = (name: string, pictures: readonly string[]) => {
  const rows = pictures.flatMap(encode)
  return `const int ${name}[${rows.length}] = int[${rows.length}](${rows.join(', ')});`
}

// The widest thing in the sky, in pixels: the moon and its glow.
const REACH = 47

// Where a place of the sky is on the screen, in pixels from its top left corner.
const PLACE = `
uniform vec2 u_screen;
uniform vec4 u_rect;
uniform vec4 u_hole;
// The room stands in the middle of a large screen: it pushes the stars aside rather than hiding them.
vec2 placeOf(vec2 place) {
  vec2 at = u_rect.xy + place * u_rect.zw;
  if (u_hole.z <= 0.0) return at;
  vec2 way = at - u_hole.xy;
  if (dot(way, way) < 1.0) way = vec2(1.0, 0.0);
  vec2 edge = mix(u_hole.xy - u_rect.xy, u_rect.xy + u_rect.zw - u_hole.xy, step(0.0, way));
  vec2 reach = edge / max(abs(way), 0.001);
  float most = min(reach.x, reach.y);
  float least = min(0.94, 1.0 / length(way / u_hole.zw) / most);
  return u_hole.xy + way * (least * most + (1.0 - least));
}
vec4 onScreen(vec2 pixel) {
  return vec4((pixel / u_screen * 2.0 - 1.0) * vec2(1.0, -1.0), 0.0, 1.0);
}`

// Nothing of the sky is drawn over the room.
const BEHIND = `
uniform sampler2D u_color;
bool isCovered() {
  return texelFetch(u_color, ivec2(gl_FragCoord.xy), 0).a > 0.0;
}`

export const STAR_VERTEX = `#version 300 es
in vec2 a_place;
in vec4 a_look;
uniform float u_dark;
uniform float u_time;
flat out int v_kind;
flat out float v_seed;
flat out float v_glow;
flat out float v_night;
flat out float v_near;
${PLACE}
// Birds go round their place, and all of them lean the same way for a while.
vec2 flightOf(vec2 place, float seed, float glow) {
  float turn = u_time * (0.5 + seed * 0.35) + seed * 40.0;
  vec2 circle = vec2(cos(turn) * (9.0 + seed * 12.0), sin(turn * 2.0) * (3.0 + seed * 4.0));
  vec2 wind = vec2(sin(u_time * 0.21 + place.y * 5.0), sin(u_time * 0.33 + place.x * 7.0) * 0.4);
  return circle + wind * 12.0;
}
void main() {
  v_kind = int(a_look.x);
  v_seed = a_look.y;
  v_glow = a_look.z;
  v_near = a_look.w;
  v_night = smoothstep(a_look.y * 0.6, a_look.y * 0.6 + 0.4, u_dark);
  // Falling or being placed, it is a star by day too.
  if (v_near > 2.1 || v_near < 0.0) v_night = 1.0;
  vec2 at = placeOf(a_place) + flightOf(a_place, a_look.y, a_look.z) * (1.0 - v_night);
  gl_Position = onScreen(floor(at) + 0.5);
  gl_PointSize = 17.0;
}`

export const STAR_FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
flat in int v_kind;
flat in float v_seed;
flat in float v_glow;
flat in float v_night;
flat in float v_near;
uniform float u_time;
uniform float u_dark;
out vec4 o_color;
${BEHIND}
${BAYER}
${table('STARS', Object.values(STAR_PICTURES))}
${table('BIRDS', BIRDS)}
const vec3 COLORS[${KINDS.length}] = vec3[${KINDS.length}](${KINDS.map((kind) => `vec3(${COLORS[kind]})`).join(', ')});
int pixelOf(int row, int across) {
  return (row >> (across * 2)) & 3;
}
void main() {
  if (isCovered()) discard;
  ivec2 at = ivec2(gl_PointCoord * 17.0) - 4;
  bool isInside = at.x >= 0 && at.y >= 0 && at.x < ${SIDE} && at.y < ${SIDE};
  // What a falling star leaves behind it.
  if (v_near < 0.0) {
    ivec2 off = abs(at - 4);
    float left = off == ivec2(0) ? -v_near : off.x + off.y == 1 ? -v_near - 0.55 : 0.0;
    if (left <= 0.0) discard;
    o_color = vec4(mix(vec3(1.0), COLORS[v_kind], 0.4) * left, left);
    return;
  }
  if (v_night < 0.5) {
    // It glides, then beats its wings for a while.
    float beat = u_time * 2.2 + v_seed * 90.0;
    int wings = fract(u_time * 0.13 + v_seed * 7.0) < 0.45 + v_glow * 0.5 ? int(mod(beat, 4.0)) : 1;
    int frame = v_kind == ${KINDS.indexOf('pulsar')} ? 3 : wings == 3 ? 1 : wings;
    int pixel = isInside ? pixelOf(BIRDS[frame * ${SIDE} + at.y], at.x) : 0;
    // Those that came long ago are far away: the dots of a flock.
    ivec2 away = abs(at - 4);
    if (v_near < 0.5) pixel = away == ivec2(0) || (at == ivec2(5, 4) && v_seed > 0.6) ? 2 : 0;
    else if (v_near < 1.0) pixel = away.x < 3 && at.y == (away.x == 1 ? 4 : away.x == 0 ? 5 : wings == 0 ? 3 : 4) ? 2 : 0;
    if (pixel == 0) discard;
    if (v_near < 1.0) {
      float haze = v_near < 0.5 ? 0.3 + v_seed * 0.25 : 0.72;
      o_color = vec4(vec3(0.27, 0.23, 0.45) * haze, haze);
      return;
    }
    o_color = frame == 3
      ? vec4(pixel == 2 ? vec3(1.0) : vec3(0.78, 0.8, 0.95), 1.0)
      : vec4(0.2, 0.16, 0.36, 1.0);
    return;
  }
  int pixel = isInside ? pixelOf(STARS[v_kind * ${SIDE} + at.y], at.x) : 0;
  float pulse = v_kind == ${KINDS.indexOf('pulsar')}
    ? (fract(u_time * 0.25 + v_seed) < 0.16 ? 1.0 : 0.62)
    : 0.8 + 0.2 * sin(u_time * (0.7 + v_seed) + v_seed * 60.0);
  // The oldest are the farthest: first they lose their rays, then their shape.
  float shine = pixel == 2 ? 1.0 : pixel == 1 ? 0.5 + v_glow * 0.3 : 0.0;
  if (v_near < 0.5) shine = at == ivec2(4) ? 0.35 + v_seed * 0.55 : 0.0;
  else if (v_near < 1.0) {
    ivec2 away = abs(at - 4);
    shine = away == ivec2(0) ? 1.0 : away.x + away.y == 1 ? 0.35 : 0.0;
  }
  shine = floor(shine * mix(pulse, 1.0, v_glow) * 5.0 + 0.5) / 5.0;
  // The last to arrive have a halo, and who is here now a stronger one.
  float away = length(vec2(at - 4));
  float halo = max(v_glow, (min(v_near, 2.0) - 1.0) * 0.5) * max(0.0, 1.0 - away / 8.0) * (0.75 + 0.25 * sin(u_time * 1.4 + v_seed * 9.0));
  float around = step(bayerAt(ivec2(gl_FragCoord.xy)), halo) * 0.42;
  float cover = max(shine, around);
  if (v_near > 2.5) {
    ivec2 off = abs(at - 4);
    bool isCorner = max(off.x, off.y) == 7 && min(off.x, off.y) > 4;
    cover = max(shine, isCorner && fract(u_time * 0.8) < 0.7 ? 1.0 : 0.0);
    if (cover <= 0.0) discard;
    vec3 ink = mix(vec3(0.17, 0.12, 0.35), COLORS[v_kind], step(0.5, u_dark));
    o_color = vec4(isCorner ? mix(ink, vec3(1.0), step(0.5, u_dark)) : ink, 1.0);
    return;
  }
  if (cover <= 0.0) discard;
  o_color = vec4(COLORS[v_kind] * cover, cover);
}`

export const LINK_VERTEX = `#version 300 es
in vec2 a_place;
in vec4 a_look;
flat out float v_share;
${PLACE}
void main() {
  v_share = a_look.x;
  gl_Position = onScreen(floor(placeOf(a_place)) + 0.5);
}`

export const LINK_FRAGMENT = `#version 300 es
precision highp float;
flat in float v_share;
uniform float u_dark;
out vec4 o_color;
${BEHIND}
void main() {
  if (isCovered() || mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 3.0) > 0.0) discard;
  float shine = 0.5 * v_share * smoothstep(0.6, 1.0, u_dark);
  o_color = vec4(vec3(0.72, 0.7, 1.0) * shine, shine);
}`

// The moon, in the phase it is really in tonight.
export const MOON_VERTEX = `#version 300 es
in vec2 a_place;
${PLACE}
void main() {
  gl_Position = onScreen(floor(placeOf(a_place)) + 0.5);
  gl_PointSize = ${REACH}.0;
}`

export const MOON_FRAGMENT = `#version 300 es
precision highp float;
uniform float u_phase;
uniform float u_dark;
out vec4 o_color;
${BEHIND}
${BAYER}
const vec3 SEAS[4] = vec3[4](
  vec3(-3.0, -3.0, 3.6), vec3(2.0, 1.0, 2.6), vec3(-4.0, 3.0, 2.2), vec3(4.0, -4.0, 1.6)
);
void main() {
  if (isCovered()) discard;
  vec2 at = floor(gl_PointCoord * ${REACH}.0) - ${(REACH - 1) / 2}.0;
  float away = length(at);
  float grain = bayerAt(ivec2(gl_FragCoord.xy));
  if (away < 10.4) {
    // From new to full and back: the edge of the shadow is half of an ellipse.
    float edge = sqrt(max(0.0, 108.0 - at.y * at.y)) * cos(u_phase * 6.28318);
    bool isLit = u_phase < 0.5 ? at.x > edge : at.x < -edge;
    float sea = 0.0;
    for (int index = 0; index < 4; index++)
      if (length(at - SEAS[index].xy) < SEAS[index].z) sea = 1.0;
    vec3 lit = mix(vec3(0.98, 0.95, 0.86), vec3(0.84, 0.82, 0.86), sea);
    float shine = isLit ? 1.0 : 0.16;
    o_color = vec4(lit * shine, isLit ? 1.0 : 0.5) * u_dark;
    return;
  }
  float full = 0.5 - 0.5 * cos(u_phase * 6.28318);
  float glow = max(0.0, 1.0 - (away - 10.0) / 13.0);
  float level = floor(glow * glow * (0.2 + 0.8 * full) * 5.0 + grain) / 5.0 * 0.34 * u_dark;
  if (level <= 0.0) discard;
  o_color = vec4(vec3(0.75, 0.78, 1.0) * level, level);
}`
