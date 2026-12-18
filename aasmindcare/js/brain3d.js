import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { mergeVertices } from '../vendor/BufferGeometryUtils.js';

/**
 * Builds a procedural softbox environment map (no external HDR file needed)
 * so the lavender brain material gets soft pearl-and-violet reflections.
 * across every anatomical gyrus and sulcus fold.
 */
function createStudioEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xdfd2f8);

  // Bright pearl top-left main softbox
  const softbox1 = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 9),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  );
  softbox1.position.set(-7, 8, 6);
  softbox1.lookAt(0, 0, 0);
  envScene.add(softbox1);

  // Airy lilac-rose fill softbox on right
  const softbox2 = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 10),
    new THREE.MeshBasicMaterial({ color: 0xf7e3ff, side: THREE.DoubleSide })
  );
  softbox2.position.set(8, 3, 5);
  softbox2.lookAt(0, 0, 0);
  envScene.add(softbox2);

  // Crisp cool-pearl rim strip behind
  const rimStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 6),
    new THREE.MeshBasicMaterial({ color: 0xf2f0ff, side: THREE.DoubleSide })
  );
  rimStrip.position.set(0, 5, -9);
  rimStrip.lookAt(0, 0, 0);
  envScene.add(rimStrip);

  // Soft plum bounce floor
  const bounce = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({ color: 0xa789dc, side: THREE.DoubleSide })
  );
  bounce.position.set(0, -8, 0);
  bounce.rotation.x = Math.PI / 2;
  envScene.add(bounce);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return envRT.texture;
}

/**
 * Samples sparkling 4-point starburst flare nodes directly across the outer surface
 * of the loaded GLB brain mesh so they twinkle right on its anatomical folds.
 */
