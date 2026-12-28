'use client';

import React, { useMemo, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

export interface Wire3DTubeProps {
  id: string;
  start: THREE.Vector3;
  end: THREE.Vector3;
  color?: string;
  isSelected?: boolean;
  isHighlighted?: boolean;
  isSimulating?: boolean;
  current?: number;
  obstacleApexY?: number;
  archLiftMm?: number;
  lateralOffsetMm?: number;
  onClick?: (id: string) => void;
  onContextMenu?: (e: MouseEvent, id: string) => void;
}

/**
 * Pure helper shared by Wire3DTube and Studio3DCanvas so 3D collision/crossing
 * checks test the exact same CatmullRomCurve3 centerline that renders on screen.
 */
export function buildWire3DCurve(
  start: THREE.Vector3,
  end: THREE.Vector3,
  obstacleApexY?: number,
  archLiftMm = 0,
  lateralOffsetMm = 0
): THREE.CatmullRomCurve3 {
  const dist = start.distanceTo(end);
  const wireStart = start.clone().add(new THREE.Vector3(0, 6.0, 0));
  const wireEnd = end.clone().add(new THREE.Vector3(0, 6.0, 0));

  // Clean low-profile arch hugging board neatly (only lifts higher when conditional obstacle/crossing clearance is needed)
  const mid = new THREE.Vector3()
    .addVectors(wireStart, wireEnd)
    .multiplyScalar(0.5);
  const archHeight = Math.max(1.4, Math.min(4.8, dist * 0.06)) + Math.max(0, archLiftMm);
  mid.y += archHeight;

  // Obstacle avoidance: raise wire apex only if an actual component or crossed upper wire requires higher clearance
  if (obstacleApexY !== undefined && obstacleApexY > mid.y) {
    mid.y = obstacleApexY;
  }

  // Tidy low shoulder exit by default; steeper lift only when clearing component bodies or crossed wire lanes
  const needsHighClearance = obstacleApexY !== undefined || archLiftMm > 0.5;
  const startShoulderLift = needsHighClearance
    ? Math.max(1.6, (mid.y - wireStart.y) * 0.72)
    : 1.0;
  const endShoulderLift = needsHighClearance
    ? Math.max(1.6, (mid.y - wireEnd.y) * 0.72)
    : 1.0;
  const shoulderT = needsHighClearance ? 0.1 : 0.07;
  const pStartLift = wireStart.clone().lerp(wireEnd, shoulderT);
  pStartLift.y = wireStart.y + startShoulderLift;
  const pEndLift = wireEnd.clone().lerp(wireStart, shoulderT);
  pEndLift.y = wireEnd.y + endShoulderLift;

  // Keep clear paths taut and apply lateral separation only when routing around bodies or clinging wires
  const dir = new THREE.Vector3().subVectors(end, start);
  dir.y = 0;
  const len = dir.length();
  if (len > 5.0) {
    dir.normalize();
    const perp = new THREE.Vector3(-dir.z, 0, dir.x);
    const lateralBow = lateralOffsetMm;
    if (Math.abs(lateralBow) > 0.05) {
      mid.addScaledVector(perp, lateralBow);
      if (Math.abs(lateralBow) > 2.0) {
        pStartLift.addScaledVector(perp, lateralBow * 0.35);
        pEndLift.addScaledVector(perp, lateralBow * 0.35);
      }
    }
  }

  return new THREE.CatmullRomCurve3([
    wireStart,
    pStartLift,
    mid,
    pEndLift,
    wireEnd,
  ]);
}

export function buildWire3DCurvePoints(
  start: THREE.Vector3,
  end: THREE.Vector3,
  obstacleApexY?: number,
  archLiftMm = 0,
  lateralOffsetMm = 0,
  segments = 12
): THREE.Vector3[] {
  const curve = buildWire3DCurve(start, end, obstacleApexY, archLiftMm, lateralOffsetMm);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    pts.push(curve.getPoint(i / segments));
  }
  return pts;
}

