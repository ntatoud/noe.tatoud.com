import { LAMPS, WINDOW } from './light'
import { ROOM } from './space'

const float = (value: number) => value.toFixed(3)

// Where the baked light of each lamp is.
const CHANNELS = ['near', 'far'].flatMap((image) =>
  [...'xyzw'].map((channel) => `${image}.${channel}`),
)

export const CASTERS = 24

// What stops the light, shared by the program that bakes it and the one that draws the room.
const SPACE = `
uniform highp usampler3D u_space;
uniform vec3 u_sun;
const vec3 ROOM = vec3(${float(ROOM.x)}, ${float(ROOM.y)}, ${float(ROOM.z)});
const vec4 PANE = vec4(${[WINDOW.x0, WINDOW.z0, WINDOW.x1, WINDOW.z1].map(float).join()});
uint cellAt(vec3 at) {
  return texelFetch(u_space, ivec3(floor(max(at, -1.0) * 0.5)) + 1, 0).r;
}
// How much of the sun this place sees through the window, its bars left out.
float throughWindow(vec3 at) {
  vec2 pane = at.xz + u_sun.xz * at.y;
  vec2 inside = min(pane - PANE.xy, PANE.zw - pane);
  vec2 bars = abs(pane - vec2(166.0, 84.5)) - 1.4;
  float edge = min(min(inside.x, inside.y), min(bars.x, bars.y));
  return clamp(edge / (0.6 + at.y * 0.014) + 0.5, 0.0, 1.0);
}
float sunAt(vec3 at, float stride) {
  float sun = throughWindow(at);
  if (sun == 0.0) return 0.0;
  float pace = stride / length(u_sun);
  for (float far = pace; far < at.y - 8.0; far += pace)
    if (cellAt(at + u_sun * far) > 0u) return 0.0;
  return sun;
}`

const DITHER = `
const float DITHER[4] = float[4](0.0, 0.5, 0.75, 0.25);
float ditherAt(ivec2 at) {
  return DITHER[(at.y & 1) * 2 + (at.x & 1)];
}`

export const BAYER = `
const float BAYER[16] = float[16](
  0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0,
  3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0
);
float bayerAt(ivec2 at) {
  return (BAYER[(at.y & 3) * 4 + (at.x & 3)] + 0.5) / 16.0;
}`

// Draws a model unfolded, each texel at its place in the atlas.
export const BAKE_VERTEX = `#version 300 es
in vec3 a_at;
in vec4 a_normal;
in vec2 a_uv;
uniform mat4 u_model;
uniform vec2 u_atlas;
out vec3 v_at;
out vec3 v_normal;
void main() {
  v_at = (u_model * vec4(a_at, 1.0)).xyz;
  v_normal = mat3(u_model) * a_normal.xyz;
  gl_Position = vec4(a_uv / u_atlas * 2.0 - 1.0, 0.0, 1.0);
}`

