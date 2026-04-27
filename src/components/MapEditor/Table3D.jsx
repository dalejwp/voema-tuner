import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function valueToRGB(value, min, max) {
  const t = max === min ? 0.5 : Math.max(0, Math.min(1, (value - min) / (max - min)));
  // blue → cyan → green → yellow → red
  const r = t < 0.5 ? lerp(0, 1, t * 2) : 1;
  const g = t < 0.25 ? lerp(0, 1, t * 4) : t < 0.75 ? 1 : lerp(1, 0, (t - 0.75) * 4);
  const b = t < 0.25 ? 1 : lerp(1, 0, (t - 0.25) * (4 / 3));
  return new THREE.Color(r, g, b);
}

function SurfaceMesh({ data, table }) {
  const rows = data.length;
  const cols = rows > 0 ? data[0].length : 0;
  const [hovered, setHovered] = useState(null);

  const { geometry, min, max } = useMemo(() => {
    if (!rows || !cols) return { geometry: null, min: 0, max: 1 };

    let minV = Infinity;
    let maxV = -Infinity;
    for (const row of data) {
      for (const v of row) {
        if (v < minV) minV = v;
        if (v > maxV) maxV = v;
      }
    }

    const geo = new THREE.PlaneGeometry(cols - 1, rows - 1, cols - 1, rows - 1);
    geo.rotateX(-Math.PI / 2);

    const positions = geo.attributes.position;
    const colors = [];

    const scaleY = maxV === minV ? 1 : 1 / (maxV - minV);

    for (let i = 0; i < positions.count; i++) {
      const gridX = Math.round(positions.getX(i) + (cols - 1) / 2);
      const gridZ = Math.round(positions.getZ(i) + (rows - 1) / 2);
      const r = Math.max(0, Math.min(rows - 1, gridZ));
      const c = Math.max(0, Math.min(cols - 1, gridX));
      const v = data[r]?.[c] ?? 0;

      positions.setY(i, (v - minV) * scaleY * 3);

      const color = valueToRGB(v, minV, maxV);
      colors.push(color.r, color.g, color.b);
    }

    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    return { geometry: geo, min: minV, max: maxV };
  }, [data, rows, cols]);

  if (!geometry) return null;

  return (
    <mesh
      geometry={geometry}
      onPointerMove={(e) => {
        if (e.face) {
          const pos = e.point;
          const gridX = Math.round(pos.x + (cols - 1) / 2);
          const gridZ = Math.round(pos.z + (rows - 1) / 2);
          const r = Math.max(0, Math.min(rows - 1, gridZ));
          const c = Math.max(0, Math.min(cols - 1, gridX));
          const v = data[r]?.[c] ?? 0;
          const colAxisVal = table?.colAxis?.[c] ?? c;
          const rowAxisVal = table?.rowAxis?.[r] ?? r;
          setHovered({ x: pos.x, y: pos.y, z: pos.z, value: v, row: rowAxisVal, col: colAxisVal });
        }
      }}
      onPointerLeave={() => setHovered(null)}
    >
      <meshPhongMaterial
        vertexColors
        side={THREE.DoubleSide}
        shininess={40}
        specular={new THREE.Color(0.2, 0.2, 0.2)}
      />
      {hovered && (
        <Html position={[hovered.x, hovered.y + 0.3, hovered.z]} center distanceFactor={8}>
          <div
            style={{
              backgroundColor: 'rgba(33,33,33,0.92)',
              color: '#fff',
              borderRadius: 8,
              padding: '6px 10px',
              fontSize: 11,
              fontFamily: 'monospace',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
            }}
          >
            <div>RPM: {hovered.col}</div>
            <div>Load: {hovered.row}</div>
            <div style={{ color: '#FF5722' }}>Val: {hovered.value}</div>
          </div>
        </Html>
      )}
    </mesh>
  );
}

function WireframeMesh({ data, table }) {
  const rows = data.length;
  const cols = rows > 0 ? data[0].length : 0;

  const geometry = useMemo(() => {
    if (!rows || !cols) return null;
    let minV = Infinity;
    let maxV = -Infinity;
    for (const row of data) {
      for (const v of row) {
        if (v < minV) minV = v;
        if (v > maxV) maxV = v;
      }
    }
    const geo = new THREE.PlaneGeometry(cols - 1, rows - 1, cols - 1, rows - 1);
    geo.rotateX(-Math.PI / 2);
    const positions = geo.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const gridX = Math.round(positions.getX(i) + (cols - 1) / 2);
      const gridZ = Math.round(positions.getZ(i) + (rows - 1) / 2);
      const r = Math.max(0, Math.min(rows - 1, gridZ));
      const c = Math.max(0, Math.min(cols - 1, gridX));
      const v = data[r]?.[c] ?? 0;
      const scaleY = maxV === minV ? 1 : 1 / (maxV - minV);
      positions.setY(i, (v - minV) * scaleY * 3);
    }
    return geo;
  }, [data, rows, cols]);

  if (!geometry) return null;
  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial color="#FF5722" wireframe opacity={0.15} transparent />
    </mesh>
  );
}

export default function Table3D({ table, data }) {
  const rows = data?.length || 0;
  const cols = rows > 0 ? data[0].length : 0;

  if (!rows || !cols) {
    return (
      <div
        style={{
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#9E9E9E',
          fontSize: 13,
          backgroundColor: '#1A1A2E',
          borderRadius: 12,
        }}
      >
        No data to render
      </div>
    );
  }

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: '#1A1A2E',
      }}
    >
      <Canvas
        camera={{ position: [cols * 0.6, cols * 0.5, rows * 0.8], fov: 50 }}
        style={{ width: '100%', height: '100%' }}
      >
        <color attach="background" args={['#1A1A2E']} />
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 8, 5]} intensity={1} />
        <directionalLight position={[-5, 3, -5]} intensity={0.3} color="#4488ff" />

        <group position={[-(cols - 1) / 2, 0, -(rows - 1) / 2]}>
          <SurfaceMesh data={data} table={table} />
          <WireframeMesh data={data} table={table} />
        </group>

        <gridHelper
          args={[Math.max(cols, rows) * 1.5, 20, '#334155', '#1e293b']}
          position={[0, -0.05, 0]}
        />

        <OrbitControls
          enablePan
          enableZoom
          enableRotate
          minDistance={2}
          maxDistance={50}
          dampingFactor={0.08}
          enableDamping
        />
      </Canvas>
    </div>
  );
}
