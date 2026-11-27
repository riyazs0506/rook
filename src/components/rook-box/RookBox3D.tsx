import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, OrbitControls, PerformanceMonitor, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import type { Fabric } from '@/types'
import { CROWN, WORDMARK } from '@/components/brand/paths'

// Real-time 3D Rook Box, built from the brand kit's own geometry:
// the crown is extruded from the official crown path, the band carries the
// official wordmark. No external models or HDRs are fetched.

const BOX_RUBY = '#6B0406'
const RUBY = '#800102'
const CREAM = '#FDE7D2'
const W = 3.2
const D = 2.4
const WALL = 0.05
const depthFor = (n: number) => ({ 3: 0.5, 5: 0.66, 7: 0.82, 10: 1.05 })[n] ?? 0.66

function crownShape() {
  const nums = CROWN.d.match(/-?\d+\.?\d*/g)!.map(Number)
  const pts: THREE.Vector2[] = []
  for (let i = 0; i < nums.length; i += 2) pts.push(new THREE.Vector2(nums[i], -nums[i + 1]))
  pts.pop() // closing point repeats the start
  return new THREE.Shape(pts)
}

function bandTexture(count: number, face: 'front' | 'side') {
  const c = document.createElement('canvas')
  const w = face === 'front' ? 2048 : 1536
  c.width = w
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = CREAM
  g.fillRect(0, 0, w, 256)
  g.fillStyle = RUBY
  if (face === 'front') {
    g.font = '700 176px Montserrat, sans-serif'
    g.textBaseline = 'middle'
    g.fillText(String(count), 110, 140)
    const numW = g.measureText(String(count)).width
    g.font = '700 54px Montserrat, sans-serif'
    g.letterSpacing = '10px'
    g.fillText('SHIRTS', 150 + numW, 100)
    g.letterSpacing = '0px'
    g.font = '500 36px Montserrat, sans-serif'
    g.fillStyle = '#3A1407'
    g.fillText('White · Colour · Printed', 152 + numW, 168)
    const s = 360 / WORDMARK.w
    g.save()
    g.translate(w - 110 - WORDMARK.w * s, 128 - (WORDMARK.h * s) / 2)
    g.scale(s, s)
    g.fillStyle = RUBY
    g.fill(new Path2D(WORDMARK.d))
    g.restore()
  } else {
    g.font = '600 64px "Anek Tamil", Montserrat, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('ஒவ்வொரு நாளுக்கும் ஒரு சட்டை', w / 2, 132)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function Crown3D({ y }: { y: number }) {
  const geo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(crownShape(), { depth: 6, bevelEnabled: true, bevelThickness: 1.5, bevelSize: 1.2, bevelSegments: 2 })
    g.center()
    return g
  }, [])
  const s = 1.7 / CROWN.w
  return (
    <mesh geometry={geo} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[s, s, s]} castShadow>
      <meshStandardMaterial color={CREAM} roughness={0.55} />
    </mesh>
  )
}

