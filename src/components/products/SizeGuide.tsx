import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Icon } from '@/components/common/ui'

export const COLLAR_CM: Record<number, { neck: string; chest: string; length: string }> = {
  36: { neck: '36 cm · 14″', chest: '96 cm', length: '72 cm' },
  38: { neck: '38 cm · 15″', chest: '102 cm', length: '73 cm' },
  40: { neck: '40 cm · 15¾″', chest: '108 cm', length: '75 cm' },
  42: { neck: '42 cm · 16½″', chest: '114 cm', length: '76 cm' },
  44: { neck: '44 cm · 17¼″', chest: '120 cm', length: '78 cm' },
}

export function SizeGuideTable() {
  return (
    <table className="tabular w-full text-left text-[13.5px]">
      <caption className="sr-only">Shirt measurements by collar size (regular fit, sample measurements)</caption>
      <thead>
        <tr className="text-espresso/60">
          <th className="py-2 font-semibold">Collar</th>
          <th className="py-2 font-semibold">Neck</th>
          <th className="py-2 font-semibold">Chest</th>
          <th className="py-2 font-semibold">Length</th>
        </tr>
      </thead>
      <tbody>
        {Object.entries(COLLAR_CM).map(([s, v]) => (
          <tr key={s} className="border-t border-espresso/10">
            <td className="py-2.5 font-bold text-ruby">{s}</td>
            <td className="py-2.5">{v.neck}</td>
            <td className="py-2.5">{v.chest}</td>
            <td className="py-2.5">{v.length}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function SizeGuideDialog({ trigger }: { trigger?: React.ReactNode }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {trigger ?? (
          <button type="button" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-ruby underline-offset-4 hover:underline">
            <Icon.ruler className="size-3.5" /> Size guide
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl bg-cream p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-2xl font-semibold text-ruby">Size guide</DialogTitle>
          <DialogDescription className="text-[14px] text-espresso/75">
            Collar size is the measurement round the base of your neck. Add a finger’s width for comfort. Slim fit is about 6 cm narrower at the chest.
          </DialogDescription>
        </DialogHeader>
        <SizeGuideTable />
        <div className="grid gap-3 rounded-2xl bg-linen p-4 text-[13px] text-espresso/80 sm:grid-cols-2">
          <p><strong className="text-espresso">Neck:</strong> measure round the base of the neck, where the collar sits.</p>
          <p><strong className="text-espresso">Chest:</strong> measure round the fullest part, under the arms.</p>
        </div>
        <p className="text-[12px] text-espresso/55">Measurements are sample values for this demonstration.</p>
      </DialogContent>
    </Dialog>
  )
}
