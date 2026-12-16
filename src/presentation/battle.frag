precision highp float;
varying vec2 local;
varying vec4 tint;
varying vec3 shape;
varying float groundClearance;
uniform float dusk;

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
  float kind = shape.x, age = shape.y;
  vec3 color = tint.rgb;
  float density = 1.;
  float r = dot(local,local);
  if (kind > 3.5 && kind < 4.5) {
    // Bright leading edge and a fading tail with a coloured halo.
    float crossSection = abs(local.y);
    float head = local.x * .5 + .5;
    float core = 1. - smoothstep(.08,.38,crossSection);
    density = (1. - crossSection) * (.44 + .56*head) + core*.55;
    color = mix(color, vec3(1.,.992,.81), core * (.32 + .61*head));
  } else if (kind > 4.5 && kind < 5.5) {
    // A charcoal silhouette against snow, a warm band and cool rim over dark roofs.
    float edge = abs(local.y);
    float x = local.x;
    float body = length(vec2(max(0., x-.57)*1.82, edge)) - (.68 + .86*min(0.,x+.12));
    float tail = max(edge - (.92 - .67*smoothstep(-.81,-.43,x)), (x+.41)*2.);
    float profile = max(min(body,tail), (-.94-x)*2.);
    float ink = 1. - smoothstep(-.04,.07,profile);
    float metal = 1. - smoothstep(.02,.31,abs(local.y-.28));
    color += vec3(.23,.26,.29)*metal + .12*local.y;
    color = mix(color,vec3(.11,.12,.13),step(x,-.54)*step(.12,edge));
    color = mix(color,vec3(1.,.70,.22)+.34*local.y,1.-smoothstep(.064,.12,abs(x-.37)));
    color = mix(color,vec3(.93,.92,.82),smoothstep(-.14,-.025,profile)*(.63+.22*dusk));
    float wake = smoothstep(-3.,-1.,x) * (1.-smoothstep(-1.,-.76,x));
    float wakeWidth = .15 + .16 * max(0.,-x);
    wake *= (1.-smoothstep(0.,wakeWidth,edge)) * smoothstep(0.,.2,age);
    color = mix(vec3(.91,.88,.77), color, ink);
    density = max(ink,wake*.81);
  } else if (kind > 8.5 && kind < 9.5) {
    float reach = .5 + local.x * .5;
    float beam = 1. - smoothstep(.44,1.,abs(local.y));
    density = beam * (1.-reach) * (1.-.52*reach);
    color += vec3(.08,.13,.19) * (1.-reach);
  } else if (r > 1.) {
    discard;
  } else if (kind < .5 || (kind > 5.5 && kind < 6.5)) {
    density = (1.-r)*(1.-r)*(1.-r);
    color += vec3(.12,.25,.13)*density;
  } else if (kind < 1.5) {
    float crossLight = exp(-13. * min(abs(local.x),abs(local.y)));
    density = (1. - r) * (1.35 * crossLight + 2. * exp(-6. * r));
    color = mix(color, vec3(1.,1.,.89), smoothstep(.1,1.8,density));
  } else if (kind > 9.5) {
    vec2 p = local*5.7 + mod(shape.z, 133.);
    float grit = .68*noise(p) + .32*noise(p*6.);
    float radius = sqrt(r) + .3 * (grit-.5);
    float lip = smoothstep(.37,.57,radius) * (1.-smoothstep(.59,.79,radius));
    color += lip * vec3(.36,.33,.31) * (.44 + grit + local.y*.51);
    color *= mix(vec3(1.),vec3(.41,.44,.6),dusk);
    density = (1.-smoothstep(.64,.93,radius)) * (.76+.36*grit);
    density = max(density, step(.76,grit) * (1.-smoothstep(.88,1.,r)));
  } else if (kind > 7.5) {
    // A continuous boundary conveys the fixed area. The inner ring closes as time runs out.
    float distance = sqrt(r);
    float angular = atan(local.y, local.x);
    float edge = abs(distance - .965);
    float dots = smoothstep(-.3,-.05,cos(angular*28.));
    float progress = abs(distance - .88 * (1.-age));
    float boundary = 1. - smoothstep(.008,.015,edge);
    float warning = (1. - smoothstep(.006,.015,progress)) * dots;
    color = mix(vec3(.27,.075,.04), mix(color,vec3(1.,.77,.35),dots), max(warning,boundary));
    density = max(1. - smoothstep(.018,.032,edge), .91 * warning) + .07 * (1.-distance);
  } else {
    // Several frequencies of animated noise break up both the fire and smoke silhouettes.
    vec2 p = local*2.35 + vec2(shape.z*.71,shape.z*1.41) - age*vec2(1.1,2.4);
    float eddy = .55*noise(p) + .28*noise(p*2.5) + .17*noise(p*6.);
    float mass = eddy*1.32 + .13 - r;
    density = smoothstep(.015,.66,mass)*(1.-r*.55);
    if (kind < 2.5) {
      color *= (.94 + .24*local.y + .47*(eddy-.5)) * mix(vec3(1.),vec3(.68,.75,.91),dusk);
    } else if (kind < 3.5) {
      float heat = mass - .75*age;
      color = mix(vec3(.76,.11,.015),color,smoothstep(.04,.33,heat));
      color = mix(color,vec3(1.,1.,.79),smoothstep(.24,.81,heat));
    }
  }
  float softEdge = smoothstep(0.,.32,groundClearance);
  gl_FragColor = vec4(color, min(1.,density*tint.a)*softEdge);
}
