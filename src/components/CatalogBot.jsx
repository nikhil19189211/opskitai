import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ArrowUpRight, Compass, MagnifyingGlass, Moon, Play, Sparkle, X } from '@phosphor-icons/react';

const SECTION_REACTIONS = {
  Project: (n) => `${n} full ${n === 1 ? 'project' : 'projects'}!`,
  Github: (n) => `${n} open ${n === 1 ? 'repo' : 'repos'}`,
  Guide: (n) => `${n} PDF ${n === 1 ? 'guide' : 'guides'} — tap View PDF`,
  Prompt: (n) => `${n} ready AI ${n === 1 ? 'prompt' : 'prompts'}`,
  Resources: (n) => `${n} toolkit ${n === 1 ? 'drop' : 'drops'}!`,
};

const GUIDE_SHORTCUTS = [
  {
    label: 'Free Guides',
    msg: 'Showing free setup guides — tap "View PDF" or "Download" on any card.',
    action: { type: 'filter', category: 'Guide', priceFilter: 'free', onlyLatest: false, searchQuery: '' },
    mood: 'excited',
  },
  {
    label: 'Latest Drops',
    msg: 'Filtered to the newest drops in this section.',
    action: { type: 'filter', onlyLatest: true, priceFilter: 'all' },
    mood: 'excited',
  },
  {
    label: 'Prompts',
    msg: 'Switched to Prompts — copy-paste ready AI workflows.',
    action: { type: 'filter', category: 'Prompt', priceFilter: 'all', onlyLatest: false, searchQuery: '' },
    mood: 'excited',
  },
  {
    label: 'Projects',
    msg: 'Switched to Projects — full multi-step automations & builds.',
    action: { type: 'filter', category: 'Project', priceFilter: 'all', onlyLatest: false, searchQuery: '' },
    mood: 'excited',
  },
  {
    label: 'Watch Reels',
    msg: 'Scrolled to 3D Reel previews — tap "Guide" on any reel for its PDF.',
    action: { type: 'reels' },
    mood: 'wink',
  },
  {
    label: 'Paid Delivery?',
    msg: 'Paid kits support Razorpay (India UPI/Cards) & Dodo (Global). Your signed download link arrives by email right after checkout.',
    action: null,
    mood: 'wink',
  },
];

function getGuideQueryResponse(rawQuery, catalogItems, activeCategory) {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return {
      answer: `You're in ${activeCategory}. Pick a quick shortcut below or search any topic across all 5 sections.`,
      matches: [],
      cta: null,
    };
  }

  const scored = (catalogItems || [])
    .map((item) => {
      const title = (item.title || '').toLowerCase();
      const category = (item.category || '').toLowerCase();
      const stack = (item.stack || []).join(' ').toLowerCase();
      const summary = (item.summary || '').toLowerCase();
      let score = 0;
      if (title.includes(q)) score += 6;
      if (category.includes(q)) score += 4;
      if (stack.includes(q)) score += 3;
      if (summary.includes(q)) score += 1;
      const words = q.split(/\s+/).filter((w) => w.length > 1);
      for (const w of words) {
        if (title.includes(w)) score += 2;
        if (stack.includes(w) || category.includes(w)) score += 1;
      }
      if (q.includes('free') && item.pricingType === 'free') score += 2;
      if (q.includes('paid') && item.pricingType === 'paid') score += 3;
      if (q.includes('latest') && (item.isLatest || item.statusBadge === 'Latest')) score += 2;
      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((entry) => entry.item);

  if (/(pay|buy|price|razorpay|dodo|email|deliver|receipt|refund|order)/.test(q)) {
    return {
      answer:
        'Paid kits support Razorpay (India UPI/Cards) & Dodo Payments (Global). After payment, a signed download link arrives by email immediately (valid 72h).',
      matches: scored,
      cta: { label: 'Show Paid Kits', action: { type: 'filter', priceFilter: 'paid' } },
    };
  }

  if (/(reel|video|insta|instagram|watch)/.test(q)) {
    return {
      answer: 'Swipe or drag the 3D reel carousel above — tap "Guide" on any reel to jump straight to its PDF.',
      matches: scored,
      cta: { label: 'Scroll to Reels', action: { type: 'reels' } },
    };
  }

  if (/(free|pdf|download|open|how)/.test(q) && scored.length === 0) {
    return {
      answer: 'Free items open instantly in your browser via "View PDF" or save via "Download" — no sign-in needed.',
      matches: [],
      cta: { label: 'Browse Free Guides', action: { type: 'filter', category: 'Guide', priceFilter: 'free', onlyLatest: false } },
    };
  }

  if (scored.length > 0) {
    return {
      answer: `Found ${scored.length} top ${scored.length === 1 ? 'match' : 'matches'} across the catalog — click one to open it:`,
      matches: scored,
      cta: null,
    };
  }

  return {
    answer: `No exact match for "${rawQuery.trim()}". Try keywords like "n8n", "prompt", "instagram", or reset filters.`,
    matches: [],
    cta: { label: 'Search in Catalog', action: { type: 'filter', searchQuery: rawQuery.trim() } },
  };
}

const TAP_EXPRESSIONS = [
  { mood: 'excited', lines: ['Yay!', 'Wheee!', 'Let’s go!'] },
  { mood: 'cheeky', lines: ['Hehe!', 'Blep!', 'Gotcha!'] },
  { mood: 'shy', lines: ['Hii!', 'Oh hi!', 'Hehe…'] },
  { mood: 'wink', lines: ['Boop!', 'Sparkle!', 'Nice tap!'] },
  { mood: 'starstruck', lines: ['Ooh!', 'Shiny!', 'Whoa!'] },
  { mood: 'dizzy', lines: ['Spinny!', 'Wobbly!', 'Whew!'] },
];

function createShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 58);
  grad.addColorStop(0, 'rgba(28, 25, 23, 0.30)');
  grad.addColorStop(0.55, 'rgba(28, 25, 23, 0.10)');
  grad.addColorStop(1, 'rgba(28, 25, 23, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createUniformOutlineGeometry(sourceGeo, thickness = 0.042) {
  const outlineGeo = sourceGeo.clone();
  const pos = outlineGeo.attributes.position;
  const norm = outlineGeo.attributes.normal;
  for (let i = 0; i < pos.count; i += 1) {
    pos.setXYZ(
      i,
      pos.getX(i) + norm.getX(i) * thickness,
      pos.getY(i) + norm.getY(i) * thickness,
      pos.getZ(i) + norm.getZ(i) * thickness
    );
  }
  pos.needsUpdate = true;
  return outlineGeo;
}

