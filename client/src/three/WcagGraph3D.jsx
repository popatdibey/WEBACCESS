import { useEffect, useMemo, useRef, useState } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Node3D } from './Node3D.jsx';
import { Link3D } from './Link3D.jsx';
import { Particles } from './Particles.jsx';
import { CameraRig } from './CameraRig.jsx';
import { StudioAccents } from './StudioAccents.jsx';

export function WcagGraph3D({
  nodes = [],
  links = [],
  selectedNode = null,
  hoveredNode = null,
  onSelectNode,
  onHoverNode,
  reducedMotion = false,
  cameraPreset = null,
  parallax = { x: 0, y: 0 },
  enableOrbit = true,
  showStudioAccents = true,
  offsetPosition = [0, 0, 0],
}) {
  const controlsRef = useRef(null);
  const graphGroupRef = useRef(null);
  const [transitionActive, setTransitionActive] = useState(false);

  const activeNodeId = hoveredNode?.id || selectedNode?.id || null;

  const focusTarget = useMemo(() => {
    if (cameraPreset) return cameraPreset;
    const [ox, oy, oz] = offsetPosition;
    if (!selectedNode) {
      return { position: [0, 0.7, 12.6], lookAt: [ox, oy, oz] };
    }
    const [x, y, z] = selectedNode.position;
    return {
      position: [ox + x * 0.78 + (x >= 0 ? 2.2 : -2.2), oy + y + 0.9, oz + z + 4.8],
      lookAt: [ox + x, oy + y, oz + z],
    };
  }, [selectedNode, cameraPreset, offsetPosition]);

  useEffect(() => {
    setTransitionActive(true);
  }, [focusTarget]);

  useFrame((_, delta) => {
    if (reducedMotion || !graphGroupRef.current || selectedNode || hoveredNode) return;
    graphGroupRef.current.rotation.y += Math.min(delta, 0.05) * 0.045;
  });

  return (
    <>
      <Particles count={170} radius={15} reducedMotion={reducedMotion} />

      {showStudioAccents && <StudioAccents reducedMotion={reducedMotion} />}

      <group ref={graphGroupRef} position={offsetPosition}>
        <Link3D nodes={nodes} links={links} activeNodeId={activeNodeId} />
        {nodes.map((node) => (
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

      {enableOrbit && (
        <OrbitControls
          ref={controlsRef}
          makeDefault
          enableZoom={false}
          enableDamping={!reducedMotion}
          dampingFactor={0.07}
          minDistance={3.5}
          maxDistance={26}
          onStart={() => setTransitionActive(false)}
        />
      )}

      <CameraRig
        focusTarget={focusTarget}
        controlsRef={enableOrbit ? controlsRef : null}
        parallax={parallax}
        enableParallax={!enableOrbit && !reducedMotion}
        reducedMotion={reducedMotion}
        transitionActive={transitionActive}
        onTransitionSettled={() => setTransitionActive(false)}
      />
    </>
  );
}