export const BAKE_FRAGMENT = `#version 300 es
precision highp float;
in vec3 v_at;
in vec3 v_normal;
uniform vec4 u_lamps[${LAMPS.length}];
uniform bool u_justSun;
layout(location = 0) out vec4 o_around;
layout(location = 1) out vec4 o_near;
layout(location = 2) out vec4 o_far;
layout(location = 3) out vec4 o_sun;
${SPACE}
${DITHER}
const vec3 KEY = normalize(vec3(0.34, 0.6, 0.72));
bool isOut(vec3 at) {
  return any(greaterThanEqual(at, ROOM));
}
float clearance(vec3 at, vec3 along, float reach) {
  for (float far = 3.0; far < reach; far += 2.0) {
    vec3 there = at + along * far;
    if (isOut(there)) return reach;
    if (cellAt(there) > 0u) return far;
  }
  return reach;
}
vec3 colorOf(uint dye) {
  uint code = dye - 1u;
  return vec3(float(code / 36u), float(code / 6u % 6u), float(code % 6u)) / 5.0;
}
bool isSolid(vec3 at) {
  return !isOut(at) && cellAt(at) > 0u;
}
const int RAYS = 44;
void main() {
  vec3 at = v_at;
  vec3 normal = normalize(v_normal);
  // Pressed against something: nobody sees it.
  if (isSolid(at + normal * 1.4) && isSolid(at + normal * 3.0)) {
    o_around = vec4(0.0, 0.0, 0.0, 0.36);
    o_near = o_far = o_sun = vec4(0.0);
    return;
  }
  float total = 0.0;
  float blocked = 0.0;
  vec3 around = vec3(0.0);
  vec3 sun = vec3(0.0);
  for (int index = 0; index < RAYS; index++) {
    float up = 1.0 - (2.0 * float(index) + 1.0) / float(RAYS);
    float angle = float(index) * 2.39996;
    vec3 ray = vec3(sqrt(1.0 - up * up) * vec2(cos(angle), sin(angle)), up);
    float facing = dot(ray, normal);
    if (facing <= 0.05) continue;
    total += facing;
    float far = 3.0;
    for (int step = 0; step < 24; step++) {
      vec3 there = at + ray * far;
      if (isOut(there)) break;
      uint dye = cellAt(there);
      if (dye > 0u) {
        vec3 color = colorOf(dye) * facing;
        blocked += facing * (far < 9.0 ? 1.0 : far < 21.0 ? 0.4 : 0.0);
        around += color * max(0.0, 1.0 - far / 70.0);
        sun += color * sunAt(max(there - ray * 3.0, 0.5), 5.0);
        break;
      }
      far += step < 10 ? 2.0 : 4.0;
    }
  }
  sun /= total;
  o_sun = vec4(sun, 0.0);
  if (u_justSun) return;
  float facing = dot(normal, KEY);
  o_sun.a = facing > 0.0 && clearance(at, KEY, 70.0) >= 70.0 ? facing : 0.0;
  float open = 1.0 - blocked / total;
  o_around = vec4(around / total, 0.55 + 0.45 * open);
  float shine[${LAMPS.length}];
  for (int index = 0; index < ${LAMPS.length}; index++) {
    vec3 away = u_lamps[index].xyz - at;
    float far = length(away);
    float reach = u_lamps[index].w;
    shine[index] = 0.0;
    if (far > reach) continue;
    vec3 ray = away / far;
    float lean = dot(normal, ray);
    float fall = pow(1.0 - far / reach, 1.4);
    float lit = lean > 0.0 && clearance(at, ray, far - 9.0) >= far - 9.0 ? 0.35 + 0.65 * lean : 0.0;
    // What comes back from the walls reaches the shadows too.
    shine[index] = fall * max(lit, 0.13 * open);
  }
  o_near = vec4(shine[0], shine[1], shine[2], shine[3]);
  o_far = vec4(shine[4], shine[5], shine[6], shine[7]);
}`

export const ROOM_VERTEX = `#version 300 es
in vec3 a_at;
in vec4 a_normal;
in vec2 a_uv;
// The same corner on the box around its part, and the color of the whole part.
in vec3 a_box;
in vec3 a_dye;
uniform mat4 u_camera;
uniform mat4 u_model;
uniform float u_curves;
uniform float u_folds;
// Where the textures lie once unrolled, and how wide they are.
uniform vec4 u_sheet;
out vec2 v_uv;
out vec3 v_at;
out vec3 v_normal;
flat out float v_side;
flat out vec3 v_dye;
// They leave one after the other, from the left of the sheet to its right.
vec3 unroll(vec3 at) {
  float share = clamp((1.0 - u_folds) * 2.0 - a_uv.x / u_sheet.w, 0.0, 1.0);
  float way = share * share * (3.0 - 2.0 * share);
  vec3 there = vec3(u_sheet.xy + a_uv * u_sheet.z, 0.0);
  return mix(at, there, way) + vec3(0.0, 0.0, sin(way * 3.14159) * 70.0);
}
void main() {
  vec4 at = u_model * vec4(mix(a_box, a_at, u_curves), 1.0);
  v_dye = a_dye;
  v_uv = a_uv;
  v_at = at.xyz;
  v_normal = mat3(u_model) * a_normal.xyz;
  v_side = floor(a_normal.w * 127.0 + 0.5);
  gl_Position = u_camera * vec4(u_folds < 1.0 ? unroll(at.xyz) : at.xyz, 1.0);
}`

