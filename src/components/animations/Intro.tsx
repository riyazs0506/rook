import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useLocation } from 'react-router-dom'
import { Crown, CrownPattern, Lockup, Wordmark } from '@/components/brand/Logo'
import { FabricPattern, FoldedShirt } from '@/components/products/ShirtArt'
import { useStudio } from '@/store/studio'
import { usePrefs } from '@/store/prefs'

// Cinematic brand introduction (~10 s), built from vector brand assets and the
// kit photography so it stays light on mobile — no video download required.
// Plays once per session by default (configurable in ROOK Studio → Settings).

const SCENES = [
  { id: 'ground', ms: 1100 },
  { id: 'mark', ms: 1900 },
  { id: 'fabric', ms: 1800 },
  { id: 'craft', ms: 1800 },
  { id: 'box', ms: 1900 },
  { id: 'final', ms: 2100 },
] as const
type SceneId = (typeof SCENES)[number]['id']

const SESSION_KEY = 'rook-intro-played'

function shouldPlay(freq: 'session' | 'day' | 'always', last: number | null) {
  if (freq === 'always') return true
  if (freq === 'session') return !sessionStorage.getItem(SESSION_KEY)
  return !last || Date.now() - last > 86400000
}

const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const } }

function Scene({ id }: { id: SceneId }) {
  switch (id) {
    case 'ground':
      return (
        <motion.div {...fade} className="absolute inset-0 text-cream">
          <CrownPattern className="absolute inset-0" opacity={0.07} />
        </motion.div>
      )
    case 'mark':
      return (
        <motion.div {...fade} className="absolute inset-0 grid place-items-center">
          <div className="flex flex-col items-center">
            <motion.div initial={{ y: -60, opacity: 0, rotate: -8 }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 14 }}>
              <Crown className="h-auto w-24 text-cream sm:w-32" />
            </motion.div>
            <motion.div initial={{ clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: 'inset(0 0% 0 0)' }} transition={{ delay: 0.45, duration: 1.1, ease: [0.65, 0, 0.35, 1] }} className="mt-6">
              <Wordmark tone="cream" className="h-auto w-[min(62vw,340px)]" />
            </motion.div>
          </div>
        </motion.div>
      )
    case 'fabric':
      return (
        <motion.div {...fade} className="absolute inset-0 overflow-hidden">
          <motion.svg className="absolute inset-0 size-full" initial={{ scale: 1.35 }} animate={{ scale: 1.05 }} transition={{ duration: 2.2, ease: 'easeOut' }} aria-hidden>
            <defs>
              <FabricPattern id="intro-linen" fabric={{ kind: 'linen', base: '#E8DAC3' }} scale={5} />
            </defs>
            <rect width="100%" height="100%" fill="url(#intro-linen)" />
            <motion.line x1="8%" y1="62%" x2="92%" y2="58%" stroke="#800102" strokeWidth="3" strokeDasharray="14 10" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.5, ease: 'easeInOut' }} />
          </motion.svg>
          <p className="absolute bottom-[14%] left-1/2 -translate-x-1/2 whitespace-nowrap text-[12px] font-semibold uppercase tracking-[0.4em] text-espresso/70">Woven · cut · stitched</p>
        </motion.div>
      )
    case 'craft':
      return (
        <motion.div {...fade} className="absolute inset-0 overflow-hidden bg-linen">
          <motion.div className="absolute inset-0" initial={{ scale: 1.5, x: '-8%', y: '6%' }} animate={{ scale: 1.15, x: '4%', y: '-4%' }} transition={{ duration: 2.2, ease: 'easeInOut' }}>
            <FoldedShirt fabric={{ kind: 'oxford', base: '#F7F4EE' }} band={false} viewBox="60 20 120 150" className="size-full" />
          </motion.div>
          <p className="absolute bottom-[14%] left-1/2 -translate-x-1/2 whitespace-nowrap text-[12px] font-semibold uppercase tracking-[0.4em] text-espresso/70">Collar · buttons · craft</p>
        </motion.div>
      )
    case 'box':
      return (
        <motion.div {...fade} className="absolute inset-0 overflow-hidden bg-espresso">
          <motion.img src="/images/bundle-box.jpg" alt="" className="absolute inset-0 size-full object-cover" initial={{ scale: 1.25, opacity: 0.6 }} animate={{ scale: 1.02, opacity: 1 }} transition={{ duration: 2.2, ease: 'easeOut' }} />
          <motion.div className="absolute inset-y-0 left-0 w-full bg-box-ruby" initial={{ x: 0 }} animate={{ x: '-100%' }} transition={{ delay: 0.25, duration: 1.1, ease: [0.65, 0, 0.35, 1] }}>
            <div className="grid h-full place-items-center"><Crown className="h-auto w-28 text-cream/90" /></div>
          </motion.div>
        </motion.div>
      )
    case 'final':
      return (
        <motion.div {...fade} className="absolute inset-0 grid place-items-center px-6 text-center text-cream">
          <div className="flex flex-col items-center">
            <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9 }}>
              <Lockup tone="cream" className="h-auto w-[min(70vw,380px)]" />
            </motion.div>
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.7 }} className="mt-8 text-2xl font-semibold sm:text-3xl">
              A shirt for every day.
            </motion.p>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9, duration: 0.7 }} className="tamil mt-2 text-lg text-cream/85" lang="ta">
              ஒவ்வொரு நாளுக்கும் ஒரு சட்டை
            </motion.p>
          </div>
        </motion.div>
      )
  }
}

