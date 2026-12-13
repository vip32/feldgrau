precision highp float;
attribute vec3 position;
attribute vec3 normal;
attribute vec4 paint;
uniform mat4 worldViewProjection;
uniform mat4 world;
uniform mat4 view;
varying vec3 eyeNormal;
varying vec4 albedo;
varying vec2 felt;
void main() {
  gl_Position = worldViewProjection * vec4(position, 1.);
  eyeNormal = mat3(view) * mat3(world) * normal;
  albedo = paint;
  felt = position.xz;
}
