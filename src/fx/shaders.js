import { DENSITY } from '../view/density.js';

/** All shader code. It counts in units, but everything snaps to the pixels of the art, so light looks drawn too. */

export const MAX_LIGHTS = 24;
export const MAX_WAVES = 4;

const HEAD = `
#pragma phaserTemplate(shaderName)
precision highp float;
varying vec2 outTexCoord;
`;

/** A 4 x 4 pattern from 0 to 1, for steps which mix like in old games. */
const DITHER = `
const float DENSITY = ${DENSITY.toFixed(3)};
vec2 snap (vec2 units)
{
    return (floor(units * DENSITY) + 0.5) / DENSITY;
}
float bayer (vec2 p)
{
    vec2 a = mod(floor(p), 2.0);
    vec2 b = mod(floor(p / 2.0), 2.0);
    float fine = a.x * 2.0 + a.y * 3.0 - a.x * a.y * 4.0;
    float rough = b.x * 2.0 + b.y * 3.0 - b.x * b.y * 4.0;
    return (fine * 4.0 + rough) / 16.0;
}
float hash (vec2 p)
{
    p = fract(p * vec2(0.1031, 0.1030));
    p += dot(p, p.yx + 33.33);
    return fract((p.x + p.y) * p.x);
}
`;

/** Adds up all lights at a small size. The result is halved, so that it can go up to 2. */
export const LIGHT_MAP = `${HEAD}
uniform vec4 uLights[${MAX_LIGHTS}];
uniform vec4 uColors[${MAX_LIGHTS}];
uniform float uCount;
uniform vec3 uAmbient;
uniform vec4 uArea;
${DITHER}
void main ()
{
    vec2 p = snap(vec2(outTexCoord.x, 1.0 - outTexCoord.y) * vec2(640.0, 360.0));
    bool inside = p.x > uArea.x && p.y > uArea.y && p.x < uArea.z && p.y < uArea.w;
    vec3 light = vec3(0.0);

    for (int i = 0; i < ${MAX_LIGHTS}; i++)
    {
        if (float(i) >= uCount) { break; }

        float d = 1.0 - min(1.0, length((p - uLights[i].xy) * vec2(1.0, 1.15)) / uLights[i].z);
        light += uColors[i].rgb * d * d * (3.0 - 2.0 * d);
    }

    light = floor(light * 14.0 + bayer(p * DENSITY)) / 14.0;
    gl_FragColor = vec4(((inside ? uAmbient : vec3(1.0)) + light * (inside ? 1.0 : 0.6)) * 0.5, 1.0);
}`;

/** The last pass over the whole picture: light, glowing fire, shock waves, dark edges. */
export const SCREEN = `
#pragma phaserTemplate(shaderName)
precision highp float;
uniform sampler2D uMainSampler;
uniform sampler2D uLightMap;
uniform vec4 uWaves[${MAX_WAVES}];
uniform float uWaveCount;
uniform float uBloom;
uniform vec4 uGlowArea;
uniform float uVignette;
varying vec2 outTexCoord;

const vec2 SIZE = vec2(640.0, 360.0);

//  Only fire glows. Snow is just as bright, but must stay crisp
vec3 fire (vec2 uv)
{
    vec3 c = texture2D(uMainSampler, uv).rgb;
    return c * smoothstep(0.5, 0.8, c.r - c.b) * smoothstep(0.75, 1.0, c.r);
}

void main ()
{
    vec2 p = vec2(outTexCoord.x, 1.0 - outTexCoord.y) * SIZE;
    vec2 push = vec2(0.0);

    for (int i = 0; i < ${MAX_WAVES}; i++)
    {
        if (float(i) >= uWaveCount) { break; }

        vec2 d = p - uWaves[i].xy;
        float r = length(d) + 0.001;
        float ring = (r - uWaves[i].z) / (6.0 + uWaves[i].z * 0.12);
        push += d / r * exp(-ring * ring) * uWaves[i].w;
    }

    //  Bends and glows only in its own area, so that text around it stays readable
    vec2 edge = min(p - uGlowArea.xy, uGlowArea.zw - p);
    float inside = clamp(min(edge.x, edge.y) / 24.0, 0.0, 1.0);

    push *= inside;

    vec2 shift = vec2(-push.x, push.y) / SIZE;
    vec2 uv = outTexCoord + shift;
    vec4 color = texture2D(uMainSampler, uv);

    if (dot(push, push) > 0.2)
    {
        color.r = texture2D(uMainSampler, uv + shift * 0.35).r;
        color.b = texture2D(uMainSampler, uv - shift * 0.35).b;
    }

    vec3 light = texture2D(uLightMap, uv).rgb * 2.0;
    vec3 rgb = color.rgb * light;

    if (inside * uBloom > 0.0)
    {
        vec2 a = 3.0 / SIZE;
        vec2 b = 7.0 / SIZE;
        vec3 glow = fire(uv + vec2(a.x, 0.0)) + fire(uv - vec2(a.x, 0.0)) + fire(uv + vec2(0.0, a.y)) + fire(uv - vec2(0.0, a.y));
        glow += 0.7 * (fire(uv + b * 0.7) + fire(uv - b * 0.7) + fire(uv + vec2(b.x, -b.y) * 0.7) + fire(uv + vec2(-b.x, b.y) * 0.7));
        rgb += glow * uBloom * min(1.0, inside * 3.0);
    }

    vec2 q = outTexCoord - 0.5;
    rgb *= 1.0 - uVignette * smoothstep(0.18, 0.55, dot(q, q));
    gl_FragColor = vec4(min(rgb, vec3(1.0)) * color.a, color.a);
}`;

