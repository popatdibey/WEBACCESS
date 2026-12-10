import { useEffect, useMemo, useRef, useState } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Node3D } from './Node3D.jsx';
import { Particles } from './Particles.jsx';
import { CameraRig } from './CameraRig.jsx';

const PRIMARY_RING_EULER = new THREE.Euler(0.38, 0.14, -0.22);
const SECONDARY_RING_EULER = new THREE.Euler(-0.46, -0.22, 0.28);

function mapNodesToOrbitalRings(nodes) {
  const criteria = nodes.filter(
    (n) => n.level !== 'Root' && n.level !== 'Principle',
  );
  const splitIdx = Math.ceil(criteria.length * 0.62);
  const outerNodes = criteria.slice(0, splitIdx);
  const innerNodes = criteria.slice(splitIdx);

  const qOuter = new THREE.Quaternion().setFromEuler(PRIMARY_RING_EULER);
  const qInner = new THREE.Quaternion().setFromEuler(SECONDARY_RING_EULER);

  const mapped = [];

  outerNodes.forEach((node, idx) => {
    const angle = (idx / Math.max(1, outerNodes.length)) * Math.PI * 2;
    const vec = new THREE.Vector3(
      Math.cos(angle) * 3.55,
      0,
      Math.sin(angle) * 3.55,
    ).applyQuaternion(qOuter);
    mapped.push({
      ...node,
      radius: node.level === 'A' ? 0.18 : 0.155,
      position: [
        Math.round(vec.x * 1000) / 1000,
        Math.round(vec.y * 1000) / 1000,
        Math.round(vec.z * 1000) / 1000,
      ],
    });
  });

  innerNodes.forEach((node, idx) => {
    const angle = (idx / Math.max(1, innerNodes.length)) * Math.PI * 2 + 0.18;
    const vec = new THREE.Vector3(
      Math.cos(angle) * 2.68,
      0,
      Math.sin(angle) * 2.68,
    ).applyQuaternion(qInner);
    mapped.push({
      ...node,
      radius: node.level === 'A' ? 0.175 : 0.15,
      position: [
        Math.round(vec.x * 1000) / 1000,
        Math.round(vec.y * 1000) / 1000,
        Math.round(vec.z * 1000) / 1000,
      ],
    });
  });

  return mapped;
}

