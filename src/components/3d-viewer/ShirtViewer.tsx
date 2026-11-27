import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, OrbitControls, PerformanceMonitor, useProgress } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitImpl } from 'three-stdlib'
import type { Fabric } from '@/types'
import { designFromFabric, type ShirtDesign } from './design'
import { pickModel, ShirtModel } from './ShirtModel'

export type ViewName = 'front' | 'back' | 'left' | 'right' | 'three-quarter'
export type Lighting = 'studio' | 'daylight' | 'warm'
const AZIMUTH: Record<ViewName, number> = { front: 0, back: Math.PI, left: -Math.PI / 2, right: Math.PI / 2, 'three-quarter': -Math.PI / 5 }

/** Loading overlay rendered outside the canvas (driven by three's loading manager). */
function Loader() {
  const { progress, active } = useProgress()
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!active && progress >= 100) {
      const t = setTimeout(() => setReady(true), 250)
      return () => clearTimeout(t)
    }
  }, [active, progress])
  if (ready) return null
  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center text-ruby" role="status">
      <div className="flex flex-col items-center gap-2">
        <span className="size-6 animate-spin rounded-full border-2 border-current border-r-transparent" />
        <span className="tabular whitespace-nowrap text-[12px] font-semibold">Loading 3D shirt {Math.round(progress)}%</span>
      </div>
    </div>
  )
}

/** Soft-box studio lighting rendered into an environment map — no HDR download. */
function Lights({ preset }: { preset: Lighting }) {
  const tint = preset === 'warm' ? '#ffd9b0' : preset === 'daylight' ? '#e8f0ff' : '#fff6ec'
  return (
    <>
      <Environment resolution={256} frames={1} key={preset}>
        <color attach="background" args={[preset === 'daylight' ? '#cfd8e6' : '#3a2a22']} />
        {/* key softbox */}
        <Lightformer form="rect" intensity={preset === 'daylight' ? 2.2 : 3} color={tint} position={[-2.5, 2, 3]} rotation-y={-0.7} scale={[3, 2.2, 1]} />
        {/* fill */}
        <Lightformer form="rect" intensity={1.1} color="#ffffff" position={[3, 0.6, 2.5]} rotation-y={0.9} scale={[2.6, 2, 1]} />
        {/* rim */}
        <Lightformer form="rect" intensity={2.2} color={tint} position={[0, 2.5, -3]} rotation-x={0.5} scale={[4, 1, 1]} />
        {/* overhead strip + warm floor bounce */}
        <Lightformer form="ring" intensity={preset === 'daylight' ? 1.6 : 0.8} color={tint} position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={2.5} />
        <Lightformer form="rect" intensity={0.6} color="#d9a77e" position={[0, -2, 1]} rotation-x={-Math.PI / 2} scale={[4, 4, 1]} />
      </Environment>
      <directionalLight position={[-2.2, 3, 2.6]} intensity={preset === 'daylight' ? 0.9 : 1.15} color={tint} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0003} shadow-normalBias={0.02} />
      <ambientLight intensity={0.12} />
    </>
  )
}

function CameraRig({ view, nonce, controls }: { view: ViewName; nonce: number; controls: React.RefObject<OrbitImpl | null> }) {
  const { camera } = useThree()
  const target = useRef<number | null>(null)
  useEffect(() => {
    target.current = AZIMUTH[view]
  }, [view, nonce])
  useFrame((_, dt) => {
    const c = controls.current
    if (!c || target.current === null) return
    const cur = c.getAzimuthalAngle()
    let d = target.current - cur
    d = Math.atan2(Math.sin(d), Math.cos(d))
    if (Math.abs(d) < 0.002) {
      target.current = null
      return
    }
    const r = Math.hypot(camera.position.x - c.target.x, camera.position.z - c.target.z)
    const a = cur + d * (1 - Math.exp(-dt * 6))
    camera.position.x = c.target.x + r * Math.sin(a)
    camera.position.z = c.target.z + r * Math.cos(a)
    camera.lookAt(c.target)
    c.update()
  })
  return null
}

