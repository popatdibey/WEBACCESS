import { useMemo } from 'react';
import * as THREE from 'three';

export function Link3D({ nodes = [], links = [], activeNodeId = null }) {
  const { staticGeo, activeGeo } = useMemo(() => {
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const staticPts = [];
    const activePts = [];

    for (const link of links) {
      const a = byId.get(link.from);
      const b = byId.get(link.to);
      if (!a || !b) continue;

      const touchesActive =
        activeNodeId && (link.from === activeNodeId || link.to === activeNodeId);
      const bucket = touchesActive ? activePts : staticPts;
      bucket.push(...a.position, ...b.position);
    }

    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.Float32BufferAttribute(staticPts, 3));

    const aGeo = new THREE.BufferGeometry();
    aGeo.setAttribute('position', new THREE.Float32BufferAttribute(activePts, 3));

    return { staticGeo: sGeo, activeGeo: aGeo };
  }, [nodes, links, activeNodeId]);

  return (
    <group>
      <lineSegments geometry={staticGeo}>
        <lineBasicMaterial color="#1e3a5f" transparent opacity={0.22} />
      </lineSegments>
      {activeNodeId && (
        <lineSegments geometry={activeGeo}>
          <lineBasicMaterial color="#1d4ed8" transparent opacity={0.88} />
        </lineSegments>
      )}
    </group>
  );
}
