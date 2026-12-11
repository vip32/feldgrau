precision highp float;
attribute vec3 position;
attribute vec3 normal;
attribute vec4 paint;
uniform mat4 worldViewProjection;
varying vec3 pos;
varying vec3 norm;
varying vec4 surface;
void main(){
  gl_Position = worldViewProjection * vec4(position,1.);
  pos = position;
  norm = normal;
  surface = paint;
}