export function WcagOrbitGlobe3D({
  nodes = [],
  selectedNode = null,
  hoveredNode = null,
  onSelectNode,
  onHoverNode,
  reducedMotion = false,
  cameraPreset = null,
  isSoftwareGl = false,
}) {
  const controlsRef = useRef(null);
  const orbAssemblyRef = useRef(null);
  const wireMeshRef = useRef(null);
  const [transitionActive, setTransitionActive] = useState(false);
  const [userDragging, setUserDragging] = useState(false);

  const orbitalNodes = useMemo(() => mapNodesToOrbitalRings(nodes), [nodes]);
  const activeNode = hoveredNode || selectedNode;

  const beamGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    if (activeNode) {
      const target = orbitalNodes.find((n) => n.id === activeNode.id) || activeNode;
      if (target?.position) {
        geo.setAttribute(
          'position',
          new THREE.Float32BufferAttribute([0, 0, 0, ...target.position], 3),
        );
        return geo;
      }
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
    return geo;
  }, [activeNode, orbitalNodes]);

  const focusTarget = useMemo(() => {
    if (cameraPreset) return cameraPreset;
    if (!selectedNode) {
      return { position: [0, 1.15, 9.2], lookAt: [0, 0, 0] };
    }
    const target = orbitalNodes.find((n) => n.id === selectedNode.id);
    if (!target) {
      return { position: [0, 1.15, 9.2], lookAt: [0, 0, 0] };
    }
    const [x, y, z] = target.position;
    const dir = new THREE.Vector3(x, y, z).normalize();
    return {
      position: [dir.x * 7.4, dir.y * 5.2 + 1.1, dir.z * 7.4 + 2.8],
      lookAt: [0, 0, 0],
    };
  }, [selectedNode, cameraPreset, orbitalNodes]);

  useEffect(() => {
    if (cameraPreset || selectedNode) {
      setTransitionActive(true);
    }
  }, [focusTarget, cameraPreset, selectedNode]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (reducedMotion || userDragging) return;

    if (wireMeshRef.current) {
      wireMeshRef.current.rotation.y += dt * 0.14;
    }
  });

  return (
    <>
      <Particles count={120} radius={13} reducedMotion={reducedMotion} />

      <group ref={orbAssemblyRef}>
        {/* Central Sculpted 3D Accessibility Sphere */}
        <mesh>
          <sphereGeometry args={[1.65, isSoftwareGl ? 28 : 48, isSoftwareGl ? 28 : 48]} />
          <meshPhysicalMaterial
            color="#e0f2fe"
            emissive="#bae6fd"
            emissiveIntensity={0.28}
            roughness={0.14}
            metalness={0.06}
            clearcoat={0.9}
            clearcoatRoughness={0.12}
            transparent
            opacity={0.9}
          />
        </mesh>

        {/* Architectural Longitude/Latitude Wireframe Shell */}
        <mesh ref={wireMeshRef}>
          <sphereGeometry args={[1.68, 18, 12]} />
          <meshBasicMaterial
            color="#1d4ed8"
            wireframe
            transparent
            opacity={0.22}
          />
        </mesh>

        {/* Inner Luminous Core */}
        <mesh>
          <sphereGeometry args={[0.92, 24, 24]} />
          <meshBasicMaterial color="#3b82f6" transparent opacity={0.22} />
        </mesh>

        {/* Primary Tilted Saturn Ring Track */}
        <mesh rotation={[Math.PI / 2 + PRIMARY_RING_EULER.x, PRIMARY_RING_EULER.y, PRIMARY_RING_EULER.z]}>
          <torusGeometry args={[3.55, 0.032, 16, 110]} />
          <meshPhysicalMaterial
            color="#1d4ed8"
            emissive="#60a5fa"
            emissiveIntensity={0.25}
            roughness={0.25}
            metalness={0.2}
            transparent
            opacity={0.58}
          />
        </mesh>

        {/* Secondary Counter-Tilted Ring Track */}
        <mesh rotation={[Math.PI / 2 + SECONDARY_RING_EULER.x, SECONDARY_RING_EULER.y, SECONDARY_RING_EULER.z]}>
          <torusGeometry args={[2.68, 0.025, 16, 96]} />
          <meshPhysicalMaterial
            color="#0284c7"
            emissive="#38bdf8"
            emissiveIntensity={0.2}
            roughness={0.25}
            metalness={0.15}
            transparent
            opacity={0.48}
          />
        </mesh>

        {/* Active Ray Beam from Globe Core to Inspected WCAG Dot */}
        {activeNode && (
          <lineSegments geometry={beamGeo}>
            <lineBasicMaterial color="#1d4ed8" transparent opacity={0.9} />
          </lineSegments>
        )}

        {/* Orbiting WCAG 2.2 Rule Dots */}
        {orbitalNodes.map((node) => (
          <Node3D
            key={node.id}
            node={node}
            selected={selectedNode?.id === node.id}
            hoveredExternal={hoveredNode?.id === node.id}
            reducedMotion={reducedMotion}
            onSelect={(clicked) => {
              if (onSelectNode) onSelectNode(clicked);
            }}
            onHover={(hovered, leftId) => {
              if (onHoverNode) onHoverNode(hovered, leftId);
            }}
          />
        ))}
      </group>

      {/* Drag / Tilt 360-degree 3D Controls (zoom disabled so page scroll remains effortless) */}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableRotate={true}
        enableZoom={false}
        enablePan={false}
        autoRotate={!reducedMotion && !activeNode && !userDragging}
        autoRotateSpeed={0.9}
        enableDamping={!reducedMotion}
        dampingFactor={0.07}
        rotateSpeed={0.85}
        onStart={() => {
          setUserDragging(true);
          setTransitionActive(false);
        }}
        onEnd={() => {
          setUserDragging(false);
        }}
      />

      <CameraRig
        focusTarget={focusTarget}
        controlsRef={controlsRef}
        parallax={{ x: 0, y: 0 }}
        enableParallax={false}
        reducedMotion={reducedMotion}
        transitionActive={transitionActive}
        onTransitionSettled={() => setTransitionActive(false)}
      />
    </>
  );
}
