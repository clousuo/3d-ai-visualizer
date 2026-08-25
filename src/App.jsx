import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { Midi } from '@tonejs/midi';
import * as Tone from 'tone';

const CAMERA_PRESETS = {
  isometric: { pos: [0, 22, 32], target: [0, 0, -5], name: 'Isometric' },
  overhead: { pos: [0, 42, 0.1], target: [0, 0, -10], name: 'Top Down' },
  keyboard: { pos: [0, 3.5, 16], target: [0, 0.5, -10], name: 'Keyboard' },
  side: { pos: [-22, 10, 8], target: [0, 0, -10], name: 'Cinematic' },
  free: { name: 'Free Orbit' }
};

const THEMES = {
  minimalLight: { name: 'Minimal Light', bg: '#000000', pianoWhite: '#e5e5e5', pianoBlack: '#262626', fallingNotes: '#ffffff', envParticles: '#737373', hitParticles: '#ffffff', rainbowKeys: false },
  classicWood: { name: 'Classic Acoustic', bg: '#120d08', pianoWhite: '#fdfbf7', pianoBlack: '#2c1e12', fallingNotes: '#e69533', envParticles: '#d9a05b', hitParticles: '#f5c277', rainbowKeys: false },
  midnightSlate: { name: 'Midnight Slate', bg: '#0f172a', pianoWhite: '#cbd5e1', pianoBlack: '#1e293b', fallingNotes: '#38bdf8', envParticles: '#94a3b8', hitParticles: '#38bdf8', rainbowKeys: false },
  synthwave: { name: 'Synthwave', bg: '#0a0112', pianoWhite: '#cccccc', pianoBlack: '#111111', fallingNotes: '#ff007f', envParticles: '#00d2d3', hitParticles: '#00ffff', rainbowKeys: false },
  cyberpunk: { name: 'Cyberpunk', bg: '#050b14', pianoWhite: '#feca57', pianoBlack: '#0f2027', fallingNotes: '#ff9f43', envParticles: '#ff6b6b', hitParticles: '#feca57', rainbowKeys: false },
  emerald: { name: 'Neon Forest', bg: '#011612', pianoWhite: '#cccccc', pianoBlack: '#00291d', fallingNotes: '#1dd1a1', envParticles: '#54a0ff', hitParticles: '#10ac84', rainbowKeys: false },
  nebula: { name: 'Deep Nebula', bg: '#080214', pianoWhite: '#e2e8f0', pianoBlack: '#1a103c', fallingNotes: '#c084fc', envParticles: '#f472b6', hitParticles: '#e879f9', rainbowKeys: false },
  magma: { name: 'Magma Flare', bg: '#140402', pianoWhite: '#fed7aa', pianoBlack: '#290f07', fallingNotes: '#f97316', envParticles: '#ef4444', hitParticles: '#fb923c', rainbowKeys: false },
  matrixHologram: { name: 'Hologram Matrix', bg: '#020c05', pianoWhite: '#86efac', pianoBlack: '#052e16', fallingNotes: '#22c55e', envParticles: '#4ade80', hitParticles: '#bbf7d0', rainbowKeys: false },
  rainbowSpectrum: { name: 'Prismatic Spectrum', bg: '#050505', pianoWhite: '#ffffff', pianoBlack: '#18181b', fallingNotes: '#ffffff', envParticles: '#a1a1aa', hitParticles: '#ffffff', rainbowKeys: true },
  sunsetDrive: { name: 'Sunset Drive', bg: '#16081a', pianoWhite: '#fbcfe8', pianoBlack: '#3b0764', fallingNotes: '#f43f5e', envParticles: '#fb923c', hitParticles: '#fb7185', rainbowKeys: false },
  arcticFrost: { name: 'Arctic Frost', bg: '#020617', pianoWhite: '#f8fafc', pianoBlack: '#0f172a', fallingNotes: '#38bdf8', envParticles: '#bae6fd', hitParticles: '#7dd3fc', rainbowKeys: false },
  cherryBlossom: { name: 'Cherry Blossom', bg: '#1f0c14', pianoWhite: '#fff1f2', pianoBlack: '#4c0519', fallingNotes: '#fb7185', envParticles: '#f472b6', hitParticles: '#fda4af', rainbowKeys: false },
  goldenHour: { name: 'Golden Hour', bg: '#170f01', pianoWhite: '#fef3c7', pianoBlack: '#451a03', fallingNotes: '#f59e0b', envParticles: '#fbbf24', hitParticles: '#fde68a', rainbowKeys: false },
  deepAbyss: { name: 'Deep Abyss', bg: '#01060f', pianoWhite: '#e0f2fe', pianoBlack: '#082f49', fallingNotes: '#0ea5e9', envParticles: '#0284c7', hitParticles: '#38bdf8', rainbowKeys: false },
  toxicWaste: { name: 'Toxic Waste', bg: '#061003', pianoWhite: '#ecfccb', pianoBlack: '#1a2e05', fallingNotes: '#84cc16', envParticles: '#bef264', hitParticles: '#a3e635', rainbowKeys: false },
  royalAmethyst: { name: 'Royal Amethyst', bg: '#0d021a', pianoWhite: '#f3e8ff', pianoBlack: '#3b0764', fallingNotes: '#a855f7', envParticles: '#d8b4fe', hitParticles: '#c084fc', rainbowKeys: false },
  solarFlare: { name: 'Solar Flare', bg: '#1a0500', pianoWhite: '#ffedd5', pianoBlack: '#431407', fallingNotes: '#ea580c', envParticles: '#f97316', hitParticles: '#fb923c', rainbowKeys: false },
  monochromeNoir: { name: 'Monochrome Noir', bg: '#09090b', pianoWhite: '#fafafa', pianoBlack: '#27272a', fallingNotes: '#ffffff', envParticles: '#71717a', hitParticles: '#d4d4d8', rainbowKeys: false },
  electricLime: { name: 'Electric Lime', bg: '#021008', pianoWhite: '#f0fdf4', pianoBlack: '#052e16', fallingNotes: '#10b981', envParticles: '#34d399', hitParticles: '#6ee7b7', rainbowKeys: false }
};

const EXPORT_RESOLUTIONS = {
  '720p': { label: '720p', width: 1280, height: 720 },
  '1080p': { label: '1080p', width: 1920, height: 1080 },
  '1440p': { label: '1440p (2K)', width: 2560, height: 1440 },
  '2160p': { label: '2160p (4K)', width: 3840, height: 2160 }
};

const EXPORT_FRAMERATES = [24, 30, 60];

const EXPORT_QUALITY_PRESETS = {
  standard: { label: 'Standard', mbps: 16 },
  high: { label: 'High', mbps: 40 },
  ultra: { label: 'Ultra', mbps: 80 }
};

const truncateFilename = (name, maxLength = 17) => {
  if (!name) return '';
  if (name.length > maxLength) {
    return name.slice(0, maxLength) + '...';
  }
  return name;
};

