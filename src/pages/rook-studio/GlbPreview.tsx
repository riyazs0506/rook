import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Bounds, Center, OrbitControls, useGLTF, useProgress } from '@react-three/drei'

function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url)
  return <primitive object={scene} />
}

function Loading() {
  const { progress, active } = useProgress()
  return active ? <span className="pointer-events-none absolute inset-0 grid place-items-center text-[12px] font-semibold text-ruby">{Math.round(progress)}%</span> : null
}

/** Generic GLB/GLTF previewer for ROOK Studio. */
export default function GlbPreview({ url }: { url: string }) {
  return (
    <div className="absolute inset-0">
      <Canvas camera={{ position: [0, 0.4, 3], fov: 35 }} dpr={[1, 1.5]}>
        <hemisphereLight args={['#fff8f0', '#6b4a3a', 1]} />
        <directionalLight position={[3, 4, 3]} intensity={2} />
        <Suspense fallback={null}>
          <Bounds fit clip observe margin={1.2}>
            <Center><Model url={url} /></Center>
          </Bounds>
        </Suspense>
        <OrbitControls makeDefault enablePan={false} />
      </Canvas>
      <Loading />
    </div>
  )
}
