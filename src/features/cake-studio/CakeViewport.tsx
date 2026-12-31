"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { CakeConfig } from "./types";
import CakeScene from "./CakeModel";

export default function CakeViewport({ config, candlesLit = false, cut = false, separation = 0, knifeProgress = null, interactionLocked = false }: { config: CakeConfig; candlesLit?: boolean; cut?: boolean; separation?: number; knifeProgress?: number | null; interactionLocked?: boolean }) {
  return <Canvas className="cake-canvas" shadows dpr={[1, 1.7]} camera={{ position: [4.5, 4.1, 6], fov: 36 }} fallback={<div className="webgl-fallback"><strong>3D preview unavailable</strong><span>Try a browser with WebGL enabled.</span></div>}>
    <Suspense fallback={null}>
      <CakeScene config={config} candlesLit={candlesLit} cut={cut} separation={separation} knifeProgress={knifeProgress} />
      <OrbitControls makeDefault enabled={!interactionLocked} enablePan={false} enableDamping dampingFactor={0.075} minDistance={4.2} maxDistance={10} minPolarAngle={0.35} maxPolarAngle={Math.PI / 2.02} />
    </Suspense>
  </Canvas>;
}
