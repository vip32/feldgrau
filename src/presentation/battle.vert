precision highp float;
attribute vec3 position;
attribute vec2 uv;
attribute vec4 motion;
attribute vec4 paint;
attribute vec3 mask;
uniform mat4 worldViewProjection;
varying vec2 local;
varying vec4 tint;
varying vec3 shape;
varying float groundClearance;

void main() {
  local = uv;
  tint = paint;
  shape = mask;
  groundClearance = 1.;
  mat4 m = worldViewProjection;
  float radius = motion.x;
  vec3 p = position;
  // Row lengths convert world units to clip space for every orthographic zoom and aspect ratio.
  vec2 scale = vec2(length(vec3(m[0].x,m[1].x,m[2].x)), length(vec3(m[0].y,m[1].y,m[2].y)));
  bool shaft = mask.x > 8.5 && mask.x < 9.5;
  if (mask.x > 5.5 && !shaft) {
    // Pools of light, soot and the warning ring lie flat in the snow.
    p.xz += radius * uv;
    gl_Position = m * vec4(p,1.);
  } else if (mask.x > 3.5) {
    // Only the width of each streak faces the viewer. Its two endpoints keep
    // their true depth so that crossing a wall hides the correct part of it.
    vec2 path = (m * vec4(motion.yzw,0.)).xy / scale;
    float span = length(path);
    vec2 along = span > .001 ? path / span : vec2(0.,1.);
    vec2 width = vec2(-along.y,along.x);
    if (mask.x > 4.5 && mask.x < 5.5) {
      // The drop stores a centre and tangent. Keep the profile readable even
      // when the camera looks almost along that tangent. Leave room for a wake.
      local.x = 2. * uv.x - 1.;
      gl_Position = m * vec4(p,1.);
      gl_Position.xy += (width * uv.y + along * local.x * 1.84) * radius * scale;
    } else {
      gl_Position = m * vec4(p + motion.yzw * (.5 + uv.x * .5),1.);
      if (shaft) {
        gl_Position.xy += width * uv.y * mix(.26, radius, .5 + uv.x * .5) * scale;
      } else {
        gl_Position.xy += (width * uv.y + along * uv.x * .52) * radius * scale;
      }
    }
  } else {
    gl_Position = m * vec4(p,1.);
    gl_Position.xy += uv * radius * scale;
    // Fade the lower edge where a vertical light or smoke card intersects the ground.
    groundClearance = p.y / radius + uv.y * m[1].y / scale.y;
  }
}
