import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

/**
 * Subtle translucent glass and stone architectural sculptures floating gently
 * behind the interactive WCAG 2.2 rules constellation.
 */
export function StudioAccents({ reducedMotion = false }) {
  const floatGroupRef = useRef(null);

  useFrame(({ clock }, delta) => {
    if (reducedMotion || !floatGroupRef.current) return;
    const t = clock.getElapsedTime();
    floatGroupRef.current.position.y = Math.sin(t * 0.55) * 0.14;
    floatGroupRef.current.rotation.y += Math.min(delta, 0.05) * 0.05;
  });

  return (
    <group ref={floatGroupRef} position={[0.4, -0.4, -3.2]}>
      {/* Frosted glass architectural pedestal rings */}
      <mesh position={[0, -2.55, 0]}>
        <cylinderGeometry args={[3.4, 3.6, 0.35, 48]} />
        <meshPhysicalMaterial
          color="#f8fafc"
          roughness={0.38}
          metalness={0.04}
          transparent
          opacity={0.78}
        />
      </mesh>

      {/* Stacked translucent ribbed glass column */}
      {[-1.3, -0.55, 0.2, 0.95].map((y, idx) => (
        <mesh key={idx} position={[0.2, y, -0.6]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.92, 0.28, 20, 48]} />
          <meshPhysicalMaterial
            color="#e0f2fe"
            roughness={0.14}
            metalness={0.06}
            clearcoat={0.9}
            transparent
            opacity={0.56}
          />
        </mesh>
      ))}

      {/* Warm terracotta architectural arc accent */}
      <mesh position={[2.8, 0.45, 0.4]} rotation={[0.4, 0.3, -0.8]}>
        <torusGeometry args={[0.95, 0.22, 20, 40, Math.PI * 1.15]} />
        <meshPhysicalMaterial
          color="#e06d53"
          roughness={0.28}
          metalness={0.08}
          clearcoat={0.65}
          transparent
          opacity={0.75}
        />
      </mesh>

      {/* Soft lavender translucent glass sphere */}
      <mesh position={[2.8, -1.1, 0.5]}>
        <sphereGeometry args={[0.88, 32, 32]} />
        <meshPhysicalMaterial
          color="#a78bfa"
          roughness={0.14}
          metalness={0.08}
          clearcoat={0.85}
          transparent
          opacity={0.62}
        />
      </mesh>

      {/* Pale sage architectural block */}
      <mesh position={[-2.9, -1.5, 0.2]} rotation={[0, 0.35, 0]}>
        <boxGeometry args={[1.6, 1.1, 1.4]} />
        <meshPhysicalMaterial
          color="#d1fae5"
          roughness={0.42}
          metalness={0.04}
          transparent
          opacity={0.68}
        />
      </mesh>
    </group>
  );
}
