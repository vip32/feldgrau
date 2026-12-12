precision highp float;
varying vec3 pos;
varying vec3 norm;
varying vec4 surface;
uniform sampler2D shadows;
uniform sampler2D snow;
uniform float span;
uniform float trainOffset;
varying float localX;
uniform vec2 viewport;
uniform vec4 lamps[LAMP_COUNT];
uniform vec4 winter;
uniform vec4 station;
uniform vec3 brazier;
uniform vec3 toEye;
uniform float dusk;
uniform float lampPower;
uniform float blackout;
uniform float workshopLights;
uniform float samples;
uniform vec2 flightAxis;
uniform vec3 lead;
uniform vec3 wing;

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
    if (float(i) >= samples) break;
    float a = float(i)*2.39996;
    vec2 d = vec2(cos(a),sin(a));
    float radius = .16 + float(i)*.85/(samples-1.);
    vec2 above = (p+d*radius)/span+.5;
    vec2 sun = (light+d*radius*.32)/span+.5;
    vec4 vertical = texture2D(shadows,above);
    vec4 angled = texture2D(shadows,sun);
    // The moving train occupies blue and alpha. At rest both lookups are shared.
    vec2 train = vec2(vertical.b, angled.a);
    if (trainOffset != 0.) {
      // Only sample within the shifted consist, so its shadow cannot wrap
      // back into the opposite end of the yard when the train leaves.
      train = vec2(0.);
      if (abs(pos.z) < 7. && abs(pos.x - trainOffset - 10.) < 22.) {
        vec2 shift = vec2(trainOffset / span, 0.);
        train = vec2(texture2D(shadows,above-shift).b,texture2D(shadows,sun-shift).a);
      }
    }
    float h = max(vertical.r, train.x)*21.25;
    float shade = max(angled.g, train.y)*21.25;
    occ.x += smoothstep(.08,.35+radius,h-pos.y);
    occ.y += smoothstep(.15,.55,shade-pos.y);
  }
  return occ / samples;
}

