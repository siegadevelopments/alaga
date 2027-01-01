// The 3D part of the family circle. Loaded only in the browser, after the page is usable.
import {
  BackSide, Clock, Color, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene,
  ShaderMaterial, Shape, SphereGeometry, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';

export type Orb = { waiting: boolean };

const ORB_COLORS = ['#2f7d50', '#e0992f', '#c9607a', '#3f7f93', '#8a6bb0', '#b8652f'];
const RING_X = 2.5;
const RING_Z = 2.3;

// A slow, warm wash of color behind everything, with a ripple where the caregiver taps.
const skyVertex = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const skyFragment = `
  uniform float uTime; uniform vec2 uTap; uniform float uTapTime; uniform float uAspect;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    vec2 p = vec2(vUv.x * uAspect, vUv.y);
    float a = noise(p * 2.2 + vec2(uTime * 0.07, uTime * 0.03));
    float b = noise(p * 3.1 - vec2(uTime * 0.05, -uTime * 0.04) + a);
    vec3 color = mix(vec3(0.957, 0.965, 0.933), vec3(0.816, 0.902, 0.812), smoothstep(0.25, 0.85, a));
    color = mix(color, vec3(0.749, 0.878, 0.827), smoothstep(0.45, 0.95, b) * 0.7);
    color = mix(color, vec3(1.0, 0.925, 0.718), smoothstep(0.55, 1.0, noise(p * 1.6 - uTime * 0.04)) * 0.6);
    float since = uTime - uTapTime;
    float d = distance(p, vec2(uTap.x * uAspect, uTap.y));
    color += vec3(0.16) * exp(-since * 2.2) * smoothstep(0.06, 0.0, abs(d - since * 0.55));
    gl_FragColor = vec4(color, 1.0);
  }`;

// Glossy, softly breathing surfaces: brighter at the rim, as if lit from within.
const glowVertex = `
  uniform float uTime; uniform float uWobble;
  varying vec3 vNormal; varying vec3 vView;
  void main() {
    vec3 moved = position + normal * sin(uTime * 1.8 + position.y * 5.0 + position.x * 4.0) * uWobble;
    vec4 view = modelViewMatrix * vec4(moved, 1.0);
    vNormal = normalize(normalMatrix * normal); vView = -view.xyz;
    gl_Position = projectionMatrix * view;
  }`;
const glowFragment = `
  uniform vec3 uColor; uniform float uLift;
  varying vec3 vNormal; varying vec3 vView;
  void main() {
    vec3 n = normalize(vNormal), v = normalize(vView);
    float light = max(dot(n, normalize(vec3(-0.4, 0.7, 0.8))), 0.0);
    float rim = pow(1.0 - max(dot(n, v), 0.0), 2.0);
    float shine = pow(max(dot(reflect(-normalize(vec3(-0.4, 0.7, 0.8)), n), v), 0.0), 24.0);
    vec3 color = uColor * (0.62 + 0.5 * light + uLift) + vec3(1.0, 0.86, 0.72) * rim * 0.55 + vec3(shine * 0.45);
    gl_FragColor = vec4(color, 1.0);
  }`;

const glow = (color: string, wobble: number) =>
  new ShaderMaterial({
    vertexShader: glowVertex,
    fragmentShader: glowFragment,
    // The shader writes screen colors directly, so the color is not converted to linear light.
    uniforms: { uTime: { value: 0 }, uWobble: { value: wobble }, uLift: { value: 0 }, uColor: { value: new Color().setStyle(color, '') } },
  });

function heartGeometry() {
  const s = new Shape();
  s.moveTo(0, -0.9);
  s.bezierCurveTo(-0.35, -0.55, -1.1, -0.1, -1.1, 0.42);
  s.bezierCurveTo(-1.1, 1.05, -0.28, 1.15, 0, 0.55);
  s.bezierCurveTo(0.28, 1.15, 1.1, 1.05, 1.1, 0.42);
  s.bezierCurveTo(1.1, -0.1, 0.35, -0.55, 0, -0.9);
  const geometry = new ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.22, bevelSegments: 8, curveSegments: 32 });
  geometry.center();
  return geometry;
}

type Options = {
  canvas: HTMLCanvasElement;
  box: HTMLElement;
  // labels[0] sits on the heart; the rest follow the orbs in order.
  labels: HTMLElement[];
  orbs: Orb[];
};