/** Northern lights: hanging curtains which wander and flicker. */
export const AURORA = `${HEAD}
uniform float uTime;
uniform vec2 uSize;
${DITHER}
void main ()
{
    vec2 p = snap(vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uSize);
    vec3 sum = vec3(0.0);

    for (int i = 0; i < 3; i++)
    {
        float n = float(i);
        float x = p.x * (0.011 + n * 0.004) + n * 2.1;
        float base = uSize.y * (0.52 + n * 0.13) + sin(x + uTime * (0.16 + n * 0.05)) * 26.0 + sin(x * 2.7 - uTime * 0.23) * 9.0;
        float h = base - p.y;
        float rays = 0.55 + 0.45 * sin(p.x * 0.19 + sin(x * 3.0 + uTime * 0.5) * 3.0 + n) * sin(p.x * 0.053 - uTime * 0.4);
        float body = h > 0.0 ? exp(-h / (26.0 + 22.0 * rays)) : exp(h / 3.0);
        vec3 tint = mix(vec3(0.18, 0.95, 0.68), vec3(0.54, 0.36, 0.95), clamp(h / 70.0 + n * 0.12, 0.0, 1.0));
        sum += tint * body * rays * (0.62 - n * 0.12);
    }

    //  Fades out before the moon and the cliff on the right
    float side = 1.0 - smoothstep(0.7, 0.8, outTexCoord.x);
    sum = floor(sum * 9.0 * side + bayer(p * DENSITY)) / 9.0;
    gl_FragColor = vec4(sum * 0.6, 0.0);
}`;

/** Life on the arena floor, one mood per arena. Lies under everything that matters. */
export const FLOOR = `${HEAD}
uniform float uTime;
uniform vec2 uSize;
uniform float uMood;
${DITHER}
float spark (vec2 p, float rare)
{
    float h = hash(floor(p * DENSITY));
    float beat = sin(uTime * (1.0 + h * 2.0) + h * 40.0);
    return step(1.0 - (1.0 - rare) / 1.5, h) * smoothstep(0.6, 1.0, beat);
}
void main ()
{
    vec2 p = snap(vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uSize);
    vec3 c = vec3(0.0);
    float t = uTime;

    if (uMood < 0.5)
    {
        float veil = sin(p.x * 0.021 + t * 0.25 + sin(p.y * 0.03) * 1.6) * sin(p.y * 0.026 - t * 0.17);
        c = vec3(0.20, 0.62, 0.55) * max(0.0, veil) * 0.32 + vec3(0.9, 1.0, 1.0) * spark(p, 0.9975) * 0.6;
    }
    else if (uMood < 1.5)
    {
        float band = fract((p.x + p.y * 0.55) / 230.0 - t * 0.055);
        float glint = smoothstep(0.0, 0.03, band) * (1.0 - smoothstep(0.05, 0.10, band)) + 0.6 * step(0.12, band) * step(band, 0.135);
        c = vec3(0.65, 0.85, 1.0) * glint * 0.30 + vec3(1.0) * spark(p, 0.996) * 0.8;
    }
    else if (uMood < 2.5)
    {
        float heat = 0.5 + 0.5 * sin(p.x * 0.03 + sin(p.y * 0.04 + t * 0.6) * 1.4 - t * 0.5);
        c = vec3(1.0, 0.42, 0.12) * heat * heat * 0.22;
    }
    else if (uMood < 3.5)
    {
        float dune = sin(p.y * 0.34 + sin(p.x * 0.03 + t * 0.3) * 3.0 + sin(p.x * 0.011) * 4.0);
        float gust = max(0.0, sin(p.x * 0.014 + p.y * 0.006 - t * 0.7));
        c = vec3(1.0, 0.9, 0.62) * smoothstep(0.55, 1.0, dune) * gust * 0.34;
    }
    else if (uMood < 4.5)
    {
        float h = hash(floor(p * DENSITY) + 7.0);
        c = (0.5 + 0.5 * cos(6.28 * (h + vec3(0.0, 0.33, 0.67)))) * spark(p, 0.9945) * 0.8;
    }
    else
    {
        float a = sin(p.x * 0.024 + t * 0.35 + sin(p.y * 0.022 + t * 0.2) * 2.2);
        float b = sin(p.y * 0.03 - t * 0.28 + sin(p.x * 0.02) * 2.0);
        c = vec3(0.16, 0.85, 0.65) * max(0.0, a) * 0.30 + vec3(0.54, 0.36, 0.9) * max(0.0, b) * 0.30 + vec3(1.0) * spark(p, 0.9965) * 0.9;
    }

    gl_FragColor = vec4(floor(c * 12.0 + bayer(p * DENSITY)) / 12.0, 0.0);
}`;