export const ROOM_FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_uv;
in vec3 v_at;
in vec3 v_normal;
flat in float v_side;
flat in vec3 v_dye;
uniform float u_paint;
uniform float u_light;
uniform float u_curves;
uniform sampler2D u_day;
uniform sampler2D u_night;
uniform sampler2D u_around;
uniform sampler2D u_near;
uniform sampler2D u_far;
uniform sampler2D u_bounce;
uniform float u_dark;
uniform float u_fade;
uniform float u_id;
uniform float u_marked;
uniform float u_glow;
uniform vec3 u_ambient;
uniform vec3 u_key;
uniform vec3 u_beam;
uniform vec3 u_shine[${LAMPS.length}];
uniform vec4 u_lamps[${LAMPS.length}];
uniform vec4 u_casters[${CASTERS}];
// A ball around all of them.
uniform vec4 u_zone;
uniform int u_casterCount;
uniform vec3 u_lantern;
uniform vec3 u_lanternTint;
layout(location = 0) out vec4 o_color;
layout(location = 1) out vec4 o_data;
const float LEVELS = 11.0;
${SPACE}
${DITHER}
${BAYER}
// Whatever moves is a few balls here, and takes its shadow along.
float shadowOn(vec3 at, vec3 ray, float reach) {
  vec3 away = u_zone.xyz - at;
  float ahead = dot(away, ray);
  if (ahead < -u_zone.w || dot(away, away) - ahead * ahead > u_zone.w * u_zone.w) return 1.0;
  for (int index = 0; index < u_casterCount; index++) {
    vec3 to = u_casters[index].xyz - at;
    float along = dot(to, ray);
    float size = u_casters[index].w;
    if (along > 0.0 && along < reach && dot(to, to) - along * along < size * size) return 0.0;
  }
  return 1.0;
}
float openness(vec3 at, vec3 normal) {
  float blocked = 0.0;
  for (int index = 0; index < u_casterCount; index++) {
    vec3 to = u_casters[index].xyz - at;
    float far = max(length(to), 0.1);
    float size = u_casters[index].w;
    blocked += max(0.0, dot(normal, to) / far) * min(1.0, size * size / (far * far));
  }
  return 1.0 - min(0.6, blocked);
}
const float LANTERN = 46.0;
// The light of the collar, which the furniture stops too.
vec3 lanternOn(vec3 at, vec3 normal) {
  vec3 away = u_lantern - at;
  float far = length(away);
  if (u_lanternTint.r == 0.0 || far > LANTERN) return vec3(0.0);
  vec3 ray = away / far;
  for (float along = 4.0; along < far - 4.0; along += 3.0)
    if (cellAt(at + ray * along) > 0u) return vec3(0.0);
  float fall = 1.0 - far / LANTERN;
  return u_lanternTint * fall * fall * (0.3 + 0.7 * max(0.0, dot(normal, ray)));
}
void main() {
  if (bayerAt(ivec2(gl_FragCoord.xy)) > u_fade) discard;
  ivec2 texel = ivec2(floor(v_uv));
  vec4 day = texelFetch(u_day, texel, 0);
  if (day.a < 0.25 && u_paint > 0.5) discard;
  vec4 night = texelFetch(u_night, texel, 0);
  vec3 paint = mix(v_dye, mix(day.rgb, night.rgb, u_dark), u_paint);
  // Some paint only shines by night.
  float shining = mix(step(0.9, day.a), step(0.9, night.a), u_dark) * step(0.5, u_paint);
  o_data = vec4(u_id / 255.0, v_side / 255.0, u_marked, 1.0);
  if (shining == 1.0) {
    o_color = vec4(paint * mix(1.0, u_glow, u_light), 1.0);
    return;
  }
  vec4 around = texelFetch(u_around, texel, 0);
  vec4 near = texelFetch(u_near, texel, 0);
  vec4 far = texelFetch(u_far, texel, 0);
  vec4 bounce = texelFetch(u_bounce, texel, 0);
  // One by one: Mali GPUs refuse an array made of values that are only known while drawing.
  float shine[${LAMPS.length}];
  ${LAMPS.map((_, index) => `shine[${index}] = ${CHANNELS[index]};`).join(' ')}
  vec3 normal = normalize(v_normal);
  // The middle of the unit it belongs to: shadows are made of texels too.
  vec3 at = floor(v_at + normal * 0.5) + 0.5;
  float open = around.a;
  // Further than that, its shadow is too faint to be worth looking for.
  bool isNear = u_casterCount > 0 && distance(at, u_zone.xyz) < u_zone.w + 44.0;
  if (isNear) open *= openness(at, normal);
  vec3 light = u_ambient * open + u_key * bounce.a;
  for (int index = 0; index < ${LAMPS.length}; index++) {
    if (shine[index] == 0.0) continue;
    if (isNear) {
      vec3 away = u_lamps[index].xyz - at;
      float reach = length(away);
      shine[index] *= 0.25 + 0.75 * shadowOn(at, away / reach, reach);
    }
    light += u_shine[index] * shine[index];
  }
  light += lanternOn(at, normal);
  light += light * around.rgb * 0.9 + u_beam * bounce.rgb * 2.6;
  vec3 ray = normalize(u_sun);
  float facing = dot(normal, ray);
  if (facing > 0.02) {
    float sun = sunAt(at, 2.0);
    if (sun > 0.0 && u_casterCount > 0) sun *= shadowOn(at, ray, 400.0);
    light += u_beam * floor(sun * 3.0 + ditherAt(texel)) / 3.0 * min(1.0, 0.45 + facing);
  }
  // Flat bands with a 2×2 dither between them, as a limited palette would do.
  // A side that the box of its part brings out was never lit.
  light = max(light, 0.3 * (1.0 - u_curves));
  float most = max(light.r, max(light.g, light.b));
  float band = floor(most * LEVELS + ditherAt(texel) * 0.45 + 0.28) / LEVELS;
  vec3 lit = max(light, 0.0) * band / max(most, 0.01);
  o_color = vec4(paint * mix(vec3(1.0), mix(lit, vec3(u_glow), shining), u_light), 1.0);
}`

export const SPECK_VERTEX = `#version 300 es
in vec3 a_at;
in vec4 a_color;
in float a_size;
uniform mat4 u_camera;
out vec4 v_color;
void main() {
  v_color = a_color;
  gl_Position = u_camera * vec4(a_at, 1.0);
  gl_PointSize = a_size;
}`

export const SPECK_FRAGMENT = `#version 300 es
precision highp float;
in vec4 v_color;
layout(location = 0) out vec4 o_color;
layout(location = 1) out vec4 o_data;
void main() {
  o_color = v_color;
  o_data = vec4(0.0, 0.0, 0.0, 0.0);
}`

export const INK_VERTEX = `#version 300 es
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  gl_Position = vec4(corner * 4.0 - 1.0, 0.0, 1.0);
}`

// Dark outline where an object ends, light ridge where its top meets its front.
export const INK_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D u_color;
uniform sampler2D u_data;
// Without a precision a sampler is lowp: Safari then draws steps of depth as outlines.
uniform highp sampler2D u_depth;
uniform vec2 u_range;
uniform float u_plain;
uniform float u_outlines;
uniform vec3 u_sky;
uniform float u_dark;
uniform vec3 u_eye;
uniform vec4 u_veil;
uniform mat3 u_view;
uniform vec3 u_beam;
uniform vec4 u_lamps[${LAMPS.length}];
uniform vec4 u_halos[${LAMPS.length}];
out vec4 o_color;
${SPACE}
${BAYER}
float random(vec2 at) {
  return fract(sin(dot(at, vec2(12.9898, 78.233))) * 43758.5453);
}
float softly(vec2 at) {
  vec2 corner = floor(at);
  vec2 way = at - corner;
  way = way * way * (3.0 - 2.0 * way);
  return mix(
    mix(random(corner), random(corner + vec2(1.0, 0.0)), way.x),
    mix(random(corner + vec2(0.0, 1.0)), random(corner + 1.0), way.x),
    way.y
  );
}
// By night, a band of mist in a few flat tones: never a dot, as every star is someone.
vec4 mistAt(vec2 pixel) {
  vec2 size = vec2(textureSize(u_color, 0));
  vec2 at = pixel + u_sky.xy * 0.35;
  float across = (pixel.y - size.y * (0.86 - 0.34 * pixel.x / size.x)) / (60.0 + size.y * 0.12);
  float cloud = softly(at / 46.0) * 0.55 + softly(at / 19.0 + 7.0) * 0.3 + softly(at / 8.0 + 3.0) * 0.15;
  float veil = exp(-across * across) * smoothstep(0.28, 0.75, cloud);
  float level = floor(veil * 6.0 + bayerAt(ivec2(pixel))) / 6.0;
  vec3 tone = mix(vec3(0.44, 0.24, 0.78), vec3(0.28, 0.5, 0.86), softly(at / 90.0 + 2.0));
  return vec4(tone, 1.0) * level * 0.34;
}
const vec2 FIELD = vec2(150.0, 74.0);
// One cloud or none in each field: bumps on a flat base, carried by the wind.
vec4 cloudAt(vec2 pixel) {
  vec2 at = floor(pixel + u_sky.xy + vec2(u_sky.z * 0.7, 0.0));
  float row = floor(at.y / FIELD.y);
  at.x += floor(random(vec2(row, 4.2)) * FIELD.x);
  vec2 field = floor(at / FIELD);
  if (random(field + 1.7) > 0.55) return vec4(0.0);
  float size = 0.6 + 0.4 * random(field + 5.3);
  vec2 from = at - field * FIELD - vec2(FIELD.x * 0.5, 22.0);
  if (from.y < 0.0) return vec4(0.0);
  float inside = -1.0;
  for (int bump = 0; bump < 5; bump++) {
    float chance = random(field + float(bump) * 2.9);
    float side = float(bump) - 2.0;
    float wide = (8.0 + chance * 13.0 - abs(side) * 1.5) * size;
    inside = max(inside, wide - length(from - vec2(side * 13.0 * size, 0.0)));
  }
  if (inside < 0.0) return vec4(0.0);
  bool isShaded = from.y < 3.0 || (from.y < 6.0 && mod(from.x + from.y, 2.0) < 1.0);
  return vec4(isShaded ? vec3(0.83, 0.82, 0.98) : vec3(0.98, 0.97, 1.0), 1.0);
}
vec4 skyAt(vec2 pixel) {
  return mix(cloudAt(pixel) * 0.9, mistAt(pixel), u_dark);
}
float distanceAt(ivec2 at) {
  float depth = texelFetch(u_depth, at, 0).r * 2.0 - 1.0;
  return 2.0 * u_range.x * u_range.y /
    (u_range.y + u_range.x - depth * (u_range.y - u_range.x));
}
// Where a line enters and leaves a slab.
vec2 crossing(float from, float along, float low, float high, vec2 way) {
  if (abs(along) < 0.00001) return from > low && from < high ? way : vec2(1.0, 0.0);
  vec2 ends = (vec2(low, high) - from) / along;
  return vec2(max(way.x, min(ends.x, ends.y)), min(way.y, max(ends.x, ends.y)));
}
// The dust that the sun lights up between the window and the floor.
float shaftAt(vec3 ray, float reach) {
  vec2 way = vec2(0.0, reach);
  way = crossing(u_eye.x + u_sun.x * u_eye.y, ray.x + u_sun.x * ray.y, PANE.x, PANE.z, way);
  way = crossing(u_eye.z + u_sun.z * u_eye.y, ray.z + u_sun.z * ray.y, PANE.y, PANE.w, way);
  way = crossing(u_eye.y, ray.y, 0.0, ROOM.y, way);
  way = crossing(u_eye.x, ray.x, 0.0, ROOM.x, way);
  way = crossing(u_eye.z, ray.z, 0.0, ROOM.z, way);
  if (way.y <= way.x) return 0.0;
  float stride = (way.y - way.x) / 6.0;
  float lit = 0.0;
  for (int step = 0; step < 6; step++) {
    vec3 at = u_eye + ray * (way.x + stride * (float(step) + bayerAt(ivec2(gl_FragCoord.xy))));
    lit += throughWindow(at) * smoothstep(4.0, 60.0, at.y) * (1.0 - at.y / 260.0);
  }
  return lit * stride * length(ray);
}
// The air around a lamp, all along the line of sight.
vec3 haloAt(vec3 ray, float reach) {
  vec3 sum = vec3(0.0);
  float stretch = length(ray);
  vec3 along = ray / stretch;
  for (int index = 0; index < ${LAMPS.length}; index++) {
    if (u_halos[index].a <= 0.0) continue;
    vec3 to = u_lamps[index].xyz - u_eye;
    float middle = dot(to, along);
    float side = sqrt(max(30.0, dot(to, to) - middle * middle));
    float glow = (atan((reach * stretch - middle) / side) + atan(middle / side)) / side;
    sum += u_halos[index].rgb * u_halos[index].a * max(0.0, glow - 0.035);
  }
  return sum;
}
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  ivec2 last = textureSize(u_color, 0) - 1;
  vec4 color = texelFetch(u_color, at, 0);
  vec4 own = texelFetch(u_data, at, 0);
  float id = floor(own.r * 255.0 + 0.5);
  float side = floor(own.g * 255.0 + 0.5);
  float far = distanceAt(at);
  float ink = 1.0;
  bool halo = false;
  for (int step = 0; step < 4; step++) {
    ivec2 shift = ivec2(step == 0 ? 1 : step == 1 ? -1 : 0, step == 2 ? 1 : step == 3 ? -1 : 0);
    ivec2 there = clamp(at + shift, ivec2(0), last);
    vec4 other = texelFetch(u_data, there, 0);
    if (other.b > 0.5 && own.b < 0.5) halo = true;
    if (id <= u_plain) continue;
    float gap = distanceAt(there) - far;
    bool elsewhere = abs(other.r - own.r) > 0.002;
    if (gap > (elsewhere ? 1.6 : 7.0)) ink = 0.6;
    else if (step == 3 && side == 0.0 && !elsewhere && other.g > 0.002 && other.g < 0.018 && ink == 1.0)
      ink = 1.16;
  }
  vec2 screen = gl_FragCoord.xy / vec2(textureSize(u_color, 0)) * 2.0 - 1.0;
  vec3 ray = u_view * vec3(screen, 1.0);
  float grain = bayerAt(at) - 0.5;
  float shaft = 1.0 - exp(-shaftAt(ray, far) * 0.0075);
  vec3 air = max(u_beam, 0.0) * floor(shaft * 14.0 + grain + 0.5) / 14.0;
  air += floor(haloAt(ray, far) * 16.0 + grain + 0.5) / 16.0;
  if (halo) o_color = vec4(1.0, 0.97, 0.9, 1.0);
  else if (color.a == 0.0) {
    vec4 sky = skyAt(gl_FragCoord.xy);
    o_color = sky + u_veil * (1.0 - sky.a);
  }
  else o_color = vec4(color.rgb * mix(1.0, ink, u_outlines), color.a);
  if (!halo) o_color = vec4(o_color.rgb + air, max(o_color.a, min(1.0, max(air.r, max(air.g, air.b)))));
}`
