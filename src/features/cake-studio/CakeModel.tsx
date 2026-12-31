"use client";

import { useEffect, useMemo } from "react";
import { Float, Sparkles as SparklesEffect } from "@react-three/drei";
import * as THREE from "three";
import type { CakeConfig } from "./types";
import { flavorColors } from "./types";
import { extrudeFootprint, splitCake } from "./slicing";

const CAKE_HEIGHT = 0.58;
const BASE_Y = 0.15;

function heartGeometry(width: number, height: number, depth: number) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -width * 0.46);
  shape.bezierCurveTo(-width * 0.1, -width * 0.28, -width * 0.54, width * 0.05, -width * 0.43, width * 0.32);
  shape.bezierCurveTo(-width * 0.36, width * 0.5, -width * 0.1, width * 0.47, 0, width * 0.3);
  shape.bezierCurveTo(width * 0.1, width * 0.47, width * 0.36, width * 0.5, width * 0.43, width * 0.32);
  shape.bezierCurveTo(width * 0.54, width * 0.05, width * 0.1, -width * 0.28, 0, -width * 0.46);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.035, bevelThickness: 0.035, curveSegments: 16 });
  geometry.translate(0, 0, -depth / 2);
  geometry.rotateX(-Math.PI / 2);
  geometry.scale(1, 1, 0.84);
  geometry.computeVertexNormals();
  return geometry;
}

