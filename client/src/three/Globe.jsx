import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const ORBIT_NODES = [
  { pos: [2.2, 0.8, 0.9], color: '#38bdf8', label: 'Perceivable' },
  { pos: [-2.1, 1.1, -0.7], color: '#2dd4bf', label: 'Operable' },
  { pos: [-1.8, -1.2, 1.1], color: '#a78bfa', label: 'Understandable' },
  { pos: [1.9, -1.0, -1.0], color: '#f472b6', label: 'Robust' },
  { pos: [0.3, 2.35, 0.2], color: '#5eead4', label: 'WCAG 2.2' },
  { pos: [-0.4, -2.25, -0.4], color: '#818cf8', label: 'Verifier' },
];

export function Globe({ reducedMotion = false, isSoftwareGl = false, scale = 1 }) {
  const groupRef = useRef(null);
  const innerRingRef = useRef(null);
  const outerRingRef = useRef(null);

  const linkGeometry = useMemo(() => {
    const pts = [];
    for (let i = 0; i < ORBIT_NODES.length; i++) {
      pts.push(0, 0, 0, ...ORBIT_NODES[i].pos);
      const next = ORBIT_NODES[(i + 1) % ORBIT_NODES.length];
      pts.push(...ORBIT_NODES[i].pos, ...next.pos);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return geo;
  }, []);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const step = Math.min(delta, 0.05);
    if (groupRef.current) {
      groupRef.current.rotation.y += step * 0.18;
      groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.65) * 0.08;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z += step * 0.28;
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.x -= step * 0.16;
    }
  });

  return (
    <group ref={groupRef} scale={scale}>
      {/* Core glowing WCAG nucleus */}
      <mesh>
        <icosahedronGeometry args={[0.72, 1]} />
        <meshStandardMaterial
          color="#14b8a6"
          emissive="#2dd4bf"
          emissiveIntensity={0.65}
          roughness={0.22}
          metalness={0.4}
        />
      </mesh>

      {/* Outer translucent glass shell */}
      <mesh>
        <sphereGeometry args={[1.42, 36, 36]} />
        <meshPhysicalMaterial
          color="#a5f3fc"
          roughness={0.12}
          metalness={0.05}
          transparent
          opacity={isSoftwareGl ? 0.24 : 0.34}
          clearcoat={1}
          clearcoatRoughness={0.1}
          depthWrite={false}
        />
      </mesh>

      {/* Wireframe geodesic lattice */}
      <mesh>
        <icosahedronGeometry args={[1.46, 2]} />
        <meshBasicMaterial color="#38bdf8" wireframe transparent opacity={0.24} />
      </mesh>

      {/* Equatorial and tilted orbital rings */}
      <mesh ref={innerRingRef} rotation={[Math.PI / 2.4, 0.25, 0]}>
        <torusGeometry args={[1.95, 0.018, 12, 72]} />
        <meshStandardMaterial color="#5eead4" emissive="#14b8a6" emissiveIntensity={0.5} roughness={0.3} metalness={0.8} />
      </mesh>

      <mesh ref={outerRingRef} rotation={[-Math.PI / 3.1, -0.35, 0]}>
        <torusGeometry args={[2.38, 0.015, 12, 84]} />
        <meshStandardMaterial color="#818cf8" emissive="#6366f1" emissiveIntensity={0.45} roughness={0.3} metalness={0.8} />
      </mesh>

      {/* Orbital satellite nodes and connecting edges */}
      <lineSegments geometry={linkGeometry}>
        <lineBasicMaterial color="#38bdf8" transparent opacity={0.35} />
      </lineSegments>

      {ORBIT_NODES.map((sat) => (
        <mesh key={sat.label} position={sat.pos}>
          <sphereGeometry args={[0.14, 18, 18]} />
          <meshStandardMaterial
            color={sat.color}
            emissive={sat.color}
            emissiveIntensity={0.75}
            roughness={0.25}
            metalness={0.35}
          />
        </mesh>
      ))}
    </group>
  );
}