export function startCircle({ canvas, box, labels, orbs }: Options) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 50);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const sky = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    vertexShader: skyVertex,
    fragmentShader: skyFragment,
    uniforms: { uTime: { value: 0 }, uTap: { value: new Vector2() }, uTapTime: { value: -10 }, uAspect: { value: 1 } },
    depthWrite: false,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  scene.add(sky);

  const heart = new Mesh(heartGeometry(), glow('#c4553a', 0.012));
  heart.position.y = 0.4;
  scene.add(heart);

  const ring = new Group();
  const path = new Mesh(new TorusGeometry(RING_X, 0.012, 6, 96), new MeshBasicMaterial({ color: 0x1f6b43, transparent: true, opacity: 0.22 }));
  path.rotation.x = Math.PI / 2;
  path.scale.y = RING_Z / RING_X;
  path.position.y = -0.35;
  scene.add(path, ring);

  const ball = new SphereGeometry(0.46, 40, 28);
  const halo = new SphereGeometry(0.61, 32, 20);
  const members = orbs.map((orb, i) => {
    const mesh = new Mesh(ball, glow(ORB_COLORS[i % ORB_COLORS.length]!, 0.014));
    // A gold halo marks someone with something to check. The label says it in words too.
    const aura = orb.waiting
      ? new Mesh(halo, new MeshBasicMaterial({ color: 0xe0992f, transparent: true, opacity: 0.3, side: BackSide, depthWrite: false }))
      : null;
    if (aura) mesh.add(aura);
    ring.add(mesh);
    return { mesh, aura, lift: 0 };
  });

  let spin = 0;
  let velocity = 0;
  let active = -1;
  let width = 1;
  let height = 1;

  const resize = () => {
    width = box.clientWidth;
    height = box.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Step back on narrow screens so the whole circle stays in view.
    const distance = Math.max(10.4, 11 / camera.aspect);
    // Look down on the circle, so those in front and behind don't hide each other.
    camera.position.set(0, distance * 0.52, distance * 0.854);
    camera.lookAt(0, -0.1, 0);
    camera.updateProjectionMatrix();
    sky.material.uniforms.uAspect!.value = camera.aspect;
  };

  const point = new Vector3();
  const place = (label: HTMLElement | undefined, at: Vector3, dy: number, depth: number) => {
    if (!label) return;
    point.copy(at).project(camera);
    const half = label.offsetWidth / 2;
    const x = Math.min(width - half - 4, Math.max(half + 4, (point.x * 0.5 + 0.5) * width));
    const y = Math.min(height - label.offsetHeight - 4, Math.max(4, (-point.y * 0.5 + 0.5) * height + dy));
    label.style.transform = `translate(${x - half}px, ${y}px)`;
    label.style.zIndex = String(100 + Math.round(depth * 10));
  };

  const clock = new Clock();
  let time = 0;
  const draw = () => {
    const step = Math.min(clock.getDelta(), 0.05);
    if (!reduced) time += step;
    spin += velocity;
    velocity *= 0.93;

    // Two soft beats, then rest.
    const beat = reduced ? 0 : Math.pow(Math.max(0, Math.sin(time * 2.4)), 12) + 0.6 * Math.pow(Math.max(0, Math.sin(time * 2.4 - 0.7)), 12);
    heart.scale.setScalar(0.85 + beat * 0.07 + (active === 0 ? 0.08 : 0));
    heart.rotation.y = reduced ? 0 : Math.sin(time * 0.5) * 0.45;
    heart.material.uniforms.uTime!.value = time;
    sky.material.uniforms.uTime!.value = time;
    place(labels[0], heart.position, -92, 2);

    members.forEach(({ mesh, aura }, i) => {
      // One member starts at the front right; others share the circle evenly.
      const angle = 0.75 + (i / members.length) * Math.PI * 2 + spin + (reduced ? 0 : Math.sin(time * 0.25) * 0.12);
      mesh.position.set(Math.cos(angle) * RING_X, -0.35 + (reduced ? 0 : Math.sin(time * 1.1 + i * 2) * 0.09), Math.sin(angle) * RING_Z);
      const member = members[i]!;
      member.lift += ((active === i + 1 ? 1 : 0) - member.lift) * (reduced ? 1 : 0.15);
      mesh.scale.setScalar(1 + member.lift * 0.22);
      mesh.material.uniforms.uTime!.value = time;
      mesh.material.uniforms.uLift!.value = member.lift * 0.18;
      aura?.scale.setScalar(reduced ? 1 : 1 + Math.sin(time * 1.6) * 0.07);
      place(labels[i + 1], mesh.position, 20, mesh.position.z);
    });
    renderer.render(scene, camera);
  };

  // Draws continuously only while visible, to spare the battery.
  let visible = true;
  let frame = 0;
  const loop = () => { draw(); frame = requestAnimationFrame(loop); };
  const sync = () => {
    cancelAnimationFrame(frame);
    if (reduced) draw();
    else if (visible && !document.hidden) loop();
  };
  const seen = new IntersectionObserver(([entry]) => { visible = entry!.isIntersecting; sync(); });
  const sized = new ResizeObserver(() => { resize(); draw(); });
  seen.observe(box);
  sized.observe(box);
  document.addEventListener('visibilitychange', sync);
  resize();
  draw();
  sync();

  return {
    turn(pixels: number) {
      velocity = reduced ? 0 : -pixels * 0.0025;
      spin -= pixels * 0.008;
      if (reduced) draw();
    },
    ripple(x: number, y: number) {
      if (reduced) return;
      sky.material.uniforms.uTap!.value.set(x / width, 1 - y / height);
      sky.material.uniforms.uTapTime!.value = time;
    },
    highlight(index: number) {
      active = index;
      if (reduced) draw();
    },
    stop() {
      cancelAnimationFrame(frame);
      seen.disconnect();
      sized.disconnect();
      document.removeEventListener('visibilitychange', sync);
      scene.traverse((item) => {
        if (item instanceof Mesh) { item.geometry.dispose(); (item.material as ShaderMaterial).dispose(); }
      });
      renderer.dispose();
    },
  };
}
