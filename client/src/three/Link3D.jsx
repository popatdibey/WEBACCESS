import { useMemo } from 'react';
import * as THREE from 'three';

export function Link3D({ nodes = [], links = [], selectedNodeId = null }) {
  const { staticGeo, activeGeo } = useMemo(() => {
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const staticPts = [];
    const activePts = [];

    for (const link of links) {
      const a = byId.get(link.from);
      const b = byId.get(link.to);
      if (!a || !b) continue;

      const touchesSelected =
        selectedNodeId && (link.from === selectedNodeId || link.to === selectedNodeId);
      const bucket = touchesSelected ? activePts : staticPts;
      bucket.push(...a.position, ...b.position);
    }

    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.Float32BufferAttribute(staticPts, 3));

    const aGeo = new THREE.BufferGeometry();
    aGeo.setAttribute('position', new THREE.Float32BufferAttribute(activePts, 3));

    return { staticGeo: sGeo, activeGeo: aGeo };
  }, [nodes, links, selectedNodeId]);

  return (
    <group>
      <lineSegments geometry={staticGeo}>
        <lineBasicMaterial color="#475569" transparent opacity={0.34} />
      </lineSegments>
      {selectedNodeId && (
        <lineSegments geometry={activeGeo}>
          <lineBasicMaterial color="#5eead4" transparent opacity={0.92} />
        </lineSegments>
      )}
    </group>
  );
}