function buildAvatarBotRig() {
  const disposables = [];
  const track = (obj) => {
    disposables.push(obj);
    return obj;
  };

  const orangeBodyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.3,
      metalness: 0.05,
    })
  );
  const orangeLimbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc2410c,
      roughness: 0.36,
      metalness: 0.04,
    })
  );
  const antennaTipMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.25,
      metalness: 0.08,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
    })
  );
  const cheekMat = track(
    new THREE.MeshBasicMaterial({ color: 0xfdba74, transparent: true, opacity: 0.65 })
  );
  const tongueMat = track(new THREE.MeshBasicMaterial({ color: 0xfb7185 }));
  const inkMat = track(new THREE.MeshBasicMaterial({ color: 0x1c1917 }));
  const outlineMat = track(
    new THREE.MeshBasicMaterial({ color: 0x1c1917, side: THREE.BackSide })
  );
  const eyeWhiteMat = track(new THREE.MeshBasicMaterial({ color: 0xfffdf9 }));
  const glintMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));

  const addOutlinedMesh = (geometry, material, thickness = 0.04) => {
    const group = new THREE.Group();
    const core = new THREE.Mesh(geometry, material);
    const shellGeo = track(createUniformOutlineGeometry(geometry, thickness));
    const shell = new THREE.Mesh(shellGeo, outlineMat);
    group.add(core, shell);
    return group;
  };

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Pillowed rounded cube torso
  const torsoGeo = track(new RoundedBoxGeometry(1.06, 0.94, 0.8, 6, 0.26));
  const torso = addOutlinedMesh(torsoGeo, orangeBodyMat, 0.044);
  bodyPivot.add(torso);

  // Antenna with emissive-ready tip
  const antennaPivot = new THREE.Group();
  antennaPivot.position.set(0, 0.45, -0.02);
  const stemGeo = track(new THREE.CylinderGeometry(0.036, 0.044, 0.28, 14));
  const stem = new THREE.Mesh(stemGeo, inkMat);
  stem.position.y = 0.14;
  const tipGeo = track(new THREE.SphereGeometry(0.135, 22, 22));
  const tip = addOutlinedMesh(tipGeo, antennaTipMat, 0.034);
  tip.position.y = 0.33;
  const tipGlintGeo = track(new THREE.SphereGeometry(0.032, 10, 10));
  const tipGlint = new THREE.Mesh(tipGlintGeo, glintMat);
  tipGlint.position.set(0.045, 0.375, 0.095);
  antennaPivot.add(stem, tip, tipGlint);
  bodyPivot.add(antennaPivot);

  // Expressive eyebrow scaled neatly above eye
  const browGroup = new THREE.Group();
  browGroup.position.set(0, 0.29, 0.42);
  const browGeo = track(new THREE.TorusGeometry(0.115, 0.02, 10, 20, Math.PI * 0.62));
  const browMesh = new THREE.Mesh(browGeo, inkMat);
  browMesh.rotation.z = Math.PI * 0.19;
  browGroup.add(browMesh);
  bodyPivot.add(browGroup);

  // Cyclops eye + rim + pupil + catchlight sparkle (balanced avatar proportions)
  const eyeGroup = new THREE.Group();
  eyeGroup.position.set(0, 0.09, 0.405);
  const scleraGeo = track(new THREE.SphereGeometry(0.175, 28, 28));
  const sclera = new THREE.Mesh(scleraGeo, eyeWhiteMat);
  sclera.scale.set(1, 1, 0.36);

  const rimGeo = track(new THREE.TorusGeometry(0.175, 0.024, 14, 36));
  const rim = new THREE.Mesh(rimGeo, inkMat);
  rim.position.z = 0.012;

  const pupilGroup = new THREE.Group();
  pupilGroup.position.set(0, 0, 0.062);
  const pupilGeo = track(new THREE.SphereGeometry(0.064, 18, 18));
  const pupil = new THREE.Mesh(pupilGeo, inkMat);
  pupil.scale.set(1, 1, 0.5);
  const eyeSparkleGeo = track(new THREE.SphereGeometry(0.02, 10, 10));
  const eyeSparkle = new THREE.Mesh(eyeSparkleGeo, glintMat);
  eyeSparkle.position.set(0.022, 0.024, 0.03);
  pupilGroup.add(pupil, eyeSparkle);

  eyeGroup.add(sclera, rim, pupilGroup);
  bodyPivot.add(eyeGroup);

  // Rosy cheeks & swappable facial mouths
  const cheekGeo = track(new THREE.SphereGeometry(0.072, 14, 14));
  const leftCheek = new THREE.Mesh(cheekGeo, cheekMat);
  leftCheek.scale.set(1.2, 0.72, 0.28);
  leftCheek.position.set(-0.28, -0.14, 0.405);
  const rightCheek = leftCheek.clone();
  rightCheek.position.x = 0.28;
  bodyPivot.add(leftCheek, rightCheek);

  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.16, 0.42);

  const smileGeo = track(new THREE.TorusGeometry(0.125, 0.025, 10, 24, Math.PI * 0.68));
  const mouthSmile = new THREE.Mesh(smileGeo, inkMat);
  mouthSmile.rotation.z = Math.PI * 1.16;

  // Cheeky coral tongue peek
  const tongueGeo = track(new THREE.CapsuleGeometry(0.042, 0.042, 6, 10));
  const tongueMesh = new THREE.Mesh(tongueGeo, tongueMat);
  tongueMesh.position.set(0.048, -0.11, 0.012);
  tongueMesh.rotation.z = -0.18;
  tongueMesh.scale.set(1, 1, 0.55);
  tongueMesh.visible = false;

  // Excited open 'D' grin
  const openShape = new THREE.Shape();
  openShape.moveTo(-0.11, 0.02);
  openShape.lineTo(0.11, 0.02);
  openShape.absarc(0, 0.02, 0.11, 0, Math.PI, true);
  const openMouthGeo = track(
    new THREE.ExtrudeGeometry(openShape, { depth: 0.025, bevelEnabled: false, curveSegments: 14 })
  );
  const mouthExcited = new THREE.Mesh(openMouthGeo, inkMat);
  mouthExcited.position.z = -0.01;
  mouthExcited.visible = false;

  // Curious / Starstruck 'o' mouth
  const curiousGeo = track(new THREE.TorusGeometry(0.048, 0.02, 10, 20));
  const mouthCurious = new THREE.Mesh(curiousGeo, inkMat);
  mouthCurious.position.y = -0.03;
  mouthCurious.visible = false;

  // Sleepy calm dash mouth
  const sleepGeo = track(new THREE.CapsuleGeometry(0.018, 0.075, 6, 10));
  const mouthSleep = new THREE.Mesh(sleepGeo, inkMat);
  mouthSleep.rotation.z = Math.PI / 2;
  mouthSleep.position.y = -0.03;
  mouthSleep.visible = false;

  mouthGroup.add(mouthSmile, tongueMesh, mouthExcited, mouthCurious, mouthSleep);
  bodyPivot.add(mouthGroup);

  // Chubby stubby arms & legs
  const armGeo = track(new THREE.CapsuleGeometry(0.098, 0.16, 10, 16));
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.54, -0.05, 0.02);
  const leftArm = addOutlinedMesh(armGeo, orangeLimbMat, 0.035);
  leftArm.position.y = -0.12;
  leftArm.rotation.z = 0.3;
  leftArmPivot.add(leftArm);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.54, -0.05, 0.02);
  const rightArm = addOutlinedMesh(armGeo, orangeLimbMat, 0.035);
  rightArm.position.y = -0.12;
  rightArm.rotation.z = -0.3;
  rightArmPivot.add(rightArm);
  bodyPivot.add(leftArmPivot, rightArmPivot);

  const legGeo = track(new THREE.CapsuleGeometry(0.105, 0.13, 10, 16));
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.22, -0.45, 0.02);
  const leftLeg = addOutlinedMesh(legGeo, orangeLimbMat, 0.035);
  leftLeg.position.y = -0.11;
  leftLegPivot.add(leftLeg);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.22, -0.45, 0.02);
  const rightLeg = addOutlinedMesh(legGeo, orangeLimbMat, 0.035);
  rightLeg.position.y = -0.11;
  rightLegPivot.add(rightLeg);
  bodyPivot.add(leftLegPivot, rightLegPivot);

  // Soft ground shadow
  const shadowTex = track(createShadowTexture());
  const shadowGeo = track(new THREE.PlaneGeometry(1.55, 1.55));
  const shadowMat = track(
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = -0.74;
  root.add(shadowMesh);

  // Pre-allocated 3D sparkle burst particle pool (zero runtime allocation)
  const particleBoxGeo = track(new THREE.BoxGeometry(0.085, 0.085, 0.085));
  const particleSphereGeo = track(new THREE.OctahedronGeometry(0.06, 0));
  const particleColors = [0xfb923c, 0xf59e0b, 0xfffdf9, 0xfb7185];
  const particles = [];
  for (let i = 0; i < 8; i += 1) {
    const pMat = track(
      new THREE.MeshBasicMaterial({
        color: particleColors[i % particleColors.length],
        transparent: true,
        opacity: 0,
      })
    );
    const mesh = new THREE.Mesh(i % 2 === 0 ? particleBoxGeo : particleSphereGeo, pMat);
    mesh.visible = false;
    root.add(mesh);
    particles.push({ mesh, mat: pMat, life: 0, maxLife: 0.65, vx: 0, vy: 0, vz: 0 });
  }

  return {
    root,
    bodyPivot,
    antennaPivot,
    antennaTipMat,
    browGroup,
    eyeGroup,
    pupilGroup,
    cheekMat,
    mouthSmile,
    tongueMesh,
    mouthExcited,
    mouthCurious,
    mouthSleep,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    shadowMesh,
    particles,
    spawnBurst(count = 6, isSuper = false) {
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        if (i >= count) {
          p.life = 0;
          p.mesh.visible = false;
          continue;
        }
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const speed = (isSuper ? 1.9 : 1.35) + Math.random() * 0.65;
        p.life = isSuper ? 0.8 : 0.62;
        p.maxLife = p.life;
        p.vx = Math.cos(angle) * speed;
        p.vy = 1.2 + Math.random() * 1.1;
        p.vz = Math.sin(angle) * speed * 0.7;
        p.mesh.position.set(0, 0.2, 0.15);
        p.mesh.scale.setScalar(isSuper ? 1.25 : 1);
        p.mesh.visible = true;
      }
    },
    dispose() {
      for (const item of disposables) {
        item.dispose?.();
      }
    },
  };
}

