precision highp float;
attribute vec3 position;
attribute vec3 normal;
attribute vec4 paint;
uniform mat4 worldViewProjection;
uniform mat4 world;
uniform float trainOffset;
uniform vec4 winter;
uniform vec4 station;
uniform vec4 walkers[5];
uniform vec4 lamps[LAMP_COUNT];
uniform vec3 semaphore;
uniform float breeze;
varying float localX;
varying vec3 pos;
varying vec3 norm;
varying vec4 surface;

mat2 rotation(float angle) {
  return mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
}

void main(){
  vec3 p = position;
  norm = normal;
  surface = paint;
  if (paint.w < 0. && trainOffset != 0.) {
    // Roll by distance / radius. All four crankpins drive the same rod.
    mat2 roll = rotation(-trainOffset / .69);
    if (paint.w < -1.5) {
      vec2 axle = vec2(paint.w + 10., .957);
      p.xy = axle + roll * (p.xy - axle);
      norm.xy = roll * normal.xy;
    } else {
      vec2 pin = vec2(0., -.18);
      p.xy += roll * pin - pin;
    }
  } else if (paint.w > 14.5) {
    // The following tags are all vertices of rigid scenery, except the
    // flexible cable spans, pennant and the walking figures' coat hems.
    surface.w = 0.;
    if (paint.w < 15.5) {
      float sag = clamp((6. - p.y) * 1.37, 0., 1.);
      p.z += sag * (.12 + .2 * winter.x) * sin(breeze * 2.3 + p.x * .17);
    } else if (paint.w < 16.5) {
      mat2 swing = rotation(-.73 * station.z);
      p.xy = semaphore.xy + swing * (p.xy - semaphore.xy);
      norm.xy = swing * normal.xy;
    } else if (paint.w < 17.5) {
      float t = clamp((p.x - 23.78) * .54, 0., 1.);
      p.z += t * (.16 + .26 * winter.x) * sin(5. * breeze - t * 7.);
      p.y += t * .1 * sin(3. * breeze - t * 5.);
    } else if (paint.w < 19.5) {
      bool stop = paint.w < 18.5;
      float lit = stop ? 1. - station.z : station.z;
      surface.rgb = mix(vec3(.12), stop ? vec3(1.,.165,.05) : vec3(.32,1.,.65),lit);
      surface.w = 5.;
    } else if (paint.w < 29.5) {
      vec4 actor = walkers[int(paint.w - 19.5)];
      if (actor.y < 0.) {
        gl_Position = vec4(2.,2.,2.,1.);
        return;
      }
      float knee = 1. - smoothstep(.1,.86,p.y);
      float side = sign(p.x);
      float arm = smoothstep(.22,.35,abs(p.x)) * (1.-smoothstep(.85,1.44,p.y));
      // A hunched, longer stride as conditions worsen. The clock still
      // brings the last passenger to the train on the same tick.
      float urgency = smoothstep(1.,3.,station.x);
      float stride = actor.w * side * (1. + urgency * .3);
      p.z -= urgency * .14 * smoothstep(.72,1.8,p.y);
      p.z += stride * (.13 * arm - .22 * knee);
      p.y += .895 + .028 * abs(stride) + .11 * knee * max(0.,stride);
      mat2 face = rotation(actor.z);
      p.xz = face * p.xz + actor.xy;
      norm.xz = face * norm.xz;
    } else {
      float gain = lamps[int(paint.w - 29.5)].w;
      surface.rgb *= gain;
      surface.w = 7.;
    }
  }
  localX = p.x;
  gl_Position = worldViewProjection * vec4(p,1.);
  pos = (world * vec4(p,1.)).xyz;
}
