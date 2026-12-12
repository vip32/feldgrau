precision highp float;
attribute vec3 position;
attribute vec3 normal;
attribute vec4 paint;
uniform mat4 worldViewProjection;
uniform mat4 world;
varying vec3 local;
varying vec3 norm;
varying vec4 surface;
void main() {
  local = position;
  norm = mat3(world) * normal;
  surface = paint;
  gl_Position = worldViewProjection * vec4(position,1.);
}
