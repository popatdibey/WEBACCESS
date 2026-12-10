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
  cameraPosition = [0, 0.8, 12.6],
  fov = 45,
  reducedMotion = false,
  enableBloom = false,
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
          'linear-gradient(160deg, #cfe5fc 0%, #96c6f5 55%, #73aee9 100%)',
        color: '#0f172a',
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
            toneMappingExposure: 1.04,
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
            scene.fog = new THREE.FogExp2('#b5d9fa', 0.013);
          }}
        >
          {/* Daylight Three-Point Studio Lighting */}
          <hemisphereLight args={['#ffffff', '#7db5ee', 1.15]} />
          <directionalLight position={[9, 12, 11]} intensity={1.45} color="#fffcf5" />
          <pointLight position={[-8, 4, 8]} intensity={0.85} color="#e0f2fe" />
          <pointLight position={[6, -6, -6]} intensity={0.65} color="#c4b5fd" />

          {children}

          {enableBloom && !isSoftwareGl && !reducedMotion && (
            <EffectComposer multisampling={0}>
              <Bloom
                intensity={0.28}
                luminanceThreshold={0.85}
                luminanceSmoothing={0.35}
                mipmapBlur
              />
            </EffectComposer>
          )}
        </Canvas>
      </div>
    </WebGLBoundary>
  );
}
