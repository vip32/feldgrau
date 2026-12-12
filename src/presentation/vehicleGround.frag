precision highp float;
uniform float dusk;
varying vec2 road;
varying vec4 shape;
varying vec2 sun;
varying float fade;
void main() {
  // A single transparent patch per vehicle holds the paired wheel marks,
  // soft contact shadow and overlapping pools of lamplight on the snow.
  float travel = shape.x, nose = shape.y, wheel = shape.z;
  float width = abs(shape.w), lateral = abs(road.y);
  float back = -road.x - nose + .5;
  float track = 1. - smoothstep(.29, .64, abs(lateral - wheel) / width);
  float print = mix(.23, .42, step(.38, fract((travel + road.x) * 3.5)));
  float marks = track * print * smoothstep(0., .25, back) *
    (1. - smoothstep(0., 4.65, back)) * (1. - smoothstep(travel, travel + .2, back));
  float shadow = length(road / vec2(nose * 1.25, wheel * 1.68));
  float opacity = max(marks, .78 * (1. - smoothstep(.47, 1.04, shadow)));
  vec2 projected = abs(road - sun * 1.13) / vec2(nose + .31, wheel + .62);
  float shade = 1. - smoothstep(.86, 1.08, max(projected.x, projected.y));
  opacity = max(opacity, .35 * shade * (1. - dusk));
  vec3 ink = mix(vec3(.122, .111, .123), vec3(.025, .04, .066), dusk);
  float ahead = road.x - nose + .23;
  float cone = 1. - smoothstep(.024, .274 + .245 * max(ahead, 0.), abs(lateral - wheel * .9));
  float light = cone * smoothstep(0., .586, ahead) * (1. - smoothstep(.548, 4.8, ahead));
  if (shape.w > 0. && light > 0.) {
    float glow = light * mix(.192, .552, dusk);
    ink = mix(ink, vec3(1., .718, .302), glow / max(.001, glow + opacity));
    opacity += glow;
  }
  gl_FragColor = vec4(ink, opacity * (1. - fade));
}