/**
 * Keep the whole shirt in frame on tall, narrow stages (phones): the camera's
 * field of view is vertical, so a portrait canvas would crop the sleeves and
 * push the collar and hem under the overlay buttons. Re-runs only on resize.
 */
function FitToStage({ distance, controls }: { distance: number; controls: React.RefObject<OrbitImpl | null> }) {
  const { camera, size } = useThree()
  const aspect = size.width / Math.max(1, size.height)
  useEffect(() => {
    const want = distance * Math.max(1, 0.95 / aspect)
    const c = controls.current
    const target = c ? c.target : new THREE.Vector3()
    const offset = camera.position.clone().sub(target)
    offset.setLength(want)
    camera.position.copy(target).add(offset)
    camera.lookAt(target)
    c?.update()
  }, [aspect, distance, camera, controls])
  return null
}

export interface ShirtStageProps {
  design: ShirtDesign
  view?: ViewName
  viewNonce?: number
  autoRotate?: boolean
  zoom?: boolean
  lighting?: Lighting
  background?: string | null
  preserveDrawingBuffer?: boolean
  onCanvas?: (c: HTMLCanvasElement) => void
  className?: string
  distance?: number
}

/** Real-time 3D shirt stage. Pauses when off-screen; uses a lighter model and resolution on phones/slow devices. */
export function ShirtStage({ design, view = 'front', viewNonce = 0, autoRotate = false, zoom = true, lighting = 'studio', background = null, preserveDrawingBuffer = false, onCanvas, className = '', distance = 2.95 }: ShirtStageProps) {
  const wrap = useRef<HTMLDivElement>(null)
  const controls = useRef<OrbitImpl | null>(null)
  const [visible, setVisible] = useState(true)
  const [dpr, setDpr] = useState(1.5)
  const [touched, setTouched] = useState(false)
  const url = useMemo(pickModel, [])

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.01 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={wrap} className={`absolute inset-0 touch-none ${className}`} onPointerDown={() => setTouched(true)}>
      <Canvas
        shadows
        dpr={[1, dpr]}
        frameloop={visible ? 'always' : 'never'}
        camera={{ position: [0, 0.08, distance], fov: 30 }}
        gl={{ antialias: true, powerPreference: 'high-performance', alpha: background === null, preserveDrawingBuffer, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.18 }}
        onCreated={({ gl }) => onCanvas?.(gl.domElement)}
        role="img"
        aria-label="3D shirt. Drag to rotate, pinch or scroll to zoom."
      >
        <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(2)} />
        {background && <color attach="background" args={[background]} />}
        <Lights preset={lighting} />
        <Suspense fallback={null}>
          <group position={[0, 0.05, 0]}>
            <ShirtModel design={design} url={url} />
          </group>
          <ContactShadows position={[0, -0.585, 0]} opacity={0.42} scale={3} blur={2.4} far={1.2} resolution={512} color="#3A1407" />
        </Suspense>
        <OrbitControls
          ref={controls as never}
          enablePan={false}
          enableZoom={zoom}
          minDistance={0.75}
          maxDistance={4}
          minPolarAngle={Math.PI * 0.16}
          maxPolarAngle={Math.PI * 0.64}
          autoRotate={autoRotate && !touched}
          autoRotateSpeed={0.9}
          enableDamping
          dampingFactor={0.08}
        />
        <CameraRig view={view} nonce={viewNonce} controls={controls} />
        <FitToStage distance={distance} controls={controls} />
      </Canvas>
      <Loader />
    </div>
  )
}

/** Catalogue viewer: shows a product's fabric on the ROOK shirt model. */
export default function ShirtViewer({ fabric, design, ...rest }: Omit<ShirtStageProps, 'design'> & { fabric: Fabric; design?: Partial<ShirtDesign> }) {
  const d = useMemo(() => designFromFabric(fabric, design), [fabric, design])
  return <ShirtStage design={d} {...rest} />
}
