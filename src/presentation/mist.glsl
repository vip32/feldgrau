// Fixed scenery, approaching formations and live units share the same winter air.
vec3 fogTint() {
  vec3 horizon = mix(vec3(.70,.685,.64), vec3(.104,.154,.236), dusk);
  return horizon + vec3(.28,.29,.31) * winter.x * winter.x * (.54 + .46 * dusk)
    - vec3(.045,.065,.09) * winter.z * dusk;
}

float yardMist(float distanceToYard) {
  float squall = winter.x * winter.x;
  float mist = smoothstep(19. - 10.*squall, 69. - 13.*squall, distanceToYard);
  return mist + (1.-mist)*squall*.095;
}

// Leave a dark silhouette first. Restore local colour and contrast nearer the road.
vec3 throughSnow(vec3 paintColor, vec3 point, float visible) {
  float detail = visible * (1. - .48 * winter.x * winter.x * (1. - visible));
  vec3 air = fogTint();
  vec3 silhouette = air * .39;
  vec3 subject = mix(silhouette, paintColor, smoothstep(.18, .92, detail));
  return mix(air, subject, (1. - yardMist(length(point.xz))) * smoothstep(0., .6, detail));
}