export function Wire3DTube({
  id,
  start,
  end,
  color = '#EF4444',
  isSelected = false,
  isHighlighted = false,
  isSimulating = false,
  current,
  obstacleApexY,
  archLiftMm = 0,
  lateralOffsetMm,
  onClick,
  onContextMenu,
}: Wire3DTubeProps) {
  // Generate realistic Dupont jumper arched CatmullRomCurve3
  // with straight vertical entry and exit (90 degrees) and low-profile arcs
  const { geometry, haloGeometry, dupontStartPos, dupontEndPos } = useMemo(() => {
    const curve = buildWire3DCurve(
      start,
      end,
      obstacleApexY,
      archLiftMm,
      lateralOffsetMm !== undefined ? lateralOffsetMm : 0
    );

    // Realistic slim Dupont wire radius: 0.45mm
    const geom = new THREE.TubeGeometry(curve, 36, 0.45, 8, false);
    const haloGeom = new THREE.TubeGeometry(curve, 36, 1.1, 8, false);

    return {
      geometry: geom,
      haloGeometry: haloGeom,
      dupontStartPos: start.clone().add(new THREE.Vector3(0, 3.0, 0)),
      dupontEndPos: end.clone().add(new THREE.Vector3(0, 3.0, 0)),
    };
  }, [start, end, obstacleApexY, archLiftMm, lateralOffsetMm]);

  // Clean up geometry on unmount to prevent GPU memory leaks
  useEffect(() => {
    return () => {
      geometry.dispose();
      haloGeometry.dispose();
    };
  }, [geometry, haloGeometry]);

  const wireMeshRef = useRef<THREE.Mesh>(null);
  const wasShimmerActiveRef = useRef(false);
  const hasCurrent = Boolean(isSimulating && current !== undefined && Math.abs(current) > 0.0001);

  // Immediate material color update when wire color or selection state changes
  useEffect(() => {
    if (wireMeshRef.current) {
      const mat = wireMeshRef.current.material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.color.set(isSelected ? '#F59E0B' : color);
        mat.needsUpdate = true;
      }
    }
  }, [color, isSelected]);

  // Dynamic live current flow visual shimmer along jumper wire (skip per-frame work when idle)
  useFrame((state) => {
    if (!hasCurrent) {
      if (wasShimmerActiveRef.current && wireMeshRef.current) {
        const mat = wireMeshRef.current.material as THREE.MeshStandardMaterial;
        if (mat) {
          mat.emissive.set(isSelected ? '#F59E0B' : '#000000');
          mat.emissiveIntensity = isSelected ? 0.3 : 0;
        }
        wasShimmerActiveRef.current = false;
      }
      return;
    }
    if (!wireMeshRef.current) return;
    const mat = wireMeshRef.current.material as THREE.MeshStandardMaterial;
    if (!mat) return;

    wasShimmerActiveRef.current = true;
    const curAmp = Math.min(1.0, Math.abs(current!) * 40);
    const pulse = 0.25 + 0.35 * Math.sin(state.clock.elapsedTime * 12);
    mat.emissive.set(isSelected ? '#F59E0B' : color);
    mat.emissiveIntensity = (0.2 + pulse * 0.45) * curAmp;
  });

  const materials = useMemo(() => {
    return {
      insulation: new THREE.MeshStandardMaterial({
        color: '#EF4444',
        roughness: 0.38,
        metalness: 0.12,
      }),
      halo: new THREE.MeshBasicMaterial({
        color: '#F59E0B',
        transparent: true,
        opacity: 0.45,
      }),
      highlightHalo: new THREE.MeshBasicMaterial({
        color: '#22D3EE',
        transparent: true,
        opacity: 0.65,
      }),
      dupontHousing: new THREE.MeshStandardMaterial({
        color: '#18181B', // Matte black molded Dupont plastic housing
        roughness: 0.5,
        metalness: 0.1,
      }),
      dupontCollar: new THREE.MeshStandardMaterial({
        color: '#27272A',
        roughness: 0.4,
      }),
      pinTip: new THREE.MeshStandardMaterial({
        color: '#CBD5E1', // Nickel/silver plated 0.64mm square terminal pin
        metalness: 0.95,
        roughness: 0.15,
      }),
    };
  }, []);

  useEffect(() => {
    materials.insulation.color.set(isSelected ? '#F59E0B' : color);
    materials.insulation.emissive.set(hasCurrent ? (isSelected ? '#F59E0B' : color) : '#000000');
    materials.insulation.emissiveIntensity = hasCurrent ? 0.35 : (isSelected ? 0.3 : 0);
    materials.insulation.needsUpdate = true;
  }, [materials, color, isSelected, hasCurrent]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  return (
    <group
      onContextMenu={(e) => {
        e.stopPropagation();
        e.nativeEvent.preventDefault();
        onContextMenu?.(e.nativeEvent, id);
      }}
    >
      {/* Selection Glow Halo */}
      {isSelected && (
        <mesh geometry={haloGeometry} material={materials.halo} />
      )}

      {/* Connected Net / Pin Hover Highlight Glow */}
      {!isSelected && isHighlighted && (
        <mesh geometry={haloGeometry} material={materials.highlightHalo} />
      )}

      {/* Main Jumper Wire Flexible PVC Insulation Tube */}
      <mesh
        ref={wireMeshRef}
        geometry={geometry}
        material={materials.insulation}
        castShadow
        onPointerDown={(e) => {
          e.stopPropagation();
        }}
        onClick={(e) => {
          e.stopPropagation();
          onClick?.(id);
        }}
      />

      {/* --- START DUPONT CONNECTOR --- */}
      {/* Black Plastic 2.54mm Dupont Housing */}
      <mesh
        position={[dupontStartPos.x, dupontStartPos.y, dupontStartPos.z]}
        material={materials.dupontHousing}
        onPointerDown={(e) => {
          e.stopPropagation();
        }}
        onClick={(e) => {
          e.stopPropagation();
          onClick?.(id);
        }}
      >
        <boxGeometry args={[2.2, 5.8, 2.2]} />
      </mesh>
      {/* Top strain-relief collar */}
      <mesh position={[dupontStartPos.x, dupontStartPos.y + 2.95, dupontStartPos.z]} material={materials.dupontCollar}>
        <cylinderGeometry args={[1.1, 1.1, 0.4, 12]} />
      </mesh>
      {/* Metallic Pin Tip entering breadboard hole */}
      <mesh position={[start.x, start.y - 1.2, start.z]} material={materials.pinTip}>
        <cylinderGeometry args={[0.32, 0.32, 2.8, 8]} />
      </mesh>

      {/* --- END DUPONT CONNECTOR --- */}
      {/* Black Plastic 2.54mm Dupont Housing */}
      <mesh
        position={[dupontEndPos.x, dupontEndPos.y, dupontEndPos.z]}
        material={materials.dupontHousing}
        onPointerDown={(e) => {
          e.stopPropagation();
        }}
        onClick={(e) => {
          e.stopPropagation();
          onClick?.(id);
        }}
      >
        <boxGeometry args={[2.2, 5.8, 2.2]} />
      </mesh>
      {/* Top strain-relief collar */}
      <mesh position={[dupontEndPos.x, dupontEndPos.y + 2.95, dupontEndPos.z]} material={materials.dupontCollar}>
        <cylinderGeometry args={[1.1, 1.1, 0.4, 12]} />
      </mesh>
      {/* Metallic Pin Tip entering breadboard hole */}
      <mesh position={[end.x, end.y - 1.2, end.z]} material={materials.pinTip}>
        <cylinderGeometry args={[0.32, 0.32, 2.8, 8]} />
      </mesh>
    </group>
  );
}