function Shirts({ fabrics, depth }: { fabrics: Fabric[]; depth: number }) {
  const t = Math.min(0.09, (depth - 0.08) / Math.max(1, fabrics.length))
  return (
    <group position={[0, WALL + t / 2, 0]}>
      {fabrics.map((f, i) => (
        <RoundedBox key={i} args={[W - 0.34, t * 0.92, D - 0.3]} radius={Math.min(0.03, t * 0.4)} smoothness={2} position={[0, i * t, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={f.base} roughness={0.92} />
        </RoundedBox>
      ))}
    </group>
  )
}

function Box({ count, fabrics, open }: { count: number; fabrics: Fabric[]; open: boolean }) {
  const h = depthFor(count)
  const lidH = 0.28
  const lid = useRef<THREE.Group>(null)
  const textures = useMemo(() => ({ front: bandTexture(count, 'front'), side: bandTexture(count, 'side') }), [count])
  useEffect(() => () => { textures.front.dispose(); textures.side.dispose() }, [textures])

  useFrame((_, dt) => {
    const g = lid.current
    if (!g) return
    const k = 1 - Math.exp(-dt * 5)
    const ty = open ? h + 1.1 : h + lidH / 2 - 0.02
    const tx = open ? 1.15 : 0
    const rz = open ? -0.32 : 0
    g.position.y += (ty - g.position.y) * k
    g.position.x += (tx - g.position.x) * k
    g.rotation.z += (rz - g.rotation.z) * k
  })

  const mat = <meshStandardMaterial color={BOX_RUBY} roughness={0.78} />
  const bandH = Math.min(0.34, h * 0.5)
  return (
    <group position={[0, 0, 0]}>
      {/* base tray */}
      <mesh position={[0, WALL / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[W, WALL, D]} />
        {mat}
      </mesh>
      {[
        [0, h / 2, D / 2 - WALL / 2, W, h, WALL],
        [0, h / 2, -D / 2 + WALL / 2, W, h, WALL],
        [W / 2 - WALL / 2, h / 2, 0, WALL, h, D],
        [-W / 2 + WALL / 2, h / 2, 0, WALL, h, D],
      ].map(([x, y, z, a, b, c], i) => (
        <mesh key={i} position={[x, y, z]} castShadow receiveShadow>
          <boxGeometry args={[a, b, c]} />
          {mat}
        </mesh>
      ))}
      {/* cream band (kit p.08–09) */}
      <mesh position={[0, h * 0.45, D / 2 + 0.002]}>
        <planeGeometry args={[W, bandH]} />
        <meshStandardMaterial map={textures.front} roughness={0.85} />
      </mesh>
      <mesh position={[W / 2 + 0.002, h * 0.45, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[D, bandH]} />
        <meshStandardMaterial map={textures.side} roughness={0.85} />
      </mesh>
      <mesh position={[-W / 2 - 0.002, h * 0.45, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[D, bandH]} />
        <meshStandardMaterial map={textures.side} roughness={0.85} />
      </mesh>
      <mesh position={[0, h * 0.45, -D / 2 - 0.002]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[W, bandH]} />
        <meshStandardMaterial color={CREAM} roughness={0.85} />
      </mesh>

      <Shirts fabrics={fabrics} depth={h} />

      {/* lid */}
      <group ref={lid} position={[0, h + lidH / 2, 0]}>
        <RoundedBox args={[W + 0.08, lidH, D + 0.08]} radius={0.02} smoothness={3} castShadow receiveShadow>
          <meshStandardMaterial color={BOX_RUBY} roughness={0.72} />
        </RoundedBox>
        <Crown3D y={lidH / 2 + 0.012} />
      </group>
    </group>
  )
}

export default function RookBox3D({ count, fabrics, open, reduceMotion }: { count: number; fabrics: Fabric[]; open: boolean; reduceMotion: boolean }) {
  const wrap = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)
  const [dpr, setDpr] = useState(1.5)
  const [interacted, setInteracted] = useState(false)

  // Stop rendering entirely when the canvas is off-screen (battery).
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.01 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={wrap} className="absolute inset-0 touch-none" onPointerDown={() => setInteracted(true)}>
      <Canvas
        shadows
        dpr={[1, dpr]}
        frameloop={visible ? 'always' : 'never'}
        camera={{ position: [4.2, 3.6, 5.2], fov: 34 }}
        gl={{ antialias: true, powerPreference: 'low-power' }}
        aria-label={`3D Rook Box of ${count} shirts. Drag to rotate, pinch or scroll to zoom.`}
        role="img"
      >
        <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(2)} />
        <color attach="background" args={['#F4E2D4']} />
        <hemisphereLight args={['#fff6ec', '#5E2C16', 0.9]} />
        <directionalLight position={[4, 7, 5]} intensity={2.1} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} />
        <directionalLight position={[-5, 3, -2]} intensity={0.5} color="#ffe2c4" />
        <group position={[0, -0.45, 0]}>
          <Box count={count} fabrics={fabrics} open={open} />
          <ContactShadows position={[0, -0.001, 0]} opacity={0.45} scale={9} blur={2.4} far={3} color="#3A1407" />
        </group>
        <OrbitControls
          enablePan={false}
          minDistance={4.5}
          maxDistance={11}
          maxPolarAngle={Math.PI / 2.1}
          autoRotate={!reduceMotion && !interacted}
          autoRotateSpeed={0.6}
          enableDamping
        />
      </Canvas>
    </div>
  )
}
