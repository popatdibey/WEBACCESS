import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const _targetPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

export function CameraRig({
  focusTarget = null,
  controlsRef = null,
  parallax = { x: 0, y: 0 },
  enableParallax = false,
  reducedMotion = false,
  transitionActive = false,
  onTransitionSettled,
}) {
  const { camera } = useThree();
  const basePosRef = useRef(new THREE.Vector3(0, 1.5, 13.5));

  useEffect(() => {
    if (focusTarget?.position) {
      basePosRef.current.set(...focusTarget.position);
    }
  }, [focusTarget]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    if (transitionActive && focusTarget?.position) {
      _targetPos.set(...focusTarget.position);
      _lookTarget.set(...(focusTarget.lookAt || [0, 0, 0]));

      if (reducedMotion) {
        camera.position.copy(_targetPos);
        if (controlsRef?.current) {
          controlsRef.current.target.copy(_lookTarget);
          controlsRef.current.update();
        } else {
          camera.lookAt(_lookTarget);
        }
        if (onTransitionSettled) onTransitionSettled();
        return;
      }

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 4.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 4.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 4.5, dt);

      if (controlsRef?.current) {
        const t = controlsRef.current.target;
        t.x = THREE.MathUtils.damp(t.x, _lookTarget.x, 5, dt);
        t.y = THREE.MathUtils.damp(t.y, _lookTarget.y, 5, dt);
        t.z = THREE.MathUtils.damp(t.z, _lookTarget.z, 5, dt);
        controlsRef.current.update();
      } else {
        camera.lookAt(_lookTarget);
      }

      if (camera.position.distanceTo(_targetPos) < 0.05 && onTransitionSettled) {
        onTransitionSettled();
      }
      return;
    }

    if (enableParallax && !reducedMotion) {
      const px = (parallax.x || 0) * 0.65;
      const py = (parallax.y || 0) * 0.45;
      const anchor = focusTarget?.position || [0, 0.4, 7.2];
      camera.position.x = THREE.MathUtils.damp(camera.position.x, anchor[0] + px, 4, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, anchor[1] - py, 4, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, anchor[2], 4, dt);
      camera.lookAt(...(focusTarget?.lookAt || [0, 0, 0]));
    }
  });

  return null;
}
