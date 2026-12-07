import { useEffect, useMemo, useRef, useState } from 'react';
import { OrbitControls } from '@react-three/drei';
import { Node3D } from './Node3D.jsx';
import { Link3D } from './Link3D.jsx';
import { Particles } from './Particles.jsx';
import { CameraRig } from './CameraRig.jsx';

export function WcagGraph3D({
  nodes = [],
  links = [],
  selectedNode = null,
  onSelectNode,
  reducedMotion = false,
  cameraPreset = null,
}) {
  const controlsRef = useRef(null);
  const [transitionActive, setTransitionActive] = useState(false);

  const focusTarget = useMemo(() => {
    if (cameraPreset) return cameraPreset;
    if (!selectedNode) {
      return { position: [0, 1.5, 13.5], lookAt: [0, 0, 0] };
    }
    const [x, y, z] = selectedNode.position;
    return {
      position: [x * 0.85 + (x >= 0 ? 2.4 : -2.4), y + 1.1, z + 4.4],
      lookAt: [x, y, z],
    };
  }, [selectedNode, cameraPreset]);

  useEffect(() => {
    setTransitionActive(true);
  }, [focusTarget]);

  return (
    <>
      <Particles count={220} radius={16} reducedMotion={reducedMotion} />

      <group>
        <Link3D nodes={nodes} links={links} selectedNodeId={selectedNode?.id || null} />
        {nodes.map((node) => (
          <Node3D
            key={node.id}
            node={node}
            selected={selectedNode?.id === node.id}
            reducedMotion={reducedMotion}
            onSelect={(clicked) => {
              if (onSelectNode) onSelectNode(clicked);
            }}
          />
        ))}
      </group>

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping={!reducedMotion}
        dampingFactor={0.07}
        minDistance={3.5}
        maxDistance={26}
        onStart={() => setTransitionActive(false)}
      />

      <CameraRig
        focusTarget={focusTarget}
        controlsRef={controlsRef}
        reducedMotion={reducedMotion}
        transitionActive={transitionActive}
        onTransitionSettled={() => setTransitionActive(false)}
      />
    </>
  );
}