export default function App() {
  const mountRef = useRef(null);
  const canvasRef = useRef(null);

  const [midiData, setMidiData] = useState(null);
  const [audioLoaded, setAudioLoaded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSynthMuted, setIsSynthMuted] = useState(false);
  const [fileName, setFileName] = useState('');
  const [audioName, setAudioName] = useState('');
  const [camMode, setCamMode] = useState('isometric');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [activeTab, setActiveTab] = useState('general');
  const [openAccordions, setOpenAccordions] = useState({
    generalTiming: true,
    generalBloom: true,
    themePresets: true,
    themeColors: true,
    themeNotes: true,
    particlesAura: true,
    particlesHit: true,
    particlesAdvancedPhysics: false,
    exportGeneral: true
  });

  const toggleAccordion = (key) => {
    setOpenAccordions(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isSeeking, setIsSeeking] = useState(false);

  const [showStartMenu, setShowStartMenu] = useState(true);
  const [pendingMidiBuffer, setPendingMidiBuffer] = useState(null);
  const [pendingMidiName, setPendingMidiName] = useState('');
  const [pendingAudioUrl, setPendingAudioUrl] = useState(null);
  const [pendingAudioName, setPendingAudioName] = useState('');

  const [isRecording, setIsRecording] = useState(false);
  const [exportStatus, setExportStatus] = useState('');
  const [isExportPanelOpen, setIsExportPanelOpen] = useState(false);
  const [exportSettings, setExportSettings] = useState({
    resolution: '1080p',
    fps: 60,
    quality: 'high'
  });
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const rendererRef = useRef(null);
  const composerRef = useRef(null);
  const isRecordingRef = useRef(false);
  const exportRestoreRef = useRef(null);
  const isSynthMutedRef = useRef(false);

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  useEffect(() => {
    isSynthMutedRef.current = isSynthMuted;
  }, [isSynthMuted]);

  const [settings, setSettings] = useState({
    bg: '#000000',
    pianoWhite: '#e5e5e5', 
    pianoBlack: '#262626',
    fallingNotes: '#ffffff',
    envParticles: '#737373',
    hitParticles: '#ffffff',
    rainbowKeys: false,
    useNoteColorForParticles: false,
    matchKeyFlashToFallingNote: false,
    bloomThreshold: 0.3,
    midiOffsetMs: 0, 
    audioOffsetMs: 0,
    
    showEnvParticles: true,
    envMotionStyle: 'float', 
    envParticleCount: 4000, 
    envSpeed: 1.0,          
    
    showHitParticles: true,
    hitParticleStyle: 'burst', 
    particleCount: 30,
    baseParticleSize: 1.8,
    sizeVariation: 0.8,
    burstRadius: 0.6,
    burstSpeed: 0.35,
    liveliness: 1.0,
    gravity: -0.05,
    drag: 0.98,
    fadeSpeed: 1.0
  });

  const configRef = useRef(settings);
  useEffect(() => {
    configRef.current = settings;
  }, [settings]);

  const keysRef = useRef([]);
  const activeNotesRef = useRef([]);
  const synthRef = useRef(null);
  const audioPlayerRef = useRef(null);
  const cameraRef = useRef(null);
  const sceneRef = useRef(null);
  const controlsRef = useRef(null);

  const bloomPassRef = useRef(null);
  const envParticlesMeshRef = useRef(null);
  const envParticleGeoRef = useRef(null);
  const hitParticlesPoolRef = useRef(null);

  const targetCamPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.isometric.pos));
  const targetCamLook = useRef(new THREE.Vector3(...CAMERA_PRESETS.isometric.target));

  const speedFactor = 18; 
  const hitAlignmentOffset = -1.80; 

  const setupAudioPlayerFromUrl = (objectUrl) => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.dispose();
    }

    const player = new Tone.Player({
      url: objectUrl,
      autostart: false,
      onload: () => {
        setAudioLoaded(true);
      }
    }).toDestination();

    audioPlayerRef.current = player;
  };

  const processMidiArrayBuffer = (arrayBuffer, name, audioUrlToAttach = null, audioFileName = '') => {
    setFileName(name);
    const midi = new Midi(arrayBuffer);
    setMidiData(midi);

    let maxTrackDuration = midi.duration || 0;
    midi.tracks.forEach(track => {
      track.notes.forEach(note => {
        const endTime = note.time + note.duration;
        if (endTime > maxTrackDuration) maxTrackDuration = endTime;
      });
    });
    setDuration(maxTrackDuration > 0 ? maxTrackDuration : 10);

    if (audioUrlToAttach) {
      setAudioName(audioFileName);
      setupAudioPlayerFromUrl(audioUrlToAttach);
    }

    setShowStartMenu(false);

    Tone.Transport.stop();
    Tone.Transport.cancel();
    Tone.Transport.seconds = 0;
    setCurrentTime(0);
    setIsPlaying(false);

    keysRef.current.forEach((k) => {
      k.intensity = 0.0;
      k.mesh.material.emissive.set(0x000000);
      k.mesh.material.emissiveIntensity = 0.0;
      k.mesh.position.y = 0;
    });

    activeNotesRef.current.forEach((n) => sceneRef.current.remove(n.mesh));
    activeNotesRef.current = [];

    const noteList = [];
    const offsetSec = configRef.current.midiOffsetMs / 1000.0;
    const radius = 0.22;

    midi.tracks.forEach((track) => {
      track.notes.forEach((note) => {
        const keyIndex = note.midi - 21;
        if (keyIndex >= 0 && keyIndex < 88) {
          const key = keysRef.current[keyIndex];
          const matColor = configRef.current.rainbowKeys ? key.rainbowColor : new THREE.Color(configRef.current.fallingNotes);
          
          const material = new THREE.MeshStandardMaterial({
            color: matColor,
            emissive: matColor,
            emissiveIntensity: 0.8,
            roughness: 0.2
          });

          const geometry = new THREE.SphereGeometry(radius, 16, 16);
          const mesh = new THREE.Mesh(geometry, material);

          const adjustedTime = note.time + offsetSec;
          mesh.position.set(key.xPos, 0.2, (-adjustedTime * speedFactor) + hitAlignmentOffset);
          sceneRef.current.add(mesh);

          noteList.push({
            mesh,
            time: note.time,
            duration: note.duration,
            name: note.name,
            velocity: note.velocity,
            keyIndex,
            played: false
          });
        }
      });
    });

    activeNotesRef.current = noteList;
  };

  const handleStartMenuFurElise = () => {
    fetch('/sample.mid')
      .then((res) => {
        if (!res.ok) throw new Error('Default sample.mid not found in public folder');
        return res.arrayBuffer();
      })
      .then((arrayBuffer) => {
        processMidiArrayBuffer(arrayBuffer, 'Fur Elise', pendingAudioUrl, pendingAudioName);
      })
      .catch((err) => {
        alert('Could not load sample.mid from public folder.');
        console.error(err);
      });
  };

  const handleStartMenuCustomMidi = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPendingMidiName(file.name);
    file.arrayBuffer().then((buf) => {
      setPendingMidiBuffer(buf);
      if (pendingAudioUrl) {
        processMidiArrayBuffer(buf, file.name, pendingAudioUrl, pendingAudioName);
      }
    });
  };

  const handleStartMenuCustomAudio = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPendingAudioUrl(url);
    setPendingAudioName(file.name);

    if (pendingMidiBuffer) {
      processMidiArrayBuffer(pendingMidiBuffer, pendingMidiName, url, file.name);
    }
  };

  const handleStartMenuLaunchWithoutAudio = () => {
    if (pendingMidiBuffer) {
      processMidiArrayBuffer(pendingMidiBuffer, pendingMidiName, null, '');
    }
  };

  const rebuildEnvParticles = (scene, count) => {
    if (envParticlesMeshRef.current) {
      scene.remove(envParticlesMeshRef.current);
      envParticlesMeshRef.current.geometry.dispose();
    }

    const envGeo = new THREE.BufferGeometry();
    const envPositions = new Float32Array(count * 3);
    const envVelocities = new Float32Array(count * 3);
    const envTypes = new Float32Array(count);

    const xCenterOffset = 0; 
    const fieldWidth = 150;
    const zCenterOffset = 20;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      
      envPositions[i3] = xCenterOffset + (Math.random() - 0.5) * fieldWidth;
      envPositions[i3 + 1] = (Math.random() - 0.2) * 60;
      envPositions[i3 + 2] = zCenterOffset + (Math.random() - 0.5) * 180;

      envVelocities[i3] = (Math.random() - 0.5) * 0.05;
      envVelocities[i3 + 1] = Math.random() * 0.08 + 0.02;
      envVelocities[i3 + 2] = (Math.random() - 0.5) * 0.05;

      envTypes[i] = Math.floor(Math.random() * 3);
    }

    envGeo.setAttribute('position', new THREE.BufferAttribute(envPositions, 3));
    envParticleGeoRef.current = { envGeo, envPositions, envVelocities, envTypes };

    const envMat = new THREE.PointsMaterial({
      color: new THREE.Color(configRef.current.envParticles),
      size: 0.25,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending
    });

    const envMesh = new THREE.Points(envGeo, envMat);
    envMesh.visible = configRef.current.showEnvParticles;
    scene.add(envMesh);
    envParticlesMeshRef.current = envMesh;
  };

  useEffect(() => {
    synthRef.current = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sawtooth' },
      envelope: { attack: 0.02, decay: 0.1, sustain: 0.3, release: 0.8 }
    }).toDestination();

    const container = mountRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(configRef.current.bg);
    sceneRef.current = scene;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.0);
    dirLight.position.set(0, 20, 10);
    scene.add(dirLight);

    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 1000);
    camera.position.set(...CAMERA_PRESETS.isometric.pos);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 3));
    renderer.toneMapping = THREE.ReinhardToneMapping;
    canvasRef.current = renderer.domElement;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.01;
    controlsRef.current = controls;

    const renderScene = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 1.5, 0.4, configRef.current.bloomThreshold);
    bloomPassRef.current = bloomPass;
    
    const composer = new EffectComposer(renderer);
    composer.addPass(renderScene);
    composer.addPass(bloomPass);

    rendererRef.current = renderer;
    composerRef.current = composer;

    const keyCount = 88;
    const keyWidth = 0.5;
    const startX = -(keyCount * keyWidth) / 2;
    const keys = [];

    for (let i = 0; i < keyCount; i++) {
      const isBlack = [1, 3, 6, 8, 10].includes(i % 12);
      const hue = i / keyCount;
      const rainbowColor = new THREE.Color().setHSL(hue, 1.0, 0.5);

      const keyGeo = new THREE.BoxGeometry(keyWidth * 0.85, 0.4, 3.2);
      const initialColor = isBlack ? configRef.current.pianoBlack : configRef.current.pianoWhite;

      const keyMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(initialColor),
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0.0,
        roughness: 0.3,
        metalness: 0.1
      });

      const key = new THREE.Mesh(keyGeo, keyMat);
      const xPos = startX + i * keyWidth;
      key.position.set(xPos, 0, 0);
      scene.add(key);

      keys.push({ mesh: key, rainbowColor, xPos, isBlack, intensity: 0.0, baseColorHex: initialColor });
    }
    keysRef.current = keys;

    rebuildEnvParticles(scene, configRef.current.envParticleCount);

    const pCanvas = document.createElement('canvas');
    pCanvas.width = 32;
    pCanvas.height = 32;
    const pCtx = pCanvas.getContext('2d');
    const pGrad = pCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
    pGrad.addColorStop(0, 'rgba(255,255,255,1)');
    pGrad.addColorStop(0.4, 'rgba(255,255,255,0.6)');
    pGrad.addColorStop(1, 'rgba(255,255,255,0)');
    pCtx.fillStyle = pGrad;
    pCtx.fillRect(0, 0, 32, 32);

    const MAX_HIT = 6000;
    const hitGeo = new THREE.BufferGeometry();
    const hitPos = new Float32Array(MAX_HIT * 3);
    const hitVel = new Float32Array(MAX_HIT * 3);
    const hitCol = new Float32Array(MAX_HIT * 3);
    const hitLife = new Float32Array(MAX_HIT);
    const hitMaxLife = new Float32Array(MAX_HIT);

    for (let i = 0; i < MAX_HIT; i++) {
      hitLife[i] = 0;
      hitMaxLife[i] = 1.0;
    }

    hitGeo.setAttribute('position', new THREE.BufferAttribute(hitPos, 3));
    hitGeo.setAttribute('color', new THREE.BufferAttribute(hitCol, 3));

    const hitMat = new THREE.PointsMaterial({
      size: configRef.current.baseParticleSize,
      map: new THREE.CanvasTexture(pCanvas),
      transparent: true,
      opacity: 1.0,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const hitMesh = new THREE.Points(hitGeo, hitMat);
    hitMesh.frustumCulled = false;
    scene.add(hitMesh);

    hitParticlesPoolRef.current = {
      geo: hitGeo,
      mat: hitMat,
      pos: hitPos,
      vel: hitVel,
      col: hitCol,
      life: hitLife,
      maxLife: hitMaxLife,
      index: 0
    };

    const emitParticlesFromKeyGlow = (key, customColor = null) => {
      if (!configRef.current.showHitParticles || !hitParticlesPoolRef.current) return;

      const pool = hitParticlesPoolRef.current;
      const cfg = configRef.current;
      const count = cfg.particleCount;

      let baseCol;
      if (customColor) {
        baseCol = customColor;
      } else if (cfg.rainbowKeys) {
        baseCol = key.rainbowColor;
      } else if (cfg.useNoteColorForParticles) {
        baseCol = new THREE.Color(cfg.fallingNotes);
      } else {
        baseCol = new THREE.Color(cfg.hitParticles);
      }

      const style = cfg.hitParticleStyle;

      for (let i = 0; i < count; i++) {
        const idx = pool.index;
        const pIdx = idx * 3;

        const duration = (1.0 + Math.random() * 0.5) / cfg.fadeSpeed;
        pool.life[idx] = duration;
        pool.maxLife[idx] = duration;

        pool.col[pIdx] = baseCol.r;
        pool.col[pIdx + 1] = baseCol.g;
        pool.col[pIdx + 2] = baseCol.b;

        const speed = cfg.burstSpeed * (0.5 + Math.random()) * cfg.liveliness;

        if (style === 'fountain') {
          pool.pos[pIdx] = key.xPos + (Math.random() - 0.5) * 0.3;
          pool.pos[pIdx + 1] = 0.2;
          pool.pos[pIdx + 2] = hitAlignmentOffset + (Math.random() - 0.5) * 0.5;

          pool.vel[pIdx] = (Math.random() - 0.5) * 0.1 * speed;
          pool.vel[pIdx + 1] = (Math.random() * 0.8 + 0.5) * speed * 2.0;
          pool.vel[pIdx + 2] = (Math.random() - 0.5) * 0.1 * speed;
        } else if (style === 'sparkle') {
          pool.pos[pIdx] = key.xPos + (Math.random() - 0.5) * cfg.burstRadius * 2.0;
          pool.pos[pIdx + 1] = 0.2 + Math.random() * 1.5;
          pool.pos[pIdx + 2] = hitAlignmentOffset + (Math.random() - 0.5) * cfg.burstRadius * 2.0;

          pool.vel[pIdx] = (Math.random() - 0.5) * 0.02;
          pool.vel[pIdx + 1] = (Math.random() - 0.5) * 0.02;
          pool.vel[pIdx + 2] = (Math.random() - 0.5) * 0.02;
        } else if (style === 'rings') {
          const angle = (i / count) * Math.PI * 2;

          pool.pos[pIdx] = key.xPos;
          pool.pos[pIdx + 1] = 0.2;
          pool.pos[pIdx + 2] = hitAlignmentOffset;

          pool.vel[pIdx] = Math.cos(angle) * speed * 1.5;
          pool.vel[pIdx + 1] = 0.02;
          pool.vel[pIdx + 2] = Math.sin(angle) * speed * 1.5;
        } else if (style === 'flame') {
          pool.pos[pIdx] = key.xPos + (Math.random() - 0.5) * 0.2;
          pool.pos[pIdx + 1] = 0.2;
          pool.pos[pIdx + 2] = hitAlignmentOffset + (Math.random() - 0.5) * 0.2;

          pool.vel[pIdx] = (Math.random() - 0.5) * 0.05;
          pool.vel[pIdx + 1] = (Math.random() * 0.4 + 0.2) * speed;
          pool.vel[pIdx + 2] = -Math.random() * 0.2 * speed;
        } else {
          const radius = cfg.burstRadius;
          const angle = Math.random() * Math.PI * 2;
          const offsetDist = Math.random() * radius;

          pool.pos[pIdx] = key.xPos + Math.cos(angle) * offsetDist;
          pool.pos[pIdx + 1] = 0.2 + (Math.random() - 0.5) * 0.1;
          pool.pos[pIdx + 2] = hitAlignmentOffset + Math.sin(angle) * offsetDist * 1.5;

          pool.vel[pIdx] = Math.cos(angle) * speed;
          pool.vel[pIdx + 1] = Math.random() * speed + 0.1;
          pool.vel[pIdx + 2] = Math.sin(angle) * speed;
        }

        pool.index = (pool.index + 1) % MAX_HIT;
      }

      pool.geo.attributes.position.needsUpdate = true;
      pool.geo.attributes.color.needsUpdate = true;
    };

    let animationId;

    const animate = () => {
      animationId = requestAnimationFrame(animate);

      if (controlsRef.current && !controlsRef.current.enabled) {
        camera.position.lerp(targetCamPos.current, 0.08);
        controls.target.lerp(targetCamLook.current, 0.08);
      }

      if (envParticlesMeshRef.current && envParticleGeoRef.current) {
        const { envPositions, envVelocities, envGeo } = envParticleGeoRef.current;
        const style = configRef.current.envMotionStyle;
        const envSpeed = configRef.current.envSpeed;
        const count = envPositions.length / 3;
        const xCenterOffset = 0;
        const fieldWidth = 150;
        const zCenterOffset = 20;

        for (let i = 0; i < count; i++) {
          const idx = i * 3;

          if (style === 'swirl') {
            const angle = 0.01 * envSpeed;
            const x = envPositions[idx] - xCenterOffset;
            const z = envPositions[idx + 2] - zCenterOffset;
            envPositions[idx] = xCenterOffset + (x * Math.cos(angle) - z * Math.sin(angle));
            envPositions[idx + 2] = zCenterOffset + (x * Math.sin(angle) + z * Math.cos(angle));
            envPositions[idx + 1] += envVelocities[idx + 1] * 0.5 * envSpeed;
          } else if (style === 'vortex') {
            const dx = envPositions[idx] - xCenterOffset;
            const dz = envPositions[idx + 2] - zCenterOffset;
            const radius = Math.sqrt(dx ** 2 + dz ** 2);
            const angle = (0.02 / (radius * 0.1 + 1.0)) * envSpeed;
            envPositions[idx] = xCenterOffset + (dx * Math.cos(angle) - dz * Math.sin(angle));
            envPositions[idx + 2] = zCenterOffset + (dx * Math.sin(angle) + dz * Math.cos(angle));
            envPositions[idx + 1] += 0.05 * envSpeed;
          } else if (style === 'fountain') {
            envPositions[idx] += envVelocities[idx] * envSpeed;
            envPositions[idx + 1] += 0.12 * envSpeed;
            envPositions[idx + 2] += envVelocities[idx + 2] * envSpeed;
          } else {
            envPositions[idx] += envVelocities[idx] * envSpeed;
            envPositions[idx + 1] += envVelocities[idx + 1] * envSpeed;
            envPositions[idx + 2] += envVelocities[idx + 2] * envSpeed;
          }

          if (envPositions[idx + 1] > 50) {
            envPositions[idx] = xCenterOffset + (Math.random() - 0.5) * fieldWidth;
            envPositions[idx + 1] = -10;
            envPositions[idx + 2] = zCenterOffset + (Math.random() - 0.5) * 180;
          }
        }
        envGeo.attributes.position.needsUpdate = true;
      }

      const pool = hitParticlesPoolRef.current;
      if (pool) {
        const cfg = configRef.current;
        pool.mat.size = cfg.baseParticleSize;
        let activeCount = 0;

        for (let i = 0; i < MAX_HIT; i++) {
          if (pool.life[i] > 0) {
            pool.life[i] -= 0.016 * cfg.fadeSpeed;
            const pIdx = i * 3;

            pool.vel[pIdx] *= cfg.drag;
            pool.vel[pIdx + 1] *= cfg.drag;
            pool.vel[pIdx + 2] *= cfg.drag;
            pool.vel[pIdx + 1] -= cfg.gravity * 0.1;

            pool.pos[pIdx] += pool.vel[pIdx];
            pool.pos[pIdx + 1] += pool.vel[pIdx + 1];
            pool.pos[pIdx + 2] += pool.vel[pIdx + 2];

            const alpha = Math.max(0, pool.life[i] / pool.maxLife[i]);
            const key = keysRef.current[i % keysRef.current.length];

            let baseCol;
            if (cfg.rainbowKeys) {
              baseCol = key.rainbowColor;
            } else if (cfg.useNoteColorForParticles) {
              baseCol = new THREE.Color(cfg.fallingNotes);
            } else {
              baseCol = new THREE.Color(cfg.hitParticles);
            }

            pool.col[pIdx] = baseCol.r * alpha;
            pool.col[pIdx + 1] = baseCol.g * alpha;
            pool.col[pIdx + 2] = baseCol.b * alpha;

            if (pool.life[i] <= 0) {
              pool.pos[pIdx] = 0;
              pool.pos[pIdx + 1] = 0;
              pool.pos[pIdx + 2] = 0;
            }
            activeCount++;
          }
        }
        if (activeCount > 0) {
          pool.geo.attributes.position.needsUpdate = true;
          pool.geo.attributes.color.needsUpdate = true;
        }
      }

      const currentTimeVal = Tone.Transport.seconds;
      if (!isSeeking) {
        setCurrentTime(currentTimeVal);
      }

      if (Tone.Transport.state === 'started') {
        const offsetSec = configRef.current.midiOffsetMs / 1000.0;

        for (let i = 0; i < activeNotesRef.current.length; i++) {
          const note = activeNotesRef.current[i];
          const adjustedTime = note.time + offsetSec;
          const timeUntilHit = adjustedTime - currentTimeVal;

          if (currentTimeVal < note.time - 0.5) {
            note.played = false;
            note.mesh.visible = true;
            if (!sceneRef.current.children.includes(note.mesh)) {
              sceneRef.current.add(note.mesh);
            }
          }
          
          if (!note.played) {
            note.mesh.position.z = (-timeUntilHit * speedFactor) + hitAlignmentOffset;

            if (timeUntilHit <= 0) {
              note.played = true;
              
              if (synthRef.current && !isSynthMutedRef.current) {
                synthRef.current.triggerAttackRelease(note.name, note.duration, undefined, note.velocity);
              }

              note.mesh.visible = false;
              sceneRef.current.remove(note.mesh);

              const key = keysRef.current[note.keyIndex];
              if (key) {
                key.intensity = 3.5;
                key.mesh.position.y = -0.25;

                let flashColor;
                if (configRef.current.matchKeyFlashToFallingNote) {
                  flashColor = configRef.current.rainbowKeys ? key.rainbowColor : new THREE.Color(configRef.current.fallingNotes);
                  key.mesh.material.emissive.set(flashColor);
                } else {
                  flashColor = configRef.current.rainbowKeys ? key.rainbowColor : new THREE.Color(key.isBlack ? configRef.current.pianoBlack : configRef.current.pianoWhite);
                  key.mesh.material.emissive.set(flashColor);
                }

                emitParticlesFromKeyGlow(key, configRef.current.matchKeyFlashToFallingNote ? flashColor : null);
              }
            }
          }
        }
      }

      keysRef.current.forEach((key) => {
        if (key.intensity > 0.0) {
          key.intensity -= 0.1;
          if (key.intensity <= 0.0) {
            key.intensity = 0.0;
            key.mesh.material.emissive.set(0x000000);
            key.mesh.material.emissiveIntensity = 0.0;
          } else {
            key.mesh.material.emissiveIntensity = key.intensity;
          }
        } else {
          key.mesh.material.emissive.set(0x000000);
          key.mesh.material.emissiveIntensity = 0.0;
        }

        if (key.mesh.position.y < 0) {
          key.mesh.position.y += 0.03;
          if (key.mesh.position.y > 0) key.mesh.position.y = 0;
        }
      });

      controls.update();
      composer.render();
    };

    animate();

    const handleResize = () => {
      if (isRecordingRef.current) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationId);
      container.innerHTML = '';
    };
  }, []);

  const handleSettingsChange = (partial) => {
    setSettings((prev) => {
      const updated = { ...prev, ...partial };

      if (sceneRef.current) {
        sceneRef.current.background = new THREE.Color(updated.bg);
        
        if (partial.envParticleCount !== undefined && partial.envParticleCount !== prev.envParticleCount) {
          rebuildEnvParticles(sceneRef.current, updated.envParticleCount);
        }
      }
      if (envParticlesMeshRef.current) {
        envParticlesMeshRef.current.material.color.set(updated.envParticles);
        envParticlesMeshRef.current.visible = updated.showEnvParticles;
      }
      if (bloomPassRef.current && partial.bloomThreshold !== undefined) {
        bloomPassRef.current.threshold = partial.bloomThreshold;
      }

      keysRef.current.forEach((k) => {
        const targetHex = k.isBlack ? updated.pianoBlack : updated.pianoWhite;
        k.mesh.material.color.set(targetHex);
        
        if (k.intensity <= 0.0) {
          k.mesh.material.emissive.set(0x000000);
          k.mesh.material.emissiveIntensity = 0.0;
        }
      });

      activeNotesRef.current.forEach((n) => {
        const key = keysRef.current[n.keyIndex];
        n.mesh.material.color.set(updated.rainbowKeys ? key.rainbowColor : updated.fallingNotes);
        n.mesh.material.emissive.set(updated.rainbowKeys ? key.rainbowColor : updated.fallingNotes);
      });

      return updated;
    });
  };

  const applyPresetTheme = (themeKey) => {
    const t = THEMES[themeKey];
    handleSettingsChange({
      bg: t.bg,
      pianoWhite: t.pianoWhite,
      pianoBlack: t.pianoBlack,
      fallingNotes: t.fallingNotes,
      envParticles: t.envParticles,
      hitParticles: t.hitParticles,
      rainbowKeys: t.rainbowKeys
    });
  };

  const changeCamera = (mode) => {
    setCamMode(mode);
    if (mode === 'free') {
      controlsRef.current.enabled = true;
    } else {
      controlsRef.current.enabled = false;
      const preset = CAMERA_PRESETS[mode];
      targetCamPos.current.set(...preset.pos);
      targetCamLook.current.set(...preset.target);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const arrayBuffer = await file.arrayBuffer();
    processMidiArrayBuffer(arrayBuffer, file.name, pendingAudioUrl, pendingAudioName);
  };

  const handleAudioUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setAudioName(file.name);
    const objectUrl = URL.createObjectURL(file);
    setupAudioPlayerFromUrl(objectUrl);
  };

  const togglePlay = async () => {
    await Tone.start();
    if (isPlaying) {
      Tone.Transport.pause();
      if (audioPlayerRef.current && audioPlayerRef.current.state === 'started') {
        audioPlayerRef.current.stop();
      }
      setIsPlaying(false);
    } else {
      Tone.Transport.start();
      if (audioPlayerRef.current && audioPlayerRef.current.loaded) {
        const audioOffsetSec = configRef.current.audioOffsetMs / 1000.0;
        audioPlayerRef.current.start(Tone.now(), Math.max(0, Tone.Transport.seconds - audioOffsetSec));
      }
      setIsPlaying(true);
    }
  };

  const seekToTime = (newTime) => {
    setCurrentTime(newTime);
    Tone.Transport.seconds = newTime;

    if (audioPlayerRef.current && audioPlayerRef.current.loaded) {
      const audioOffsetSec = configRef.current.audioOffsetMs / 1000.0;
      if (isPlaying) {
        audioPlayerRef.current.stop();
        audioPlayerRef.current.start(Tone.now(), Math.max(0, newTime - audioOffsetSec));
      }
    }

    if (activeNotesRef.current.length > 0 && sceneRef.current) {
      const offsetSec = configRef.current.midiOffsetMs / 1000.0;
      activeNotesRef.current.forEach((note) => {
        const adjustedTime = note.time + offsetSec;
        const timeUntilHit = adjustedTime - newTime;

        if (newTime > adjustedTime + note.duration) {
          note.played = true;
          note.mesh.visible = false;
          if (sceneRef.current.children.includes(note.mesh)) {
            sceneRef.current.remove(note.mesh);
          }
        } else {
          note.played = false;
          note.mesh.visible = true;
          if (!sceneRef.current.children.includes(note.mesh)) {
            sceneRef.current.add(note.mesh);
          }
          note.mesh.position.z = (-timeUntilHit * speedFactor) + hitAlignmentOffset;
        }
      });
    }
  };

  const formatTime = (seconds) => {
    if (isNaN(seconds) || seconds < 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const restoreRendererAfterExport = () => {
    const restore = exportRestoreRef.current;
    if (!restore) return;
    const { renderer, composer, camera, width, height, aspect } = restore;
    if (renderer) renderer.setSize(width, height, false);
    if (composer) composer.setSize(width, height);
    if (camera) {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    }
    exportRestoreRef.current = null;
  };

  const toggleRecording = () => {
    if (!canvasRef.current) return;

    if (!isRecording) {
      recordedChunksRef.current = [];
      try {
        const renderer = rendererRef.current;
        const composer = composerRef.current;
        const camera = cameraRef.current;
        const container = mountRef.current;
        const { width: targetW, height: targetH } = EXPORT_RESOLUTIONS[exportSettings.resolution];

        exportRestoreRef.current = {
          renderer,
          composer,
          camera,
          width: container.clientWidth,
          height: container.clientHeight,
          aspect: camera.aspect
        };

        renderer.setSize(targetW, targetH, false);
        composer.setSize(targetW, targetH);
        camera.aspect = targetW / targetH;
        camera.updateProjectionMatrix();

        const stream = canvasRef.current.captureStream(exportSettings.fps);

        let mimeType = 'video/webm;codecs=vp9,opus';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = 'video/webm;codecs=vp8,opus';
        }
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = 'video/webm';
        }

        const bitsPerSecond = EXPORT_QUALITY_PRESETS[exportSettings.quality].mbps * 1000000;

        const mediaRecorder = new MediaRecorder(stream, {
          mimeType: mimeType,
          videoBitsPerSecond: bitsPerSecond
        });

        mediaRecorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            recordedChunksRef.current.push(event.data);
          }
        };

        mediaRecorder.onstop = () => {
          restoreRendererAfterExport();

          const blob = new Blob(recordedChunksRef.current, { type: mimeType });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${fileName ? fileName.replace(/\.[^/.]+$/, '') : 'piano-visualizer'}-${exportSettings.resolution}-${exportSettings.fps}fps.webm`;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
          setExportStatus('Export Saved!');
          setTimeout(() => setExportStatus(''), 3000);
        };

        mediaRecorderRef.current = mediaRecorder;
        mediaRecorder.start();
        setIsRecording(true);
        setIsExportPanelOpen(false);
        setExportStatus(`Recording ${EXPORT_RESOLUTIONS[exportSettings.resolution].label} ${exportSettings.fps}FPS...`);
      } catch (err) {
        console.error('Failed to start recording:', err);
        restoreRendererAfterExport();
        setExportStatus('Export Failed');
      }
    } else {
      if (mediaRecorderRef.current) {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
    }
  };

  return (
    <div style={{ width: '100vw', height: '100vh', overflow: 'hidden', background: '#0a0112', position: 'relative', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' }}>
      
      <style>{`
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.15); border-radius: 10px; }
        ::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.28); }
        
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-6px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeInUpCentered {
          from { opacity: 0; transform: translateX(-50%) translateY(12px); }
          to { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
        @keyframes accordionIn {
          from { opacity: 0; transform: translateY(-6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulseGlow {
          0% { box-shadow: 0 0 0 0 rgba(255, 71, 87, 0.35); }
          70% { box-shadow: 0 0 0 8px rgba(255, 71, 87, 0); }
          100% { box-shadow: 0 0 0 0 rgba(255, 71, 87, 0); }
        }
        .glass-panel {
          background: rgba(14, 11, 22, 0.68);
          backdrop-filter: blur(28px) saturate(150%);
          -webkit-backdrop-filter: blur(28px) saturate(150%);
          border: 1px solid rgba(255, 255, 255, 0.12);
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.08);
          transition: box-shadow 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .glass-button {
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.12);
          color: rgba(255, 255, 255, 0.92);
          transition: background 0.25s cubic-bezier(0.16, 1, 0.3, 1),
                      border-color 0.25s cubic-bezier(0.16, 1, 0.3, 1),
                      color 0.25s cubic-bezier(0.16, 1, 0.3, 1),
                      box-shadow 0.25s cubic-bezier(0.16, 1, 0.3, 1),
                      transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
          letter-spacing: 0.01em;
          will-change: transform;
        }
        .glass-button:hover {
          background: rgba(255, 255, 255, 0.14);
          border-color: rgba(255, 255, 255, 0.24);
          transform: translateY(-1px) scale(1.02);
          box-shadow: 0 6px 16px rgba(0, 0, 0, 0.28);
        }
        .glass-button:active {
          transform: translateY(0) scale(0.95);
          transition-duration: 0.09s;
        }
        .glass-button.active {
          background: rgba(167, 139, 250, 0.22);
          border-color: rgba(167, 139, 250, 0.5);
          color: #ffffff;
        }
        .section-header-btn {
          width: 100%;
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: rgba(167, 139, 250, 0.08);
          border: 1px solid rgba(167, 139, 250, 0.3);
          padding: 8px 10px;
          border-radius: 8px;
          color: #ffffff;
          font-size: 11.5px;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.2s cubic-bezier(0.16, 1, 0.3, 1),
                      box-shadow 0.25s cubic-bezier(0.16, 1, 0.3, 1),
                      transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1);
          text-shadow: 0 0 8px rgba(167, 139, 250, 0.6);
          box-shadow: 0 0 10px rgba(167, 139, 250, 0.25), inset 0 0 6px rgba(167, 139, 250, 0.15);
          will-change: transform;
        }
        .section-header-btn:hover {
          background: rgba(167, 139, 250, 0.16);
          box-shadow: 0 0 14px rgba(167, 139, 250, 0.45), inset 0 0 8px rgba(167, 139, 250, 0.25);
          transform: translateY(-1px);
        }
        .section-header-btn:active {
          transform: scale(0.98);
          transition-duration: 0.09s;
        }
        .control-row {
          display: flex;
          flex-direction: column;
          gap: 5px;
          font-size: 11.5px;
          color: rgba(255, 255, 255, 0.75);
        }
        .control-row input[type="range"] {
          width: 100%;
          height: 4px;
          -webkit-appearance: none;
          appearance: none;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 2px;
          outline: none;
          cursor: pointer;
          transition: background 0.2s ease;
        }
        .control-row input[type="range"]:hover {
          background: rgba(255, 255, 255, 0.16);
        }
        .control-row input[type="range"]::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: #fff;
          cursor: pointer;
          transition: transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.18s ease;
          box-shadow: 0 0 0 0 rgba(167, 139, 250, 0);
        }
        .control-row input[type="range"]:hover::-webkit-slider-thumb {
          transform: scale(1.25);
          box-shadow: 0 0 10px rgba(167, 139, 250, 0.5);
        }
        .control-row input[type="range"]:active::-webkit-slider-thumb {
          transform: scale(1.45);
        }
        .control-row input[type="range"]::-moz-range-thumb {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: #fff;
          border: none;
          cursor: pointer;
          transition: transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.18s ease;
        }
        .control-row input[type="range"]:hover::-moz-range-thumb {
          transform: scale(1.25);
          box-shadow: 0 0 10px rgba(167, 139, 250, 0.5);
        }
        .control-row select {
          width: 100%;
          background: rgba(0, 0, 0, 0.35);
          color: #fff;
          border: 1px solid rgba(255, 255, 255, 0.1);
          padding: 7px 10px;
          border-radius: 8px;
          outline: none;
          cursor: pointer;
          font-size: 11.5px;
          transition: background 0.2s ease, border-color 0.2s ease;
        }
        .control-row select:hover {
          background: rgba(0, 0, 0, 0.5);
          border-color: rgba(255, 255, 255, 0.22);
        }
        .color-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: rgba(255, 255, 255, 0.03);
          padding: 7px 10px;
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.04);
          transition: background 0.2s ease, border-color 0.2s ease;
        }
        .color-row:hover {
          background: rgba(255, 255, 255, 0.06);
          border-color: rgba(255, 255, 255, 0.1);
        }
        .color-row input[type="color"] {
          background: none;
          border: none;
          width: 26px;
          height: 26px;
          cursor: pointer;
          border-radius: 6px;
          padding: 0;
          transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .color-row input[type="color"]:hover {
          transform: scale(1.12);
        }
        .check-row {
          display: flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          padding: 5px 2px;
          font-size: 11.5px;
          color: rgba(255, 255, 255, 0.8);
          transition: color 0.2s ease;
        }
        .check-row:hover {
          color: rgba(255, 255, 255, 1);
        }
        .check-row input[type="checkbox"] {
          accent-color: #a78bfa;
          width: 13px;
          height: 13px;
          cursor: pointer;
          transition: transform 0.15s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .check-row input[type="checkbox"]:hover {
          transform: scale(1.15);
        }
        .settings-panel {
          transition: opacity 0.32s cubic-bezier(0.16, 1, 0.3, 1),
                      transform 0.32s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .icon-btn svg {
          transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
      `}</style>

      <div ref={mountRef} style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0 }} />

      {/* Start Menu Overlay */}
      {showStartMenu && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 5000,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(6, 4, 12, 0.85)',
          backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
          animation: 'fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1)'
        }}>
          <div
            className="glass-panel"
            style={{
              width: '400px', maxWidth: '90vw', padding: '36px 30px',
              borderRadius: '20px', textAlign: 'center',
              animation: 'fadeInUp 0.45s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
          >
            <h1 style={{ margin: '0 0 6px 0', fontSize: '20px', fontWeight: 600, color: '#ffffff' }}>
              3D MIDI Visualizer
            </h1>
            <p style={{ margin: '0 0 24px 0', fontSize: '12.5px', color: 'rgba(255,255,255,0.45)', lineHeight: 1.5 }}>
              Choose a track or upload your custom files to begin.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <button
                onClick={handleStartMenuFurElise}
                className="glass-button"
                style={{
                  width: '100%', padding: '13px', borderRadius: '12px',
                  fontSize: '13px', fontWeight: 600, cursor: 'pointer'
                }}
              >
                Play Fur Elise (Sample Track)
              </button>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <label
                  className="glass-button"
                  style={{
                    padding: '12px 10px', borderRadius: '12px',
                    fontSize: '12px', fontWeight: 550, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: pendingMidiName ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.06)',
                    color: '#ffffff',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                  }}
                  title={pendingMidiName || 'Upload MIDI'}
                >
                  {pendingMidiName ? `✓ ${truncateFilename(pendingMidiName)}` : 'Upload MIDI'}
                  <input type="file" accept=".mid,.midi" onChange={handleStartMenuCustomMidi} style={{ display: 'none' }} />
                </label>

                <label
                  className="glass-button"
                  style={{
                    padding: '12px 10px', borderRadius: '12px',
                    fontSize: '12px', fontWeight: 550, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: pendingAudioName ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.06)',
                    color: '#ffffff',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                  }}
                  title={pendingAudioName || 'Upload Audio'}
                >
                  {pendingAudioName ? `✓ ${truncateFilename(pendingAudioName)}` : 'Upload Audio (Opt)'}
                  <input type="file" accept="audio/*" onChange={handleStartMenuCustomAudio} style={{ display: 'none' }} />
                </label>
              </div>

              {pendingMidiBuffer && (
                <button
                  onClick={handleStartMenuLaunchWithoutAudio}
                  className="glass-button"
                  style={{
                    width: '100%', padding: '12px', borderRadius: '12px',
                    fontSize: '13px', fontWeight: 600, cursor: 'pointer',
                    background: 'rgba(255, 255, 255, 0.15)', color: '#ffffff',
                    border: '1px solid rgba(255, 255, 255, 0.25)', marginTop: '4px'
                  }}
                >
                  Launch Custom Track
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Top Left — File Uploads */}
      <div style={{
        position: 'fixed', top: '18px', left: '18px', zIndex: 1000,
        display: 'flex', gap: '6px', alignItems: 'center', padding: '7px 12px', 
        borderRadius: '999px', pointerEvents: 'auto',
        animation: 'fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1)'
      }} className="glass-panel">
        <label className="glass-button" style={{ 
          padding: '7px 14px', borderRadius: '999px', fontWeight: 550, fontSize: '12px', 
          cursor: 'pointer', background: 'rgba(255, 255, 255, 0.06)', 
          color: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255, 255, 255, 0.1)'
        }} title={fileName || 'MIDI File'}>
          {fileName ? `✓ ${truncateFilename(fileName)}` : 'MIDI File'}
          <input type="file" accept=".mid,.midi" onChange={handleFileUpload} style={{ display: 'none' }} />
        </label>

        <label className="glass-button" style={{ 
          padding: '7px 14px', borderRadius: '999px', fontWeight: 550, fontSize: '12px', 
          cursor: 'pointer', background: 'rgba(255, 255, 255, 0.06)', 
          color: 'rgba(255,255,255,0.9)', border: '1px solid rgba(255, 255, 255, 0.1)'
        }} title={audioName || 'Upload Audio'}>
          {audioLoaded ? `✓ ${truncateFilename(audioName || 'Audio')}` : 'Upload Audio'}
          <input type="file" accept="audio/*" onChange={handleAudioUpload} style={{ display: 'none' }} />
        </label>
      </div>

      {/* Top Center — Camera Selector Bar */}
      <div style={{
        position: 'fixed', top: '18px', left: '50%', transform: 'translateX(-50%)', zIndex: 1000,
        display: 'flex', gap: '6px', alignItems: 'center', padding: '7px 12px', 
        borderRadius: '999px', pointerEvents: 'auto',
        animation: 'fadeInUpCentered 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.06s both'
      }} className="glass-panel">
        <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.38)', fontWeight: 600, padding: '0 6px 0 2px', letterSpacing: '0.06em' }}>CAM</span>
        {Object.keys(CAMERA_PRESETS).map((key) => (
          <button 
            key={key} 
            onClick={() => changeCamera(key)} 
            className={`glass-button ${camMode === key ? 'active' : ''}`}
            style={{ 
              padding: '5px 11px', borderRadius: '999px', fontSize: '11px', 
              fontWeight: camMode === key ? 600 : 450, cursor: 'pointer'
            }}
          >
            {CAMERA_PRESETS[key].name}
          </button>
        ))}
      </div>

      {/* Top Right — Controls */}
      <div style={{
        position: 'fixed', top: '18px', right: '18px', zIndex: 1000,
        display: 'flex', gap: '6px', alignItems: 'center', padding: '7px 12px', 
        borderRadius: '999px', pointerEvents: 'auto',
        animation: 'fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.12s both'
      }} className="glass-panel">
        <button
          onClick={() => setIsSynthMuted(!isSynthMuted)}
          className="glass-button icon-btn"
          title={isSynthMuted ? 'Unmute Synth' : 'Mute Synth'}
          style={{
            background: isSynthMuted ? 'rgba(255, 71, 87, 0.15)' : 'rgba(255, 255, 255, 0.06)',
            borderColor: isSynthMuted ? 'rgba(255, 71, 87, 0.4)' : 'rgba(255,255,255,0.1)',
            color: isSynthMuted ? '#ff6b7a' : 'rgba(255,255,255,0.9)',
            width: '36px', height: '36px', padding: 0, borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
          }}
        >
          {isSynthMuted ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            </svg>
          )}
        </button>

        {midiData && (
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <button 
              onClick={() => {
                if (isRecording) {
                  toggleRecording();
                } else {
                  setIsExportPanelOpen((v) => !v);
                }
              }}
              className="glass-button icon-btn"
              title={isRecording ? 'Stop & Export' : 'Export'}
              style={{ 
                background: isRecording ? 'rgba(255, 71, 87, 0.9)' : 'rgba(255, 255, 255, 0.06)', 
                borderColor: isRecording ? 'transparent' : 'rgba(255,255,255,0.1)',
                color: isRecording ? '#fff' : 'rgba(255,255,255,0.9)',
                width: '36px', height: '36px', padding: 0, borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer',
                animation: isRecording ? 'pulseGlow 2s infinite' : 'none'
              }}
            >
              {isRecording ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="6" width="12" height="12" rx="2" />
                </svg>
              ) : (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
              )}
            </button>

            {isExportPanelOpen && !isRecording && (
              <div
                className="glass-panel"
                style={{
                  position: 'absolute', top: 'calc(100% + 10px)', right: 0,
                  width: '240px', padding: '14px', borderRadius: '14px', zIndex: 1500,
                  animation: 'fadeIn 0.28s cubic-bezier(0.16, 1, 0.3, 1)', textAlign: 'left',
                  transformOrigin: 'top right'
                }}
              >
                <div style={{ fontSize: '11px', fontWeight: 600, letterSpacing: '0.06em', color: 'rgba(255,255,255,0.45)', marginBottom: '12px' }}>EXPORT SETTINGS</div>

                <div className="control-row" style={{ marginBottom: '10px' }}>
                  <span>Resolution</span>
                  <select
                    value={exportSettings.resolution}
                    onChange={(e) => setExportSettings((prev) => ({ ...prev, resolution: e.target.value }))}
                  >
                    {Object.keys(EXPORT_RESOLUTIONS).map((key) => (
                      <option key={key} value={key} style={{ background: '#111' }}>
                        {EXPORT_RESOLUTIONS[key].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="control-row" style={{ marginBottom: '10px' }}>
                  <span>Frame Rate</span>
                  <select
                    value={exportSettings.fps}
                    onChange={(e) => setExportSettings((prev) => ({ ...prev, fps: parseInt(e.target.value) }))}
                  >
                    {EXPORT_FRAMERATES.map((fps) => (
                      <option key={fps} value={fps} style={{ background: '#111' }}>{fps} fps</option>
                    ))}
                  </select>
                </div>

                <div className="control-row" style={{ marginBottom: '14px' }}>
                  <span>Quality</span>
                  <select
                    value={exportSettings.quality}
                    onChange={(e) => setExportSettings((prev) => ({ ...prev, quality: e.target.value }))}
                  >
                    {Object.keys(EXPORT_QUALITY_PRESETS).map((key) => (
                      <option key={key} value={key} style={{ background: '#111' }}>
                        {EXPORT_QUALITY_PRESETS[key].label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={toggleRecording}
                  style={{
                    width: '100%', border: 'none', borderRadius: '9px', padding: '9px',
                    fontSize: '12px', fontWeight: 600, cursor: 'pointer', color: '#0a0a0f',
                    background: '#ffffff',
                    transition: 'transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px) scale(1.02)'; e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,0,0,0.3)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0) scale(1)'; e.currentTarget.style.boxShadow = 'none'; }}
                  onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.95)'; }}
                  onMouseUp={(e) => { e.currentTarget.style.transform = 'translateY(-1px) scale(1.02)'; }}
                >
                  Start Recording
                </button>
              </div>
            )}
          </div>
        )}

        {exportStatus && (
          <span style={{ fontSize: '11px', color: '#fbbf24', fontWeight: 550, paddingLeft: '2px' }}>{exportStatus}</span>
        )}

        <button
          type="button"
          onClick={() => setIsSettingsOpen(!isSettingsOpen)}
          className={`glass-button icon-btn ${isSettingsOpen ? 'active' : ''}`}
          title="Settings"
          style={{ 
            width: '36px', height: '36px', padding: 0, borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer'
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            style={{ transform: isSettingsOpen ? 'rotate(75deg)' : 'rotate(0deg)' }}>
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </div>

      {/* Bottom Center — Sleek Minimalist Timeline */}
      {midiData && (
        <div 
          style={{
            position: 'fixed', bottom: '24px', left: '50%', transform: 'translateX(-50%)', zIndex: 1000,
            display: 'flex', alignItems: 'center', gap: '14px', padding: '8px 16px 8px 12px', 
            borderRadius: '999px', pointerEvents: 'auto', width: '380px', maxWidth: '90vw',
            transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
            background: 'rgba(10, 8, 16, 0.55)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            backdropFilter: 'blur(20px) saturate(140%)',
            WebkitBackdropFilter: 'blur(20px) saturate(140%)',
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.4)',
            animation: 'fadeInUpCentered 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.1s both'
          }}
          className="minimal-timeline-bar"
        >
          <button 
            onClick={togglePlay}
            title={isPlaying ? 'Pause' : 'Play'}
            style={{ 
              background: 'transparent', 
              color: '#ffffff', 
              border: 'none',
              width: '30px', height: '30px', minWidth: '30px', borderRadius: '50%', 
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer',
              opacity: 0.85,
              transition: 'opacity 0.15s ease, transform 0.15s ease'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.transform = 'scale(1.08)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.opacity = '0.85'; e.currentTarget.style.transform = 'scale(1)'; }}
            onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.9)'; }}
            onMouseUp={(e) => { e.currentTarget.style.transform = 'scale(1.08)'; }}
          >
            {isPlaying ? (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </svg>
            ) : (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            )}
          </button>

          <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.45)', fontVariantNumeric: 'tabular-nums', fontWeight: 450, minWidth: '32px' }}>
            {formatTime(currentTime)}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', flex: 1, position: 'relative', height: '16px' }}>
            <input
              type="range"
              min="0"
              max={duration || 10}
              step="0.05"
              value={currentTime}
              onMouseDown={() => setIsSeeking(true)}
              onMouseUp={() => setIsSeeking(false)}
              onTouchStart={() => setIsSeeking(true)}
              onTouchEnd={() => setIsSeeking(false)}
              onChange={(e) => seekToTime(parseFloat(e.target.value))}
              style={{
                width: '100%',
                height: '3px',
                WebkitAppearance: 'none',
                appearance: 'none',
                background: 'rgba(255, 255, 255, 0.12)',
                borderRadius: '1.5px',
                outline: 'none',
                cursor: 'pointer',
                transition: 'height 0.15s ease'
              }}
            />
          </div>

          <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.3)', fontVariantNumeric: 'tabular-nums', fontWeight: 450, minWidth: '32px', textAlign: 'right' }}>
            {formatTime(duration)}
          </span>
        </div>
      )}

      {/* Streamlined Tabbed & Accordion Settings Panel */}
      <div style={{
        position: 'fixed', top: '72px', right: '16px', zIndex: 2000,
        padding: '16px', borderRadius: '18px', color: 'white', width: '330px', 
        maxHeight: 'calc(100vh - 100px)', overflowY: 'auto', 
        display: 'flex', flexDirection: 'column', gap: '14px',
        pointerEvents: isSettingsOpen ? 'auto' : 'none',
        opacity: isSettingsOpen ? 1 : 0,
        transform: isSettingsOpen ? 'translateY(0) scale(1)' : 'translateY(-10px) scale(0.96)',
        transformOrigin: 'top right'
      }} className="glass-panel settings-panel">
        
        {/* Panel Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '4px' }}>
          <h2 style={{ margin: 0, fontSize: '15px', fontWeight: 600, letterSpacing: '-0.01em' }}>Settings</h2>
          <button 
            onClick={() => setIsSettingsOpen(false)} 
            className="glass-button" 
            style={{ width: '26px', height: '26px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', padding: 0, cursor: 'pointer', color: 'rgba(255,255,255,0.6)' }}
          >
            ✕
          </button>
        </div>

        {/* Categories / Tabs Navigation Bar */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px', background: 'rgba(0,0,0,0.25)', padding: '3px', borderRadius: '10px' }}>
          {['general', 'theme', 'particles', 'export'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`glass-button ${activeTab === tab ? 'active' : ''}`}
              style={{
                padding: '6px 0', borderRadius: '8px', fontSize: '11px', fontWeight: 550,
                textAlign: 'center', textTransform: 'capitalize', cursor: 'pointer',
                background: activeTab === tab ? 'rgba(255, 255, 255, 0.16)' : 'transparent',
                borderColor: activeTab === tab ? 'rgba(255, 255, 255, 0.25)' : 'transparent',
                color: activeTab === tab ? '#ffffff' : 'rgba(255, 255, 255, 0.55)'
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* TAB 1: GENERAL */}
        {activeTab === 'general' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            
            {/* Accordion: Timing */}
            <div>
              <button className="section-header-btn" onClick={() => toggleAccordion('generalTiming')}>
                <span>Timing & Sync</span>
                <span style={{ fontSize: '10px', opacity: 0.6, display: 'inline-block', transition: 'transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1)', transform: openAccordions.generalTiming ? 'rotate(0deg)' : 'rotate(-180deg)' }}>▲</span>
              </button>
              {openAccordions.generalTiming && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '10px 4px 4px 4px', animation: 'accordionIn 0.32s cubic-bezier(0.16, 1, 0.3, 1)' }}>
                  <div className="control-row">
                    <span style={{ display: 'flex', justifyContent: 'space-between' }}>Note Offset <strong>{settings.midiOffsetMs} ms</strong></span>
                    <input type="range" min="-1000" max="1000" step="10" value={settings.midiOffsetMs} onChange={(e) => handleSettingsChange({ midiOffsetMs: parseInt(e.target.value) })} />
                  </div>
                  <div className="control-row">
                    <span style={{ display: 'flex', justifyContent: 'space-between' }}>Audio Offset <strong>{settings.audioOffsetMs} ms</strong></span>
                    <input type="range" min="-2000" max="2000" step="10" value={settings.audioOffsetMs} onChange={(e) => handleSettingsChange({ audioOffsetMs: parseInt(e.target.value) })} />
                  </div>
                </div>
              )}
            </div>

            {/* Accordion: Bloom */}
            <div>
              <button className="section-header-btn" onClick={() => toggleAccordion('generalBloom')}>
                <span>Glow & Bloom</span>
                <span style={{ fontSize: '10px', opacity: 0.6, display: 'inline-block', transition: 'transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1)', transform: openAccordions.generalBloom ? 'rotate(0deg)' : 'rotate(-180deg)' }}>▲</span>
              </button>
              {openAccordions.generalBloom && (
                <div style={{ padding: '10px 4px 4px 4px', animation: 'accordionIn 0.32s cubic-bezier(0.16, 1, 0.3, 1)' }}>
                  <div className="control-row">
                    <span style={{ display: 'flex', justifyContent: 'space-between' }}>Threshold <strong>{settings.bloomThreshold}</strong></span>
                    <input type="range" min="0.0" max="1.0" step="0.05" value={settings.bloomThreshold} onChange={(e) => handleSettingsChange({ bloomThreshold: parseFloat(e.target.value) })} />
                  </div>
                </div>
              )}
            </div>

          </div>
        )}

        {/* TAB 2: THEME & COLORS */}
        {activeTab === 'theme' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            
            {/* Accordion: Preset Themes */}
            <div>
              <button className="section-header-btn" onClick={() => toggleAccordion('themePresets')}>
                <span>Preset Themes</span>
                <span style={{ fontSize: '10px', opacity: 0.6, display: 'inline-block', transition: 'transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1)', transform: openAccordions.themePresets ? 'rotate(0deg)' : 'rotate(-180deg)' }}>▲</span>
              </button>
              {openAccordions.themePresets && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', padding: '10px 4px 4px 4px', maxHeight: '220px', overflowY: 'auto', animation: 'accordionIn 0.32s cubic-bezier(0.16, 1, 0.3, 1)' }}>
                  {Object.keys(THEMES).map((key) => (
                    <button key={key} onClick={() => applyPresetTheme(key)} className="glass-button" style={{ padding: '8px', borderRadius: '8px', fontSize: '11px', fontWeight: 550, cursor: 'pointer' }}>{THEMES[key].name}</button>
                  ))}
                </div>
              )}
            </div>

            {/* Accordion: Piano Keys */}
            <div>
              <button className="section-header-btn" onClick={() => toggleAccordion('themeColors')}>
                <span>Piano Key Colors</span>
                <span style={{ fontSize: '10px', opacity: 0.6, display: 'inline-block', transition: 'transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1)', transform: openAccordions.themeColors ? 'rotate(0deg)' : 'rotate(-180deg)' }}>▲</span>
              </button>
              {openAccordions.themeColors && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '10px 4px 4px 4px', animation: 'accordionIn 0.32s cubic-bezier(0.16, 1, 0.3, 1)' }}>
                  <div className="color-row">White Keys<input type="color" value={settings.pianoWhite} onChange={(e) => handleSettingsChange({ pianoWhite: e.target.value })} /></div>
                  <div className="color-row">Black Keys<input type="color" value={settings.pianoBlack} onChange={(e) => handleSettingsChange({ pianoBlack: e.target.value })} /></div>
                </div>
              )}
            </div>

            {/* Accordion: Notes & Elements */}
            <div>
              <button className="section-header-btn" onClick={() => toggleAccordion('themeNotes')}>
                <span>Notes & Lighting</span>
                <span style={{ fontSize: '10px', opacity: 0.6, display: 'inline-block', transition: 'transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1)', transform: openAccordions.themeNotes ? 'rotate(0deg)' : 'rotate(-180deg)' }}>▲</span>
              </button>
              {openAccordions.themeNotes && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '10px 4px 4px 4px', animation: 'accordionIn 0.32s cubic-bezier(0.16, 1, 0.3, 1)' }}>
                  <div className="color-row">Background<input type="color" value={settings.bg} onChange={(e) => handleSettingsChange({ bg: e.target.value })} /></div>
                  <div className="color-row">Falling Notes<input type="color" value={settings.fallingNotes} onChange={(e) => handleSettingsChange({ fallingNotes: e.target.value, rainbowKeys: false })} /></div>
                  <div className="color-row">Hit Sparks<input type="color" value={settings.hitParticles} onChange={(e) => handleSettingsChange({ hitParticles: e.target.value, useNoteColorForParticles: false, rainbowKeys: false })} /></div>
                  <div className="color-row">Ambient Aura<input type="color" value={settings.envParticles} onChange={(e) => handleSettingsChange({ envParticles: e.target.value })} /></div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
                    <label className="check-row"><input type="checkbox" checked={settings.useNoteColorForParticles} onChange={(e) => handleSettingsChange({ useNoteColorForParticles: e.target.checked })} />Match particles to note color</label>
                    <label className="check-row" style={{ background: 'rgba(167, 139, 250, 0.08)', padding: '7px 8px', borderRadius: '8px', border: '1px solid rgba(167, 139, 250, 0.15)' }}><input type="checkbox" checked={settings.matchKeyFlashToFallingNote} onChange={(e) => handleSettingsChange({ matchKeyFlashToFallingNote: e.target.checked })} />Match key glow to note color</label>
                    <label className="check-row"><input type="checkbox" checked={settings.rainbowKeys} onChange={(e) => handleSettingsChange({ rainbowKeys: e.target.checked })} />Rainbow pitch spectrum</label>
                  </div>
                </div>
              )}
            </div>

          </div>
        )}

        {/* TAB 3: PARTICLES */}
        {activeTab === 'particles' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            
            {/* Accordion: Ambient Aura */}
            <div>
              <button className="section-header-btn" onClick={() => toggleAccordion('particlesAura')}>
                <span>Ambient Aura Particles</span>
                <span style={{ fontSize: '10px', opacity: 0.6, display: 'inline-block', transition: 'transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1)', transform: openAccordions.particlesAura ? 'rotate(0deg)' : 'rotate(-180deg)' }}>▲</span>
              </button>
              {openAccordions.particlesAura && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '10px 4px 4px 4px', animation: 'accordionIn 0.32s cubic-bezier(0.16, 1, 0.3, 1)' }}>
                  <label className="check-row"><input type="checkbox" checked={settings.showEnvParticles} onChange={(e) => handleSettingsChange({ showEnvParticles: e.target.checked })} />Show ambient aura</label>
                  <div className="control-row">Motion Style
                    <select value={settings.envMotionStyle} onChange={(e) => handleSettingsChange({ envMotionStyle: e.target.value })}>
                      <option value="float" style={{ background: '#111' }}>Upward Float</option>
                      <option value="swirl" style={{ background: '#111' }}>Orbiting Swirl</option>
                      <option value="fountain" style={{ background: '#111' }}>Fountain Spray</option>
                      <option value="vortex" style={{ background: '#111' }}>Spiral Vortex</option>
                    </select>
                  </div>
                  <div className="control-row"><span style={{ display: 'flex', justifyContent: 'space-between' }}>Amount <strong>{settings.envParticleCount}</strong></span><input type="range" min="500" max="8000" step="250" value={settings.envParticleCount} onChange={(e) => handleSettingsChange({ envParticleCount: parseInt(e.target.value) })} /></div>
                  <div className="control-row"><span style={{ display: 'flex', justifyContent: 'space-between' }}>Speed <strong>{settings.envSpeed}</strong></span><input type="range" min="0.1" max="3.0" step="0.1" value={settings.envSpeed} onChange={(e) => handleSettingsChange({ envSpeed: parseFloat(e.target.value) })} /></div>
                </div>
              )}
            </div>

            {/* Accordion: Hit Explosions */}
            <div>
              <button className="section-header-btn" onClick={() => toggleAccordion('particlesHit')}>
                <span>Hit Explosions</span>
                <span style={{ fontSize: '10px', opacity: 0.6, display: 'inline-block', transition: 'transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1)', transform: openAccordions.particlesHit ? 'rotate(0deg)' : 'rotate(-180deg)' }}>▲</span>
              </button>
              {openAccordions.particlesHit && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '10px 4px 4px 4px', animation: 'accordionIn 0.32s cubic-bezier(0.16, 1, 0.3, 1)' }}>
                  <label className="check-row"><input type="checkbox" checked={settings.showHitParticles} onChange={(e) => handleSettingsChange({ showHitParticles: e.target.checked })} />Enable impact sparks</label>
                  <div className="control-row">Impact Style
                    <select value={settings.hitParticleStyle} onChange={(e) => handleSettingsChange({ hitParticleStyle: e.target.value })}>
                      <option value="burst" style={{ background: '#111' }}>Radial Burst</option>
                      <option value="fountain" style={{ background: '#111' }}>Vertical Fountain</option>
                      <option value="sparkle" style={{ background: '#111' }}>Ambient Sparkle</option>
                      <option value="rings" style={{ background: '#111' }}>Shockwave Ring</option>
                      <option value="flame" style={{ background: '#111' }}>Flame Jets</option>
                    </select>
                  </div>
                  <div className="control-row"><span style={{ display: 'flex', justifyContent: 'space-between' }}>Count <strong>{settings.particleCount}</strong></span><input type="range" min="5" max="100" value={settings.particleCount} onChange={(e) => handleSettingsChange({ particleCount: parseInt(e.target.value) })} /></div>
                  <div className="control-row"><span style={{ display: 'flex', justifyContent: 'space-between' }}>Size <strong>{settings.baseParticleSize}</strong></span><input type="range" min="0.5" max="5.0" step="0.1" value={settings.baseParticleSize} onChange={(e) => handleSettingsChange({ baseParticleSize: parseFloat(e.target.value) })} /></div>
                </div>
              )}
            </div>

            {/* Accordion: Advanced Physics */}
            <div>
              <button className="section-header-btn" onClick={() => toggleAccordion('particlesAdvancedPhysics')} style={{ borderColor: 'rgba(167, 139, 250, 0.4)' }}>
                <span>Advanced Physics</span>
                <span style={{ fontSize: '10px', opacity: 0.6, display: 'inline-block', transition: 'transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1)', transform: openAccordions.particlesAdvancedPhysics ? 'rotate(0deg)' : 'rotate(-180deg)' }}>▲</span>
              </button>
              {openAccordions.particlesAdvancedPhysics && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '10px 4px 4px 4px', animation: 'accordionIn 0.32s cubic-bezier(0.16, 1, 0.3, 1)' }}>
                  <div className="control-row"><span style={{ display: 'flex', justifyContent: 'space-between' }}>Radius <strong>{settings.burstRadius}</strong></span><input type="range" min="0.1" max="2.0" step="0.1" value={settings.burstRadius} onChange={(e) => handleSettingsChange({ burstRadius: parseFloat(e.target.value) })} /></div>
                  <div className="control-row"><span style={{ display: 'flex', justifyContent: 'space-between' }}>Velocity <strong>{settings.burstSpeed}</strong></span><input type="range" min="0.05" max="1.5" step="0.05" value={settings.burstSpeed} onChange={(e) => handleSettingsChange({ burstSpeed: parseFloat(e.target.value) })} /></div>
                  <div className="control-row"><span style={{ display: 'flex', justifyContent: 'space-between' }}>Gravity <strong>{settings.gravity}</strong></span><input type="range" min="-0.2" max="0.2" step="0.01" value={settings.gravity} onChange={(e) => handleSettingsChange({ gravity: parseFloat(e.target.value) })} /></div>
                  <div className="control-row"><span style={{ display: 'flex', justifyContent: 'space-between' }}>Drag <strong>{settings.drag}</strong></span><input type="range" min="0.80" max="0.99" step="0.01" value={settings.drag} onChange={(e) => handleSettingsChange({ drag: parseFloat(e.target.value) })} /></div>
                  <div className="control-row"><span style={{ display: 'flex', justifyContent: 'space-between' }}>Fade Speed <strong>{settings.fadeSpeed}</strong></span><input type="range" min="0.2" max="3.0" step="0.1" value={settings.fadeSpeed} onChange={(e) => handleSettingsChange({ fadeSpeed: parseFloat(e.target.value) })} /></div>
                </div>
              )}
            </div>

          </div>
        )}

        {/* TAB 4: EXPORT */}
        {activeTab === 'export' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div>
              <button className="section-header-btn" onClick={() => toggleAccordion('exportGeneral')}>
                <span>Video Render Options</span>
                <span style={{ fontSize: '10px', opacity: 0.6, display: 'inline-block', transition: 'transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1)', transform: openAccordions.exportGeneral ? 'rotate(0deg)' : 'rotate(-180deg)' }}>▲</span>
              </button>
              {openAccordions.exportGeneral && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '10px 4px 4px 4px', animation: 'accordionIn 0.32s cubic-bezier(0.16, 1, 0.3, 1)' }}>
                  <div className="control-row">
                    <span>Resolution</span>
                    <select
                      value={exportSettings.resolution}
                      onChange={(e) => setExportSettings((prev) => ({ ...prev, resolution: e.target.value }))}
                    >
                      {Object.keys(EXPORT_RESOLUTIONS).map((key) => (
                        <option key={key} value={key} style={{ background: '#111' }}>
                          {EXPORT_RESOLUTIONS[key].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="control-row">
                    <span>Frame Rate</span>
                    <select
                      value={exportSettings.fps}
                      onChange={(e) => setExportSettings((prev) => ({ ...prev, fps: parseInt(e.target.value) }))}
                    >
                      {EXPORT_FRAMERATES.map((fps) => (
                        <option key={fps} value={fps} style={{ background: '#111' }}>{fps} fps</option>
                      ))}
                    </select>
                  </div>

                  <div className="control-row">
                    <span>Quality Preset</span>
                    <select
                      value={exportSettings.quality}
                      onChange={(e) => setExportSettings((prev) => ({ ...prev, quality: e.target.value }))}
                    >
                      {Object.keys(EXPORT_QUALITY_PRESETS).map((key) => (
                        <option key={key} value={key} style={{ background: '#111' }}>
                          {EXPORT_QUALITY_PRESETS[key].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}