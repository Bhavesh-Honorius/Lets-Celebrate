import * as THREE from "three";
import type { CakeShape } from "./types";

export type Point2 = [number, number];
export type CakeSplit = { remainder: Point2[]; slice: Point2[]; angleStart: number; angleEnd: number };

function bezier(a: Point2, b: Point2, c: Point2, d: Point2, steps: number): Point2[] {
  const points: Point2[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const u = 1 - t;
    points.push([
      u ** 3 * a[0] + 3 * u ** 2 * t * b[0] + 3 * u * t ** 2 * c[0] + t ** 3 * d[0],
      u ** 3 * a[1] + 3 * u ** 2 * t * b[1] + 3 * u * t ** 2 * c[1] + t ** 3 * d[1],
    ]);
  }
  return points;
}

export function cakeFootprint(shape: CakeShape, radius: number): Point2[] {
  if (shape === "round") return Array.from({ length: 96 }, (_, index) => {
    const angle = (index / 96) * Math.PI * 2;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
  if (shape === "square") {
    const half = radius * 0.925;
    return [[-half, -half], [half, -half], [half, half], [-half, half]];
  }
  const width = radius * 2.15;
  const bottom: Point2 = [0, -width * 0.46];
  const left: Point2 = [-width * 0.43, width * 0.32];
  const notch: Point2 = [0, width * 0.3];
  const right: Point2 = [width * 0.43, width * 0.32];
  const outline = [
    ...bezier(bottom, [-width * 0.1, -width * 0.28], [-width * 0.54, width * 0.05], left, 16),
    ...bezier(left, [-width * 0.36, width * 0.5], [-width * 0.1, width * 0.47], notch, 12).slice(1),
    ...bezier(notch, [width * 0.1, width * 0.47], [width * 0.36, width * 0.5], right, 12).slice(1),
    ...bezier(right, [width * 0.54, width * 0.05], [width * 0.1, -width * 0.28], bottom, 16).slice(1, -1),
  ].map(([x, y]) => [x, -y] as Point2);
  return outline.reverse();
}

function normalizeAngle(angle: number) {
  const full = Math.PI * 2;
  return (angle % full + full) % full;
}

function cross(a: Point2, b: Point2) { return a[0] * b[1] - a[1] * b[0]; }

function rayHit(polygon: Point2[], angle: number): { point: Point2; edge: number } {
  const direction: Point2 = [Math.cos(angle), Math.sin(angle)];
  let result: { point: Point2; edge: number; distance: number } | undefined;
  for (let edge = 0; edge < polygon.length; edge += 1) {
    const a = polygon[edge]!;
    const b = polygon[(edge + 1) % polygon.length]!;
    const segment: Point2 = [b[0] - a[0], b[1] - a[1]];
    const denominator = cross(direction, segment);
    if (Math.abs(denominator) < 1e-8) continue;
    const distance = cross(a, segment) / denominator;
    const along = cross(a, direction) / denominator;
    if (distance >= 0 && along >= -1e-8 && along <= 1 + 1e-8 && (!result || distance > result.distance)) {
      result = { point: [direction[0] * distance, direction[1] * distance], edge, distance };
    }
  }
  if (!result) throw new Error("Could not find the cake edge for this cut.");
  return { point: result.point, edge: result.edge };
}

export function splitCake(shape: CakeShape, radius: number, centerAngle = Math.PI / 2): CakeSplit {
  const polygon = cakeFootprint(shape, radius);
  const halfWidth = Math.PI / 8;
  const angleStart = centerAngle - halfWidth;
  const angleEnd = centerAngle + halfWidth;
  const normalizedStart = normalizeAngle(angleStart);
  const normalizedEnd = normalizeAngle(angleEnd);
  const first = rayHit(polygon, angleStart);
  const last = rayHit(polygon, angleEnd);
  const sliceBoundary: Point2[] = [first.point];
  let edge = (first.edge + 1) % polygon.length;
  let safety = 0;
  while (edge !== (last.edge + 1) % polygon.length && safety < polygon.length) {
    const point = polygon[edge]!;
    const angle = normalizeAngle(Math.atan2(point[1], point[0]));
    const inWedge = normalizedStart <= normalizedEnd
      ? angle >= normalizedStart - 1e-5 && angle <= normalizedEnd + 1e-5
      : angle >= normalizedStart - 1e-5 || angle <= normalizedEnd + 1e-5;
    if (inWedge) sliceBoundary.push(point);
    edge = (edge + 1) % polygon.length;
    safety += 1;
  }
  sliceBoundary.push(last.point);

  const remainderBoundary: Point2[] = [first.point, [0, 0], last.point];
  edge = (last.edge + 1) % polygon.length;
  safety = 0;
  do {
    remainderBoundary.push(polygon[edge]!);
    if (edge === first.edge) break;
    edge = (edge + 1) % polygon.length;
    safety += 1;
  } while (safety <= polygon.length);
  return { remainder: remainderBoundary, slice: [[0, 0], ...sliceBoundary], angleStart, angleEnd };
}

export function extrudeFootprint(points: Point2[], height: number) {
  const shape = new THREE.Shape();
  const first = points[0];
  if (!first) return new THREE.BufferGeometry();
  shape.moveTo(first[0], -first[1]);
  for (const [x, z] of points.slice(1)) shape.lineTo(x, -z);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 16, steps: 1 });
  geometry.translate(0, 0, -height / 2);
  geometry.rotateX(-Math.PI / 2);
  geometry.computeVertexNormals();
  return geometry;
}
