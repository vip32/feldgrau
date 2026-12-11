precision highp float;
varying vec3 pos;
varying vec3 norm;
varying vec4 surface;
uniform sampler2D shadows;
uniform sampler2D snow;
uniform float span;
uniform vec2 viewport;
uniform vec3 lamps[LAMP_COUNT];
uniform vec3 toEye;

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

// The red channel is the overhead height. The green channel sees the yard
// along the light direction. Soft contacts keep the small models grounded.
vec2 lighting(vec3 n) {
  vec2 occ = vec2(0.);
  vec2 p = pos.xz + n.xz*.19;
  vec2 light = pos.xz + vec2(.85,-.5)*pos.y;
  for(int i = 0; i < 8; i++) {
    float a = float(i)*2.39996;
    vec2 d = vec2(cos(a),sin(a));
    float radius = .14 + float(i)*.138;
    float h = texture2D(shadows,(p+d*radius)/span+.5).r*21.25;
    float shade = texture2D(shadows,(light+d*radius*.32)/span+.5).g*21.25;
    occ.x += smoothstep(.08,.35+radius,h-pos.y);
    occ.y += smoothstep(.15,.55,shade-pos.y);
  }
  return occ / 8.;
}
// Only surfaces below the shades receive light. A soft halo follows each
// bulb in screen space, clipped by the geometry between it and the eye.
float lamp(vec3 p) {
  float facing = dot(p,toEye);
  vec3 radial = p - facing * toEye;
  float halo = .6 * exp(-dot(radial,radial)*3.) * (1.-smoothstep(.0,.45,facing));
  float pool = max(0.,1.-length(p)/5.);
  return halo + pool*pool*(1.-smoothstep(.0,.28,p.y));
}
void main() {
  const vec3 fog = vec3(.37,.42,.49);
  float distanceToYard = length(pos.xz);
  if (distanceToYard > 69.) {
    gl_FragColor = vec4(fog,1.);
    return;
  }
  vec3 n = normalize(norm);
  vec2 uv = abs(n.y)>.62 ? pos.xz : vec2(abs(n.z)>.65 ? pos.x : pos.z,pos.y);
  float kind = surface.w;
  vec3 color = surface.rgb;
  float grain = hash(gl_FragCoord.xy)-.5;
  float dirt = noise(uv*1.6)*.5+noise(uv*.52)*.3+noise(uv*6.)*.2;
  if(kind>.5 && kind<1.5) {
    color=texture2D(snow,pos.xz/span+.5).rgb;
    color *= .77+.22*dirt+.14*noise(uv*.17)+.05*noise(uv*12.);
  } else if (kind>1.5 && kind<2.5) {
    vec2 brick = uv*vec2(1.95,4.6);
    brick.x += mod(floor(brick.y),2.)*.5;
    color *= .77+.38*hash(floor(brick));
    color += vec3(.075)*step(.89,max(fract(brick.x),fract(brick.y)));
  } else if (kind>2.5 && kind<3.5) {
    color *= .79+.33*hash(vec2(floor(uv.x*3.),0.));
    color *= 1.-step(.89,fract(uv.x*3.))*.3;
  } else if (kind>3.5 && kind<4.5) {
    float joint = step(.93,fract(uv.x*1.15));
    float cover = smoothstep(.19,.62,dirt+.2*noise(uv*vec2(3.,.4))-.12);
    color=mix(color*.47,color*.95,cover)*(1.-.33*joint);
  }
  vec2 occ = lighting(n);
  float sun = max(0.,dot(n,normalize(vec3(-.85,1.,.5))));
  color *= .82+.33*dirt;
  color *= vec3(.5,.57,.68)+n.y*.18+vec3(.33,.31,.29)*sun*(1.-occ.y);
  color *= (1.-.48*occ.x)*(1.-.18*occ.y);
  if(kind>5.5) color += vec3(.11,.12,.14)*pow(max(0.,n.y),5.)*(1.-occ.y);

  float glow = 0.;
  for (int i = 0; i < LAMP_COUNT; i++) glow += lamp(pos-lamps[i]);
  vec3 head = pos - vec3(-5.4,2.,0.);
  glow += max(0.,1.-length(head*vec3(.47,1.,1.))/3.3) * smoothstep(0.,1.,-head.x);
  color += vec3(1.,.55,.14)*glow*1.12;
  if(kind>4.5 && kind<5.5) color = surface.rgb;
  // Cool aerial perspective and subtle film grain.
  float mist = smoothstep(22.,69.,distanceToYard);
  vec2 edge = gl_FragCoord.xy/viewport-.5;
  color *= 1.01-.55*dot(edge,edge);
  gl_FragColor = vec4(mix(color+grain*.042, fog, mist),1.);
}
