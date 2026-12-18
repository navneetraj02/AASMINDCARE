import * as THREE from 'three';

/**
 * Lightweight animated 3D hero backdrop sitting seamlessly behind the transparent
 * Sketchfab 3D brain embed: silky lavender flowing waves, circular aura halo,
 * and floating glossy pearl-lavender spheres matching the mockup strictly.
 */
export function initHeroBackdrop(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'default',
    });
  } catch (err) {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
  camera.position.set(0, 0.08, 6.0);

  const timeUniform = { value: 0 };

  // Circular soft ambient aura halo centered right behind the Sketchfab brain
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 8.5),
    new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float d = length(p);
          float glow = exp(-d * d * 4.4) * smoothstep(0.96, 0.35, d);
          vec3 col = mix(vec3(0.66, 0.54, 0.98), vec3(0.96, 0.93, 1.0), glow * 0.55);
          gl_FragColor = vec4(col, glow * 0.48);
        }
      `,
      transparent: true,
      depthWrite: false,
    })
  );
  halo.position.set(0, 0.06, -2.5);
  scene.add(halo);

  // Flowing translucent silky lavender ribbon waves
  const ribbonConfigs = [
    { yOffset: -0.06, zOffset: -3.5, width: 1.55, amp: 0.54, freq: 0.38, phase: 0.0, opacity: 0.48, tint: [0.76, 0.66, 0.98] },
    { yOffset: -0.26, zOffset: -4.2, width: 2.25, amp: 0.70, freq: 0.30, phase: 1.4, opacity: 0.36, tint: [0.86, 0.80, 1.0] },
    { yOffset: 0.16, zOffset: -3.1, width: 0.92, amp: 0.42, freq: 0.46, phase: 2.8, opacity: 0.38, tint: [0.68, 0.58, 0.96] },
  ];

  ribbonConfigs.forEach((cfg) => {
    const geo = new THREE.PlaneGeometry(34, cfg.width, 120, 10);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: timeUniform,
        uAmp: { value: cfg.amp },
        uFreq: { value: cfg.freq },
        uPhase: { value: cfg.phase },
        uOpacity: { value: cfg.opacity },
        uTint: { value: new THREE.Color(...cfg.tint) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uAmp;
        uniform float uFreq;
        uniform float uPhase;
        varying vec2 vUv;
        varying float vWave;
        void main() {
          vUv = uv;
          vec3 p = position;
          float wave1 = sin(p.x * uFreq + uTime * 0.52 + uPhase);
          float wave2 = cos(p.x * (uFreq * 0.56) - uTime * 0.36 + p.y * 0.85 + uPhase);
          p.y += wave1 * uAmp + wave2 * (uAmp * 0.34);
          p.z += sin(p.x * 0.35 + uPhase) * 0.25;
          vWave = 0.5 + 0.5 * wave1;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        uniform vec3 uTint;
        varying vec2 vUv;
        varying float vWave;
        void main() {
          float edgeY = sin(vUv.y * 3.14159265);
          float rimLine = pow(abs(vUv.y * 2.0 - 1.0), 4.0) * smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
          float silk = pow(edgeY, 0.65) * (0.48 + 0.52 * (0.65 + 0.35 * sin(vUv.y * 12.0 + vWave * 2.0)));
          vec3 col = mix(uTint, vec3(0.98, 0.97, 1.0), rimLine * 0.82 + vWave * 0.28);
          float alpha = (silk * 0.68 + rimLine * 0.55) * uOpacity;
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, cfg.yOffset, cfg.zOffset);
    mesh.rotation.z = -0.02 + cfg.phase * 0.012;
    scene.add(mesh);
  });

  // Floating glossy pearl-lavender spheres
  const orbData = [
    { pos: [-2.85, 0.55, -0.6], r: 0.24, speed: 0.8, amp: 0.16, phase: 0.2 },
    { pos: [-2.28, -0.96, 0.25], r: 0.15, speed: 1.0, amp: 0.14, phase: 1.5 },
    { pos: [-3.95, -0.35, -1.4], r: 0.12, speed: 0.7, amp: 0.18, phase: 2.4 },
    { pos: [2.95, 0.92, -0.9], r: 0.09, speed: 1.1, amp: 0.12, phase: 3.1 },
    { pos: [2.42, -1.08, 0.15], r: 0.13, speed: 0.9, amp: 0.13, phase: 0.9 },
    { pos: [3.75, 0.06, -1.5], r: 0.19, speed: 0.65, amp: 0.15, phase: 4.0 },
    { pos: [-1.85, 1.32, -1.4], r: 0.08, speed: 1.15, amp: 0.11, phase: 1.9 },
    { pos: [2.10, 1.42, -1.6], r: 0.07, speed: 0.95, amp: 0.10, phase: 5.1 },
  ];

  const orbs = [];
  const sphereGeo = new THREE.SphereGeometry(1, 28, 28);
  orbData.forEach((d) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vNormal = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec3 N = normalize(vNormal);
          vec3 V = normalize(vViewDir);
          vec3 L = normalize(vec3(-0.6, 0.78, 0.6));
          float ndotv = clamp(dot(N, V), 0.0, 1.0);
          float fresnel = pow(1.0 - ndotv, 2.0);
          float diff = clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0);
          float spec = pow(max(dot(N, normalize(L + V)), 0.0), 32.0);
          vec3 col = mix(vec3(0.56, 0.45, 0.88), vec3(0.87, 0.82, 0.99), diff);
          col = mix(col, vec3(0.98, 0.97, 1.0), fresnel * 0.55 + spec * 0.9);
          gl_FragColor = vec4(col, 0.82 + fresnel * 0.15);
        }
      `,
      transparent: true,
    });
    const mesh = new THREE.Mesh(sphereGeo, mat);
    mesh.position.set(...d.pos);
    mesh.scale.setScalar(d.r);
    mesh.userData = { basePos: new THREE.Vector3(...d.pos), ...d };
    scene.add(mesh);
    orbs.push(mesh);
  });

  const resize = () => {
    const parent = canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth || window.innerWidth;
    const h = parent.clientHeight || 460;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  resize();
  window.addEventListener('resize', resize);

  const clock = new THREE.Clock();
  let animId = null;
  const animate = () => {
    animId = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    timeUniform.value = t;
    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i];
      const u = o.userData;
      o.position.y = u.basePos.y + Math.sin(t * u.speed + u.phase) * u.amp;
      o.position.x = u.basePos.x + Math.cos(t * u.speed * 0.65 + u.phase) * (u.amp * 0.42);
    }
    renderer.render(scene, camera);
  };
  animate();

  return {
    destroy() {
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      renderer.dispose();
    },
  };
}
