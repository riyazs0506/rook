import type { Product } from '@/types'
import { FabricPattern, FoldedShirt, FoldedShirtBack, FoldedShirtSide, isDark } from './ShirtArt'
import { cx } from '@/utils/format'

// Product imagery. Each view is rendered from the product's fabric so the
// whole catalogue shares one consistent studio look. Swap these for real
// photography by adding image URLs to the product in ROOK Studio.

export type ImageView = 'front' | 'back' | 'side' | 'collar' | 'buttons' | 'fabric' | 'label' | 'crown'

export const GALLERY_VIEWS: { view: ImageView; label: string }[] = [
  { view: 'front', label: 'Front' },
  { view: 'back', label: 'Back' },
  { view: 'side', label: 'Side' },
  { view: 'collar', label: 'Collar' },
  { view: 'buttons', label: 'Buttons & stitching' },
  { view: 'fabric', label: 'Fabric' },
  { view: 'label', label: 'Neck label' },
]

export function ProductImage({ p, view = 'front', className = '', inset = true }: { p: Product; view?: ImageView; className?: string; inset?: boolean }) {
  const alt = `${p.styleName} in ${p.colourName}, ${GALLERY_VIEWS.find((v) => v.view === view)?.label.toLowerCase() ?? view} view`
  const pad = inset ? 'absolute inset-[9%] h-[82%] w-[82%]' : 'absolute inset-0 size-full'
  const shadow = 'drop-shadow-[0_16px_20px_rgb(58_20_7/0.18)]'
  switch (view) {
    case 'back':
      return <FoldedShirtBack fabric={p.fabric} title={alt} className={cx(pad, shadow, className)} />
    case 'side':
      return <FoldedShirtSide fabric={p.fabric} title={alt} className={cx(pad, shadow, className)} />
    case 'collar':
      return <FoldedShirt fabric={p.fabric} title={alt} viewBox="56 24 128 104" className={cx('absolute inset-0 size-full', className)} />
    case 'buttons':
      return <FoldedShirt fabric={p.fabric} title={alt} viewBox="88 96 64 70" className={cx('absolute inset-0 size-full', className)} />
    case 'fabric':
      return (
        <svg className={cx('absolute inset-0 size-full', className)} role="img" aria-label={alt}>
          <defs>
            <FabricPattern id={`zoom-${p.id}`} fabric={p.fabric} scale={4.5} />
          </defs>
          <rect width="100%" height="100%" fill={`url(#zoom-${p.id})`} />
        </svg>
      )
    case 'label':
      return <img src={isDark(p.fabric.base) ? '/images/neck-label-dark.jpg' : '/images/neck-label-light.jpg'} alt="ROOK woven neck label with size tab" loading="lazy" className={cx('absolute inset-0 size-full object-cover', className)} />
    case 'crown':
      return <img src="/images/crown-embroidery.jpg" alt="Crown embroidery detail" loading="lazy" className={cx('absolute inset-0 size-full object-cover', className)} />
    default:
      return <FoldedShirt fabric={p.fabric} title={alt} className={cx(pad, shadow, className)} />
  }
}
