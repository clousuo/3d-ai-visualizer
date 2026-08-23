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
  synthwave: { name: 'Synthwave', bg: '#0a0112', pianoWhite: '#cccccc', pianoBlack: '#111111', fallingNotes: '#ff007f', envParticles: '#00d2d3', hitParticles: '#00ffff', rainbowKeys: false },
  cyberpunk: { name: 'Cyberpunk', bg: '#050b14', pianoWhite: '#feca57', pianoBlack: '#0f2027', fallingNotes: '#ff9f43', envParticles: '#ff6b6b', hitParticles: '#feca57', rainbowKeys: false },
  emerald: { name: 'Neon Forest', bg: '#011612', pianoWhite: '#cccccc', pianoBlack: '#00291d', fallingNotes: '#1dd1a1', envParticles: '#54a0ff', hitParticles: '#10ac84', rainbowKeys: false },
  monochrome: { name: 'Minimal Light', bg: '#000000', pianoWhite: '#cccccc', pianoBlack: '#111111', fallingNotes: '#ffffff', envParticles: '#888888', hitParticles: '#ffffff', rainbowKeys: false }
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

  // Recorder states
  const [isRecording, setIsRecording] = useState(false);
  const [exportStatus, setExportStatus] = useState('');
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);

  const [settings, setSettings] = useState({
    bg: '#0a0112',
    pianoWhite: '#cccccc', 
    pianoBlack: '#111111',
    fallingNotes: '#ff0000',
    envParticles: '#00d2d3',
    hitParticles: '#00ffff',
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
          pool.pos[pIdx + 1] = 0.4;
          pool.pos[pIdx + 2] = (Math.random() - 0.5) * 0.5;

          pool.vel[pIdx] = (Math.random() - 0.5) * 0.1 * speed;
          pool.vel[pIdx + 1] = (Math.random() * 0.8 + 0.5) * speed * 2.0;
          pool.vel[pIdx + 2] = (Math.random() - 0.5) * 0.1 * speed;
        } else if (style === 'sparkle') {
          pool.pos[pIdx] = key.xPos + (Math.random() - 0.5) * cfg.burstRadius * 2.0;
          pool.pos[pIdx + 1] = 0.4 + Math.random() * 1.5;
          pool.pos[pIdx + 2] = (Math.random() - 0.5) * cfg.burstRadius * 2.0;

          pool.vel[pIdx] = (Math.random() - 0.5) * 0.02;
          pool.vel[pIdx + 1] = (Math.random() - 0.5) * 0.02;
          pool.vel[pIdx + 2] = (Math.random() - 0.5) * 0.02;
        } else if (style === 'rings') {
          const angle = (i / count) * Math.PI * 2;

          pool.pos[pIdx] = key.xPos;
          pool.pos[pIdx + 1] = 0.4;
          pool.pos[pIdx + 2] = 0;

          pool.vel[pIdx] = Math.cos(angle) * speed * 1.5;
          pool.vel[pIdx + 1] = 0.02;
          pool.vel[pIdx + 2] = Math.sin(angle) * speed * 1.5;
        } else if (style === 'flame') {
          pool.pos[pIdx] = key.xPos + (Math.random() - 0.5) * 0.2;
          pool.pos[pIdx + 1] = 0.4;
          pool.pos[pIdx + 2] = (Math.random() - 0.5) * 0.2;

          pool.vel[pIdx] = (Math.random() - 0.5) * 0.05;
          pool.vel[pIdx + 1] = (Math.random() * 0.4 + 0.2) * speed;
          pool.vel[pIdx + 2] = -Math.random() * 0.2 * speed;
        } else {
          const radius = cfg.burstRadius;
          const angle = Math.random() * Math.PI * 2;
          const offsetDist = Math.random() * radius;

          pool.pos[pIdx] = key.xPos + Math.cos(angle) * offsetDist;
          pool.pos[pIdx + 1] = 0.4 + (Math.random() - 0.5) * 0.1;
          pool.pos[pIdx + 2] = Math.sin(angle) * offsetDist * 1.5;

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

      if (Tone.Transport.state === 'started') {
        const currentTime = Tone.Transport.seconds;
        const offsetSec = configRef.current.midiOffsetMs / 1000.0;

        for (let i = 0; i < activeNotesRef.current.length; i++) {
          const note = activeNotesRef.current[i];
          const adjustedTime = note.time + offsetSec;
          const timeUntilHit = adjustedTime - currentTime;
          
          if (!note.played) {
            note.mesh.position.z = (-timeUntilHit * speedFactor) + hitAlignmentOffset;

            if (timeUntilHit <= 0) {
              note.played = true;
              
              if (synthRef.current && !isSynthMuted) {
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
  }, [isSynthMuted]);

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

    setFileName(file.name);
    const arrayBuffer = await file.arrayBuffer();
    const midi = new Midi(arrayBuffer);
    setMidiData(midi);

    Tone.Transport.stop();
    Tone.Transport.cancel();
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
    const offsetSec = settings.midiOffsetMs / 1000.0;
    const radius = 0.22;

    midi.tracks.forEach((track) => {
      track.notes.forEach((note) => {
        const keyIndex = note.midi - 21;
        if (keyIndex >= 0 && keyIndex < 88) {
          const key = keysRef.current[keyIndex];
          const matColor = settings.rainbowKeys ? key.rainbowColor : new THREE.Color(settings.fallingNotes);
          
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

  const handleAudioUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setAudioName(file.name);
    const objectUrl = URL.createObjectURL(file);

    if (audioPlayerRef.current) {
      audioPlayerRef.current.dispose();
    }

    const audioOffsetSec = configRef.current.audioOffsetMs / 1000.0;

    const player = new Tone.Player({
      url: objectUrl,
      autostart: false,
      onload: () => {
        setAudioLoaded(true);
      }
    }).toDestination();

    audioPlayerRef.current = player;

    Tone.Transport.schedule((time) => {
      if (audioPlayerRef.current && audioPlayerRef.current.loaded) {
        audioPlayerRef.current.start(time, Math.max(0, -audioOffsetSec));
      }
    }, Math.max(0, audioOffsetSec));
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

  const toggleRecording = () => {
    if (!canvasRef.current) return;

    if (!isRecording) {
      recordedChunksRef.current = [];
      try {
        const stream = canvasRef.current.captureStream(60);
        
        let mimeType = 'video/webm;codecs=vp9,opus';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = 'video/webm;codecs=vp8,opus';
        }
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = 'video/webm';
        }

        const mediaRecorder = new MediaRecorder(stream, {
          mimeType: mimeType,
          videoBitsPerSecond: 40000000
        });

        mediaRecorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            recordedChunksRef.current.push(event.data);
          }
        };

        mediaRecorder.onstop = () => {
          const blob = new Blob(recordedChunksRef.current, { type: mimeType });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${fileName ? fileName.replace(/\.[^/.]+$/, '') : 'piano-visualizer'}-1800p-60fps.webm`;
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
        setExportStatus('Recording 1800p 60FPS...');
      } catch (err) {
        console.error('Failed to start recording:', err);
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
      
      {/* Global CSS Styles for Custom Scrollbars & Transitions */}
      <style>{`
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: rgba(0, 0, 0, 0.2); border-radius: 4px; }
        ::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.2); border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.4); }
        
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-8px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes pulseGlow {
          0% { box-shadow: 0 0 0 0 rgba(255, 71, 87, 0.4); }
          70% { box-shadow: 0 0 0 10px rgba(255, 71, 87, 0); }
          100% { box-shadow: 0 0 0 0 rgba(255, 71, 87, 0); }
        }
        .glass-panel {
          background: rgba(14, 10, 25, 0.75);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.12);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.6);
        }
        .glass-button {
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.15);
          color: #ffffff;
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .glass-button:hover {
          background: rgba(255, 255, 255, 0.18);
          border-color: rgba(255, 255, 255, 0.3);
          transform: translateY(-1px);
        }
        .glass-button:active {
          transform: translateY(0);
        }
      `}</style>

      <div ref={mountRef} style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0 }} />

      {/* Top Action Header Bar */}
      <div style={{
        position: 'fixed', top: '20px', left: '50%', transform: 'translateX(-50%)', zIndex: 1000,
        display: 'flex', gap: '10px', alignItems: 'center', padding: '10px 20px', 
        borderRadius: '999px', pointerEvents: 'auto'
      }} className="glass-panel">
        <label className="glass-button" style={{ padding: '8px 16px', borderRadius: '20px', fontWeight: 600, fontSize: '12px', cursor: 'pointer', background: '#ffffff', color: '#000000', border: 'none' }}>
          {fileName ? 'MIDI Loaded ✓' : 'Upload MIDI'}
          <input type="file" accept=".mid,.midi" onChange={handleFileUpload} style={{ display: 'none' }} />
        </label>

        <label className="glass-button" style={{ padding: '8px 16px', borderRadius: '20px', fontWeight: 600, fontSize: '12px', cursor: 'pointer', background: '#00d2d3', color: '#000000', border: 'none' }}>
          {audioLoaded ? 'Audio Loaded ✓' : 'Upload Audio'}
          <input type="file" accept="audio/*" onChange={handleAudioUpload} style={{ display: 'none' }} />
        </label>

        <button
          onClick={() => setIsSynthMuted(!isSynthMuted)}
          className="glass-button"
          style={{
            background: isSynthMuted ? 'rgba(255, 71, 87, 0.25)' : 'rgba(255, 255, 255, 0.08)',
            borderColor: isSynthMuted ? '#ff4757' : 'rgba(255,255,255,0.15)',
            padding: '8px 16px', borderRadius: '20px', fontWeight: 600, fontSize: '12px', cursor: 'pointer'
          }}
        >
          {isSynthMuted ? 'Synth Muted 🔇' : 'Mute Synth 🔊'}
        </button>

        {midiData && (
          <button 
            onClick={togglePlay} 
            style={{ 
              background: isPlaying ? '#ff4757' : '#2ed573', 
              color: '#ffffff', border: 'none', padding: '8px 18px', borderRadius: '20px', 
              fontWeight: 600, fontSize: '12px', cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
              transition: 'transform 0.1s ease'
            }}
          >
            {isPlaying ? 'Pause' : 'Play'}
          </button>
        )}

        {midiData && (
          <button 
            onClick={toggleRecording} 
            className="glass-button"
            style={{ 
              background: isRecording ? '#ff4757' : 'rgba(55, 66, 250, 0.4)', 
              borderColor: isRecording ? '#ff4757' : '#3742fa',
              padding: '8px 16px', borderRadius: '20px', fontWeight: 600, fontSize: '12px', 
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px',
              animation: isRecording ? 'pulseGlow 2s infinite' : 'none'
            }}
          >
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: isRecording ? '#fff' : '#ff4757', display: 'inline-block' }}></span>
            {isRecording ? 'Stop & Export' : 'Export 1800p'}
          </button>
        )}

        {exportStatus && (
          <span style={{ fontSize: '11px', color: '#ffa502', fontWeight: 700, paddingLeft: '4px' }}>{exportStatus}</span>
        )}

        <button
          type="button"
          onClick={() => setIsSettingsOpen(!isSettingsOpen)}
          className="glass-button"
          style={{ 
            background: isSettingsOpen ? 'rgba(255, 71, 87, 0.3)' : 'rgba(255, 255, 255, 0.1)', 
            borderColor: isSettingsOpen ? '#ff4757' : 'rgba(255,255,255,0.2)',
            padding: '8px 16px', borderRadius: '20px', fontWeight: 600, fontSize: '12px', cursor: 'pointer' 
          }}
        >
          {isSettingsOpen ? 'Close Settings' : 'Settings ⚙️'}
        </button>
      </div>

      {/* Floating Camera Selector Bar (Moved out of settings) */}
      <div style={{
        position: 'fixed', bottom: '24px', left: '50%', transform: 'translateX(-50%)', zIndex: 1000,
        display: 'flex', gap: '8px', alignItems: 'center', padding: '8px 14px', 
        borderRadius: '999px', pointerEvents: 'auto'
      }} className="glass-panel">
        <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.6)', fontWeight: 600, paddingLeft: '4px', paddingRight: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Camera:</span>
        {Object.keys(CAMERA_PRESETS).map((key) => (
          <button 
            key={key} 
            onClick={() => changeCamera(key)} 
            className="glass-button"
            style={{ 
              background: camMode === key ? 'linear-gradient(135deg, #ff007f, #7000ff)' : 'rgba(255,255,255,0.06)', 
              borderColor: camMode === key ? 'transparent' : 'rgba(255,255,255,0.1)', 
              color: '#fff', padding: '6px 12px', borderRadius: '16px', fontSize: '11px', 
              fontWeight: camMode === key ? 700 : 500, cursor: 'pointer',
              boxShadow: camMode === key ? '0 4px 15px rgba(255, 0, 127, 0.4)' : 'none'
            }}
          >
            {CAMERA_PRESETS[key].name}
          </button>
        ))}
      </div>

      {/* Polished Glass Settings Panel */}
      <div style={{
        position: 'fixed', top: '80px', right: '20px', zIndex: 2000,
        padding: '24px', borderRadius: '20px', color: 'white', width: '340px', 
        maxHeight: 'calc(100vh - 110px)', overflowY: 'auto', 
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
        display: isSettingsOpen ? 'block' : 'none', pointerEvents: 'auto',
        animation: 'fadeIn 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
      }} className="glass-panel">
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '10px' }}>
          <h2 style={{ margin: 0, fontSize: '15px', fontWeight: 700, letterSpacing: '0.5px' }}>Visualizer Control Panel</h2>
          <button onClick={() => setIsSettingsOpen(false)} className="glass-button" style={{ width: '24px', height: '24px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', padding: 0, cursor: 'pointer' }}>✕</button>
        </div>

        <h3 style={{ margin: '0 0 10px 0', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'rgba(255,255,255,0.5)' }}>MIDI Sync & Timing Offset</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '11px', marginBottom: '18px' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}>Note Timing Offset: <strong style={{ color: '#00d2d3' }}>{settings.midiOffsetMs} ms</strong></span>
            <input 
              type="range" 
              min="-1000" 
              max="1000" 
              step="10" 
              value={settings.midiOffsetMs} 
              onChange={(e) => handleSettingsChange({ midiOffsetMs: parseInt(e.target.value) })} 
              style={{ width: '100%', accentColor: '#00d2d3', cursor: 'pointer' }} 
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}>Audio Timing Offset: <strong style={{ color: '#00d2d3' }}>{settings.audioOffsetMs} ms</strong></span>
            <input 
              type="range" 
              min="-2000" 
              max="2000" 
              step="10" 
              value={settings.audioOffsetMs} 
              onChange={(e) => handleSettingsChange({ audioOffsetMs: parseInt(e.target.value) })} 
              style={{ width: '100%', accentColor: '#00d2d3', cursor: 'pointer' }} 
            />
          </label>
        </div>

        <h3 style={{ margin: '0 0 10px 0', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'rgba(255,255,255,0.5)' }}>Themes & Presets</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '18px' }}>
          {Object.keys(THEMES).map((key) => (
            <button key={key} onClick={() => applyPresetTheme(key)} className="glass-button" style={{ padding: '8px', borderRadius: '10px', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}>
              {THEMES[key].name}
            </button>
          ))}
        </div>

        <h3 style={{ margin: '0 0 10px 0', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'rgba(255,255,255,0.5)' }}>Glow & Bloom Intensity</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '11px', marginBottom: '18px' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}>Bloom Threshold: <strong style={{ color: '#ff007f' }}>{settings.bloomThreshold}</strong></span>
            <input type="range" min="0.0" max="1.0" step="0.05" value={settings.bloomThreshold} onChange={(e) => handleSettingsChange({ bloomThreshold: parseFloat(e.target.value) })} style={{ width: '100%', accentColor: '#ff007f', cursor: 'pointer' }} />
          </label>
        </div>

        <h3 style={{ margin: '0 0 10px 0', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'rgba(255,255,255,0.5)' }}>Piano Body Colors</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '11px', marginBottom: '18px' }}>
          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.04)', padding: '6px 10px', borderRadius: '8px' }}>
            White Keys Color: <input type="color" value={settings.pianoWhite} onChange={(e) => handleSettingsChange({ pianoWhite: e.target.value })} style={{ background: 'none', border: 'none', width: '28px', height: '28px', cursor: 'pointer' }} />
          </label>
          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.04)', padding: '6px 10px', borderRadius: '8px' }}>
            Black Keys Color: <input type="color" value={settings.pianoBlack} onChange={(e) => handleSettingsChange({ pianoBlack: e.target.value })} style={{ background: 'none', border: 'none', width: '28px', height: '28px', cursor: 'pointer' }} />
          </label>
        </div>

        <h3 style={{ margin: '0 0 10px 0', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'rgba(255,255,255,0.5)' }}>Notes & FX Colors</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '11px', marginBottom: '18px' }}>
          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.04)', padding: '6px 10px', borderRadius: '8px' }}>
            Background: <input type="color" value={settings.bg} onChange={(e) => handleSettingsChange({ bg: e.target.value })} style={{ background: 'none', border: 'none', width: '28px', height: '28px', cursor: 'pointer' }} />
          </label>
          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.04)', padding: '6px 10px', borderRadius: '8px' }}>
            Falling Notes Color: <input type="color" value={settings.fallingNotes} onChange={(e) => handleSettingsChange({ fallingNotes: e.target.value, rainbowKeys: false })} style={{ background: 'none', border: 'none', width: '28px', height: '28px', cursor: 'pointer' }} />
          </label>
          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.04)', padding: '6px 10px', borderRadius: '8px' }}>
            Hit Particle Color: <input type="color" value={settings.hitParticles} onChange={(e) => handleSettingsChange({ hitParticles: e.target.value, useNoteColorForParticles: false, rainbowKeys: false })} style={{ background: 'none', border: 'none', width: '28px', height: '28px', cursor: 'pointer' }} />
          </label>
          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.04)', padding: '6px 10px', borderRadius: '8px' }}>
            Aura Particles Color: <input type="color" value={settings.envParticles} onChange={(e) => handleSettingsChange({ envParticles: e.target.value })} style={{ background: 'none', border: 'none', width: '28px', height: '28px', cursor: 'pointer' }} />
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginTop: '4px', padding: '4px' }}>
            <input type="checkbox" checked={settings.useNoteColorForParticles} onChange={(e) => handleSettingsChange({ useNoteColorForParticles: e.target.checked })} style={{ accentColor: '#ff007f', width: '14px', height: '14px' }} />
            Match Hit Particles with Note Color
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', background: 'rgba(255, 0, 127, 0.15)', padding: '8px', borderRadius: '10px', border: '1px solid rgba(255, 0, 127, 0.3)' }}>
            <input type="checkbox" checked={settings.matchKeyFlashToFallingNote} onChange={(e) => handleSettingsChange({ matchKeyFlashToFallingNote: e.target.checked })} style={{ accentColor: '#ff007f', width: '14px', height: '14px' }} />
            <span style={{ color: '#ff79c6', fontWeight: 600 }}>Match Key Press Glow ONLY to Falling Note Color</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', padding: '4px' }}>
            <input type="checkbox" checked={settings.rainbowKeys} onChange={(e) => handleSettingsChange({ rainbowKeys: e.target.checked })} style={{ accentColor: '#ff007f', width: '14px', height: '14px' }} />
            Enable Rainbow Pitch Spectrum
          </label>
        </div>

        <h3 style={{ margin: '0 0 10px 0', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'rgba(255,255,255,0.5)' }}>Aura Particles</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '11px', marginBottom: '18px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', padding: '4px' }}>
            <input type="checkbox" checked={settings.showEnvParticles} onChange={(e) => handleSettingsChange({ showEnvParticles: e.target.checked })} style={{ accentColor: '#00d2d3', width: '14px', height: '14px' }} />
            Show Ambient Background Aura Particles
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            Ambient Aura Motion Style:
            <select value={settings.envMotionStyle} onChange={(e) => handleSettingsChange({ envMotionStyle: e.target.value })} style={{ width: '100%', background: 'rgba(0,0,0,0.4)', color: '#fff', border: '1px solid rgba(255,255,255,0.15)', padding: '6px 8px', borderRadius: '8px', outline: 'none', cursor: 'pointer' }}>
              <option value="float" style={{ background: '#111' }}>Upward Float</option>
              <option value="swirl" style={{ background: '#111' }}>Orbiting Swirl</option>
              <option value="fountain" style={{ background: '#111' }}>Fountain Spray</option>
              <option value="vortex" style={{ background: '#111' }}>Spiral Vortex</option>
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}>Aura Particle Amount: <strong style={{ color: '#00d2d3' }}>{settings.envParticleCount}</strong></span>
            <input type="range" min="500" max="8000" step="250" value={settings.envParticleCount} onChange={(e) => handleSettingsChange({ envParticleCount: parseInt(e.target.value) })} style={{ width: '100%', accentColor: '#00d2d3', cursor: 'pointer' }} />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}>Aura Speed: <strong style={{ color: '#00d2d3' }}>{settings.envSpeed}</strong></span>
            <input type="range" min="0.1" max="3.0" step="0.1" value={settings.envSpeed} onChange={(e) => handleSettingsChange({ envSpeed: parseFloat(e.target.value) })} style={{ width: '100%', accentColor: '#00d2d3', cursor: 'pointer' }} />
          </label>
        </div>

        <h3 style={{ margin: '0 0 10px 0', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'rgba(255,255,255,0.5)' }}>Hit Explosions & Physics</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '11px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', padding: '4px' }}>
            <input type="checkbox" checked={settings.showHitParticles} onChange={(e) => handleSettingsChange({ showHitParticles: e.target.checked })} style={{ accentColor: '#ff007f', width: '14px', height: '14px' }} />
            Enable Note Impact Sparks
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            Impact Style:
            <select value={settings.hitParticleStyle} onChange={(e) => handleSettingsChange({ hitParticleStyle: e.target.value })} style={{ width: '100%', background: 'rgba(0,0,0,0.4)', color: '#fff', border: '1px solid rgba(255,255,255,0.15)', padding: '6px 8px', borderRadius: '8px', outline: 'none', cursor: 'pointer' }}>
              <option value="burst" style={{ background: '#111' }}>Radial Burst</option>
              <option value="fountain" style={{ background: '#111' }}>Vertical Fountain</option>
              <option value="sparkle" style={{ background: '#111' }}>Ambient Sparkle Field</option>
              <option value="rings" style={{ background: '#111' }}>Shockwave Ring</option>
              <option value="flame" style={{ background: '#111' }}>Flame Jets</option>
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}>Particle Count: <strong style={{ color: '#ff007f' }}>{settings.particleCount}</strong></span>
            <input type="range" min="5" max="100" value={settings.particleCount} onChange={(e) => handleSettingsChange({ particleCount: parseInt(e.target.value) })} style={{ width: '100%', accentColor: '#ff007f', cursor: 'pointer' }} />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}>Base Particle Size: <strong style={{ color: '#ff007f' }}>{settings.baseParticleSize}</strong></span>
            <input type="range" min="0.5" max="5.0" step="0.1" value={settings.baseParticleSize} onChange={(e) => handleSettingsChange({ baseParticleSize: parseFloat(e.target.value) })} style={{ width: '100%', accentColor: '#ff007f', cursor: 'pointer' }} />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}>Explosion Radius: <strong style={{ color: '#ff007f' }}>{settings.burstRadius}</strong></span>
            <input type="range" min="0.1" max="2.0" step="0.1" value={settings.burstRadius} onChange={(e) => handleSettingsChange({ burstRadius: parseFloat(e.target.value) })} style={{ width: '100%', accentColor: '#ff007f', cursor: 'pointer' }} />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}>Burst Velocity / Speed: <strong style={{ color: '#ff007f' }}>{settings.burstSpeed}</strong></span>
            <input type="range" min="0.05" max="1.5" step="0.05" value={settings.burstSpeed} onChange={(e) => handleSettingsChange({ burstSpeed: parseFloat(e.target.value) })} style={{ width: '100%', accentColor: '#ff007f', cursor: 'pointer' }} />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}>Gravity / Drift: <strong style={{ color: '#ff007f' }}>{settings.gravity}</strong></span>
            <input type="range" min="-0.2" max="0.2" step="0.01" value={settings.gravity} onChange={(e) => handleSettingsChange({ gravity: parseFloat(e.target.value) })} style={{ width: '100%', accentColor: '#ff007f', cursor: 'pointer' }} />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}>Air Drag / Friction: <strong style={{ color: '#ff007f' }}>{settings.drag}</strong></span>
            <input type="range" min="0.80" max="0.99" step="0.01" value={settings.drag} onChange={(e) => handleSettingsChange({ drag: parseFloat(e.target.value) })} style={{ width: '100%', accentColor: '#ff007f', cursor: 'pointer' }} />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}>Fade Speed: <strong style={{ color: '#ff007f' }}>{settings.fadeSpeed}</strong></span>
            <input type="range" min="0.2" max="3.0" step="0.1" value={settings.fadeSpeed} onChange={(e) => handleSettingsChange({ fadeSpeed: parseFloat(e.target.value) })} style={{ width: '100%', accentColor: '#ff007f', cursor: 'pointer' }} />
          </label>
        </div>
      </div>
    </div>
  );
}