function buildStarburstsFromMesh(meshRoot, timeUniform) {
  const candidates = [];
  const box = new THREE.Box3().setFromObject(meshRoot);
  const center = box.getCenter(new THREE.Vector3());
  const tmpV = new THREE.Vector3();

  meshRoot.traverse((child) => {
    if (!child.isMesh || !child.geometry?.attributes?.position) return;
    const pos = child.geometry.attributes.position;
    const stride = Math.max(1, Math.floor(pos.count / 140));
    for (let i = 0; i < pos.count; i += stride) {
      tmpV.fromBufferAttribute(pos, i).applyMatrix4(child.matrixWorld);
      const dist = tmpV.distanceTo(center);
      // Keep outer crest vertices (avoid deep buried interior points)
      if (dist > 0.88 && dist < 1.38) {
        const out = tmpV.clone().sub(center).normalize().multiplyScalar(0.035);
        candidates.push(tmpV.clone().add(out));
      }
    }
  });

  const maxSparks = Math.min(48, candidates.length);
  const step = Math.max(1, Math.floor(candidates.length / Math.max(1, maxSparks)));
  const chosen = [];
  for (let i = 0; i < candidates.length && chosen.length < maxSparks; i += step) {
    chosen.push(candidates[i]);
  }

  const positions = new Float32Array(chosen.length * 3);
  const meta = new Float32Array(chosen.length * 3);
  chosen.forEach((p, idx) => {
    positions[idx * 3] = p.x;
    positions[idx * 3 + 1] = p.y;
    positions[idx * 3 + 2] = p.z;
    meta[idx * 3] = idx * 1.91;
    meta[idx * 3 + 1] = 0.75 + (idx % 5) * 0.28;
    meta[idx * 3 + 2] = 0.68 + (idx % 4) * 0.26;
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 3));

  // Delicate glowing neural filaments connecting nearby spark nodes across the brain surface
  const linePos = [];
  const lineCol = [];
  for (let i = 0; i < chosen.length; i++) {
    for (let j = i + 1; j < chosen.length; j++) {
      const d = chosen[i].distanceTo(chosen[j]);
      if (d > 0.14 && d < 0.62) {
        linePos.push(chosen[i].x, chosen[i].y, chosen[i].z, chosen[j].x, chosen[j].y, chosen[j].z);
        lineCol.push(0.95, 0.78, 1.0, 0.72, 0.84, 1.0);
      }
    }
  }
  const filamentGeo = new THREE.BufferGeometry();
  filamentGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
  filamentGeo.setAttribute('color', new THREE.Float32BufferAttribute(lineCol, 3));
  const filaments = new THREE.LineSegments(
    filamentGeo,
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  const networkGroup = new THREE.Group();
  networkGroup.add(filaments);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: timeUniform,
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aMeta;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vPulse;
      void main() {
        float p = 0.5 + 0.5 * sin(uTime * aMeta.y * 1.8 + aMeta.x);
        vPulse = 0.28 + 0.72 * pow(p, 2.0);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = (54.0 * aMeta.z * (0.68 + 0.44 * vPulse)) * uPixelRatio / max(1.0, -mvPos.z);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vPulse;
      void main() {
        vec2 uv = (gl_PointCoord - 0.5) * 2.0;
        float r = length(uv);
        if (r > 1.0) discard;
        float core = exp(-r * r * 18.0);
        float halo = exp(-r * r * 4.6) * 0.52;
        float rayX = exp(-abs(uv.y) * 22.0) * exp(-abs(uv.x) * 2.8);
        float rayY = exp(-abs(uv.x) * 22.0) * exp(-abs(uv.y) * 2.8);
        float intensity = (core + halo + (rayX + rayY) * 0.65) * vPulse;
        vec3 col = mix(vec3(0.95, 0.70, 1.0), vec3(1.0, 0.99, 1.0), clamp(core * 1.5, 0.0, 1.0));
        gl_FragColor = vec4(col, clamp(intensity * 0.92, 0.0, 1.0));
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  networkGroup.add(new THREE.Points(geo, mat));
  return networkGroup;
}

/**
 * Delicate translucent 3D stellate neuron cell floating in world space around the brain.
 */
function buildStellateNeuron(position, scale, connectTarget, timeUniform, phase) {
  const group = new THREE.Group();
  group.position.copy(position);
  group.scale.setScalar(scale);

  const soma = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 20, 20),
    new THREE.ShaderMaterial({
      uniforms: { uTime: timeUniform, uPhase: { value: phase } },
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
        uniform float uTime;
        uniform float uPhase;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float ndotv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
          float glow = 0.5 + 0.5 * sin(uTime * 1.6 + uPhase);
          vec3 col = mix(vec3(0.72, 0.52, 0.96), vec3(1.0, 0.91, 1.0), pow(ndotv, 2.0));
          gl_FragColor = vec4(col, clamp(0.45 + 0.45 * pow(ndotv, 1.1) + glow * 0.1, 0.0, 0.95));
        }
      `,
      transparent: true,
      depthWrite: false,
    })
  );
  group.add(soma);

  const dendriteMat = new THREE.MeshBasicMaterial({
    color: 0xc59ff8,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });

  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2 + phase * 0.5;
    const elev = Math.sin(i * 2.1 + phase) * 0.42;
    const len = 0.52 + (i % 3) * 0.20;
    const dir = new THREE.Vector3(Math.cos(angle), Math.sin(angle), elev).normalize();
    const mid = dir.clone().multiplyScalar(len * 0.5).add(
      new THREE.Vector3(-dir.y * 0.13, dir.x * 0.13, Math.sin(i + phase) * 0.07)
    );
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), mid, dir.clone().multiplyScalar(len)]);
    const tube = new THREE.TubeGeometry(curve, 12, 0.017, 6, false);
    const p = tube.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const t = Math.floor(k / 7) / 12;
      const c = curve.getPointAt(Math.min(1, t));
      const s = 1.0 - t * 0.78;
      p.setXYZ(k, c.x + (p.getX(k) - c.x) * s, c.y + (p.getY(k) - c.y) * s, c.z + (p.getZ(k) - c.z) * s);
    }
    tube.computeVertexNormals();
    group.add(new THREE.Mesh(tube, dendriteMat));
  }

  const localTarget = connectTarget.clone().sub(position).divideScalar(scale);
  const midAxon = localTarget.clone().multiplyScalar(0.5);
  midAxon.y += Math.sin(phase) * 0.22;
  const axonCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), midAxon, localTarget]);
  group.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(axonCurve, 20, 0.013, 6, false),
      new THREE.MeshBasicMaterial({ color: 0xe6c8ff, transparent: true, opacity: 0.36, depthWrite: false })
    )
  );

  group.userData = { basePos: position.clone(), phase };
  return group;
}

function buildGlowHalo() {
  return new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, 9.2),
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
          float glow = exp(-d * d * 4.2) * smoothstep(0.96, 0.28, d);
          vec3 col = mix(vec3(0.84, 0.72, 1.0), vec3(1.0, 0.96, 1.0), glow * 0.65);
          gl_FragColor = vec4(col, glow * 0.65);
        }
      `,
      transparent: true,
      depthWrite: false,
    })
  );
}