/** Two beams from the roof which meet at the winner. */
export const BEAMS = `${HEAD}
uniform float uTime;
uniform float uPower;
${DITHER}
float beam (vec2 p, vec2 from, vec2 to)
{
    vec2 d = normalize(to - from);
    vec2 q = p - from;
    float along = dot(q, d);
    float across = abs(q.x * d.y - q.y * d.x);
    float wide = 5.0 + along * 0.17;
    return along < 0.0 ? 0.0 : (1.0 - smoothstep(wide * 0.55, wide, across)) * (1.0 - along / 420.0);
}
void main ()
{
    vec2 p = snap(vec2(outTexCoord.x, 1.0 - outTexCoord.y) * vec2(640.0, 360.0));
    vec2 aim = vec2(320.0, 215.0);
    vec2 sway = vec2(sin(uTime * 0.9) * 46.0, 0.0) * (1.0 - uPower);
    vec3 c = vec3(1.0, 0.80, 0.42) * beam(p, vec2(150.0, 36.0), aim + sway) + vec3(0.50, 0.82, 1.0) * beam(p, vec2(490.0, 36.0), aim - sway);
    float dust = 0.85 + 0.15 * sin(p.x * 0.11 + uTime) * sin(p.y * 0.09 - uTime * 0.7);
    c = floor(c * dust * (0.16 + 0.16 * uPower) * 20.0 + bayer(p * DENSITY)) / 20.0;
    gl_FragColor = vec4(c, 0.0);
}`;

/** Golden rays which turn behind the winner. */
export const RAYS = `${HEAD}
uniform float uTime;
uniform float uPower;
uniform vec2 uSize;
${DITHER}
void main ()
{
    vec2 p = snap(vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uSize) - uSize * 0.5;
    float r = length(p);
    float a = atan(p.y, p.x);
    float ray = smoothstep(0.1, 0.5, sin(a * 11.0 + uTime * 0.5)) + 0.5 * smoothstep(0.3, 0.7, sin(a * 7.0 - uTime * 0.8));
    float fade = smoothstep(62.0, 78.0, r) * (1.0 - smoothstep(100.0, uSize.y * 0.5, r));
    vec3 c = mix(vec3(1.0, 0.72, 0.2), vec3(1.0, 0.35, 0.5), 0.5 + 0.5 * sin(a * 3.0 + uTime));
    c = floor(c * ray * fade * uPower * 0.34 * 14.0 + bayer((p + 512.0) * DENSITY)) / 14.0;
    gl_FragColor = vec4(c, 0.0);
}`;

/** The lettering: embers breathe in the lower half and a streak of light runs across. */
export const LOGO = `
#pragma phaserTemplate(shaderName)
precision highp float;
uniform sampler2D uMainSampler;
uniform float uTime;
varying vec2 outTexCoord;
void main ()
{
    vec4 c = texture2D(uMainSampler, outTexCoord);
    vec2 p = floor(vec2(outTexCoord.x, 1.0 - outTexCoord.y) * vec2(480.0, 144.0)) / 1.5;
    float warm = smoothstep(0.25, 0.7, c.r - c.b);
    float ember = 0.5 + 0.5 * sin(p.x * 0.08 + sin(p.y * 0.2 - uTime * 2.0) + uTime * 1.7);
    c.rgb += vec3(0.30, 0.10, 0.0) * warm * ember * smoothstep(38.0, 66.0, p.y) * c.a;

    float at = mod(uTime * 210.0, 900.0) - 60.0;
    float streak = p.x + p.y * 0.6 - at;
    float shine = step(abs(streak), 9.0) * 0.45 + step(abs(streak - 17.0), 2.5) * 0.35;
    c.rgb += vec3(1.0, 0.95, 0.8) * shine * warm * c.a;
    gl_FragColor = vec4(min(c.rgb, vec3(c.a)), c.a);
}`;
