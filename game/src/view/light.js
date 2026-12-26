// Sun, sky and haze. Everything that is drawn shares the numbers in U, so the haze in the distance always has the colour of the sky behind it.
import * as T from 'three';
const v = (...a) => new T.Vector3(...a);
/** sun: its direction. power: its colour and strength. haze and glow: the sky just above the horizon, away from the sun and towards it (the same numbers as in tools/sky.py). fog: how fast the distance fades. */
export const MOOD = {
  coast: { sun: v(.51, .559, -.653), power: v(5.2, 4.75, 4.0), haze: v(.62, .80, 1.02), glow: v(.60, .52, .38), fog: .00019, env: 1.0, exposure: .80, ground: v(.13, .14, .13), layer: null },
  valley: { sun: v(-.611, .407, -.679), power: v(6.3, 4.75, 2.9), haze: v(.94, .87, .80), glow: v(.95, .64, .30), fog: .00024, env: .98, exposure: .78, ground: v(.17, .15, .09), layer: null },
  pass: { sun: v(-.431, .182, -.884), power: v(8.4, 4.3, 1.9), haze: v(1.18, .66, .44), glow: v(1.45, .64, .20), fog: .00017, env: 1.05, exposure: .74, ground: v(.13, .12, .11), layer: [150, 11] }
};
export const U = { time: { value: 0 }, sun: { value: v(0, 1, 0) }, sunCol: { value: v(1, 1, 1) }, haze: { value: v(1, 1, 1) }, glow: { value: v(0, 0, 0) }, fog: { value: new T.Vector4(.0003, 0, 1, 0) }, noise: { value: null }, sky: { value: null }, wind: { value: 1 }, car: { value: v(0, 0, 0) }, road: { value: new T.Vector4(0, -1, 0, 0) }, shade: { value: new T.Vector4(0, 0, 0, 0) } };

// Haze, worked out before the picture is brought to the range of the screen (the library does it after).
T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFar;\n#endif';
T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFar = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif';
T.ShaderChunk.fog_fragment = '';
export const HAZE = `uniform vec3 uSun, uHaze, uGlow; uniform vec4 uFog;
vec3 hazeColor(vec3 d){ float a = max(dot(d, uSun), 0.); return uHaze + uGlow * (.55 * pow(a, 5.) + .9 * pow(a, 40.)); }
vec3 layer(vec3 c, vec3 far){ float L = length(far); vec3 d = far / max(L, .01);
  { // a layer of cloud: how much of it lies between the eye and the thing, and how it looks from above and from below
    float y0 = (cameraPosition.y - uFog.y) / uFog.z, dy = far.y / uFog.z, y1 = y0 + dy, mean = abs(dy) < .03 ? exp(-y0 * y0) : .8862 * (tanh(y1 * 1.2) - tanh(y0 * 1.2)) / dy, t = mix(.5, clamp(-y0 / (abs(dy) < .001 ? .001 : dy), 0., 1.), smoothstep(0., .8, abs(dy))); vec2 q = cameraPosition.xz + far.xz * t, go = vec2(uTime * .9, uTime * .35); float D = L * t, w = exp(-D * .0006);
    vec4 a = textureLod(uNoise, (q + go) * .00115, 0.), b = textureLod(uNoise, (q + go * 1.6) * .0047, D * .0009), e = textureLod(uNoise, (q + go * 1.6 + uSun.xz * 46.) * .0047, D * .0009), g = textureLod(uNoise, (q + go + uSun.xz * 150.) * .00115, 0.); float puff = a.r * .62 + b.r * .38, tau = mean * L * .020 * (.25 + 1.7 * puff), k = 1. - exp(-tau), lit = clamp(.5 + (puff - (g.r * .62 + e.r * .38)) * 3.2, 0., 1.);
    vec3 hz = hazeColor(d), top = mix(hz * vec3(.55, .56, .68), hz * vec3(1.16, 1.10, 1.04), lit); c = mix(c, mix(top, hz, clamp(1. - exp(-D * .00028), 0., 1.) * .8), k); }
  return c; }
vec3 addHaze(vec3 c, vec3 far){ float L = length(far); c = mix(c, hazeColor(far / max(L, .01)), clamp(1. - exp(-L * uFog.x * (1. + L * .00016)), 0., 1.)); return uFog.w > 0. ? layer(c, far) : c; }`;
T.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nvarying vec3 vFar;\n' + HAZE + '\n#endif';
T.ShaderChunk.opaque_fragment = T.ShaderChunk.opaque_fragment.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', '#ifdef USE_FOG\noutgoingLight = addHaze(outgoingLight, vFar);\n#endif\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );');

/** Gives a material the shared numbers, and room for changes to its shader: patch = { vert: [[from, to], …], frag: […], pars, uniforms, key }. */
export function dress(m, p = {}) {
  m.fog = p.fog !== false; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: U.time, uSun: U.sun, uSunCol: U.sunCol, uHaze: U.haze, uGlow: U.glow, uFog: U.fog, uNoise: U.noise, uSky: U.sky, uWind: U.wind, uCar: U.car, uRoad: U.road, uShade: U.shade }, p.uniforms || {});
    const pars = p.pars || '', own = 'uniform sampler2D uNoise; uniform vec3 uSunCol; uniform float uTime;\n'; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + pars + (p.vertPars || '')); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + own + pars + (p.fragPars || ''));
    for (const [a, b] of p.vert || []) { if (!s.vertexShader.includes(a)) throw new Error('No place for: ' + a); s.vertexShader = s.vertexShader.replace(a, () => b); } for (const [a, b] of p.frag || []) { if (!s.fragmentShader.includes(a)) throw new Error('No place for: ' + a); s.fragmentShader = s.fragmentShader.replace(a, () => b); }
  }; m.customProgramCacheKey = () => p.key || ''; return m;
}