// Project a soft silhouette onto the surface below each passing aircraft.
float shadowOf(vec3 plane) {
  vec2 p = pos.xz - plane.xz - vec2(.85,-.5)*(plane.y-pos.y)*mix(1.,.28,dusk);
  if (dot(p,p) > 76.) return 0.;
  vec2 d = vec2(dot(p,flightAxis),dot(p,vec2(-flightAxis.y,flightAxis.x)));
  if (samples < 3.) return 1.-smoothstep(.15,1.,length(d*vec2(.21,.14)));
  float span = length((d+vec2(.45,0.))*vec2(.45,.136));
  float centre = length(d*vec2(.173,.59));
  float tail = length((d-vec2(4.,0.))*vec2(.82,.34));
  return 1.-smoothstep(.32,1.12,min(min(centre,span),tail));
}
// Warm light spreads below the shade, falling off along the platform and
// catching the faces of the brickwork, barrels and winter coats.
float lamp(vec3 p, vec3 n) {
  float d2 = dot(p,p);
  if (d2 > 43. || p.y > .18) return 0.;
  float incidence = max(0., dot(-p,n) * inversesqrt(d2 + .01));
  float pool = (1. - smoothstep(1.,43.,d2)) / (1. + d2 * .22);
  return pool * (.29 + .94 * incidence) * (1.-smoothstep(-.4,.18,p.y));
}
void main() {
  vec3 fog = mix(vec3(.70,.685,.64),vec3(.104,.154,.236),dusk);
  float night = winter.z * dusk;
  float squall = winter.x * winter.x;
  fog += vec3(.28,.29,.31) * squall * (.54 + .46 * dusk) - vec3(.045,.065,.09) * night;
  float distanceToYard = length(pos.xz);
  if (distanceToYard > 69.) {
    gl_FragColor = vec4(fog,1.);
    return;
  }
  vec3 n = normalize(norm);
  vec2 uv = abs(n.y)>.62 ? vec2(localX,pos.z) : vec2(abs(n.z)>.65 ? localX : pos.z,pos.y);
  float kind = surface.w;
  vec3 color = surface.rgb;
  float grain = hash(gl_FragCoord.xy)-.5;
  float dirt = noise(uv*1.6)*.48+noise(uv*.52)*.32+noise(uv*6.)*.2;
  if(kind>.5 && kind<1.5) {
    color=texture2D(snow,pos.xz/span+.5).rgb;
    color *= .77+.18*dirt+.17*noise(uv*.17)+.05*noise(uv*12.);
    color = mix(color, vec3(.72,.76,.8), winter.y * .19 * smoothstep(.25,.68,dirt));
  } else if (kind>1.5 && kind<2.5) {
    vec2 brick = uv*vec2(1.95,4.6);
    brick.x += mod(floor(brick.y),2.)*.5;
    color *= .73+.46*hash(floor(brick));
    color += vec3(.085)*step(.89,max(fract(brick.x),fract(brick.y)));
    // Broken plaster over brick, with soot in seams and damp rising from below.
    float coat = smoothstep(.44,.55,dirt+.13*noise(uv*vec2(4.,.45)));
    color = mix(color, vec3(.54,.51,.46), .44 * coat);
    color *= .64+.36*smoothstep(.15,1.65,pos.y+dirt*.55);
  } else if (kind>2.5 && kind<3.5) {
    color *= .79+.33*hash(vec2(floor(uv.x*3.),0.));
    color *= 1.-step(.89,fract(uv.x*3.))*.3;
    color *= .83+.28*noise(uv*vec2(8.,.61));
  } else if (kind>3.5 && kind<4.5) {
    float joint = step(.93,fract(uv.x*1.15));
    float cover = smoothstep(.34,.62,dirt+.24*noise(uv*vec2(5.,.53))-.09);
    color=mix(color*vec3(.48,.44,.42),color,cover)*(1.-.29*joint);
    color = mix(color, vec3(.79,.83,.88), winter.y * .43 * smoothstep(.18,.7,dirt) * max(0.,n.y));
  }
  vec2 occ = lighting(n);
  float sun = max(0.,dot(n,normalize(vec3(-.85,1.,.5))));
  color *= .8+.37*dirt;
  // Direct winter sun leaves the yard at dusk. Keep skylight on the snow
  // and a little reflected light on vertical faces to preserve silhouettes.
  vec3 sky = mix(vec3(.59,.62,.69),vec3(.251,.339,.474),dusk);
  sky -= night * vec3(.077,.085,.068);
  vec3 sunlight = vec3(.92,.693,.423) * (1. - dusk) * sun * (1.-occ.y);
  color *= sky + n.y*mix(.14,.08,dusk) + sunlight;
  color *= (1.-.55*occ.x)*(1.-mix(.19,.035,dusk)*occ.y);
  if(kind>5.5 && kind<6.5) {
    float rim = pow(1.-clamp(dot(toEye,n),0.,1.),3.);
    color += vec3(.105,.121,.156)*(pow(max(0.,n.y),5.)+.52*rim)*(1.-occ.y);
    if(samples > 6.) color += vec3(.19,.21,.23) * pow(max(0.,dot(reflect(-toEye,n),normalize(vec3(-.85,1.,.5)))),18.);
  }
  if (dot(flightAxis,flightAxis) > .5) {
    color *= 1.-mix(.47,.27,dusk)*max(shadowOf(lead),shadowOf(wing));
  }

  // Soften the brightest sunlit snow before adding the lamp highlights.
  color -= .6 * max(color - .86, 0.);
  float glow = 0.;
  if (lampPower > 0.) {
    for (int i = 0; i < LAMP_COUNT; i++) glow += lamp(pos-lamps[i].xyz,n) * lamps[i].w;
    glow *= 1.65 * lampPower;
  }
  vec3 head = pos - vec3(trainOffset-5.4,2.47,0.);
  float beam = length(vec2(head.z,head.y-.31*head.x));
  glow += (1.-smoothstep(.1, .41+.28*abs(head.x), beam))
    * smoothstep(0.,1.,-head.x) * (1.-smoothstep(4.,11.,-head.x)) * mix(.12,1.,dusk) * (1.-blackout)
    * (1.-step(4.,station.x));
  color += vec3(1.,.552,.183)*glow;
  if (station.x == 3. && pos.z > 0. && pos.z < 5.) {
    float dx = min(abs(pos.x+15.),min(abs(pos.x+.5),abs(pos.x-11.)));
    vec3 lampDelta = vec3(dx,pos.y-1.71,pos.z-2.41);
    color += vec3(.84,.103,.022)*(1.-smoothstep(.2,8.,dot(lampDelta,lampDelta)))*station.y*(1.-blackout);
  }
  vec3 coal = pos - brazier;
  float warmth = 1. - smoothstep(.1,6.25,dot(coal,coal));
  color += vec3(.54,.207,.048)*warmth*(.28+max(0.,dot(-coal,n)))*mix(.35,1.,dusk);
  if(kind>4.5 && kind<5.5) color = surface.rgb * mix(.91,1.12,dusk) * mix(1.,.28,blackout);
  if (station.x == 4. && abs(pos.z) < 1.8) color *= .37;
  if(kind>6.5) {
    // Surface 7 follows the street lamps. Higher values number the workshop circuits.
    float lit = kind < 7.5 ? lampPower : step(kind - 7., workshopLights) * (1.-blackout);
    if (station.x >= 2. && pos.z > 5. && pos.z < 11.) lit *= station.x == 2. ? station.y : .08;
    if (station.x == 4.) lit = 0.;
    color = mix(vec3(.207,.256,.294),surface.rgb * 1.16,lit);
  }
  // Cool aerial perspective and subtle film grain.
  float mist = smoothstep(19. - 10.*squall,69. - 13.*squall,distanceToYard);
  mist += (1.-mist)*squall*.095;
  // Soft single glow beyond the factory wall, away from the playable roads.
  float skyline = smoothstep(23.,44.,pos.z) * (1.-smoothstep(44.,68.,distanceToYard));
  color += vec3(.65,.27,.11) * skyline * winter.w;
  if (samples > 2.) mist += .13*mist*(1.-mist)*(1.-smoothstep(0.,8.,pos.y))*dirt;
  vec2 edge = gl_FragCoord.xy/viewport-.5;
  color *= 1.01-.55*dot(edge,edge);
  gl_FragColor = vec4(mix(color+grain*.031, fog, mist),1.);
}