function Tier({ config, index, radius, topTier, cut, separation, cutAngle }: { config: CakeConfig; index: number; radius: number; topTier: boolean; cut: boolean; separation: number; cutAngle: number }) {
  const y = BASE_Y + index * CAKE_HEIGHT;
  const heartBody = useMemo(() => config.shape === "heart" ? heartGeometry(radius * 2.15, CAKE_HEIGHT * 0.87, CAKE_HEIGHT) : null, [config.shape, radius]);
  const heartIcing = useMemo(() => config.shape === "heart" ? heartGeometry(radius * 2.18, 0.06, 0.06) : null, [config.shape, radius]);
  const split = useMemo(() => cut ? splitCake(config.shape, radius, cutAngle) : null, [config.shape, radius, cut, cutAngle]);
  const remainingGeometry = useMemo(() => split ? extrudeFootprint(split.remainder, CAKE_HEIGHT) : null, [split]);
  const sliceGeometry = useMemo(() => split ? extrudeFootprint(split.slice, CAKE_HEIGHT) : null, [split]);
  const remainingIcing = useMemo(() => split ? extrudeFootprint(split.remainder, 0.065) : null, [split]);
  const sliceIcing = useMemo(() => split ? extrudeFootprint(split.slice, 0.065) : null, [split]);
  const flavor = flavorColors[config.flavor];
  const square = config.shape === "square";
  const roughness = config.frostingStyle === "textured" ? 0.91 : 0.67;
  if (split && remainingGeometry && sliceGeometry && remainingIcing && sliceIcing) {
    const middle = (split.angleStart + split.angleEnd) / 2;
    return <group position={[0, y, 0]}>
      <mesh geometry={remainingGeometry} position={[0, CAKE_HEIGHT / 2, 0]} castShadow receiveShadow><meshStandardMaterial color={flavor} roughness={0.8} /></mesh>
      <mesh geometry={remainingIcing} position={[0, CAKE_HEIGHT - 0.012, 0]} castShadow><meshStandardMaterial color={config.frostingColor} roughness={roughness} /></mesh>
      <group position={[Math.cos(middle) * separation, 0, Math.sin(middle) * separation]}>
        <mesh geometry={sliceGeometry} position={[0, CAKE_HEIGHT / 2, 0]} castShadow receiveShadow><meshStandardMaterial color={flavor} roughness={0.8} /></mesh>
        <mesh geometry={sliceIcing} position={[0, CAKE_HEIGHT - 0.012, 0]} castShadow><meshStandardMaterial color={config.frostingColor} roughness={roughness} /></mesh>
      </group>
    </group>;
  }
  return <group position={[0, y, 0]}>
    {config.shape === "round" && <>
      <mesh castShadow receiveShadow position={[0, CAKE_HEIGHT / 2, 0]}><cylinderGeometry args={[radius, radius, CAKE_HEIGHT, 64]} /><meshStandardMaterial color={flavor} roughness={0.82} /></mesh>
      <mesh castShadow receiveShadow position={[0, CAKE_HEIGHT / 2, 0]}><cylinderGeometry args={[radius + 0.025, radius + 0.025, CAKE_HEIGHT - 0.035, 64, 1, true]} /><meshStandardMaterial color={config.frostingColor} roughness={roughness} /></mesh>
      <mesh castShadow position={[0, CAKE_HEIGHT - 0.015, 0]}><cylinderGeometry args={[radius + 0.035, radius + 0.035, 0.065, 64]} /><meshStandardMaterial color={config.frostingColor} roughness={roughness} /></mesh>
      <mesh position={[0, CAKE_HEIGHT * 0.52, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[radius + 0.031, 0.047, 8, 64]} /><meshStandardMaterial color={flavor} roughness={0.78} /></mesh>
    </>}
    {square && <>
      <mesh castShadow receiveShadow position={[0, CAKE_HEIGHT / 2, 0]}><boxGeometry args={[radius * 1.85, CAKE_HEIGHT, radius * 1.85]} /><meshStandardMaterial color={flavor} roughness={0.82} /></mesh>
      <mesh castShadow receiveShadow position={[0, CAKE_HEIGHT / 2, 0]}><boxGeometry args={[radius * 1.88, CAKE_HEIGHT - 0.035, radius * 1.88]} /><meshStandardMaterial color={config.frostingColor} roughness={roughness} /></mesh>
      <mesh castShadow position={[0, CAKE_HEIGHT - 0.015, 0]}><boxGeometry args={[radius * 1.97, 0.065, radius * 1.97]} /><meshStandardMaterial color={config.frostingColor} roughness={roughness} /></mesh>
      <mesh position={[0, CAKE_HEIGHT * 0.52, 0]}><boxGeometry args={[radius * 1.9, 0.09, radius * 1.9]} /><meshStandardMaterial color={flavor} roughness={0.78} /></mesh>
    </>}
    {config.shape === "heart" && heartBody && heartIcing && <>
      <mesh castShadow receiveShadow geometry={heartBody}><meshStandardMaterial color={flavor} roughness={0.82} /></mesh>
      <mesh castShadow receiveShadow geometry={heartIcing} position={[0, CAKE_HEIGHT - 0.015, 0]}><meshStandardMaterial color={config.frostingColor} roughness={roughness} /></mesh>
    </>}
    {config.frostingStyle === "drip" && topTier && Array.from({ length: config.shape === "round" ? 12 : 8 }, (_, drip) => {
      const a = (drip / (config.shape === "round" ? 12 : 8)) * Math.PI * 2;
      const x = Math.cos(a) * radius * (square ? 1.25 : 0.93);
      const z = Math.sin(a) * radius * (square ? 1.25 : 0.93);
      return <mesh key={drip} position={[x, CAKE_HEIGHT - 0.065 - (drip % 3) * 0.06, z]} scale={[0.06, 0.12 + (drip % 3) * 0.045, 0.06]} castShadow><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color={config.frostingColor} roughness={roughness} /></mesh>;
    })}
    {config.frostingStyle === "textured" && topTier && Array.from({ length: 14 }, (_, texture) => {
      const a = (texture / 14) * Math.PI * 2;
      return <mesh key={texture} position={[Math.cos(a) * radius * 0.985, CAKE_HEIGHT * 0.49, Math.sin(a) * radius * 0.985]} rotation={[0, -a, 0]}><boxGeometry args={[0.025, CAKE_HEIGHT * 0.76, 0.025]} /><meshStandardMaterial color={new THREE.Color(config.frostingColor).multiplyScalar(0.91)} roughness={0.88} /></mesh>;
    })}
  </group>;
}

function CakeDecor({ config, topY, radius, candlesLit, cut, cutAngle }: { config: CakeConfig; topY: number; radius: number; candlesLit: boolean; cut: boolean; cutAngle: number }) {
  const positions = useMemo(() => Array.from({ length: 32 }, (_, i) => {
    const angle = i * 2.39996;
    const distance = Math.sqrt((i + 0.5) / 32) * radius * 0.79;
    return [Math.cos(angle) * distance, Math.sin(angle) * distance] as const;
  }), [radius]);
  const candlePositions = useMemo(() => {
    const count = config.candles;
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + Math.PI / 4;
      const distance = count === 1 ? 0 : Math.min(radius * 0.51, count < 4 ? radius * 0.36 : radius * 0.58);
      return [Math.cos(angle) * distance, Math.sin(angle) * distance] as const;
    });
  }, [config.candles, radius]);
  const inSlice = (x: number, z: number) => {
    if (!cut) return false;
    if (Math.hypot(x, z) < 0.05) return true;
    const full = Math.PI * 2;
    const delta = (Math.atan2(z, x) - (cutAngle - Math.PI / 8) + full) % full;
    return delta < Math.PI / 4;
  };
  return <group>
    {config.decorations.includes("sprinkles") && positions.map(([x, z], i) => inSlice(x, z) ? null : <mesh key={`sprinkle-${i}`} position={[x, topY + 0.045, z]} rotation={[Math.PI / 2, 0, (i * 0.71) % Math.PI]}><capsuleGeometry args={[0.012, 0.055, 3, 6]} /><meshStandardMaterial color={["#f8d889", "#a77ca5", "#fff4e1", "#c97583"][i % 4]} roughness={0.45} /></mesh>)}
    {config.decorations.includes("berries") && [0, 1, 2, 3, 4].map((i) => {
      const angle = (i / 5) * Math.PI * 2;
      if (inSlice(Math.cos(angle) * radius * 0.55, Math.sin(angle) * radius * 0.55)) return null;
      return <group key={`berry-${i}`} position={[Math.cos(angle) * radius * 0.55, topY + 0.095, Math.sin(angle) * radius * 0.55]}><mesh castShadow><icosahedronGeometry args={[0.09, 2]} /><meshStandardMaterial color={i % 2 ? "#985261" : "#b96270"} roughness={0.42} /></mesh><mesh position={[0, 0.087, 0]}><sphereGeometry args={[0.034, 10, 8]} /><meshStandardMaterial color="#f8e3bd" roughness={0.5} /></mesh></group>;
    })}
    {config.decorations.includes("flowers") && [0, 1, 2, 3].map((i) => {
      const angle = (i / 4) * Math.PI * 2;
      if (inSlice(Math.cos(angle) * radius * 0.64, Math.sin(angle) * radius * 0.64)) return null;
      return <group key={`flower-${i}`} position={[Math.cos(angle) * radius * 0.64, topY + 0.09, Math.sin(angle) * radius * 0.64]}>{Array.from({ length: 5 }, (_, petal) => <mesh key={petal} position={[Math.cos(petal * 1.256) * 0.055, 0, Math.sin(petal * 1.256) * 0.055]}><sphereGeometry args={[0.045, 10, 8]} /><meshStandardMaterial color="#fff4ef" roughness={0.6} /></mesh>)}<mesh><sphereGeometry args={[0.027, 10, 8]} /><meshStandardMaterial color="#e9bc73" /></mesh></group>;
    })}
    {candlePositions.map(([x, z], i) => inSlice(x, z) ? null : <group key={`candle-${i}`} position={[x, topY + 0.09, z]}><mesh position={[0, 0.19, 0]} castShadow><cylinderGeometry args={[0.035, 0.035, 0.38, 12]} /><meshStandardMaterial color={i % 2 ? "#f8eee4" : "#e4aab4"} roughness={0.48} /></mesh>{candlesLit && <Float speed={1.1} rotationIntensity={0.08} floatIntensity={0.06}><mesh position={[0, 0.425, 0]}><sphereGeometry args={[0.045, 16, 12]} /><meshBasicMaterial color="#ffc96f" /></mesh></Float>}{candlesLit && <pointLight position={[0, 0.46, 0]} intensity={0.28} distance={0.7} color="#ffc46d" />}</group>)}
  </group>;
}

