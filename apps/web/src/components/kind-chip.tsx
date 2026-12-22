import { type IconName, PixelIcon } from '@/components/pixel-icon'
import { cn } from '@/lib/utils'

type Tone = 'nebula' | 'star'

const toneClasses: Record<Tone, string> = {
  nebula:
    'bg-nebula-500/15 text-nebula-700 dark:bg-nebula-400/20 dark:text-nebula-200',
  star: 'bg-star-300/50 text-star-800 dark:bg-star-400/15 dark:text-star-200',
}

type KindChipProps = {
  icon: IconName
  label: string
  tone: Tone
}

export function KindChip({ icon, label, tone }: KindChipProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-0.5 font-display text-sm',
        toneClasses[tone],
      )}
      data-slot="kind-chip"
    >
      <PixelIcon name={icon} className="size-3" />
      {label}
    </span>
  )
}
