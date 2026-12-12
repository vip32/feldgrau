precision highp float;
attribute vec3 position;
attribute vec3 normal;
attribute vec4 paint;
attribute vec4 drive;
attribute vec4 world0, world1, world2, world3;
uniform mat4 viewProjection;
uniform float dusk;
uniform vec4 winter;
attribute float clarity;
#include<stationMist>
uniform float seconds;
varying vec3 color;
varying vec3 grain;
varying float fade;

mat2 turn(float angle) {
  float c = cos(angle), s = sin(angle);
  return mat2(c, s, -s, c);
}

void main() {
  vec3 p = position, n = normal;
  float part = paint.w, travel = drive.x, age = drive.y;
  float hit = drive.z, look = drive.w;
  float damage = seconds < 0. ? step(0., age) : smoothstep(0., .54, age);
  float buck = sin(3.14159 * damage);
  if (seconds < 0.) hit = 0.;
  if (part > 7.) {
    // All wheels turn with the road, including while a vehicle is slowed.
    vec2 axle = vec2(part - 10., .451);
    mat2 spin = turn(-travel / axle.y);
    p.xy = axle + spin * (p.xy - axle);
    n.xy = spin * n.xy;
  } else if (part == 6.) {
    vec2 neck = vec2(-.304, .426 * sign(p.z));
    mat2 head = turn(-look);
    p.xz = neck + head * (p.xz - neck);
    n.xz = head * n.xz;
  } else if (part == 4.) {
    float loose = max(0., -p.x - 1.);
    p.z += loose * .157 * sin(7. * max(0., seconds)) * (1. - damage);
    p.y -= loose * damage * .691;
  } else if (part == 3.) {
    p.y -= damage * (.6 + .24 * sin(3.24 * p.x)) * smoothstep(1.3, 2.4, p.y);
  }
  float road = seconds < 0. ? 0. : sin(travel * 3.2);
  mat2 pitch = turn(road * .008 - .073 * damage + buck * .17);
  mat2 roll = turn(.255 * damage + .071 * sin(3.14159 * hit));
  p.xy = pitch * p.xy;
  p.yz = roll * p.yz;
  p.y += .011 * road + .173 * buck - damage * .441;
  // The smoking silhouette crumples into broken, snow-dusted metal after
  // the fire fades. Later vehicles can pass over the remaining debris.
  float scrap = smoothstep(17., 29., age);
  if (scrap > 0.) {
    p.y -= scrap * (.36 + .24 * sin(p.x * 6. + p.z * 2.8));
    p.y *= 1. - scrap * .57;
    p.xz *= 1. - .29 * scrap;
  }
  n.xy = pitch * n.xy;
  n.yz = roll * n.yz;
  mat4 world = mat4(world0, world1, world2, world3);
  float visible = part == 1. ? smoothstep(0., .39, clarity) : clarity;
  fade = 1. - smoothstep(0., .39, visible);
  vec3 norm = normalize(mat3(world) * n);
  vec3 sky = mix(vec3(.64, .672, .73), vec3(.408, .51, .67), dusk);
  float sun = max(0., dot(norm, normalize(vec3(-.85, 1., .5))));
  color = paint.rgb * (sky * (.78 + .34 * norm.y) + sun * mix(vec3(.726, .571, .42), vec3(.195, .128, .11), dusk));
  color *= .7 + .3 * smoothstep(.1, .95, p.y);
  if (part == 1. || part == 2.) color = paint.rgb;
  if (part == 4.) color = mix(color, paint.rgb, .63);
  color = mix(color, color * .28 + vec3(.055, .043, .048), damage);
  color += vec3(.17, .19, .22) * max(0., norm.y) * smoothstep(20., 108., age);
  color += vec3(.38, .13, .036) * (hit * hit + buck * .68);
  grain = vec3(position.x + position.z, position.y - position.z, -1.);
  if (part == 5.) grain = vec3(position.x + sign(.5 - position.y) * travel, position.z, 1.);
  vec4 point = world * vec4(p, 1.);
  color = throughSnow(color, point.xyz, visible);
  gl_Position = viewProjection * point;
}