function CakePlaque({ config, topY, radius, shape }: { config: CakeConfig; topY: number; radius: number; shape: CakeConfig["shape"] }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 160;
    const context = canvas.getContext("2d");
    if (!context) return new THREE.CanvasTexture(canvas);
    context.clearRect(0, 0, 512, 160);
    context.fillStyle = "#f9eee7";
    context.strokeStyle = "#d9abb4";
    context.lineWidth = 4;
    context.beginPath();
    context.roundRect(8, 8, 496, 144, 22);
    context.fill();
    context.stroke();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#7b5668";
    context.font = "bold 38px Georgia";
    context.fillText(config.recipientName.slice(0, 34), 256, 61, 458);
    context.fillStyle = "#a26c7c";
    context.font = "italic 30px Georgia";
    context.fillText(config.message.slice(0, 24), 256, 111, 458);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }, [config.message, config.recipientName]);
  useEffect(() => () => texture.dispose(), [texture]);
  const plaqueY = BASE_Y + topY * 0.57;
  const plaqueZ = shape === "square" ? radius * 0.96 : shape === "heart" ? radius * 0.65 : radius * 0.98;
  const width = Math.min(1.52, radius * (shape === "square" ? 1.5 : 1.34));
  return <group position={[0, plaqueY, plaqueZ]}><mesh castShadow><boxGeometry args={[width, 0.34, 0.055]} /><meshStandardMaterial color="#fbf0e8" roughness={0.55} /></mesh><mesh position={[0, 0, 0.029]}><planeGeometry args={[width - 0.035, 0.31]} /><meshBasicMaterial map={texture} transparent toneMapped={false} /></mesh></group>;
}

