'use client';

import React from 'react';
import * as THREE from 'three';

export interface HardwarePinPostProps {
  pinId: string;
  position: [number, number, number];
  /** Y top relative to pin position (should overlap into body base so never floating) */
  leadTopY?: number;
  /** Y bottom relative to pin position (e.g. -6.0 for THT breadboard insertion) */
  leadBottomY?: number;
  /** Render a 90° L-shaped metallic pin shoulder bending along Z from leadTopY into the PCB body */
  lShape?: boolean;
  bendZ?: number;
  radius?: number;
  square?: boolean;
  metalColor?: string;
  hoveredPin?: string | null;
  onHoverPin?: (pinName: string | null) => void;
  onPinClick?: (pinName: string, worldPos: THREE.Vector3) => void;
}

/**
 * Reusable solid metallic pin lead & interactive terminal that penetrates cleanly
 * into component bodies with zero gaps or floating spheres.
 */
export function HardwarePinPost({
  pinId,
  position,
  leadTopY = 2.5,
  leadBottomY = -6.0,
  lShape = false,
  bendZ = -2.2,
  radius = 0.34,
  square = false,
  metalColor = '#E2E8F0',
  hoveredPin,
  onHoverPin,
  onPinClick,
}: HardwarePinPostProps) {
  const isHovered = Boolean(hoveredPin && hoveredPin.toLowerCase() === pinId.toLowerCase());
  const len = Math.max(0.5, leadTopY - leadBottomY);
  const midY = (leadTopY + leadBottomY) / 2;
  const bendLen = Math.abs(bendZ);

  return (
    <group position={position}>
      {square ? (
        <mesh position={[0, midY, 0]}>
          <boxGeometry args={[radius * 2, len, radius * 2]} />
          <meshStandardMaterial color={isHovered ? '#38BDF8' : metalColor} metalness={0.92} roughness={0.2} />
        </mesh>
      ) : (
        <mesh position={[0, midY, 0]}>
          <cylinderGeometry args={[radius, radius * 0.92, len, 12]} />
          <meshStandardMaterial color={isHovered ? '#38BDF8' : metalColor} metalness={0.92} roughness={0.2} />
        </mesh>
      )}
      {lShape && bendLen > 0.1 && (
        <group position={[0, leadTopY, 0]}>
          <mesh>
            <boxGeometry args={[radius * 2.1, radius * 2.1, radius * 2.1]} />
            <meshStandardMaterial color={isHovered ? '#38BDF8' : metalColor} metalness={0.92} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0, bendZ / 2]}>
            <boxGeometry args={[radius * 2, radius * 2, bendLen]} />
            <meshStandardMaterial color={isHovered ? '#38BDF8' : metalColor} metalness={0.92} roughness={0.2} />
          </mesh>
        </group>
      )}
      {isHovered && (
        <mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.55, 1.35, 22]} />
          <meshBasicMaterial color="#38BDF8" side={THREE.DoubleSide} />
        </mesh>
      )}
      <mesh
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          const wp = new THREE.Vector3();
          e.object.getWorldPosition(wp);
          onPinClick?.(pinId, wp);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverPin?.(pinId);
        }}
        onPointerOut={() => onHoverPin?.(null)}
      >
        <sphereGeometry args={[1.85, 10, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}
