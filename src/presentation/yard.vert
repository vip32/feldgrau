precision highp float;
attribute vec3 position;
attribute vec3 normal;
attribute vec4 paint;
uniform mat4 worldViewProjection;
uniform mat4 world;
uniform float trainOffset;
varying float localX;
varying vec3 pos;
varying vec3 norm;
varying vec4 surface;
void main(){
  vec3 p = position;
  norm = normal;
  if (paint.w < 0. && trainOffset != 0.) {
    // Roll by distance / radius. All four crankpins drive the same rod.
    float angle = -trainOffset / .69;
    mat2 roll = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
    if (paint.w < -1.5) {
      vec2 axle = vec2(paint.w + 10., .957);
      p.xy = axle + roll * (p.xy - axle);
      norm.xy = roll * normal.xy;
    } else {
      vec2 pin = vec2(0., -.18);
      p.xy += roll * pin - pin;
    }
  }
  localX = position.x;
  gl_Position = worldViewProjection * vec4(p,1.);
  pos = (world * vec4(p,1.)).xyz;
  surface = paint;
}