// The panorama: brightness is packed so that clouds and the glow of the sun keep their strength.
export const PANO = `uniform sampler2D uSky; vec3 pano(vec3 d){ float el = asin(clamp(d.y, -1., 1.)); vec2 uv = vec2(atan(d.x, -d.z) / 6.2831853 + .5, pow(max(el + .035, 0.) / 1.606, .645161)); vec3 s = pow(textureLod(uSky, uv, 0.).rgb, vec3(2.2)); return s / max(vec3(1.) - s, vec3(.018)); }`;
export class Sky {
  constructor(gl, scene) {
    this.gl = gl; this.scene = scene; const mat = env => new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: !env, uniforms: { uSky: U.sky, uSun: U.sun, uSunCol: U.sunCol, uHaze: U.haze, uGlow: U.glow, uFog: U.fog, uTime: U.time, uNoise: U.noise, uGround: { value: v(.1, .1, .1) }, uEnv: { value: env ? 1 : 0 } },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); gl_Position = ' + (env ? 'p' : 'p.xyww') + '; }',
      fragmentShader: `varying vec3 vD; uniform sampler2D uNoise; uniform float uTime; ${PANO} ${HAZE} uniform vec3 uGround, uSunCol; uniform float uEnv; void main(){ vec3 d = normalize(vD), c = pano(vec3(d.x, max(d.y, .012), d.z)); float a = dot(d, uSun);
        if (uEnv > .5) { c = min(c, vec3(9.)); if (d.y < .06) { vec3 g = uGround * (.55 + .45 * smoothstep(-.9, -.02, d.y)) ; c = mix(g + hazeColor(d) * .16 * smoothstep(-.35, 0., d.y), c, smoothstep(-.03, .05, d.y)); } }
        else { c = mix(hazeColor(d), c, smoothstep(.0, .055, d.y)); float open = smoothstep(1.6, 3.2, dot(pano(uSun), vec3(.333))); c += uSunCol * 9. * open * smoothstep(.99985, .99996, a) + uSunCol * .16 * open * pow(max(a, 0.), 900.); if (uFog.w > 0.) c = layer(c, d * (d.y < 0. ? min(9000., 60. / max(-d.y, .001) + 400.) : 9000.)); }
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.dome = new T.Mesh(new T.SphereGeometry(1, 48, 24), mat(false)); this.dome.frustumCulled = false; this.dome.renderOrder = 10; scene.add(this.dome); // last of the solid things: only where nothing else is
    this.room = new T.Scene(); this.inside = new T.Mesh(new T.SphereGeometry(10, 48, 24), mat(true)); this.room.add(this.inside); this.pmrem = new T.PMREMGenerator(gl);
    this.light = new T.DirectionalLight(0xffffff, 1); scene.add(this.light, this.light.target); scene.fog = new T.FogExp2(0xffffff, .0003);
  }
  set(mood, texture) {
    const m = this.mood = MOOD[mood]; U.sun.value.copy(m.sun).normalize(); U.sunCol.value.copy(m.power); U.haze.value.copy(m.haze); U.glow.value.copy(m.glow); U.fog.value.set(m.fog, m.layer ? m.layer[0] : 0, m.layer ? m.layer[1] : 1, m.layer ? 1 : 0); texture.colorSpace = T.NoColorSpace; texture.wrapS = T.RepeatWrapping; texture.minFilter = texture.magFilter = T.LinearFilter; texture.generateMipmaps = false; texture.needsUpdate = true; U.sky.value = texture;
    this.light.color.setRGB(1, m.power.y / m.power.x, m.power.z / m.power.x); this.light.intensity = m.power.x * .92; this.inside.material.uniforms.uGround.value.copy(m.ground); this.env?.dispose(); const tone = this.gl.toneMapping; this.gl.toneMapping = T.NoToneMapping; this.env = this.pmrem.fromScene(this.room, .008, .1, 40); this.gl.toneMapping = tone; this.scene.environment = this.env.texture; this.scene.environmentIntensity = m.env; this.gl.toneMappingExposure = m.exposure;
  }
  /** Keeps the sun's shadows around one point; moves in whole pixels of the shadow, so that edges do not swim. */
  follow(p, size) { const L = this.light, s = U.sun.value, cam = L.shadow.camera, px = size * 2 / L.shadow.mapSize.x; if (cam.right !== size) { cam.left = cam.bottom = -size; cam.right = cam.top = size; cam.near = 10; cam.far = 420; cam.updateProjectionMatrix(); }
    const z = s, x = new T.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), a = Math.round(p.dot(x) / px) * px, b = Math.round(p.dot(y) / px) * px, c = p.dot(z); L.target.position.set(0, 0, 0).addScaledVector(x, a).addScaledVector(y, b).addScaledVector(z, c); L.position.copy(L.target.position).addScaledVector(s, 210); L.target.updateMatrixWorld(); L.updateMatrixWorld(); }
}
