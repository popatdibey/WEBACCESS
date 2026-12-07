import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export function Node3D({
  node,
  selected = false,
  reducedMotion = false,
  onSelect,
}) {
  const groupRef = useRef(null);
  const [hovered, setHovered] = useState(false);

  const hasViolations = (node.violationCount || 0) > 0;
  const baseRadius = node.radius || 0.18;
  const effectiveScale = selected
    ? 1.55
    : hovered
      ? 1.32
      : hasViolations
        ? 1.25
        : node.highlighted
          ? 1
          : 0.65;

  const displayColor = hasViolations ? '#f87171' : node.color || '#38bdf8';
  const opacity = node.highlighted || selected ? 1 : 0.28;

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    if (reducedMotion) {
      groupRef.current.scale.setScalar(effectiveScale);
      return;
    }
    const next = THREE.MathUtils.damp(
      groupRef.current.scale.x,
      effectiveScale,
      8,
      Math.min(delta, 0.05),
    );
    groupRef.current.scale.setScalar(next);
  });

  return (
    <group ref={groupRef} position={node.position}>
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          if (onSelect) onSelect(node);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          if (typeof document !== 'undefined') document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          if (typeof document !== 'undefined') document.body.style.cursor = 'auto';
        }}
      >
        <sphereGeometry args={[baseRadius, 20, 20]} />
        <meshStandardMaterial
          color={displayColor}
          emissive={displayColor}
          emissiveIntensity={selected ? 1.15 : hasViolations ? 0.9 : node.highlighted ? 0.45 : 0.12}
          roughness={0.25}
          metalness={0.3}
          transparent={opacity < 1}
          opacity={opacity}
        />
      </mesh>

      {(selected || hasViolations) && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[baseRadius * 1.45, baseRadius * 1.72, 24]} />
          <meshBasicMaterial
            color={selected ? '#5eead4' : '#fca5a5'}
            side={THREE.DoubleSide}
            transparent
            opacity={0.78}
          />
        </mesh>
      )}
    </group>
  );
}
