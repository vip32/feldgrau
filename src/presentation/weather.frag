precision highp float;
varying vec2 local;
varying vec4 tint;
varying vec3 vapor;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q += dot(q,q.yzx + 33.33);
  return fract((q.x + q.y)*q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main() {
  float r = dot(local,local);
  if (r >= 1.) discard;
  float density = (1. - r) * (1. - r);
  vec3 light = tint.rgb;
  if (vapor.z < 0.) {
    // Tattered ribbons of powder ripple across the ground in a gust.
    vec2 p = local * vec2(2.4, 3.6) + vapor.xy + vec2(2.3, .7) * vapor.z;
    float ripple = noise(p) * .68 + noise(p * 2.6) * .32;
    density *= smoothstep(.16, .74, ripple);
  } else if (vapor.z > 0.) {
    // Fold three scales of turbulent detail into the edge of each expanding puff.
    vec2 p = local * 2.1 + vapor.xy - vapor.z * vec2(.4,1.3);
    float eddy = noise(p) * .63 + noise(p * 2.8) * .26 + noise(p * 7.1) * .11;
    density = smoothstep(.02,.85,eddy * 1.45 - r * .9) * (1. - r);
    light *= .89 + .21 * local.y + .26 * (eddy - .5);
  }
  gl_FragColor = vec4(light, tint.a * density);
}
