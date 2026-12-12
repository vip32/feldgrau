precision highp float;
attribute vec3 position;
attribute vec2 uv;
attribute vec4 seed;
uniform mat4 worldViewProjection;
uniform vec2 viewport;
uniform float pixels;
uniform float seconds;
uniform float dusk;
uniform float lampPower;
varying vec2 local;
varying vec4 tint;
varying vec3 vapor;

void main() {
  vec3 p = position;
  float kind = seed.x, a = seed.z, b = seed.w;
  vec2 radius;
  local = uv;
  vapor = vec3(0.);
  if (kind < .5) {
    // All flakes fall in world space. A crosswind advects them toward +X.
    float age = fract(seed.y + seconds * (.046 + .058 * a));
    float phase = seconds * (.75 + a) + 32. * b;
    p.y = 22. * (1. - age);
    p.x += age * 10. + .43 * sin(phase) + 1.1 * sin(seconds * .57 + p.z * .13);
    p.z += cos(phase * .7) * .54 - 2. * age;
    float visibility = smoothstep(0., .09, age) * (1. - smoothstep(.93, 1., age));
    float flake = max(1.05, pixels * (.045 + .084 * b * b));
    radius = flake * vec2(1., 1.15 + .63 * a);
    tint = vec4(.93,.96,1.,(.43 + b * .42) * visibility * (.82 + .18 * sin(phase)));
  } else if (kind < 2.5) {
    bool stack = kind > 1.5;
    float age = fract(seed.y + seconds * (stack ? .216 : .38));
    float flow = age * age;
    float sway = sin(seconds * 1.6 - age * 8. + a);
    p.x += flow * (stack ? 6.4 : 3.8) + age * (.74 * sway + 2. * a - 1.);
    p.y += age * (stack ? 7. + b : .85 + b) - flow * (stack ? 2.1 : .4);
    p.z += age * (b * 2. - 1.) + .42 * age * sway;
    float size = stack ? .38 + age * (2.6 + a) : .21 + age * (.88 + b);
    radius = pixels * size * (stack ? vec2(1., .94) : vec2(1.34, .68));
    float alpha = smoothstep(0.,.09,age) * (1. - smoothstep(.18,1.,age));
    vec3 light = mix(vec3(1.,.96,.87),vec3(.50,.615,.79),dusk);
    tint = vec4(light,alpha * (stack ? .49 : .43));
    vapor = vec3(a * 31., b * 31., age + .1);
  } else {
    bool lamp = kind < 3.5;
    float t = seed.y;
    if (!lamp) p += vec3(-6.9,-2.16,0.) * t;
    // Keep the fixed halos under the platform canopy when viewed from above.
    if (lamp) p.y -= .14;
    radius = pixels * (lamp ? vec2(1.8, .83) : vec2(.58 + 1.38 * t));
    float alpha = lamp ? .43 * mix(t, 1., lampPower)
      : (.16 * (1. - t) + (t == 0. ? .66 : 0.)) * mix(.18,1.,dusk);
    tint = vec4(1.,.61,.21,alpha);
  }
  // Expand in the image plane while retaining the source's depth. Opaque roofs,
  // rolling stock and tower legs can therefore hide particles behind them.
  gl_Position = worldViewProjection * vec4(p,1.);
  gl_Position.xy += uv * radius * 2. / viewport;
}
