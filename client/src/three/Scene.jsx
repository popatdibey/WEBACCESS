import { Component, useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';

export function detectSoftwareWebGL() {
  if (typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = String(
      gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '',
    );
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return true;
  }
}

class WebGLBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export function Scene({
  children,
  cameraPosition = [0, 1.5, 13.5],
  fov = 46,
  reducedMotion = false,
  enableBloom = true,
  fallbackLabel = '3D accessibility visualization fallback active.',
  style = {},
}) {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const [contextLost, setContextLost] = useState(false);

  const fallbackUi = (
    <div
      role="region"
      aria-label={fallbackLabel}
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background:
          'radial-gradient(circle at 50% 40%, rgba(45, 212, 191, 0.16), rgba(17, 13, 46, 0.92) 60%, #070615 100%)',
        color: 'var(--wa-text-secondary)',
        padding: 24,
        textAlign: 'center',
      }}
    >
      <span>{fallbackLabel}</span>
    </div>
  );

  useEffect(() => {
    return () => setContextLost(false);
  }, []);

  if (contextLost) {
    return fallbackUi;
  }

  return (
    <WebGLBoundary fallback={fallbackUi}>
      <div style={{ width: '100%', height: '100%', position: 'relative', ...style }}>
        <Canvas
          dpr={isSoftwareGl ? 1 : [1, 2]}
          camera={{ position: cameraPosition, fov, near: 0.1, far: 120 }}
          gl={{
            antialias: !isSoftwareGl,
            alpha: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
          }}
          onCreated={({ gl, scene }) => {
            const dom = gl.domElement;
            const handleLost = (e) => {
              e.preventDefault();
              setContextLost(true);
            };
            const handleRestored = () => setContextLost(false);
            dom.addEventListener('webglcontextlost', handleLost, false);
            dom.addEventListener('webglcontextrestored', handleRestored, false);
            scene.fog = new THREE.FogExp2('#070615', 0.022);
          }}
        >
          <hemisphereLight args={['#a5f3fc', '#1e1b4b', 0.85]} />
          <directionalLight position={[8, 10, 10]} intensity={1.35} color="#fff7ed" />
          <pointLight position={[-9, -5, -8]} intensity={0.75} color="#818cf8" />

          {children}

          {enableBloom && !isSoftwareGl && !reducedMotion && (
            <EffectComposer multisampling={0}>
              <Bloom
                intensity={0.45}
                luminanceThreshold={0.78}
                luminanceSmoothing={0.4}
                mipmapBlur
              />
            </EffectComposer>
          )}
        </Canvas>
      </div>
    </WebGLBoundary>
  );
}
