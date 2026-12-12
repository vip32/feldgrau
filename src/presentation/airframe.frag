precision highp float;
varying vec3 local;
varying vec3 norm;
varying vec4 surface;
uniform float dusk;
uniform vec3 toEye;
void main() {
  vec3 n = normalize(norm);
  float glare = 1. - clamp(dot(n, toEye), 0., 1.);
  float sky = clamp(.5 + .5*n.y, 0., 1.);
  float sun = max(0., dot(n, normalize(vec3(-.85, 1., .5))));
  vec3 fill = mix(vec3(.79,.81,.82), vec3(.38,.47,.63), dusk) * (.43 + sky*.63);
  vec3 warm = mix(vec3(.66,.53,.42), vec3(.16,.18,.23), dusk) * sun;
  vec3 color = surface.rgb * (fill + warm);
  float rim = glare * glare * glare;
  // Sky reflections and the canopy glint stay separate from the lamp light below.
  color += vec3(.49,.59,.7) * (rim*.55 + .07*sky);
  if (surface.w > 5.5 && surface.w < 6.5) {
    // Narrow panel joins with worn, reflective edges in the cold skylight.
    float joint = abs(fract((abs(local.z) > .87 ? local.z : local.x) * .93) - .5);
    float width = max(.025, fwidth(joint));
    color *= .79 + .21 * smoothstep(0.,width,joint);
    color += vec3(.041,.045,.052)*max(0.,1. - abs(joint - width)/width)*sky;
    color += vec3(.06,.069,.083)*pow(sky,5.)*dusk;
  }
  if (surface.w > 7.5) {
    vec3 glass = mix(vec3(.10,.16,.19),vec3(.70,.82,.89),smoothstep(.2,1.,n.y));
    color = mix(color, glass, .68) + rim * .2;
  }
  float grain = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  color += .035*(grain-.5) + .008*sin(local.z*123. + local.x*121.);
  gl_FragColor = vec4(color,1.);
}
