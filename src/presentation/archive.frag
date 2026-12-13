precision highp float;
varying vec3 eyeNormal;
varying vec4 albedo;
varying vec2 felt;
uniform float finish;
uniform float archiveLight;

void main() {
  // A fixed photographic key at the top left and a pale highlight opposite.
  vec3 n = normalize(eyeNormal);
  vec3 key = normalize(vec3(-.72, .94, -.61));
  vec3 rim = normalize(vec3(.63, .76, .64));
  vec3 light = mix(vec3(1.,.836,.64),vec3(.76,.87,1.),archiveLight);
  vec3 shade = mix(vec3(.34,.32,.305),vec3(.60,.645,.71),n.y*.5+.5);
  vec3 diffuse = shade + light * (.92 * max(0.,dot(n,key)));
  vec3 color = albedo.rgb * diffuse + vec3(.24,.26,.27)*pow(max(0.,dot(n,rim)),3.);
  float tag = floor(albedo.w + .5);
  float shine = .066;
  if (finish < -.5 && tag == 30.) {
    // Drop a broad contact shadow on the felt only. Air groups have two soft pools.
    float falloff;
    if (finish < -2.5) {
      falloff = min(length(felt-vec2(.33,.45)),length(felt+vec2(.33,.45))) * 2.85;
    } else {
      vec2 ellipse = finish < -1.5 ? vec2(1.03,1.94) : vec2(1.34);
      falloff = length(felt*ellipse);
    }
    color *= mix(finish < -2.5 ? .47 : .23, 1., smoothstep(.16, 1.07, falloff));
  } else if (finish >= 0. && finish < .5) {
    // Vehicles use their own paint table for lamps, pennants, canvas and tracks.
    if (tag == 1. || tag == 2.) color = albedo.rgb * 1.1;
    if (tag == 4.) color = mix(color, albedo.rgb, .68);
    if (tag == 3. || tag == 6.) shine = .018;
  } else {
    if (tag == 5.) color = albedo.rgb * 1.14;
    if (tag == 8.) {
      color = mix(color,vec3(.55,.74,.85),.17+.27*abs(n.y));
      shine = .45;
    } else shine = tag == 6. ? .163 : .025;
  }
  color += shine * light * pow(max(0.,dot(n,normalize(key+vec3(0.,0.,-1.)))),15.);
  color += .023 * (fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))) - .5);
  gl_FragColor = vec4(color,1.);
}