function buildFloatingShadow() {
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.1, 0.8),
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
          float d = length(vec2(p.x * 1.05, p.y * 1.35));
          float s = exp(-d * d * 3.8) * smoothstep(1.0, 0.22, d);
          gl_FragColor = vec4(0.30, 0.18, 0.54, s * 0.24);
        }
      `,
      transparent: true,
      depthWrite: false,
    })
  );
  shadow.position.set(0, -1.56, 0);
  return shadow;
}

function buildFlowingRibbons(timeUniform) {
  const group = new THREE.Group();
  const cfgs = [
    { yOffset: -0.05, zOffset: -3.6, width: 1.6, amp: 0.54, freq: 0.36, phase: 0.0, opacity: 0.38, tint: [0.80, 0.70, 0.98] },
    { yOffset: -0.25, zOffset: -4.4, width: 2.35, amp: 0.72, freq: 0.28, phase: 1.4, opacity: 0.30, tint: [0.88, 0.82, 1.0] },
  ];
  cfgs.forEach((cfg) => {
    const geo = new THREE.PlaneGeometry(34, cfg.width, 110, 8);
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
          float w = sin(p.x * uFreq + uTime * 0.48 + uPhase);
          p.y += w * uAmp;
          vWave = 0.5 + 0.5 * w;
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
          vec3 col = mix(uTint, vec3(0.99, 0.97, 1.0), vWave * 0.35);
          gl_FragColor = vec4(col, pow(edgeY, 0.8) * uOpacity);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, cfg.yOffset, cfg.zOffset);
    group.add(mesh);
  });
  return group;
}

/* Load assets/brain.glb and mount the interactive 3D hero scene */
export function initBrainScene(canvas, options = {}) {
  const { onLoaded } = options;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    console.warn('WebGL unavailable:', err);
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.environment = createStudioEnvMap(renderer);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  camera.position.set(0, 0.08, 5.4);

  // Studio 3-point + hemisphere lavender lighting rig
  scene.add(new THREE.HemisphereLight(0xf6eeff, 0x8f6ed0, 1.05));

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.05);
  keyLight.position.set(-4.5, 6.2, 5.5);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xf0d6ff, 1.15);
  fillLight.position.set(5.2, 1.4, 4.2);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffffff, 1.55);
  rimLight.position.set(1.5, 4.8, -6.2);
  scene.add(rimLight);

  const underBounce = new THREE.DirectionalLight(0xd9b8ff, 0.65);
  underBounce.position.set(0, -5.0, 2.5);
  scene.add(underBounce);

  const timeUniform = { value: 0 };

  // Background halo and flowing ribbons
  const halo = buildGlowHalo();
  halo.position.set(0, 0.10, -2.5);
  scene.add(halo);
  scene.add(buildFlowingRibbons(timeUniform));

  const groundShadow = buildFloatingShadow();
  scene.add(groundShadow);

  // Rotatable hero brain container
  const brainGroup = new THREE.Group();
  const baseRotX = 0.08;
  const baseRotY = -0.35;
  const baseRotZ = 0.0;
  brainGroup.rotation.set(baseRotX, baseRotY, baseRotZ);
  brainGroup.position.set(0, 0.12, 0);
  scene.add(brainGroup);

  // 4 Delicate floating 3D stellate neurons framed wide cleanly around the GLB brain
  const neurons = [
    buildStellateNeuron(new THREE.Vector3(-2.55, 0.94, -0.58), 0.58, new THREE.Vector3(-1.05, 0.48, 0.05), timeUniform, 0.4),
    buildStellateNeuron(new THREE.Vector3(2.52, 0.96, -0.52), 0.56, new THREE.Vector3(1.02, 0.50, 0.05), timeUniform, 1.9),
    buildStellateNeuron(new THREE.Vector3(-2.58, -0.78, -0.50), 0.52, new THREE.Vector3(-1.10, -0.26, 0.05), timeUniform, 3.2),
    buildStellateNeuron(new THREE.Vector3(2.56, -0.82, -0.48), 0.50, new THREE.Vector3(1.06, -0.36, 0.05), timeUniform, 4.7),
  ];
  neurons.forEach((n) => scene.add(n));

  // Load the GLB brain model
  const loader = new GLTFLoader();
  loader.load(
    './assets/brain.glb',
    (gltf) => {
      const model = gltf.scene;

      // Preserve the model's exact purple-lavender identity, welded SMOOTH & polished glossy!
      model.traverse((child) => {
        if (child.isMesh) {
          // Weld unindexed triangle seams so vertex normals shade smoothly
          if (child.geometry) {
            child.geometry.deleteAttribute('normal');
            const smoothed = mergeVertices(child.geometry, 1e-4);
            smoothed.computeVertexNormals();
            child.geometry = smoothed;
          }

          child.material = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(0x7c4fd2),       // rich glossy lilac-lavender
            metalness: 0.04,
            roughness: 0.22,
            clearcoat: 0.92,
            clearcoatRoughness: 0.14,
            sheen: 0.55,
            sheenRoughness: 0.38,
            sheenColor: new THREE.Color(0xf2d9ff),
            reflectivity: 0.85,
            emissive: new THREE.Color(0x3f1b84),
            emissiveIntensity: 0.12,
            envMapIntensity: 1.08,
            transparent: true,
            opacity: 0.92,
          });
        }
      });

      // Center & normalize GLB scale cleanly so it floats grandly right in the middle
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const targetSize = 2.68;
      const s = targetSize / maxDim;

      model.position.sub(center);
      const pivot = new THREE.Group();
      pivot.add(model);
      pivot.scale.setScalar(s);
      brainGroup.add(pivot);

      // Update world matrices once so starburst sparks hug the exact GLB cortical ridges!
      pivot.updateMatrixWorld(true);
      const sparks = buildStarburstsFromMesh(pivot, timeUniform);
      brainGroup.add(sparks);

      onLoaded?.();
    },
    undefined,
    (err) => {
      console.error('Failed to load brain.glb:', err);
      onLoaded?.(err);
    }
  );

  // Direct 360° drag rotation with momentum damping
  let isDragging = false;
  let lastX = 0;
  let lastY = 0;
  let velX = 0;
  let velY = 0;
  let rotX = baseRotX;
  let rotY = baseRotY;
  let lastInteract = 0;
  let ptrX = 0;
  let ptrY = 0;

  const onDown = (e) => {
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    velX = 0;
    velY = 0;
    lastInteract = performance.now();
    canvas.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    ptrX = (e.clientX / window.innerWidth - 0.5) * 2;
    ptrY = (e.clientY / window.innerHeight - 0.5) * 2;
    if (!isDragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    velY = dx * 0.0095;
    velX = dy * 0.0075;
    rotY += velY;
    rotX = Math.max(-1.15, Math.min(1.15, rotX + velX));
    lastInteract = performance.now();
  };
  const onUp = (e) => {
    isDragging = false;
    lastInteract = performance.now();
    try { canvas.releasePointerCapture?.(e.pointerId); } catch (_) {}
  };

  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);

  let scrollNorm = 0;
  const onScroll = () => {
    scrollNorm = Math.min((window.scrollY || 0) / Math.max(window.innerHeight, 600), 1.6);
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  const resize = () => {
    const parent = canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth || window.innerWidth;
    const h = parent.clientHeight || 500;
    camera.aspect = w / h;
    if (w < 560) {
      camera.position.z = 7.6;
      brainGroup.scale.setScalar(0.86);
    } else if (w < 960) {
      camera.position.z = 6.1;
      brainGroup.scale.setScalar(0.96);
    } else {
      camera.position.z = 5.35;
      brainGroup.scale.setScalar(1.06);
    }
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  resize();
  window.addEventListener('resize', resize);

  const clock = new THREE.Clock();
  let animId = null;
  let heroInView = true;

  // Pause WebGL render loop automatically when hero scrolls offscreen (huge Safari 60fps boost!)
  const visibilityObserver = new IntersectionObserver(
    (entries) => {
      heroInView = entries[0]?.isIntersecting ?? true;
      if (heroInView && !animId) {
        animate();
      }
    },
    { threshold: 0.02 }
  );
  if (canvas.parentElement) visibilityObserver.observe(canvas.parentElement);

  const animate = () => {
    if (!heroInView) {
      animId = null;
      return;
    }
    animId = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    timeUniform.value = t;

    if (!isDragging) {
      rotY += velY;
      rotX = Math.max(-1.15, Math.min(1.15, rotX + velX));
      velY *= 0.94;
      velX *= 0.94;
      if (performance.now() - lastInteract > 2200) {
        rotY += 0.0032; // Smooth continuous 360° showcase rotation
        rotX = THREE.MathUtils.lerp(
          rotX,
          baseRotX + Math.sin(t * 0.45) * 0.04 + ptrY * 0.04 + scrollNorm * 0.14,
          0.025
        );
      }
    }

    brainGroup.rotation.y = rotY;
    brainGroup.rotation.x = rotX;
    brainGroup.rotation.z = THREE.MathUtils.lerp(
      brainGroup.rotation.z,
      baseRotZ + Math.cos(t * 0.35) * 0.018 - ptrX * 0.022,
      0.04
    );

    const bob = Math.sin(t * 0.92) * 0.075;
    brainGroup.position.y = 0.12 + bob - scrollNorm * 0.16;

    // Keep brain centered smoothly while heroZoomStage handles dramatic full-section zoom-out/in
    const baseS = window.innerWidth < 560 ? 0.86 : window.innerWidth < 960 ? 0.96 : 1.06;
    brainGroup.scale.setScalar(baseS);

    const sScale = 1.0 - bob * 0.65;
    groundShadow.scale.set(sScale, sScale, 1);

    // Organic float on surrounding 3D neurons
    neurons.forEach((n) => {
      n.position.y = n.userData.basePos.y + Math.sin(t * 0.85 + n.userData.phase) * 0.065;
    });

    renderer.render(scene, camera);
  };

  const onLost = (e) => {
    e.preventDefault();
    if (animId) cancelAnimationFrame(animId);
  };
  const onRestored = () => animate();
  canvas.addEventListener('webglcontextlost', onLost, false);
  canvas.addEventListener('webglcontextrestored', onRestored, false);

  animate();

  return {
    resetView() {
      velX = 0;
      velY = 0;
      rotX = baseRotX;
      rotY = baseRotY;
      brainGroup.rotation.set(baseRotX, baseRotY, baseRotZ);
    },
    destroy() {
      if (animId) cancelAnimationFrame(animId);
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', resize);
      visibilityObserver.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      renderer.dispose();
    },
  };
}
