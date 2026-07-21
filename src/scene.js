import * as THREE from 'three';

export class OriyoScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.scrollProgress = 0;
    this.mouseX = 0;
    this.mouseY = 0;
    this.time = 0;
    this.currentCamPos = new THREE.Vector3();
    this.currentCamTarget = new THREE.Vector3();

    this.cameraKeyframes = [
      { pos: new THREE.Vector3(12, 8, 16), target: new THREE.Vector3(0, 2, 0) },
      { pos: new THREE.Vector3(-6, 6, 14), target: new THREE.Vector3(0, 2, -2) },
      { pos: new THREE.Vector3(4, 15, 5), target: new THREE.Vector3(0, 0, 0) },
      { pos: new THREE.Vector3(6, 4, 18), target: new THREE.Vector3(0, 4, 0) },
      { pos: new THREE.Vector3(14, 8, 14), target: new THREE.Vector3(0, 2, 0) },
    ];

    this.init();
    this.createScene();
    this.createLights();
    this.createBuildings();
    this.createGround();
    this.createTrees();
    this.createParticles();
    this.bind();
    this.animate();
  }

  init() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setClearColor(0xE5DCC5, 1);
    this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.camera.position.set(12, 8, 16);
    this.camera.lookAt(0, 2, 0);
  }

  createScene() {
    this.scene = new THREE.Scene();
    // Neutral soft sand-beige fog transitions
    this.scene.fog = new THREE.FogExp2(0xE5DCC5, 0.018);
  }

  createLights() {
    this.scene.add(new THREE.AmbientLight(0xFAF6ED, 0.95));
    const dir = new THREE.DirectionalLight(0xffffff, 0.9);
    dir.position.set(15, 30, 15);
    dir.castShadow = true;
    dir.shadow.mapSize.set(2048, 2048);
    dir.shadow.camera.near = 0.5; dir.shadow.camera.far = 60;
    dir.shadow.camera.left = -20; dir.shadow.camera.right = 20;
    dir.shadow.camera.top = 20; dir.shadow.camera.bottom = -20;
    this.scene.add(dir);

    // Soft architectural point lights (peach/sage accent)
    this.oL1 = new THREE.PointLight(0xD4A574, 2.0, 30);
    this.oL1.position.set(-4, 3, 6);
    this.scene.add(this.oL1);
    this.oL2 = new THREE.PointLight(0xE4C0B0, 1.4, 25);
    this.oL2.position.set(6, 5, -4);
    this.scene.add(this.oL2);
    this.oL3 = new THREE.PointLight(0xBC9B6E, 1.2, 20);
    this.oL3.position.set(0, 8, 0);
    this.scene.add(this.oL3);
    this.scene.add(new THREE.PointLight(0xB58450, 0.5, 40).translateX(-10).translateY(10).translateZ(-10));
  }

  createBuildings() {
    this.buildingGroup = new THREE.Group();

    const glass = new THREE.MeshPhysicalMaterial({ color: 0xE4C0B0, metalness: 0.1, roughness: 0.1, transparent: true, opacity: 0.40 });
    const glassDark = new THREE.MeshPhysicalMaterial({ color: 0xB8A080, metalness: 0.15, roughness: 0.2, transparent: true, opacity: 0.45 });
    const concrete = new THREE.MeshStandardMaterial({ color: 0xD8CEB2, metalness: 0.1, roughness: 0.7 });
    const concreteLight = new THREE.MeshStandardMaterial({ color: 0xE5DCC5, metalness: 0.05, roughness: 0.8 });
    const accent = new THREE.MeshStandardMaterial({ color: 0x8C9F86, metalness: 0.4, roughness: 0.3, emissive: 0x8C9F86, emissiveIntensity: 0.15 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x575753, metalness: 0.2, roughness: 0.5 });
    const warmMetal = new THREE.MeshStandardMaterial({ color: 0xB58450, metalness: 0.6, roughness: 0.25 });
    const winGlow = new THREE.MeshStandardMaterial({ color: 0xF5E6C8, emissive: 0xF5DCA0, emissiveIntensity: 0.9 });

    // ── Helper: add window grid on a building ──
    const addWindows = (parent, cx, cy, cz, cols, rows, spacingX, spacingY, face, mat) => {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const dx = (c - (cols - 1) / 2) * spacingX;
          const dy = cy + r * spacingY;
          const w = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.1), mat);
          if (face === 'front') { w.position.set(cx + dx, dy, cz); w.rotation.y = 0; }
          else if (face === 'back') { w.position.set(cx + dx, dy, -cz); w.rotation.y = Math.PI; }
          else if (face === 'left') { w.position.set(-cz, dy, cx + dx); w.rotation.y = -Math.PI / 2; }
          else { w.position.set(cz, dy, cx + dx); w.rotation.y = Math.PI / 2; }
          parent.add(w);
        }
      }
    };

    // ══════════════ LANDMARK TOWER ══════════════
    const base = this.box(3.8, 0.6, 3.8, accent); base.position.y = 0.3; this.buildingGroup.add(base);
    const body = this.box(3, 16, 3, glass); body.position.y = 8.6; body.castShadow = true; this.buildingGroup.add(body);
    const crown = this.box(3.4, 0.4, 3.4, accent); crown.position.y = 16.8; this.buildingGroup.add(crown);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 3, 6), warmMetal);
    spire.position.y = 18.5; this.buildingGroup.add(spire);
    addWindows(body, 0, 1.5, 1.51, 3, 10, 0.8, 1.4, 'front', winGlow);
    addWindows(body, 0, 1.5, 1.51, 3, 10, 0.8, 1.4, 'back', winGlow);
    addWindows(body, 0, 1.5, 1.51, 3, 10, 0.8, 1.4, 'left', winGlow);
    addWindows(body, 0, 1.5, 1.51, 3, 10, 0.8, 1.4, 'right', winGlow);

    // ══════════════ LEFT BLOCK ══════════════
    const lb = this.box(5, 11, 3.8, concrete); lb.position.set(-6, 5.5, 1.8); lb.castShadow = true; this.buildingGroup.add(lb);
    const lCap = this.box(5.2, 0.25, 4, accent); lCap.position.set(-6, 11.1, 1.8); this.buildingGroup.add(lCap);
    addWindows(lb, -6, 1.2, 3.41, 5, 7, 0.9, 1.4, 'front', winGlow);
    addWindows(lb, -6, 1.2, 3.41, 3, 7, 1.2, 1.4, 'left', winGlow);

    // ══════════════ CYLINDRICAL TOWER ══════════════
    const cylH = 14;
    const cylGeo = new THREE.CylinderGeometry(1.6, 2.0, cylH, 28);
    const rt = new THREE.Mesh(cylGeo, glass);
    rt.position.set(6, cylH / 2, -2.8); rt.castShadow = true;
    const cylEdge = new THREE.EdgesGeometry(cylGeo);
    rt.add(new THREE.LineSegments(cylEdge, new THREE.LineBasicMaterial({ color: 0x8C9F86, transparent: true, opacity: 0.25 })));
    this.buildingGroup.add(rt);
    for (let i = 0; i < 6; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.85 - i * 0.05, 0.05, 8, 32), accent);
      ring.rotation.x = Math.PI / 2; ring.position.set(6, 1.2 + i * 2.2, -2.8); this.buildingGroup.add(ring);
    }
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 8; c++) {
        const angle = (c / 8) * Math.PI * 2;
        const yPos = 1.2 + r * 1.6;
        const wx = 6 + Math.cos(angle) * 1.7;
        const wz = -2.8 + Math.sin(angle) * 1.7;
        const dot = new THREE.Mesh(new THREE.CircleGeometry(0.05, 6), winGlow);
        dot.position.set(wx, yPos, wz); dot.lookAt(6, yPos, -2.8);
        this.buildingGroup.add(dot);
      }
    }

    // ══════════════ NEW TOWER 2 — stepped glass tower ══════════════
    const t2a = this.box(2.2, 8, 2.2, glassDark); t2a.position.set(-2.2, 4, -4.5); t2a.castShadow = true; this.buildingGroup.add(t2a);
    const t2b = this.box(1.6, 5, 1.6, glass); t2b.position.set(-2.2, 10.5, -4.5); t2b.castShadow = true; this.buildingGroup.add(t2b);
    const t2c = this.box(1.8, 0.25, 1.8, accent); t2c.position.set(-2.2, 13, -4.5); this.buildingGroup.add(t2c);
    addWindows(t2a, -2.2, 1.0, 4.71, 2, 5, 0.8, 1.4, 'front', winGlow);
    addWindows(t2a, -2.2, 1.0, 4.71, 2, 5, 0.8, 1.4, 'back', winGlow);

    // ══════════════ NEW TOWER 3 — tall narrow slab ══════════════
    const t3 = this.box(1.8, 13, 3.5, concreteLight); t3.position.set(2.5, 6.5, 4); t3.castShadow = true; this.buildingGroup.add(t3);
    const t3Cap = this.box(2.0, 0.3, 3.7, warmMetal); t3Cap.position.set(2.5, 13.15, 4); this.buildingGroup.add(t3Cap);
    addWindows(t3, 2.5, 1.0, 5.26, 2, 8, 0.7, 1.4, 'front', winGlow);

    // ══════════════ MID-RISE BUILDINGS ══════════════
    const midBuildings = [
      { pos: [ -8, 4, 5 ], size: [3, 7, 3], mat: concrete },
      { pos: [ 9, 4, 4 ], size: [3, 8, 3], mat: concreteLight },
      { pos: [ -4, 4, 7 ], size: [2.5, 6, 2.5], mat: concrete, accent: true },
      { pos: [ 7, 4, -6 ], size: [3.5, 7, 3], mat: dark },
      { pos: [ -6, 4, -5 ], size: [2.8, 6, 2.8], mat: concreteLight, glass: true },
      { pos: [ -9, 4, -2 ], size: [2.5, 5, 2.5], mat: concrete },
    ];
    midBuildings.forEach(b => {
      const m = this.box(b.size[0], b.size[1], b.size[2], b.mat);
      m.position.set(b.pos[0], b.pos[1], b.pos[2]); m.castShadow = true; this.buildingGroup.add(m);
      const cap = this.box(b.size[0] + 0.15, 0.2, b.size[2] + 0.15, accent);
      cap.position.set(b.pos[0], b.pos[1] + b.size[1] / 2 + 0.1, b.pos[2]); this.buildingGroup.add(cap);
      if (b.accent || b.glass) {
        addWindows(m, b.pos[0], b.pos[1] - b.size[1] / 2 + 1, b.pos[2] + b.size[2] / 2 + 0.01, 3, 4, 0.7, 1.4, 'front', winGlow);
      }
    });

    // ══════════════ WIDE LOW-RISE BLOCKS ══════════════
    const lowBlocks = [
      { pos: [ 0, 2, 8.5 ], size: [6, 4, 3], mat: dark },
      { pos: [ -7.5, 2, 7 ], size: [4, 4, 3], mat: concrete },
      { pos: [ 8.5, 2, -5 ], size: [4, 3.5, 3], mat: concreteLight },
      { pos: [ -9, 2, 3 ], size: [3.5, 3, 3], mat: dark },
    ];
    lowBlocks.forEach(b => {
      const m = this.box(b.size[0], b.size[1], b.size[2], b.mat);
      m.position.set(b.pos[0], b.pos[1], b.pos[2]); m.castShadow = true; this.buildingGroup.add(m);
      const cap = this.box(b.size[0] + 0.15, 0.15, b.size[2] + 0.15, accent);
      cap.position.set(b.pos[0], b.pos[1] + b.size[1] / 2 + 0.08, b.pos[2]); this.buildingGroup.add(cap);
    });

    // ══════════════ BACKGROUND FILL BUILDINGS ══════════════
    const bgFill = [
      [1.8, 3, 1.8, -10, -1], [2, 5, 2, 10, 1], [1.5, 4, 1.5, -11, -3], [2.2, 6, 2, 11, -3],
      [1.5, 3.5, 1.5, 5, 9], [2, 4, 2, -4, -8], [1.8, 5, 1.8, 3, -8], [1.2, 3, 1.2, -9, -7],
      [1.6, 4, 1.6, 10, 7], [1.4, 3, 1.4, -11, 4], [2, 5, 2, 2, -9], [1.5, 3.5, 1.5, -7, -8],
    ];
    bgFill.forEach(([w, h, d, x, z]) => {
      const m = this.box(w, h, d, concrete);
      m.position.set(x, h / 2, z); m.castShadow = true; this.buildingGroup.add(m);
      const t = this.box(w + 0.1, 0.1, d + 0.1, accent);
      t.position.set(x, h + 0.05, z); this.buildingGroup.add(t);
    });

    this.scene.add(this.buildingGroup);
  }

  box(w, h, d, mat) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;

    // Prepend a nice vector CAD wireframe outline overlay to make the architectural look pop
    const ed = new THREE.EdgesGeometry(geo);
    const outline = new THREE.LineSegments(ed, new THREE.LineBasicMaterial({ color: 0x8C9F86, transparent: true, opacity: 0.22 }));
    m.add(outline);

    return m;
  }

  createGround() {
    // Generate topographical rolling GIS contours (simulated land parcel survey plot)
    const geo = new THREE.PlaneGeometry(60, 60, 24, 24);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      // Sinusoidal elevation map representing Coimbatore elevations contours
      const z = Math.sin(x * 0.12) * Math.cos(y * 0.12) * 1.5 + Math.sin(x * 0.05) * 0.7;
      pos.setZ(i, z);
    }
    geo.computeVertexNormals();

    const g = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      color: 0xDBCFA9,
      metalness: 0.03,
      roughness: 0.95,
      flatShading: true
    }));
    g.rotation.x = -Math.PI / 2;
    g.receiveShadow = true;
    this.scene.add(g);

    // CAD style contour mapping mesh overlay
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x8C9F86,
      wireframe: true,
      transparent: true,
      opacity: 0.12
    });
    const wireTerrain = new THREE.Mesh(geo, wireMat);
    wireTerrain.rotation.x = -Math.PI / 2;
    wireTerrain.position.y = 0.02; // slight shift upward to avoid z-fighting
    this.scene.add(wireTerrain);
  }

  createTrees() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6B5B4E, roughness: 0.9 });
    const canopyGreen = new THREE.MeshStandardMaterial({ color: 0x7A9B7A, roughness: 0.9 });
    const canopyDark = new THREE.MeshStandardMaterial({ color: 0x5A7A5A, roughness: 0.9 });
    const canopyWarm = new THREE.MeshStandardMaterial({ color: 0x8AAB7A, roughness: 0.9 });

    const treePositions = [
      [-3, 0.8, 5], [4, 1.0, 3], [-6, 0.6, -2], [7, 0.9, 0], [-1, 1.2, -3],
      [2, 0.7, -5], [-4, 1.1, -6], [8, 0.8, 5], [-2, 0.9, 7], [5, 1.0, -4],
      [-8, 0.7, 3], [9, 1.1, -2], [-5, 0.8, 6], [3, 0.9, -7], [-7, 1.0, -4],
      [10, 0.8, -4], [-10, 0.9, 1], [1, 1.1, 7], [-9, 0.7, -3], [6, 0.8, 6],
      [-5, 0.6, -7], [4, 1.2, -6], [-8, 0.9, -1], [8, 0.7, -3], [-2, 1.0, -1],
      [11, 0.8, 2], [-11, 0.9, -2], [0, 0.7, -7], [-4, 0.8, -8], [3, 1.1, 6],
    ];

    const treeGroup = new THREE.Group();
    treePositions.forEach(([x, scale, z]) => {
      const trunkH = 0.5 + scale * 0.3;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, trunkH, 6), trunkMat);
      trunk.position.set(x, trunkH / 2, z);
      trunk.castShadow = true;
      treeGroup.add(trunk);

      const canopyR = 0.25 + scale * 0.25;
      const canopyH = 0.6 + scale * 0.4;
      const canopyMat = [canopyGreen, canopyDark, canopyWarm][Math.floor(Math.random() * 3)];
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(canopyR, canopyH, 6), canopyMat);
      canopy.position.set(x, trunkH + canopyH * 0.4, z);
      canopy.castShadow = true;
      treeGroup.add(canopy);
    });

    this.scene.add(treeGroup);
  }

  createParticles() {
    const n = 300, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color(0xE4C0B0);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 40;
      pos[i * 3 + 1] = Math.random() * 25;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 40;
      const v = 0.8 + Math.random() * 0.4;
      col[i * 3] = c.r * v; col[i * 3 + 1] = c.g * v; col[i * 3 + 2] = c.b * v;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.particles = new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.04, vertexColors: true, transparent: true, opacity: 0.6,
      sizeAttenuation: true, blending: THREE.NormalBlending, depthWrite: false
    }));
    this.scene.add(this.particles);
  }

  bind() {
    this._onResize = () => { this.camera.aspect = window.innerWidth / window.innerHeight; this.camera.updateProjectionMatrix(); this.renderer.setSize(window.innerWidth, window.innerHeight); };
    this._onMouse = (e) => { this.mouseX = (e.clientX / window.innerWidth - 0.5) * 2; this.mouseY = (e.clientY / window.innerHeight - 0.5) * 2; };
    this._onScroll = () => { this.scrollProgress = window.scrollY / (document.documentElement.scrollHeight - window.innerHeight); };
    window.addEventListener('resize', this._onResize);
    window.addEventListener('mousemove', this._onMouse);
    window.addEventListener('scroll', this._onScroll);
  }

  animate() {
    requestAnimationFrame(this.animate.bind(this));
    this.time += 0.01;

    // Scroll-driven camera
    const seg = this.cameraKeyframes.length - 1;
    const raw = this.scrollProgress * seg;
    const idx = Math.min(Math.floor(raw), seg - 1);
    const p = raw - idx;
    const t = p * p * (3 - 2 * p);
    this.currentCamPos.lerpVectors(this.cameraKeyframes[idx].pos, this.cameraKeyframes[Math.min(idx + 1, seg)].pos, t);
    this.currentCamTarget.lerpVectors(this.cameraKeyframes[idx].target, this.cameraKeyframes[Math.min(idx + 1, seg)].target, t);
    this.camera.position.x += (this.currentCamPos.x + this.mouseX * 0.5 - this.camera.position.x) * 0.05;
    this.camera.position.y += (this.currentCamPos.y + this.mouseY * 0.15 - this.camera.position.y) * 0.05;
    this.camera.position.z += (this.currentCamPos.z - this.camera.position.z) * 0.05;
    this.camera.lookAt(this.currentCamTarget);

    if (this.buildingGroup) this.buildingGroup.rotation.y += 0.0003;

    // Animate particles
    const pa = this.particles.geometry.attributes.position.array;
    for (let i = 0; i < pa.length; i += 3) {
      pa[i + 1] += Math.sin(this.time + pa[i] * 0.5) * 0.003;
      if (pa[i + 1] > 25) pa[i + 1] = 0;
      if (pa[i + 1] < 0) pa[i + 1] = 25;
    }
    this.particles.geometry.attributes.position.needsUpdate = true;
    this.particles.rotation.y = this.time * 0.015;

    this.oL1.intensity = 2.0 + Math.sin(this.time * 2) * 0.3;
    this.oL2.intensity = 1.4 + Math.cos(this.time * 1.5) * 0.2;
    this.oL3.position.y = 8 + Math.sin(this.time) * 1;

    this.renderer.render(this.scene, this.camera);
  }
}
