precision highp float;
attribute vec3 position;
attribute vec2 uv;
attribute vec4 seed;
uniform mat4 worldViewProjection;
uniform vec2 viewport;
uniform float pixels;
uniform float seconds;
uniform float trainOffset;
uniform float trainSpeed;
uniform float dusk;
uniform float lampPower;
uniform float blackout;
varying vec2 local;
varying vec4 tint;
varying vec3 vapor;

// Two overlapping gusts. The slope of the distance curve stays positive
// so particles keep moving downwind even when a gust subsides.
const vec2 downwind = vec2(1., -.43);
const vec2 across = vec2(.43, 1.);
const float meanSpeed = 3.9;
const vec2 frequency = vec2(.85, 1.49);
const vec2 amplitude = vec2(2.55, .74);
vec2 windPhase(float t) {
  return frequency * t + vec2(.4, 1.5);
}
float travel(float t) {
  return meanSpeed * t + dot(amplitude, sin(windPhase(t)));
}

void main() {
  vec3 p = position;
  float kind = seed.x, a = seed.z, b = seed.w;
  vec2 radius;
  local = uv;
  vapor = vec3(0.);
  float drift = travel(seconds);
  float speed = meanSpeed + dot(amplitude * frequency, cos(windPhase(seconds)));
  float gust = smoothstep(1.6, 6.8, speed);
  if (kind < .5) {
    float fall = 1.15 + 1.45*a;
    float age = fract(seed.y + seconds * fall / 22.);
    float phase = seconds * (1.1 + a) + 32. * b;
    float eddy = seconds * 1.3 + position.z * .22;
    float drag = .78 + .38 * b;
    p.y = 22. * (1. - age) + .21 * sin(phase);
    p.xz += downwind * (drift * drag) + across * (.42 * cos(phase) + .6 * sin(eddy));
    // Recycle outside the yard without a visible jump on very wide displays.
    p.xz = mod(p.xz + 71., 142.) - 71.;
    float visibility = smoothstep(0., .08, age) * (1. - smoothstep(.92, 1., age));
    visibility *= 1. - smoothstep(60., 71., max(abs(p.x),abs(p.z)));

    // Project the flake's velocity through the same camera as its centre.
    // Streaks shorten naturally when the wind blows towards the viewer.
    vec2 v = downwind * (speed * drag) + across * (.78*cos(eddy) - .42*(1.1+a)*sin(phase));
    vec3 velocity = vec3(v.x, .21*(1.1+a)*cos(phase) - fall, v.y);
    vec2 screen = (worldViewProjection * vec4(velocity,0.)).xy * viewport * .5;
    float rate = length(screen);
    vec2 along = rate > .01 ? screen / rate : vec2(0., 1.);
    float flake = max(1.1, pixels * (.046 + .078 * b * b));
    float trail = min(rate * (.017 + .017 * b), 5. * flake);
    vec2 offset = uv.x * (flake + trail) * along + uv.y * flake * vec2(-along.y, along.x);
    gl_Position = worldViewProjection * vec4(p,1.);
    gl_Position.xy += offset * 2. / viewport;
    float alpha = (.39 + .47*b) * (.7 + .3*gust) * (.86 + .14*sin(phase));
    tint = vec4(.93,.96,1.,alpha * visibility);
    return;
  } else if (kind > 4.5) {
    // Lift loose powder in long, shallow patches. Both ends have real depth
    // so the snow slips behind wagons and walls as it crosses the tracks.
    float life = 2.4 + 1.4 * b;
    float age = fract(seed.y + seconds / life);
    float lift = sin(age * 3.14159);
    float flow = drift - travel(seconds - age * life);
    p.xz += downwind * (.76 * flow + uv.x * (4.2 + 5.8*a));
    p.xz += across * (uv.y * (.75 + .83*b) + .55 * sin(flow*.41 + seed.y*12.));
    p.y = .32 + lift * (.26 + .54*a) + uv.y * .28;
    gl_Position = worldViewProjection * vec4(p,1.);
    vapor = vec3(a*26., b*29., -age - .1);
    tint = vec4(.81,.89,1., lift * (.04 + .37*gust));
    return;
  } else if (kind < 2.5) {
    bool stack = kind > 1.5;
    float life = stack ? 4.6 : 2.65;
    float age = fract(seed.y + seconds / life);
    if (trainOffset < 0.) {
      // Reconstruct the accelerating train's location when the puff was emitted.
      // Under constant acceleration the elapsed trip time is twice distance / speed.
      float fraction = max(0., 1. + .5 * trainSpeed * age * life / trainOffset);
      p.x += trainOffset * fraction * fraction;
    } else {
      p.x += trainOffset + trainSpeed * age * life;
    }
    float flow = age * age;
    float sway = sin(seconds * 1.6 - age * 8. + a);
    // Each puff carries the wind it has encountered since leaving the train.
    float swept = drift - travel(seconds - age * life);
    p.xz += downwind * swept * (.34 + .47 * age);
    p.x += age * (.74 * sway + 2. * a - 1.);
    p.y += age * (stack ? 6.8 + b : .85 + b) - flow * (stack ? 2.3 : .4);
    p.z += age * (b * 2. - 1.) + .42 * age * sway;
    float size = stack ? .38 + age * (2.6 + a) : .21 + age * (.88 + b);
    radius = pixels * size * (stack ? vec2(1., .94) : vec2(1.34, .68));
    float alpha = smoothstep(0.,.09,age) * (1. - smoothstep(.18,1.,age));
    vec3 light = mix(vec3(1.,.96,.87),vec3(.50,.615,.79),dusk);
    // Fade distant emissions as the consist disappears into the yard fog.
    alpha *= smoothstep(-90., -50., trainOffset);
    tint = vec4(light,alpha * (stack ? .49 : .43));
    vapor = vec3(a * 31., b * 31., age + .1);
  } else {
    bool lamp = kind < 3.5;
    float t = seed.y;
    if (!lamp) p += vec3(trainOffset - 6.9*t,-2.16*t,0.);
    // Keep the fixed halos under the platform canopy when viewed from above.
    if (lamp) p.y -= .14;
    radius = pixels * (lamp ? vec2(1.8, .83) : vec2(.58 + 1.38 * t));
    float alpha = lamp ? .43 * mix(t, 1., lampPower)
      : (.16 * (1. - t) + (t == 0. ? .66 : 0.)) * mix(.18,1.,dusk);
    if (!lamp) alpha *= smoothstep(-69., -19., trainOffset);
    tint = vec4(1.,.61,.21,alpha * (1.-blackout));
  }
  // Expand in the image plane while retaining the source's depth. Opaque roofs,
  // rolling stock and tower legs can therefore hide particles behind them.
  gl_Position = worldViewProjection * vec4(p,1.);
  gl_Position.xy += uv * radius * 2. / viewport;
}
