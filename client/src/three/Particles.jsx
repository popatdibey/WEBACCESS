import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';

export function Particles({ count = 180, radius = 15, reducedMotion = false }) {
  const pointsRef = useRef(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const u = ((i * 73856093) % 1000) / 1000;
      const v = ((i * 19349663) % 1000) / 1000;
      const w = ((i * 83492791) % 1000) / 1000;

      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = 4.5 + w * radius;

      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.65;
      arr[i * 3 + 2] = r * Math.cos(phi);
    }
    return arr;
  }, [count, radius]);

  useFrame((_, delta) => {
    if (reducedMotion || !pointsRef.current) return;
    pointsRef.current.rotation.y += Math.min(delta, 0.05) * 0.025;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.08}
        color="#ffffff"
        transparent
        opacity={0.62}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}
