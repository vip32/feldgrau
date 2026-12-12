precision highp float;
attribute vec3 position;
attribute vec3 normal;
attribute vec4 paint;
attribute vec4 pose;
attribute vec4 gait;
attribute vec4 world0, world1, world2, world3;
uniform mat4 viewProjection;
uniform float dusk;
uniform vec4 winter;
attribute float clarity;
#include<stationMist>
varying vec3 color;
varying float fade;
varying vec2 footprint;

mat2 turn(float angle) {
  float c = cos(angle), s = sin(angle);
  return mat2(c, s, -s, c);
}

void main() {
  vec3 p = position;
  vec3 n = normal;
  float part = abs(paint.w), side = sign(paint.w);
  float phase = pose.x, age = max(0., pose.y);
  float hit = pose.z, shot = pose.w;
  float fall = smoothstep(.06, .81, age);
  float brace = 1. - smoothstep(.0, .34, age);
  float stagger = sin(3.14159 * hit);
  float collapse = sin(3.14159 * fall);
  float roll = sin(phase * 2.8);
  float lean = gait.x, effort = gait.y, limp = gait.z, variation = gait.w;
  float weakLeg = variation < .5 ? -1. : 1.;
  float stepAngle = sin(phase), lift = cos(phase);
  float favour = limp * max(0., -lift * weakLeg);
  float lurch = .22 * stagger + .045 * shot;
  float direction = roll < -.35 ? -1. : 1.;

  if (part < 4.5) {
    if (part > .5 && part < 2.5) {
      // The trailing boot folds up at the knee while the thigh pivots at
      // the hip. Leave the knees bent on contact with the ground.
      float shortened = 1. - .39 * limp * step(.5, side * weakLeg);
      float swing = max(0., side * lift) * brace;
      float bend = (.77 + lean * 1.4) * swing + .13 * effort * brace;
      if (part < 1.5) {
        float curl = bend + .67 * collapse + (.26 + .12 * side) * fall;
        mat2 knee = turn(-curl);
        p.xy = knee * (p.xy - vec2(0., .45)) + vec2(0., .45);
        n.xy = knee * n.xy;
      }
      float stride = (.414 + lean * .58) * side * stepAngle * brace * shortened;
      mat2 hip = turn(stride + .42 * bend + .4 * collapse + (.18 - side * .14) * fall);
      p.xy = hip * (p.xy - vec2(0., .85)) + vec2(0., .85);
      n.xy = hip * n.xy;
    } else {
      // The torso leans into the snow. The pack and arms turn with the
      // shoulders as weight transfers from one planted foot to the other.
      mat2 shoulder = turn(lurch - (lean + .21 * effort + .051 * stepAngle) * brace);
      p.xy = shoulder * (p.xy - vec2(0., .91)) + vec2(0., .91);
      n.xy = shoulder * n.xy;
      mat2 sway = turn((.054 * lift + weakLeg * favour * .16) * brace);
      p.yz = sway * (p.yz - vec2(.91, 0.)) + vec2(.91, 0.);
      n.yz = sway * n.yz;
      mat2 torso = turn((.141 * stepAngle - .25 * stagger) * brace);
      p.xz = torso * p.xz;
      n.xz = torso * n.xz;
      if (part > 2.5 && part < 3.5) {
        mat2 arm = turn(side * (.18 * collapse + .46 * fall));
        p.yz = arm * (p.yz - vec2(1.33, side * .27)) + vec2(1.33, side * .27);
        n.yz = arm * n.yz;
      }
    }
    p.y -= (.075 * stepAngle * stepAngle + .089 * favour + .061 * stagger) * brace;
    p.x -= .09 * stagger + .068 * shot;
    if (age > 0.) {
      // The body buckles, tips away and turns onto one shoulder. A short
      // secondary bounce dissipates while the contact patch stays grounded.
      mat2 tumble = turn(direction * 1.57 * fall);
      mat2 twist = turn(roll * (fall * 1.22 + collapse * .23));
      float rebound = .056 * max(0., sin(22. * (age - .8))) * step(.8, age) * (1. - smoothstep(.8, 1.1, age));
      p.y -= .85;
      p.xz = twist * p.xz;
      n.xz = twist * n.xz;
      p.xy = tumble * p.xy;
      n.xy = tumble * n.xy;
      p.x -= direction * .22 * fall;
      p.y += mix(.85, .267, fall) - .095 * collapse + rebound;
      p.z += roll * .23 * fall;
      if (part > 3.5) {
        // The carried silhouette drops separately, ending along the ground.
        float drop = smoothstep(.13, .61, age);
        vec3 landed = vec3(position.x - .36, .12 + (position.y - 1.31), position.z + .84 * direction);
        landed.xz = turn(1.99 * roll) * landed.xz;
        p = mix(p, landed, drop);
      }
    }
    p.y = max(.026, p.y);
  } else {
    // Stretch a soft-edged footprint under the settling coat.
    p.x = p.x * (1. + 1.49 * fall) - direction * .19 * fall;
    p.z += roll * .23 * fall;
  }

  mat4 world = mat4(world0, world1, world2, world3);
  vec3 norm = normalize(mat3(world) * n);
  vec3 sky = mix(vec3(.68, .69, .76), vec3(.49, .56, .71), dusk);
  float sun = max(0., dot(norm, normalize(vec3(-.85, 1., .5))));
  color = paint.rgb * (sky * (.8 + .31 * norm.y) + sun * mix(vec3(.67, .54, .4), vec3(.19, .16, .15), dusk));
  // Vary cloth and fresh snow on exposed shoulders, leaving faces alone.
  if (position.y < 1.49 && part < 3.5) {
    color *= .9 + .18 * variation;
    float snow = smoothstep(.61, .97, norm.y) * smoothstep(1.25, 1.46, position.y);
    color = mix(color, sky, snow * (.16 + .34 * variation));
  }
  color += vec3(.36, .141, .045) * (hit * hit + shot * shot * max(0., n.x));
  vec4 point = world * vec4(p, 1.);
  fade = smoothstep(5.5, 7., age);
  footprint = vec2(0.);
  if (part > 4.5) {
    footprint = position.xz / .47;
    color = mix(vec3(.265, .252, .246), vec3(.047, .067, .105), dusk);
  }
  if (part > 5.5) {
    // Stretch a second patch in the same direction as the yard shadows.
    vec2 axis = vec2(.85, -.5);
    point.xz = world3.xz + axis * (.83 + 1.01 * footprint.x) + vec2(.5, .85) * position.z;
    color = vec3(.385, .386, .432) + vec3(.1) * dot(footprint, footprint);
    fade += max(fall, dusk);
  }
  // The same stipple also softens boots and shadows at the far end of each road.
  color = throughSnow(color, point.xyz, clarity);
  fade = max(fade, 1. - smoothstep(0., .37, clarity));
  gl_Position = viewProjection * point;
}
