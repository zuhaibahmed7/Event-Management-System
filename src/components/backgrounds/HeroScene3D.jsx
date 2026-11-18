import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { THREE_SCENE_COLORS } from '../../styles/theme.js';
import { detectWebGLCapabilities } from '../../utils/formatters.js';

const _vec3 = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function StudioEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();
    return () => {
      scene.environment = null;
      envTex.dispose();
    };
  }, [gl, scene]);
  return null;
}

function ParticleField({ count = 90 }) {
  const creamRef = useRef();
  const peachRef = useRef();

  const { creamSeeds, peachSeeds } = useMemo(() => {
    const cream = [];
    const peach = [];
    for (let i = 0; i < count; i++) {
      const item = {
        x: (Math.random() - 0.5) * 18,
        y: (Math.random() - 0.5) * 11,
        z: (Math.random() - 0.5) * 9 - 2,
        speed: 0.3 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        scale: 0.025 + Math.random() * 0.042,
      };
      if (i % 2 === 0) cream.push(item);
      else peach.push(item);
    }
    return { creamSeeds: cream, peachSeeds: peach };
  }, [count]);

  const geom = useMemo(() => new THREE.SphereGeometry(1, 8, 8), []);
  const creamMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: THREE_SCENE_COLORS.particleCream,
        transparent: true,
        opacity: 0.34,
      }),
    []
  );
  const peachMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: THREE_SCENE_COLORS.particlePeach,
        transparent: true,
        opacity: 0.38,
      }),
    []
  );

  useEffect(() => {
    return () => {
      geom.dispose();
      creamMat.dispose();
      peachMat.dispose();
    };
  }, [geom, creamMat, peachMat]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const updateBatch = (mesh, seeds) => {
      if (!mesh) return;
      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i];
        _dummy.position.set(
          s.x + Math.sin(t * s.speed * 0.4 + s.phase) * 0.25,
          s.y + Math.cos(t * s.speed * 0.35 + s.phase) * 0.3,
          s.z
        );
        _dummy.scale.setScalar(s.scale);
        _dummy.updateMatrix();
        mesh.setMatrixAt(i, _dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };
    updateBatch(creamRef.current, creamSeeds);
    updateBatch(peachRef.current, peachSeeds);
  });

  return (
    <>
      <instancedMesh
        ref={creamRef}
        args={[geom, creamMat, creamSeeds.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={peachRef}
        args={[geom, peachMat, peachSeeds.length]}
        frustumCulled={false}
      />
    </>
  );
}

function CampusSculptures({ compact, isSoftwareGl, pointerRef, scrollRef }) {
  const groupRef = useRef();
  const ring1Ref = useRef();
  const ring2Ref = useRef();
  const { camera } = useThree();

  const glassPeachMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(THREE_SCENE_COLORS.glassPeach),
        metalness: 0.04,
        roughness: 0.08,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
        sheen: 0.65,
        sheenColor: new THREE.Color(THREE_SCENE_COLORS.glassRim),
        ior: 1.5,
        thickness: 1.2,
        transmission: isSoftwareGl ? 0 : 0.88,
        transparent: true,
        opacity: isSoftwareGl ? 0.4 : 1,
      }),
    [isSoftwareGl]
  );

  const glassTealMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(THREE_SCENE_COLORS.glassTeal),
        metalness: 0.04,
        roughness: 0.09,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
        sheen: 0.65,
        sheenColor: new THREE.Color(THREE_SCENE_COLORS.glassRim),
        ior: 1.48,
        thickness: 1.1,
        transmission: isSoftwareGl ? 0 : 0.86,
        transparent: true,
        opacity: isSoftwareGl ? 0.38 : 1,
      }),
    [isSoftwareGl]
  );

  const copperMetalMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(THREE_SCENE_COLORS.copperMetal),
        metalness: 0.88,
        roughness: 0.18,
      }),
    []
  );

  const copperHighlightMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(THREE_SCENE_COLORS.copperHighlight),
        metalness: 0.84,
        roughness: 0.22,
      }),
    []
  );

  const tealCubeMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(THREE_SCENE_COLORS.tealCube),
        metalness: 0.35,
        roughness: 0.28,
        emissive: new THREE.Color(THREE_SCENE_COLORS.orangeEdgeGlow),
        emissiveIntensity: 0.2,
      }),
    []
  );

  const espressoPolyMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(THREE_SCENE_COLORS.espressoPoly),
        metalness: 0.32,
        roughness: 0.34,
        emissive: new THREE.Color(THREE_SCENE_COLORS.orangeEdgeGlow),
        emissiveIntensity: 0.22,
      }),
    []
  );

  const orangeEdgeMaterial = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: new THREE.Color(THREE_SCENE_COLORS.orangeEdgeGlow),
        transparent: true,
        opacity: 0.82,
      }),
    []
  );

  const boxEdgeGeom = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(0.68, 0.68, 0.68)), []);
  const icoEdgeGeom = useMemo(() => new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.52, 0)), []);

  const orbOrangeMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(THREE_SCENE_COLORS.orbOrange),
        emissive: new THREE.Color(THREE_SCENE_COLORS.orbOrange),
        emissiveIntensity: 1.4,
        roughness: 0.3,
      }),
    []
  );

  const orbTealMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(THREE_SCENE_COLORS.orbTeal),
        emissive: new THREE.Color(THREE_SCENE_COLORS.orbTeal),
        emissiveIntensity: 1.3,
        roughness: 0.3,
      }),
    []
  );

  useEffect(() => {
    return () => {
      glassPeachMaterial.dispose();
      glassTealMaterial.dispose();
      copperMetalMaterial.dispose();
      copperHighlightMaterial.dispose();
      tealCubeMaterial.dispose();
      espressoPolyMaterial.dispose();
      orangeEdgeMaterial.dispose();
      boxEdgeGeom.dispose();
      icoEdgeGeom.dispose();
      orbOrangeMaterial.dispose();
      orbTealMaterial.dispose();
    };
  }, [
    glassPeachMaterial,
    glassTealMaterial,
    copperMetalMaterial,
    copperHighlightMaterial,
    tealCubeMaterial,
    espressoPolyMaterial,
    orangeEdgeMaterial,
    boxEdgeGeom,
    icoEdgeGeom,
    orbOrangeMaterial,
    orbTealMaterial,
  ]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const scroll = scrollRef.current;
    const px = pointerRef.current.x;
    const py = pointerRef.current.y;

    // Scroll-linked camera dolly + damped pointer parallax
    const targetX = px * 0.55;
    const targetY = py * 0.35 - scroll * 1.4;
    const targetZ = 8.4 + scroll * 3.8;
    _vec3.set(targetX, targetY, targetZ);
    camera.position.lerp(_vec3, 1 - Math.exp(-5 * dt));
    camera.lookAt(px * 0.18, -scroll * 0.6, 0);

    if (groupRef.current) {
      groupRef.current.rotation.y = THREE.MathUtils.damp(
        groupRef.current.rotation.y,
        px * 0.22,
        4,
        dt
      );
      groupRef.current.position.y = THREE.MathUtils.damp(
        groupRef.current.position.y,
        -scroll * 0.9,
        4,
        dt
      );
    }

    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += dt * 0.22;
      ring1Ref.current.rotation.x = Math.sin(t * 0.3) * 0.25 + 0.5;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= dt * 0.16;
      ring2Ref.current.rotation.y = Math.cos(t * 0.25) * 0.35 - 0.4;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Primary Glass Sphere (Peach-tinted with Cream rim sheen) */}
      <Float speed={1.4} rotationIntensity={0.25} floatIntensity={0.5}>
        <mesh position={[2.6, 0.55, -0.4]} material={glassPeachMaterial}>
          <sphereGeometry args={[1.18, 36, 36]} />
        </mesh>
      </Float>

      {/* Secondary Glass Sphere (Teal-tinted with Cream rim sheen) */}
      {!compact && (
        <Float speed={1.7} rotationIntensity={0.3} floatIntensity={0.65}>
          <mesh position={[-3.3, -1.0, -1.2]} material={glassTealMaterial}>
            <sphereGeometry args={[0.76, 30, 30]} />
          </mesh>
        </Float>
      )}

      {/* Metallic Copper / Burnt Orange Torus Rings */}
      <mesh ref={ring1Ref} position={[2.55, 0.55, -0.45]} material={copperMetalMaterial}>
        <torusGeometry args={[1.82, 0.055, 20, 80]} />
      </mesh>

      {!compact && (
        <mesh ref={ring2Ref} position={[-2.9, 1.35, -1.8]} material={copperHighlightMaterial}>
          <torusGeometry args={[1.15, 0.045, 18, 64]} />
        </mesh>
      )}

      {/* Espresso Icosahedron with Burnt Orange edge glow */}
      <Float speed={1.8} rotationIntensity={0.8} floatIntensity={0.7}>
        <group position={[-2.2, 1.7, -1.3]} rotation={[0.6, 0.4, 0.2]}>
          <mesh material={espressoPolyMaterial}>
            <icosahedronGeometry args={[0.52, 0]} />
          </mesh>
          <lineSegments geometry={icoEdgeGeom} material={orangeEdgeMaterial} />
        </group>
      </Float>

      {/* Deep Teal Cube with Burnt Orange edge glow */}
      <Float speed={1.5} rotationIntensity={0.65} floatIntensity={0.55}>
        <group position={[3.9, -1.45, -1.5]} rotation={[0.3, 0.8, 0.4]}>
          <mesh material={tealCubeMaterial}>
            <boxGeometry args={[0.68, 0.68, 0.68]} />
          </mesh>
          <lineSegments geometry={boxEdgeGeom} material={orangeEdgeMaterial} />
        </group>
      </Float>

      {!compact && (
        <Float speed={1.3} rotationIntensity={0.55} floatIntensity={0.45}>
          <mesh position={[0.45, -2.1, -2.1]} rotation={[0.5, 0.2, 0.7]} material={glassTealMaterial}>
            <icosahedronGeometry args={[0.58, 0]} />
          </mesh>
        </Float>
      )}

      {/* Glowing Orbs (Burnt Orange + Teal) */}
      <Float speed={2.1} floatIntensity={0.8}>
        <mesh position={[1.1, 2.1, -1.6]} material={orbOrangeMaterial}>
          <sphereGeometry args={[0.2, 18, 18]} />
        </mesh>
      </Float>
      <Float speed={1.9} floatIntensity={0.7}>
        <mesh position={[-3.7, 0.2, -2.0]} material={orbTealMaterial}>
          <sphereGeometry args={[0.24, 18, 18]} />
        </mesh>
      </Float>
    </group>
  );
}

