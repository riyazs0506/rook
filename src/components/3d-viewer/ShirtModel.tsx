import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Decal, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { BUTTONS, luminance, threadColor, type ShirtDesign } from './design'
import { fabricMap, labelMap, monogramMap, satinNormal, shade, sizeTabMap, stitchAlpha, weaveNormal } from './textures'

export const MODEL_FULL = '/models/rook-shirt.glb'
export const MODEL_LITE = '/models/rook-shirt-lite.glb'
export const pickModel = () =>
  typeof window !== 'undefined' && (window.matchMedia('(max-width: 767px)').matches || (navigator.hardwareConcurrency ?? 8) <= 4) ? MODEL_LITE : MODEL_FULL

const ROUGH: Record<ShirtDesign['weave'], number> = { poplin: 0.62, twill: 0.56, oxford: 0.8, linen: 0.92, chambray: 0.82 }
const NSCALE: Record<ShirtDesign['weave'], number> = { poplin: 0.22, twill: 0.35, oxford: 0.45, linen: 0.6, chambray: 0.4 }

/** Darken back faces so the inside of the shirt reads as shaded cloth. */
function interiorShade<M extends THREE.Material>(m: M): M {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'if (!gl_FrontFacing) outgoingLight *= 0.5;\n#include <opaque_fragment>')
  }
  m.customProgramCacheKey = () => 'rook-interior'
  return m
}

function visible(name: string, d: ShirtDesign) {
  const part = name.split('__')[0]
  switch (part) {
    case 'pocket': return d.pocket
    case 'sleeve_long': return d.sleeves === 'long'
    case 'sleeve_short': return d.sleeves === 'short'
    case 'collar_stand': return d.collar !== 'mandarin'
    case 'collar_classic': return d.collar === 'classic' || d.collar === 'buttondown'
    case 'collar_spread': return d.collar === 'spread'
    case 'collar_mandarin': return d.collar === 'mandarin'
    case 'collar_buttondown': return d.collar === 'buttondown'
    case 'crown': return d.embroidery !== 'off'
    default: return true
  }
}

export function useShirtMaterials(d: ShirtDesign) {
  const fabric = useMemo(() => interiorShade(new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, vertexColors: true, sheen: 1 })), [])
  const stitch = useMemo(() => new THREE.MeshStandardMaterial({ alphaTest: 0.5, roughness: 0.75, vertexColors: true }), [])
  const button = useMemo(() => new THREE.MeshPhysicalMaterial({ vertexColors: true }), [])
  const thread = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.8 }), [])
  const embroidery = useMemo(() => new THREE.MeshPhysicalMaterial({ roughness: 0.45, sheen: 1, sheenRoughness: 0.4, vertexColors: true }), [])
  const label = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide }), [])
  const tab = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide }), [])

  useEffect(() => {
    const dark = luminance(d.base) < 0.18
    fabric.map = fabricMap(d.weave, d.pattern, d.base, d.accent)
    fabric.normalMap = weaveNormal(d.weave)
    fabric.normalScale.setScalar(NSCALE[d.weave])
    fabric.roughness = ROUGH[d.weave]
    fabric.sheenRoughness = d.weave === 'twill' || d.weave === 'poplin' ? 0.45 : 0.75
    fabric.sheenColor.set(shade(d.base, dark ? 0.35 : 0.25))
    fabric.needsUpdate = true

    stitch.alphaMap = stitchAlpha()
    stitch.color.set(d.stitch === 'ruby' ? '#800102' : d.stitch === 'cream' ? '#F4E6D2' : shade(d.base, dark ? 0.25 : -0.22))
    stitch.needsUpdate = true

    const b = BUTTONS.find((x) => x.id === d.buttons)!
    button.color.set(b.color)
    button.roughness = d.buttons === 'wood' ? 0.55 : 0.28
    button.clearcoat = d.buttons === 'wood' ? 0.1 : 0.8
    button.clearcoatRoughness = 0.25
    button.iridescence = d.buttons === 'pearl' ? 0.6 : 0
    button.needsUpdate = true
    thread.color.copy(stitch.color)

    embroidery.color.set(d.embroidery === 'off' ? '#800102' : threadColor(d.embroidery))
    embroidery.sheenColor.set('#ffffff')
    embroidery.normalMap = satinNormal()
    embroidery.needsUpdate = true

    label.map = labelMap(d.label)
    label.needsUpdate = true
    tab.map = sizeTabMap(d.label)
    tab.needsUpdate = true
  }, [d.base, d.accent, d.weave, d.pattern, d.stitch, d.buttons, d.embroidery, d.label, fabric, stitch, button, thread, embroidery, label, tab])

  return { fabric, stitch, button, thread, embroidery, label, tab }
}