export default function CatalogBot({
  containerRef,
  catalogItems = [],
  activeCategory,
  itemCount,
  hasActiveFilters = false,
  onPickRandomItem,
  onGuideNavigate,
}) {
  const moverRef = useRef(null);
  const canvasHostRef = useRef(null);
  const rigRef = useRef(null);
  const guideInputRef = useRef(null);
  const isFirstMountRef = useRef(true);
  const [bubbleText, setBubbleText] = useState('');
  const [showPickBtn, setShowPickBtn] = useState(false);
  const [showResetBtn, setShowResetBtn] = useState(false);
  const [isParked, setIsParked] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideQuery, setGuideQuery] = useState('');
  const [guideMessage, setGuideMessage] = useState('');
  const [guideCta, setGuideCta] = useState(null);
  const [webglReady, setWebglReady] = useState(true);
  const bubbleTimerRef = useRef(null);
  const bubbleHoveredRef = useRef(false);

  const stateRef = useRef({
    x: 48,
    y: 14,
    vx: 0,
    vy: 0,
    targetX: 250,
    targetY: 78,
    yaw: 0.25,
    walkMix: 0,
    pauseUntil: 0,
    dashUntil: 0,
    nudgeTop: false,
    hopTimer: 0,
    curSpin: 0,
    targetSpin: 0,
    curFlip: 0,
    targetFlip: 0,
    curShyYaw: 0,
    mood: 'excited',
    moodUntil: 0,
    lookX: 0,
    lookY: 0,
    containerLeft: 0,
    containerTop: 0,
    isPressed: false,
    isHovered: false,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    lastPtrX: 0,
    lastPtrY: 0,
    lastPtrTime: 0,
    pressSquash: 0,
    tapStreak: 0,
    lastTapAt: 0,
    tapCycle: 0,
    pendingBurst: null,
  });

  const scheduleBubbleDismiss = (delayMs = 3600) => {
    clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = setTimeout(() => {
      if (bubbleHoveredRef.current) return;
      setBubbleText('');
      setShowPickBtn(false);
      setShowResetBtn(false);
    }, delayMs);
  };

  const showBubble = (msg, withPick = false, withReset = false, delayMs = 3600) => {
    setBubbleText(msg);
    setShowPickBtn(withPick);
    setShowResetBtn(withReset);
    scheduleBubbleDismiss(delayMs);
  };

  const reactMood = (mood, durationMs = 2000, hop = false) => {
    const st = stateRef.current;
    st.mood = mood;
    st.moodUntil = performance.now() + durationMs;
    if (hop) {
      st.hopTimer = Math.max(st.hopTimer, 0.72);
    }
  };

  const guideResults = useMemo(
    () => getGuideQueryResponse(guideQuery, catalogItems, activeCategory),
    [guideQuery, catalogItems, activeCategory]
  );

  const openVisitorGuide = () => {
    if (isParked) setIsParked(false);
    setGuideOpen(true);
    setBubbleText('');
    setShowPickBtn(false);
    setShowResetBtn(false);
    reactMood('excited', 2200, true);
    if (!guideMessage) {
      setGuideMessage(
        `Hi! I'm your OpsKit guide. Currently in ${activeCategory} (${itemCount} ${itemCount === 1 ? 'item' : 'items'}). Need a shortcut?`
      );
    }
    setTimeout(() => guideInputRef.current?.focus(), 60);
  };

  useEffect(() => {
    if (!guideOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setGuideOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [guideOpen]);

  useEffect(() => {
    const st = stateRef.current;
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      showBubble('Hi! Need a guide?', true, false, 4800);
      st.hopTimer = 0.7;
      st.mood = 'excited';
      st.moodUntil = performance.now() + 2200;
      return () => clearTimeout(bubbleTimerRef.current);
    }

    if (itemCount === 0 && hasActiveFilters) {
      showBubble(`0 in ${activeCategory} — reset?`, false, true, 4600);
      st.pauseUntil = performance.now() + 1200;
      st.mood = 'curious';
      st.moodUntil = performance.now() + 2400;
      return () => clearTimeout(bubbleTimerRef.current);
    }

    const formatter = SECTION_REACTIONS[activeCategory];
    const msg = formatter ? formatter(itemCount) : `${itemCount} in ${activeCategory}`;
    showBubble(msg, itemCount > 0, false, 3600);
    st.nudgeTop = true;
    st.pauseUntil = 0;
    st.hopTimer = 0.65;
    st.targetSpin += Math.PI * 2;
    st.mood = 'excited';
    st.moodUntil = performance.now() + 2100;
    return () => clearTimeout(bubbleTimerRef.current);
  }, [activeCategory, itemCount, hasActiveFilters]);

  useEffect(() => {
    const container = containerRef?.current;
    const mover = moverRef.current;
    const host = canvasHostRef.current;
    if (!container || !mover || !host) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return;
    }

    const getStageSize = () => (window.innerWidth < 640 ? 78 : 96);
    let sizePx = getStageSize();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(sizePx, sizePx);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.replaceChildren(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
    camera.position.set(0, 0.36, 4.45);
    camera.lookAt(0, 0.04, 0);

    const hemiLight = new THREE.HemisphereLight(0xfffdf9, 0x9a3412, 1.65);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(2.5, 4.2, 3.6);
    const fillLight = new THREE.DirectionalLight(0xfdece3, 0.55);
    fillLight.position.set(-2.4, 1.4, 2.2);
    const rimLight = new THREE.DirectionalLight(0xfb923c, 0.85);
    rimLight.position.set(-2.2, 2.0, -2.4);
    scene.add(hemiLight, keyLight, fillLight, rimLight);

    const rig = buildAvatarBotRig();
    rigRef.current = rig;
    scene.add(rig.root);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let bounds = { w: container.clientWidth || 360, h: container.clientHeight || 480 };
    let isSectionVisible = true;

    function pickWaypoint(preferUpper = false) {
      const padX = bounds.w < 640 ? 16 : 36;
      const minY = 8;
      const maxX = Math.max(padX + 40, bounds.w - (sizePx + 20));
      const maxY = preferUpper
        ? Math.min(185, Math.max(92, bounds.h * 0.28))
        : Math.max(115, bounds.h - (sizePx + 20));
      return {
        x: padX + Math.random() * (maxX - padX),
        y: minY + Math.random() * (maxY - minY),
      };
    }

    function updateBounds() {
      sizePx = getStageSize();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setSize(sizePx, sizePx);
      const rect = container.getBoundingClientRect();
      bounds = {
        w: container.clientWidth || window.innerWidth,
        h: Math.max(260, container.clientHeight || 480),
      };
      const st = stateRef.current;
      st.containerLeft = rect.left;
      st.containerTop = rect.top + window.scrollY;
      st.x = Math.min(st.x, Math.max(12, bounds.w - sizePx - 12));
      st.y = Math.min(st.y, Math.max(8, bounds.h - sizePx - 8));
      st.targetX = Math.min(st.targetX, Math.max(12, bounds.w - sizePx - 12));
      st.targetY = Math.min(st.targetY, Math.max(8, bounds.h - sizePx - 8));
    }

    updateBounds();
    const ro = new ResizeObserver(updateBounds);
    ro.observe(container);

    let rafId = 0;
    let prev = performance.now();
    let walkCycle = 0;
    let blinkClock = 0;

    let io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entries) => {
          isSectionVisible = Boolean(entries[0]?.isIntersecting);
          if (isSectionVisible && !rafId && !reducedMotion) {
            prev = performance.now();
            rafId = requestAnimationFrame(animate);
          }
        },
        { threshold: 0.02 }
      );
      io.observe(container);
    }

    function onWindowPointerMove(e) {
      if (e.pointerType !== 'mouse') return;
      const st = stateRef.current;
      const botViewportX = st.containerLeft + st.x + sizePx / 2;
      const botViewportY = st.containerTop - window.scrollY + st.y + sizePx / 2;
      const dx = (e.clientX - botViewportX) / 240;
      const dy = -(e.clientY - botViewportY) / 240;
      st.lookX = THREE.MathUtils.clamp(dx, -1, 1);
      st.lookY = THREE.MathUtils.clamp(dy, -1, 1);
    }
    function onWindowPointerUp() {
      const st = stateRef.current;
      st.isPressed = false;
      st.isDragging = false;
    }
    window.addEventListener('pointermove', onWindowPointerMove, { passive: true });
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerUp);
    window.addEventListener('blur', onWindowPointerUp);

    if (reducedMotion) {
      const parkedX = Math.max(12, bounds.w - sizePx - 16);
      mover.style.transform = `translate3d(${parkedX}px, 10px, 0)`;
      rig.root.rotation.y = -0.32;
      renderer.render(scene, camera);
      return () => {
        window.removeEventListener('pointermove', onWindowPointerMove);
        window.removeEventListener('pointerup', onWindowPointerUp);
        window.removeEventListener('pointercancel', onWindowPointerUp);
        window.removeEventListener('blur', onWindowPointerUp);
        ro.disconnect();
        io?.disconnect();
        rig.dispose();
        renderer.dispose();
        rigRef.current = null;
      };
    }

    const damp = (cur, target, lambda, dt) =>
      cur + (target - cur) * (1 - Math.exp(-lambda * dt));

    function animate(now) {
      if (!isSectionVisible) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);

      const dt = Math.min(0.04, Math.max(0.001, (now - prev) / 1000));
      prev = now;
      const st = stateRef.current;
      const isDashing = now < st.dashUntil;
      const baseMaxSpeed = bounds.w < 640 ? 44 : 62;
      const maxSpeed = isDashing ? baseMaxSpeed * 1.55 : baseMaxSpeed;

      if (st.pendingBurst) {
        rig.spawnBurst(st.pendingBurst.count, st.pendingBurst.isSuper);
        st.pendingBurst = null;
      }

      if (st.isDragging) {
        st.walkMix = damp(st.walkMix, 0.35, 10, dt);
        st.yaw = damp(st.yaw, THREE.MathUtils.clamp(st.vx * 0.004, -0.65, 0.65), 10, dt);
      } else if (isParked) {
        const parkedX = Math.max(12, bounds.w - sizePx - 16);
        st.vx = 0;
        st.vy = 0;
        st.x = damp(st.x, parkedX, 6, dt);
        st.y = damp(st.y, 10, 6, dt);
        st.yaw = damp(st.yaw, -0.3, 6, dt);
        st.walkMix = damp(st.walkMix, 0, 8, dt);
      } else {
        if (st.nudgeTop) {
          st.nudgeTop = false;
          const next = pickWaypoint(true);
          st.targetX = next.x;
          st.targetY = next.y;
        }

        if (st.isHovered && !isDashing) {
          st.vx = damp(st.vx, 0, 9, dt);
          st.vy = damp(st.vy, 0, 9, dt);
          st.yaw = damp(st.yaw, st.lookX * 0.25, 6, dt);
        } else if (now < st.pauseUntil && !isDashing) {
          st.vx = damp(st.vx, 0, 7, dt);
          st.vy = damp(st.vy, 0, 7, dt);
          const curiosityYaw = Math.sin(now * 0.0018) * 0.24;
          st.yaw = damp(st.yaw, curiosityYaw, 3.5, dt);
        } else {
          const dx = st.targetX - st.x;
          const dy = st.targetY - st.y;
          const dist = Math.hypot(dx, dy);

          if (dist < 14) {
            st.dashUntil = 0;
            st.pauseUntil = now + 1500 + Math.random() * 1400;
            st.mood = Math.random() < 0.45 ? 'curious' : 'wink';
            st.moodUntil = st.pauseUntil;
            const next = pickWaypoint(false);
            st.targetX = next.x;
            st.targetY = next.y;
          } else {
            const arrivalScale = Math.min(1, dist / 64);
            const targetSpeed = maxSpeed * (0.28 + 0.72 * arrivalScale);
            const desiredVx = (dx / dist) * targetSpeed;
            const desiredVy = (dy / dist) * targetSpeed;
            st.vx = damp(st.vx, desiredVx, isDashing ? 8 : 4.5, dt);
            st.vy = damp(st.vy, desiredVy, isDashing ? 8 : 4.5, dt);
          }
        }

        st.x += st.vx * dt;
        st.y += st.vy * dt;

        // Soft wall bounce if flung by drag
        const minX = 10;
        const minY = 6;
        const maxX = Math.max(20, bounds.w - sizePx - 10);
        const maxY = Math.max(20, bounds.h - sizePx - 6);
        if (st.x < minX) {
          st.x = minX;
          st.vx = Math.abs(st.vx) * 0.55;
        } else if (st.x > maxX) {
          st.x = maxX;
          st.vx = -Math.abs(st.vx) * 0.55;
        }
        if (st.y < minY) {
          st.y = minY;
          st.vy = Math.abs(st.vy) * 0.55;
        } else if (st.y > maxY) {
          st.y = maxY;
          st.vy = -Math.abs(st.vy) * 0.55;
        }

        const curSpeed = Math.hypot(st.vx, st.vy);
        const speedRatio = Math.min(1, curSpeed / baseMaxSpeed);
        st.walkMix = damp(st.walkMix, speedRatio, 8, dt);

        if (curSpeed > 4 && !st.isHovered) {
          const desiredYaw = Math.max(-0.52, Math.min(0.52, (st.vx / maxSpeed) * 0.52));
          st.yaw = damp(st.yaw, desiredYaw, 5, dt);
        }
      }

      mover.style.transform = `translate3d(${st.x.toFixed(2)}px, ${st.y.toFixed(2)}px, 0)`;

      walkCycle += dt * (4 + st.walkMix * (isDashing ? 11 : 7.5));
      const swing = Math.sin(walkCycle) * Math.min(1.15, st.walkMix);
      const bounce = Math.abs(Math.cos(walkCycle)) * Math.min(1.1, st.walkMix);
      const breath = Math.sin(now * 0.004) * Math.max(0, 1 - st.walkMix);

      rig.leftLegPivot.rotation.x = swing * 0.62;
      rig.rightLegPivot.rotation.x = -swing * 0.62;
      rig.leftArmPivot.rotation.x = -swing * 0.54;
      rig.rightArmPivot.rotation.x = swing * 0.54;

      // Rubber-toy press squash while pressed
      st.pressSquash = damp(st.pressSquash, st.isPressed && !st.isDragging ? 1 : 0, 16, dt);

      const baseBodyY = bounce * 0.08 + breath * 0.03 - st.pressSquash * 0.1;
      let targetRotZ = swing * 0.055 + (1 - Math.min(1, st.walkMix)) * (st.yaw * -0.14);

      let squashY = 1 + (bounce * 0.065 - Math.max(0, 1 - st.walkMix) * 0.015) + breath * 0.025;
      let squashXZ = 1 - bounce * 0.03 - breath * 0.015;
      squashY -= st.pressSquash * 0.18;
      squashXZ += st.pressSquash * 0.12;

      // Continuous spin & flip angles (never snap back or unwind on rapid multi-taps)
      st.curSpin = damp(st.curSpin, st.targetSpin, 9, dt);
      st.curFlip = damp(st.curFlip, st.targetFlip, 9, dt);

      let hopY = 0;
      if (st.hopTimer > 0) {
        st.hopTimer = Math.max(0, st.hopTimer - dt * 2.0);
        const p = 1 - st.hopTimer;
        const arc = Math.sin(p * Math.PI);
        hopY = arc * 0.42;
        squashY += arc * 0.11;
        squashXZ -= arc * 0.05;
        rig.leftArmPivot.rotation.z = damp(rig.leftArmPivot.rotation.z, arc * 0.65, 14, dt);
        rig.rightArmPivot.rotation.z = damp(rig.rightArmPivot.rotation.z, -arc * 0.65, 14, dt);
      } else {
        rig.leftArmPivot.rotation.z = damp(rig.leftArmPivot.rotation.z, st.isHovered ? 0.25 : 0, 10, dt);
        rig.rightArmPivot.rotation.z = damp(rig.rightArmPivot.rotation.z, st.isHovered ? -0.25 : 0, 10, dt);
      }

      const activeMood = isParked
        ? 'sleepy'
        : st.isDragging
          ? 'dizzy'
          : now < st.moodUntil
            ? st.mood
            : st.isHovered
              ? 'curious'
              : st.walkMix > 0.25
                ? 'happy'
                : 'curious';

      if (activeMood === 'dizzy') {
        targetRotZ += Math.sin(now * 0.018) * 0.16;
      }

      rig.bodyPivot.rotation.z = damp(rig.bodyPivot.rotation.z, targetRotZ, 10, dt);
      rig.bodyPivot.rotation.x = st.curFlip;

      const showSmile = activeMood === 'happy' || activeMood === 'wink' || activeMood === 'cheeky' || activeMood === 'shy';
      rig.mouthSmile.visible = showSmile;
      rig.tongueMesh.visible = activeMood === 'cheeky';
      rig.mouthExcited.visible = activeMood === 'excited';
      rig.mouthCurious.visible = activeMood === 'curious' || activeMood === 'starstruck' || activeMood === 'dizzy';
      rig.mouthSleep.visible = activeMood === 'sleepy';

      const targetCheekOpacity =
        activeMood === 'shy'
          ? 0.96
          : activeMood === 'excited' || activeMood === 'wink' || activeMood === 'cheeky'
            ? 0.9
            : activeMood === 'sleepy'
              ? 0.28
              : 0.62;
      rig.cheekMat.opacity = damp(rig.cheekMat.opacity, targetCheekOpacity, 8, dt);

      const targetBrowY =
        activeMood === 'curious' || activeMood === 'starstruck'
          ? 0.33
          : activeMood === 'excited'
            ? 0.32
            : activeMood === 'sleepy'
              ? 0.25
              : 0.29;
      const targetBrowZ =
        activeMood === 'curious' || activeMood === 'cheeky'
          ? 0.18
          : activeMood === 'sleepy' || activeMood === 'shy'
            ? -0.08
            : 0;
      rig.browGroup.position.y = damp(rig.browGroup.position.y, targetBrowY, 8, dt);
      rig.browGroup.rotation.z = damp(rig.browGroup.rotation.z, targetBrowZ, 8, dt);

      // Golden antenna glow during starstruck or 5-tap combo
      const isSuper = activeMood === 'starstruck' || st.tapStreak >= 5;
      rig.antennaTipMat.emissive.setHex(isSuper ? 0xf59e0b : 0x000000);
      rig.antennaTipMat.emissiveIntensity = damp(rig.antennaTipMat.emissiveIntensity, isSuper ? 1.1 : 0, 8, dt);

      rig.bodyPivot.position.y = baseBodyY + hopY;
      rig.bodyPivot.scale.set(squashXZ, squashY, squashXZ);

      const targetShyYaw = activeMood === 'shy' ? -0.34 : 0;
      st.curShyYaw = damp(st.curShyYaw, targetShyYaw, 8, dt);
      rig.root.rotation.y = st.yaw + st.curShyYaw + st.curSpin;

      const antennaSpeed = activeMood === 'excited' || st.isHovered ? 0.015 : activeMood === 'sleepy' ? 0.002 : 0.006;
      const antennaAmp = activeMood === 'excited' || st.isHovered ? 0.24 : activeMood === 'sleepy' ? 0.05 : 0.16;
      rig.antennaPivot.rotation.z = Math.sin(now * antennaSpeed) * antennaAmp - rig.bodyPivot.rotation.z * 0.8;

      let targetPupilX = THREE.MathUtils.clamp(st.yaw * 0.07 + st.lookX * 0.038, -0.044, 0.044);
      let targetPupilY = THREE.MathUtils.clamp(st.lookY * 0.032, -0.034, 0.034);
      if (activeMood === 'dizzy') {
        targetPupilX = Math.cos(now * 0.024) * 0.04;
        targetPupilY = Math.sin(now * 0.024) * 0.034;
      } else if (activeMood === 'shy') {
        targetPupilX = 0.036;
        targetPupilY = -0.018;
      }
      rig.pupilGroup.position.x = damp(rig.pupilGroup.position.x, targetPupilX, 10, dt);
      rig.pupilGroup.position.y = damp(rig.pupilGroup.position.y, targetPupilY, 10, dt);
      rig.shadowMesh.scale.setScalar(Math.max(0.5, 1 - hopY * 0.5));

      blinkClock += dt;
      const blinkCycle = blinkClock % 4.6;
      const isBlinking =
        (blinkCycle > 4.2 && blinkCycle < 4.32) || (blinkCycle > 4.4 && blinkCycle < 4.5);
      const targetEyeY = isBlinking
        ? 0.12
        : activeMood === 'sleepy'
          ? 0.28
          : activeMood === 'wink'
            ? 0.3
            : activeMood === 'excited' || activeMood === 'starstruck'
              ? 1.1
              : 1;
      rig.eyeGroup.scale.y = damp(rig.eyeGroup.scale.y, targetEyeY, 14, dt);
      rig.eyeGroup.scale.x = damp(
        rig.eyeGroup.scale.x,
        activeMood === 'excited' || activeMood === 'starstruck' ? 1.07 : 1,
        10,
        dt
      );

      // Update 3D burst particles
      for (let i = 0; i < rig.particles.length; i += 1) {
        const p = rig.particles[i];
        if (p.life <= 0) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.mesh.visible = false;
          continue;
        }
        p.vy -= 4.2 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += 5 * dt;
        p.mesh.rotation.y += 6 * dt;
        const frac = p.life / p.maxLife;
        p.mat.opacity = frac;
        p.mesh.scale.setScalar(0.55 + frac * 0.55);
      }

      renderer.render(scene, camera);
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerUp);
      window.removeEventListener('blur', onWindowPointerUp);
      ro.disconnect();
      io?.disconnect();
      rig.dispose();
      renderer.dispose();
      host.replaceChildren();
      rigRef.current = null;
    };
  }, [containerRef, isParked]);

  if (!webglReady) return null;

  function triggerPlayTap() {
    const st = stateRef.current;
    const now = performance.now();
    st.tapStreak = now - st.lastTapAt < 1400 ? st.tapStreak + 1 : 1;
    st.lastTapAt = now;

    if (isParked) {
      setIsParked(false);
    }

    // Pick random non-repeating expression
    const choices = TAP_EXPRESSIONS.filter((entry) => entry.mood !== st.mood);
    const chosen = choices[Math.floor(Math.random() * choices.length)] || TAP_EXPRESSIONS[0];
    const line = chosen.lines[Math.floor(Math.random() * chosen.lines.length)];

    // Cycle playful trick: spin -> backflip -> turbo dash
    const trick = st.tapCycle % 3;
    st.tapCycle += 1;

    if (st.tapStreak >= 5) {
      st.mood = 'starstruck';
      st.moodUntil = now + 2600;
      st.hopTimer = 1;
      st.targetSpin += Math.PI * 2;
      st.pendingBurst = { count: 8, isSuper: true };
      showBubble(`Super Bot! (${st.tapStreak}x)`, Boolean(onPickRandomItem));
      return;
    }

    st.mood = chosen.mood;
    st.moodUntil = now + 2100;
    st.pauseUntil = now + 900;

    if (trick === 2) {
      // High cheerful wiggle-hop in place when tapped so cursor stays aligned; scurries smoothly once hover leaves
      st.hopTimer = 1;
      st.targetSpin += Math.PI * 2;
      st.pendingBurst = { count: 7, isSuper: false };
      if (!st.isHovered) {
        const container = containerRef?.current;
        const w = container?.clientWidth || window.innerWidth;
        const h = container?.clientHeight || 420;
        st.targetX = st.x > w / 2 ? Math.max(24, st.x - 140) : Math.min(w - 110, st.x + 140);
        st.targetY = Math.max(20, Math.min(h - 110, st.y + (Math.random() - 0.5) * 90));
        st.pauseUntil = 0;
        st.dashUntil = now + 1300;
      }
      showBubble(`${line}`, Boolean(onPickRandomItem));
    } else {
      st.hopTimer = 1;
      if (trick === 1) {
        st.targetFlip -= Math.PI * 2;
      } else {
        st.targetSpin += Math.PI * 2;
      }
      st.pendingBurst = { count: 6, isSuper: false };
      showBubble(line, Boolean(onPickRandomItem));
    }
  }

  function handleBotPointerDown(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const st = stateRef.current;
    st.isPressed = true;
    st.isDragging = false;
    st.dragStartX = e.clientX;
    st.dragStartY = e.clientY;
    st.lastPtrX = e.clientX;
    st.lastPtrY = e.clientY;
    st.lastPtrTime = performance.now();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture failures
    }
  }

  function handleBotPointerMove(e) {
    const st = stateRef.current;
    if (!st.isPressed) return;
    const moveDist = Math.hypot(e.clientX - st.dragStartX, e.clientY - st.dragStartY);
    if (!st.isDragging && moveDist > 12) {
      st.isDragging = true;
      st.lastPtrX = e.clientX;
      st.lastPtrY = e.clientY;
      st.lastPtrTime = performance.now();
      if (isParked) setIsParked(false);
    }
    if (st.isDragging) {
      const now = performance.now();
      const dtSec = Math.max(0.012, (now - st.lastPtrTime) / 1000);
      const dx = e.clientX - st.lastPtrX;
      const dy = e.clientY - st.lastPtrY;
      st.x += dx;
      st.y += dy;
      st.vx = THREE.MathUtils.clamp(dx / dtSec, -180, 180);
      st.vy = THREE.MathUtils.clamp(dy / dtSec, -180, 180);
      st.lastPtrX = e.clientX;
      st.lastPtrY = e.clientY;
      st.lastPtrTime = now;
    }
  }

  function handleBotPointerUp(e) {
    const st = stateRef.current;
    if (!st.isPressed) return;
    const wasDragging = st.isDragging;
    st.isPressed = false;
    st.isDragging = false;
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release failures
    }

    if (wasDragging) {
      st.mood = 'dizzy';
      st.moodUntil = performance.now() + 1800;
      st.pauseUntil = performance.now() + 900;
      st.pendingBurst = { count: 5, isSuper: false };
      showBubble('Whoa!', Boolean(onPickRandomItem));
      return;
    }

    triggerPlayTap();
  }

  const triggerGuideAction = (label, msg, action, mood = 'excited') => {
    reactMood(mood, 2200, true);
    setGuideQuery('');
    setGuideMessage(msg);
    setGuideCta(null);
    if (action) onGuideNavigate?.(action);
    if (label === 'Paid Delivery?') {
      setGuideCta({ label: 'Show Paid Items', action: { type: 'filter', priceFilter: 'paid' } });
    }
  };

  return (
    <>
      <div
        ref={moverRef}
        aria-live="off"
        className="pointer-events-none absolute top-0 left-0 z-30 will-change-transform"
      >
        {bubbleText && (
          <div
            onPointerEnter={() => {
              bubbleHoveredRef.current = true;
              clearTimeout(bubbleTimerRef.current);
            }}
            onPointerLeave={() => {
              bubbleHoveredRef.current = false;
              scheduleBubbleDismiss(2200);
            }}
            className="pointer-events-auto absolute bottom-full left-1/2 -translate-x-1/2 mb-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1C1917]/95 text-[#FFFDF9] border border-white/15 text-[10px] font-mono-code font-medium shadow-md whitespace-nowrap"
          >
            <span>{bubbleText}</span>
            {showResetBtn && onGuideNavigate && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onGuideNavigate({ type: 'reset' });
                }}
                className="px-1.5 py-0.5 rounded-full bg-[var(--accent)] text-[#FFFDF9] text-[9px] font-semibold hover:bg-[var(--accent-hover)] cursor-pointer"
              >
                Reset
              </button>
            )}
            {onGuideNavigate && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openVisitorGuide();
                }}
                className="px-1.5 py-0.5 rounded-full bg-[var(--accent)] text-[#FFFDF9] text-[9px] font-semibold hover:bg-[var(--accent-hover)] cursor-pointer"
              >
                Guide
              </button>
            )}
            {showPickBtn && onPickRandomItem && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPickRandomItem();
                }}
                className="px-1.5 py-0.5 rounded-full bg-white/12 text-[#FFFDF9] text-[9px] font-semibold hover:bg-white/22 cursor-pointer"
              >
                Pick
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsParked((v) => !v);
                setBubbleText('');
                setShowPickBtn(false);
                setShowResetBtn(false);
              }}
              title={isParked ? 'Wake bot' : 'Park bot'}
              aria-label={isParked ? 'Wake 3D bot' : 'Park 3D bot'}
              className="text-[#FB923C] hover:text-white font-bold cursor-pointer pl-0.5"
            >
              {isParked ? '▶' : 'zZ'}
            </button>
          </div>
        )}

        <button
          type="button"
          onPointerDown={handleBotPointerDown}
          onPointerMove={handleBotPointerMove}
          onPointerUp={handleBotPointerUp}
          onPointerCancel={handleBotPointerUp}
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') {
              stateRef.current.isHovered = true;
              if (!guideOpen && !bubbleText) {
                showBubble('Tap to play or Guide!', Boolean(onPickRandomItem), false, 3400);
              }
            }
          }}
          onPointerLeave={() => {
            stateRef.current.isHovered = false;
          }}
          title={isParked ? 'Tap to wake OpsKit 3D Guide Bot' : 'Tap to play or open Visitor Guide'}
          aria-label="OpsKit 3D visitor guide mascot"
          className="pointer-events-auto block w-[78px] h-[78px] sm:w-[96px] sm:h-[96px] cursor-grab active:cursor-grabbing select-none touch-none focus-visible:outline-none"
        >
          <div ref={canvasHostRef} className="w-full h-full pointer-events-none" />
        </button>
      </div>

      {guideOpen && (
        <aside
          aria-label="OpsKit Visitor Guide"
          className="fixed right-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] sm:right-5 sm:bottom-5 z-40 w-[min(336px,calc(100vw-1.5rem))] rounded-[20px] bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-2xl overflow-hidden animate-panel"
        >
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#1C1917] text-[#FFFDF9]">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-6 h-6 rounded-full bg-[var(--accent)] inline-flex items-center justify-center shrink-0">
                <Compass size={13} weight="bold" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-xs font-bold leading-tight truncate">OpsKit Guide</p>
                <p className="font-mono-code text-[9px] text-white/70 truncate">
                  {activeCategory} · {itemCount} {itemCount === 1 ? 'item' : 'items'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setIsParked((v) => !v)}
                title={isParked ? 'Wake 3D bot' : 'Park 3D bot'}
                aria-label={isParked ? 'Wake 3D bot' : 'Park 3D bot'}
                className="w-7 h-7 rounded-full hover:bg-white/10 inline-flex items-center justify-center text-[#FB923C] cursor-pointer"
              >
                {isParked ? <Play size={12} weight="fill" aria-hidden="true" /> : <Moon size={12} weight="bold" aria-hidden="true" />}
              </button>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Close visitor guide"
                className="w-7 h-7 rounded-full hover:bg-white/10 inline-flex items-center justify-center text-white/80 hover:text-white cursor-pointer"
              >
                <X size={13} weight="bold" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="p-3 space-y-2.5 max-h-[min(70vh,430px)] overflow-y-auto">
            {/* Search / Ask input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (guideResults.matches[0]) {
                  reactMood('excited', 2200, true);
                  onGuideNavigate?.({ type: 'item', item: guideResults.matches[0] });
                  setGuideOpen(false);
                } else if (guideResults.cta?.action) {
                  reactMood('wink', 1800, true);
                  onGuideNavigate?.(guideResults.cta.action);
                }
              }}
              className="relative"
            >
              <MagnifyingGlass
                size={13}
                weight="bold"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={guideInputRef}
                type="search"
                value={guideQuery}
                onChange={(e) => {
                  setGuideQuery(e.target.value);
                  reactMood('curious', 1500, false);
                }}
                placeholder="Ask or search (n8n, free, prompt, paid)..."
                aria-label="Ask visitor guide or search catalog"
                className="w-full h-8 pl-8 pr-3 rounded-xl bg-[var(--bg)] border border-hairline text-[11px] text-primary placeholder:text-muted focus:outline-none focus:border-[var(--accent)]"
              />
            </form>

            {/* Bot Response Box */}
            <div className="rounded-xl bg-[var(--bg)] border border-hairline p-2.5 text-[11px] leading-relaxed text-secondary">
              <p className="text-primary font-medium">
                {guideQuery.trim()
                  ? guideResults.answer
                  : guideMessage || guideResults.answer}
              </p>

              {(guideQuery.trim() ? guideResults.cta : guideCta) && (
                <button
                  type="button"
                  onClick={() => {
                    const targetCta = guideQuery.trim() ? guideResults.cta : guideCta;
                    if (targetCta?.action) {
                      onGuideNavigate?.(targetCta.action);
                      reactMood('excited', 2000, true);
                    }
                  }}
                  className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#FFFDF9] text-[10px] font-semibold cursor-pointer"
                >
                  <span>{(guideQuery.trim() ? guideResults.cta : guideCta).label}</span>
                  <ArrowUpRight size={10} weight="bold" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Matching Items */}
            {guideQuery.trim() && guideResults.matches.length > 0 && (
              <div className="space-y-1.5">
                {guideResults.matches.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      reactMood('excited', 2200, true);
                      onGuideNavigate?.({ type: 'item', item });
                      setGuideOpen(false);
                    }}
                    className="w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border border-hairline bg-[var(--bg)] hover:border-[var(--accent)]/50 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-primary truncate">{item.title}</p>
                      <p className="font-mono-code text-[9px] text-muted truncate">
                        {item.category} · {item.pricingType === 'free' ? 'Free PDF' : 'Paid Kit'}
                      </p>
                    </div>
                    <ArrowUpRight size={13} weight="bold" className="text-[var(--accent)] shrink-0" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}

            {/* Quick Navigation Chips */}
            <div>
              <p className="font-mono-code text-[9px] uppercase tracking-wider text-muted mb-1.5">
                Quick Shortcuts
              </p>
              <div className="flex flex-wrap gap-1.5">
                {GUIDE_SHORTCUTS.map((sc) => (
                  <button
                    key={sc.label}
                    type="button"
                    onClick={() => triggerGuideAction(sc.label, sc.msg, sc.action, sc.mood)}
                    className="px-2.5 py-1 rounded-full bg-[var(--bg)] hover:bg-[var(--accent-soft)] border border-hairline text-[10px] font-medium text-primary cursor-pointer"
                  >
                    {sc.label}
                  </button>
                ))}
                {onPickRandomItem && (
                  <button
                    type="button"
                    onClick={() => {
                      reactMood('starstruck', 2200, true);
                      onPickRandomItem();
                      setGuideOpen(false);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#FFFDF9] text-[10px] font-semibold cursor-pointer"
                  >
                    <Sparkle size={10} weight="fill" aria-hidden="true" />
                    <span>Surprise Me</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