export function HeroFallbackBackground() {
  return (
    <div className="bg-layer" aria-hidden="true">
      <div
        className="glow-orb"
        style={{
          width: 460,
          height: 460,
          top: '-10%',
          right: '6%',
          background: 'radial-gradient(circle, var(--glow-orange-strong), transparent 70%)',
        }}
      />
      <div
        className="glow-orb"
        style={{
          width: 400,
          height: 400,
          bottom: '5%',
          left: '-4%',
          background: 'radial-gradient(circle, var(--glow-teal), transparent 70%)',
          animationDelay: '-6s',
        }}
      />
      <svg
        viewBox="0 0 1200 700"
        fill="none"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.35 }}
      >
        <circle cx="910" cy="280" r="170" stroke="url(#heroRing)" strokeWidth="1.5" />
        <circle cx="910" cy="280" r="118" fill="url(#heroSphere)" opacity="0.55" />
        <circle cx="240" cy="490" r="90" stroke="var(--accent-secondary-text)" strokeWidth="1" opacity="0.45" />
        <defs>
          <linearGradient id="heroRing" x1="740" y1="110" x2="1080" y2="450">
            <stop stopColor="var(--accent-primary)" />
            <stop offset="1" stopColor="var(--accent-highlight)" />
          </linearGradient>
          <radialGradient
            id="heroSphere"
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(880 240) rotate(50) scale(160)"
          >
            <stop stopColor="var(--accent-highlight)" stopOpacity="0.65" />
            <stop offset="1" stopColor="var(--bg-base)" stopOpacity="0" />
          </radialGradient>
        </defs>
      </svg>
    </div>
  );
}