function CakeKnife({ progress, topY, radius, angle }: { progress: number; topY: number; radius: number; angle: number }) {
  const distance = radius * (0.92 - progress * 0.68);
  const orientation = Math.PI / 2 - angle;
  return <group position={[Math.cos(angle) * distance, topY + 0.04, Math.sin(angle) * distance]} rotation={[0, orientation, 0]}>
    <mesh position={[0, 0.14, 0]} rotation={[0, 0, -0.08]} castShadow><boxGeometry args={[0.31, 0.36, 0.028]} /><meshStandardMaterial color="#d9d5d2" metalness={0.78} roughness={0.23} /></mesh>
    <mesh position={[0, 0.43, 0]} castShadow><boxGeometry args={[0.075, 0.3, 0.085]} /><meshStandardMaterial color="#715b53" roughness={0.42} /></mesh>
  </group>;
}

function CakeScene({ config, candlesLit = false, cut = false, separation = 0, knifeProgress = null }: { config: CakeConfig; candlesLit?: boolean; cut?: boolean; separation?: number; knifeProgress?: number | null }) {
  const radii = config.layers === 1 ? [1.03] : config.layers === 2 ? [1.1, 0.83] : [1.16, 0.94, 0.7];
  const topY = BASE_Y + config.layers * CAKE_HEIGHT;
  const topRadius = radii[radii.length - 1] ?? 0.8;
  const cutAngle = config.shape === "heart" ? 0 : Math.PI / 2;
  const themeColor = config.theme === "lavender" ? "#eee7f1" : config.theme === "celebration" ? "#f1e7e3" : "#f7efec";
  return <>
    <color attach="background" args={[themeColor]} />
    <ambientLight intensity={1.45} />
    <hemisphereLight intensity={0.8} color="#fff7f1" groundColor="#c1aaba" />
    <directionalLight position={[4, 7, 5]} intensity={2.35} castShadow shadow-mapSize={[1024, 1024]} />
    <directionalLight position={[-4, 3, -3]} intensity={0.8} color="#ead8ed" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} receiveShadow><circleGeometry args={[2.65, 64]} /><meshStandardMaterial color="#fffdfa" roughness={0.72} /></mesh>
    <mesh position={[0, 0.08, 0]} castShadow receiveShadow><cylinderGeometry args={[1.43, 1.5, 0.14, 72]} /><meshStandardMaterial color="#eee3e2" metalness={0.2} roughness={0.3} /></mesh>
    {radii.map((radius, index) => <Tier key={`${config.shape}-${config.layers}-${index}`} config={config} index={index} radius={radius} topTier={index === config.layers - 1} cut={cut} separation={separation} cutAngle={cutAngle} />)}
    <CakeDecor config={config} topY={topY} radius={topRadius} candlesLit={candlesLit} cut={cut} cutAngle={cutAngle} />
    {!cut && (config.recipientName || config.message) && <CakePlaque config={config} topY={topY} radius={topRadius} shape={config.shape} />}
    {knifeProgress !== null && <CakeKnife progress={knifeProgress} topY={topY} radius={topRadius} angle={cutAngle} />}
    {cut && separation > 0.45 && <SparklesEffect count={32} scale={[3.2, 2.7, 3.2]} size={2.5} speed={0.35} color="#d99bad" position={[0, topY * 0.85, 0]} />}
  </>;
}

export default CakeScene;