export function IntroPlayer({ onDone, poster = false }: { onDone: () => void; poster?: boolean }) {
  const [i, setI] = useState(poster ? SCENES.length - 1 : 0)
  useEffect(() => {
    const t = setTimeout(() => (i < SCENES.length - 1 ? setI(i + 1) : onDone()), poster ? 2400 : SCENES[i].ms)
    return () => clearTimeout(t)
  }, [i, onDone, poster])
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onDone()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onDone])
  const progress = (SCENES.slice(0, i).reduce((a, s) => a + s.ms, 0) / SCENES.reduce((a, s) => a + s.ms, 0)) * 100
  return (
    <motion.div className="fixed inset-0 z-[90] bg-ruby" role="dialog" aria-modal="true" aria-label="ROOK Heritage Wear brand introduction" exit={{ opacity: 0, transition: { duration: 0.6 } }}>
      <AnimatePresence mode="sync">
        <Scene key={SCENES[i].id} id={SCENES[i].id} />
      </AnimatePresence>
      <div className="pt-safe absolute right-4 top-4 sm:right-6 sm:top-6">
        <button autoFocus onClick={onDone} className="rounded-full bg-cream/90 px-4 py-2 text-[13px] font-semibold text-ruby shadow-[var(--shadow-soft)] backdrop-blur hover:bg-cream">
          Skip intro
        </button>
      </div>
      {!poster && (
        <div className="pb-safe absolute inset-x-0 bottom-0 h-1 bg-cream/15">
          <motion.div className="h-full bg-cream/70" animate={{ width: `${progress}%` }} transition={{ duration: 0.4 }} />
        </div>
      )}
    </motion.div>
  )
}

export function Intro() {
  const { introEnabled, introFrequency } = useStudio((s) => s.settings)
  const hydrated = useStudio((s) => s.hydrated)
  const { introLastPlayed, setIntroPlayed } = usePrefs()
  const reduce = useReducedMotion()
  const { pathname } = useLocation()
  const [state, setState] = useState<'idle' | 'playing' | 'done'>('idle')

  useEffect(() => {
    if (state !== 'idle' || !hydrated) return
    // Only on the first page of a visit, never on later route changes.
    const entry = pathname === '/' || pathname === ''
    if (introEnabled && entry && shouldPlay(introFrequency, introLastPlayed)) setState('playing')
    else setState('done')
  }, [hydrated]) // eslint-disable-line react-hooks/exhaustive-deps

  const done = () => {
    sessionStorage.setItem(SESSION_KEY, '1')
    setIntroPlayed()
    setState('done')
  }
  return <AnimatePresence>{state === 'playing' && <IntroPlayer key="intro" onDone={done} poster={!!reduce} />}</AnimatePresence>
}
