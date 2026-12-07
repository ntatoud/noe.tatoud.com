import { Moon02Icon, Sun01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { usePreference } from '@ui-sdk/react/preferences'

import { Button } from '@/components/ui/button'
import { colorScheme } from '@/lib/color-scheme'

export function ThemeToggle({ className }: { className?: string }) {
  const { resolved, system } = usePreference(colorScheme)
  // `unknown` before hydration: render the dark icon, as the prerendered page always did.
  const theme = resolved === 'light' ? 'light' : 'dark'

  return (
    <Button
      variant="ghost"
      size="icon"
      className={className}
      aria-label={
        theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
      }
      data-name="theme-toggle"
      onClick={(event) => {
        const next = theme === 'dark' ? 'light' : 'dark'
        colorScheme.set(next === system ? 'system' : next, {
          reason: 'toggle-press',
          event: event.nativeEvent,
        })
      }}
    >
      <HugeiconsIcon
        icon={theme === 'dark' ? Sun01Icon : Moon02Icon}
        size={18}
      />
    </Button>
  )
}
