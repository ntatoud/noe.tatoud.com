import Moon02Icon from '@hugeicons/core-free-icons/Moon02Icon'
import Sun01Icon from '@hugeicons/core-free-icons/Sun01Icon'
import { HugeiconsIcon } from '@hugeicons/react'

import { Button } from '@/components/ui/button'
import { Tooltip } from '@/components/ui/tooltip'

// Both themes are rendered and CSS shows the current one, so the button is right before any script runs.
const label = (
  <>
    <span className="dark:hidden">Switch to dark theme</span>
    <span className="hidden dark:inline">Switch to light theme</span>
  </>
)

export function ThemeToggle() {
  return (
    <Tooltip content={label} side="bottom-end">
      <Button variant="ghost" size="icon" data-action="toggle-theme">
        <span className="sr-only">{label}</span>
        <HugeiconsIcon icon={Moon02Icon} size={18} className="dark:hidden" />
        <HugeiconsIcon
          icon={Sun01Icon}
          size={18}
          className="hidden dark:block"
        />
      </Button>
    </Tooltip>
  )
}