export default function HeroScene3D({ reducedMotion = false, heroRef, scrollProgress = 0 }) {
  const [caps] = useState(() => detectWebGLCapabilities());
  const [contextLost, setContextLost] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [tabVisible, setTabVisible] = useState(
    typeof document !== 'undefined' ? document.visibilityState === 'visible' : true
  );
  const [isCompact, setIsCompact] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  const pointerRef = useRef({ x: 0, y: 0 });
  const scrollRef = useRef(0);

  useEffect(() => {
    scrollRef.current = scrollProgress;
  }, [scrollProgress]);

  useEffect(() => {
    if (caps.isSoftwareGl && typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-software-gl', 'true');
    }
  }, [caps.isSoftwareGl]);

  useEffect(() => {
    const onResize = () => setIsCompact(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const onVis = () => setTabVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    if (!heroRef?.current || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        setIsVisible(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0.05 }
    );
    obs.observe(heroRef.current);
    return () => obs.disconnect();
  }, [heroRef]);

  useEffect(() => {
    const onMove = (e) => {
      if (e.pointerType === 'touch') return;
      pointerRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerRef.current.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  if (!caps.supported || reducedMotion || contextLost) {
    return <HeroFallbackBackground />;
  }

  const shouldAnimate = isVisible && tabVisible;

  return (
    <div
      className="bg-layer"
      aria-hidden="true"
      style={{ pointerEvents: 'none', zIndex: 0 }}
    >
      <Canvas
        dpr={caps.isSoftwareGl ? 1 : [1, 1.75]}
        frameloop={shouldAnimate ? 'always' : 'demand'}
        camera={{ position: [0, 0, 8.4], fov: 44 }}
        gl={{
          antialias: !caps.isSoftwareGl,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.1;
          const canvas = gl.domElement;
          const onLost = (e) => {
            e.preventDefault();
            setContextLost(true);
          };
          canvas.addEventListener('webglcontextlost', onLost, { once: true });
        }}
        style={{ width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        <StudioEnvironment />
        <ambientLight intensity={0.42} />
        <hemisphereLight
          args={[THREE_SCENE_COLORS.hemiSky, THREE_SCENE_COLORS.hemiGround, 0.55]}
        />
        <directionalLight
          position={[6, 7, 5]}
          intensity={1.85}
          color={THREE_SCENE_COLORS.keyLight}
        />
        <directionalLight
          position={[-6, -3, -4]}
          intensity={1.2}
          color={THREE_SCENE_COLORS.rimLight}
        />
        <pointLight
          position={[2, 2, 3]}
          intensity={1.45}
          color={THREE_SCENE_COLORS.pointLight}
        />

        <CampusSculptures
          compact={isCompact}
          isSoftwareGl={caps.isSoftwareGl}
          pointerRef={pointerRef}
          scrollRef={scrollRef}
        />
        <ParticleField count={isCompact ? 42 : 90} />
      </Canvas>
    </div>
  );
}