/** The configurable ROOK shirt, built from the GLB's named parts. */
export function ShirtModel({ design, url = MODEL_FULL, intro = true }: { design: ShirtDesign; url?: string; intro?: boolean }) {
  const { nodes } = useGLTF(url, false, true) as unknown as { nodes: Record<string, THREE.Object3D> }
  const mats = useShirtMaterials(design)
  const group = useRef<THREE.Group>(null)
  const appear = useRef(intro ? 0 : 1)
  const slim = design.fit === 'slim'
  const target = useMemo(() => new THREE.Vector3(slim ? 0.955 : 1, 1, slim ? 0.955 : 1), [slim])

  useFrame((_, dt) => {
    const g = group.current
    if (!g) return
    appear.current = Math.min(1, appear.current + dt * 2.5)
    const k = 1 - Math.exp(-dt * 8)
    g.scale.lerp(target.clone().multiplyScalar(0.97 + 0.03 * appear.current), k)
  })

  const meshes = Object.values(nodes).filter((o): o is THREE.Mesh => (o as THREE.Mesh).isMesh)
  const chest = nodes.anchor_monogram_chest
  const cuff = nodes.anchor_monogram_cuff
  const mono = design.monogram
  const monoMap = mono.text.trim() && mono.place !== 'off' ? monogramMap(mono.text.trim().slice(0, 3), threadColor(mono.colour)) : null
  const matFor = (name: string) => {
    const m = name.split('__')[1]
    return m === 'stitch' ? mats.stitch : m === 'button' ? mats.button : m === 'thread' ? mats.thread : m === 'embroidery' ? mats.embroidery : m === 'label' ? mats.label : m === 'sizetab' ? mats.tab : mats.fabric
  }

  return (
    <group ref={group} dispose={null}>
      {meshes.map((m) => {
        if (!visible(m.name, design)) return null
        const decal =
          monoMap &&
          ((mono.place === 'chest' && m.name === 'torso__fabric' && chest) || (mono.place === 'cuff' && m.name === 'sleeve_long__fabric' && design.sleeves === 'long' && cuff))
        const anchor = mono.place === 'chest' ? chest : cuff
        // Quantized meshes carry a node transform; convert the anchor into this mesh's local space.
        let local: { p: THREE.Vector3; r: THREE.Euler; k: number } | null = null
        if (decal && anchor) {
          m.updateMatrix()
          const inv = m.matrix.clone().invert()
          const p = anchor.position.clone().applyMatrix4(inv)
          const q = m.quaternion.clone().invert().multiply(anchor.quaternion)
          local = { p, r: new THREE.Euler().setFromQuaternion(q), k: 1 / m.scale.x }
        }
        return (
          <mesh key={m.name} name={m.name} geometry={m.geometry} material={matFor(m.name)} position={m.position} quaternion={m.quaternion} scale={m.scale} castShadow receiveShadow>
            {local && (
              <Decal position={local.p} rotation={local.r} scale={(mono.place === 'chest' ? [0.07, 0.035, 0.06] : [0.05, 0.025, 0.04]).map((v) => v * local!.k) as [number, number, number]}>
                <meshStandardMaterial map={monoMap} transparent polygonOffset polygonOffsetFactor={-4} roughness={0.5} depthTest />
              </Decal>
            )}
          </mesh>
        )
      })}
    </group>
  )
}

