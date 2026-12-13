import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { pitchClassHue, type AudioFrame } from "./bands";

export type VisualMode = "orb" | "ring" | "particles";

export const MODES: { id: VisualMode; label: string }[] = [
  { id: "orb", label: "Orbe" },
  { id: "ring", label: "Anillo" },
  { id: "particles", label: "Partículas" },
];

interface ModeView {
  group: THREE.Group;
  update(frame: AudioFrame, t: number, color: THREE.Color): void;
  dispose(): void;
}

/* ---------- Orbe: esfera que se deforma con los graves ---------- */

const ORB_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uBass;
  uniform float uTreble;
  varying vec3 vNormal;
  varying float vDisp;

  float wave(vec3 p, float f, float t) {
    return sin(p.x * f + t) * sin(p.y * f * 1.1 + t * 1.3) * sin(p.z * f * 0.9 + t * 0.7);
  }

  void main() {
    float d = wave(position, 2.2, uTime * 0.8) * (0.08 + uBass * 0.55)
            + wave(position, 7.0, uTime * 2.5) * uTreble * 0.12;
    vDisp = d;
    vNormal = normalize(normalMatrix * normal);
    vec3 displaced = position + normal * d;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

const ORB_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uLevel;
  varying vec3 vNormal;
  varying float vDisp;

  void main() {
    float fresnel = pow(1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.0);
    vec3 base = uColor * (0.25 + vDisp * 1.5 + uLevel * 0.6);
    gl_FragColor = vec4(base + fresnel * uColor * 1.4, 1.0);
  }
`;

function createOrb(): ModeView {
  const geometry = new THREE.IcosahedronGeometry(1.35, 48);
  const material = new THREE.ShaderMaterial({
    vertexShader: ORB_VERTEX,
    fragmentShader: ORB_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uBass: { value: 0 },
      uTreble: { value: 0 },
      uLevel: { value: 0 },
      uColor: { value: new THREE.Color() },
    },
  });
  const mesh = new THREE.Mesh(geometry, material);
  const wire = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.9, 2)),
    new THREE.LineBasicMaterial({ transparent: true, opacity: 0.12 }),
  );
  const group = new THREE.Group();
  group.add(mesh, wire);
  return {
    group,
    update(frame, t, color) {
      material.uniforms.uTime.value = t;
      material.uniforms.uBass.value = frame.bass;
      material.uniforms.uTreble.value = frame.treble;
      material.uniforms.uLevel.value = frame.level;
      (material.uniforms.uColor.value as THREE.Color).copy(color);
      mesh.rotation.y = t * 0.15 + frame.mid * 0.5;
      mesh.rotation.x = t * 0.07;
      wire.rotation.y = -t * 0.05;
      wire.scale.setScalar(1 + frame.bass * 0.25);
      (wire.material as THREE.LineBasicMaterial).color.copy(color);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      wire.geometry.dispose();
      (wire.material as THREE.Material).dispose();
    },
  };
}

/* ---------- Anillo: barras del espectro alrededor de un círculo ---------- */

function createRing(barCount: number): ModeView {
  const geometry = new THREE.BoxGeometry(0.06, 1, 0.06);
  geometry.translate(0, 0.5, 0);
  const material = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const bars = new THREE.InstancedMesh(geometry, material, barCount * 2);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const core = new THREE.Mesh(
    new THREE.CircleGeometry(0.9, 64),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.25 }),
  );
  const group = new THREE.Group();
  group.add(bars, core);
  return {
    group,
    update(frame, t, color) {
      const total = barCount * 2;
      for (let i = 0; i < total; i++) {
        // Espejo: los graves arriba, simétricos a ambos lados.
        const k = i < barCount ? i : total - 1 - i;
        const v = frame.bars[k] ?? 0;
        const angle = (i / total) * Math.PI * 2;
        dummy.position.set(Math.sin(angle) * 1.2, Math.cos(angle) * 1.2, 0);
        dummy.rotation.set(0, 0, -angle);
        dummy.scale.set(1, 0.05 + v * 1.6, 1);
        dummy.updateMatrix();
        bars.setMatrixAt(i, dummy.matrix);
        tint.copy(color).offsetHSL((k / barCount) * 0.15, 0, v * 0.25);
        bars.setColorAt(i, tint);
      }
      bars.instanceMatrix.needsUpdate = true;
      if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
      group.rotation.z = t * 0.05;
      core.scale.setScalar(1 + frame.bass * 0.35);
      (core.material as THREE.MeshBasicMaterial).color.copy(color);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      core.geometry.dispose();
      (core.material as THREE.Material).dispose();
    },
  };
}

/* ---------- Partículas: una nube que respira con la música ---------- */

function createParticles(): ModeView {
  const count = 5000;
  const positions = new Float32Array(count * 3);
  const base = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    // Puntos repartidos en una capa esférica.
    const u = Math.random() * 2 - 1;
    const phi = Math.random() * Math.PI * 2;
    const r = 1.2 + Math.random() * 0.9;
    const s = Math.sqrt(1 - u * u);
    base.set([r * s * Math.cos(phi), r * u, r * s * Math.sin(phi)], i * 3);
  }
  positions.set(base);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    size: 0.025,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const points = new THREE.Points(geometry, material);
  const group = new THREE.Group();
  group.add(points);
  return {
    group,
    update(frame, t, color) {
      const pulse = 1 + frame.bass * 0.6;
      for (let i = 0; i < count; i++) {
        const j = i * 3;
        const wobble = 1 + Math.sin(t * 2 + i * 0.37) * frame.treble * 0.15;
        positions[j] = base[j] * pulse * wobble;
        positions[j + 1] = base[j + 1] * pulse * wobble;
        positions[j + 2] = base[j + 2] * pulse * wobble;
      }
      geometry.attributes.position.needsUpdate = true;
      points.rotation.y += 0.002 + frame.mid * 0.02;
      points.rotation.x = Math.sin(t * 0.1) * 0.3;
      material.size = 0.02 + frame.level * 0.04;
      material.color.copy(color);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/* ---------- Escena ---------- */

export interface Visualizer {
  setMode(mode: VisualMode): void;
  render(frame: AudioFrame, t: number): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

export function createVisualizer(canvas: HTMLCanvasElement, barCount: number): Visualizer {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 0, 5.5);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.9, 0.6, 0.15);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let view: ModeView | null = null;
  const color = new THREE.Color("#e8b46a");
  const target = new THREE.Color("#e8b46a");
  const idle = new THREE.Color("#e8b46a");

  const setMode = (mode: VisualMode) => {
    if (view) {
      scene.remove(view.group);
      view.dispose();
    }
    view = mode === "orb" ? createOrb() : mode === "ring" ? createRing(barCount) : createParticles();
    scene.add(view.group);
  };

  return {
    setMode,
    render(frame, t) {
      if (frame.pitchClass !== null) target.setHSL(pitchClassHue(frame.pitchClass) / 360, 0.75, 0.6);
      else target.copy(idle);
      color.lerp(target, 0.06);
      bloom.strength = 0.6 + frame.level * 1.2;
      view?.update(frame, t, color);
      composer.render();
    },
    resize(width, height) {
      renderer.setSize(width, height, false);
      composer.setSize(width, height);
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
    },
    dispose() {
      view?.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
}
