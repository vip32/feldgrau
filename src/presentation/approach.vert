precision highp float;
attribute vec3 position;
attribute vec3 normal;
attribute vec4 paint;
uniform mat4 worldViewProjection;
uniform mat4 world;
uniform float stride;
uniform float stagger;
uniform float dusk;
varying vec3 color;

void main() {
  vec3 p = position;
  vec3 n = normal;
  // Each pair faces +X. The two walkers stay on opposite sides of local Z.
  // Paint codes ±1 and ±2 turn the legs and sleeves around separate joints.
  float side = sign(p.z);
  float phase = stride + side * .94;
  float part = abs(paint.w);
  if (part > .5 && part < 2.5) {
    bool leg = part < 1.5;
    vec2 pivot = vec2(side * stagger, 0.) + (leg ? vec2(0., .86) : vec2(.07, 1.38));
    float swing = sign(paint.w) * sin(phase) * (leg ? .45 : -.36);
    mat2 turn = mat2(cos(swing), sin(swing), -sin(swing), cos(swing));
    p.xy = pivot + turn * (p.xy - pivot);
    n.xy = turn * n.xy;
    if (leg) p.y += .14 * max(0., sign(paint.w) * cos(phase));
  }
  // The contact patches stay on the ground while the coats rise with each step.
  if (part < 2.5) p.y -= .044 * sin(phase) * sin(phase);
  float sky = .77 + .25 * n.y;
  float sun = max(0., dot(normalize(mat3(world)*n), normalize(vec3(-.85, 1., .5))));
  color = paint.rgb * (sky * mix(vec3(.81, .83, .91), vec3(.54, .62, .77), dusk)
           + sun * mix(vec3(.81, .64, .44), vec3(.15, .16, .21), dusk));
  gl_Position = worldViewProjection * vec4(p, 1.);
}
