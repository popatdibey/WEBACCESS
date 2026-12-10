import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export function Node3D({
  node,
  selected = false,
  hoveredExternal = false,
  reducedMotion = false,
  onSelect,
  onHover,
}) {
  const groupRef = useRef(null);
  const [hoveredLocal, setHoveredLocal] = useState(false);
  const hovered = hoveredLocal || hoveredExternal;

  const hasViolations = (node.violationCount || 0) > 0;
  const baseRadius = node.radius || 0.2;
  const effectiveScale = selected
    ? 1.55
    : hovered
      ? 1.42
      : hasViolations
        ? 1.24
        : node.highlighted
          ? 1.02
          : 0.62;

  const displayColor = hasViolations ? '#dc2626' : node.color || '#0284c7';
  const opacity = node.highlighted || selected || hovered ? 0.96 : 0.32;

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    if (reducedMotion) {
      groupRef.current.scale.setScalar(effectiveScale);
      return;
    }
    const next = THREE.MathUtils.damp(
      groupRef.current.scale.x,
      effectiveScale,
      9,
      Math.min(delta, 0.05),
    );
    groupRef.current.scale.setScalar(next);
  });

  return (
    <group ref={groupRef} position={node.position}>
      {/* Generous invisible pointer hit volume so moving cursor over background smoothly surfaces WCAG rules */}
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          if (onSelect) onSelect(node);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredLocal(true);
          if (onHover) onHover(node);
          if (typeof document !== 'undefined') document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHoveredLocal(false);
          if (onHover) onHover(null, node.id);
          if (typeof document !== 'undefined') document.body.style.cursor = 'auto';
        }}
      >
        <sphereGeometry args={[baseRadius * 2.25, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Glossy ceramic-glass sphere */}
      <mesh>
        <sphereGeometry args={[baseRadius, 22, 22]} />
        <meshPhysicalMaterial
          color={displayColor}
          emissive={displayColor}
          emissiveIntensity={selected || hovered ? 0.35 : hasViolations ? 0.22 : 0.08}
          roughness={0.16}
          metalness={0.08}
          clearcoat={0.75}
          clearcoatRoughness={0.14}
          transparent={opacity < 1}
          opacity={opacity}
        />
      </mesh>

      {(selected || hovered || hasViolations) && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[baseRadius * 1.4, baseRadius * 1.72, 28]} />
          <meshBasicMaterial
            color={selected || hovered ? '#1d4ed8' : '#dc2626'}
            side={THREE.DoubleSide}
            transparent
            opacity={0.82}
          />
        </mesh>
      )}
    </group>
  );
}
