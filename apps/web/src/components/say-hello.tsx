import { useId, type ReactNode } from 'react'

import Copy01Icon from '@hugeicons/core-free-icons/Copy01Icon'
import Mail01Icon from '@hugeicons/core-free-icons/Mail01Icon'
import Tick02Icon from '@hugeicons/core-free-icons/Tick02Icon'
import { HugeiconsIcon } from '@hugeicons/react'

import { Button } from '@/components/ui/button'
import { ButtonAnchor } from '@/components/ui/button-link'
import { Tooltip } from '@/components/ui/tooltip'
import { CONTACT_EMAIL, emailHref } from '@/layout/site-config'
import { cn } from '@/lib/utils'

type SayHelloProps = {
  title: string
  children: ReactNode
  subject?: string
  className?: string
}

export function SayHello({
  title,
  children,
  subject,
  className,
}: SayHelloProps) {
  const titleId = useId()
  const href = emailHref(subject)

  return (
    <aside
      aria-labelledby={titleId}
      className={cn(
        'flex flex-col gap-3 rounded-3xl border border-clay-200/70 bg-clay-50 p-6 sm:p-8 dark:border-clay-900 dark:bg-clay-950/60',
        className,
      )}
      data-slot="say-hello"
    >
      <h2 id={titleId} className="text-2xl text-foreground sm:text-3xl">
        {title}
      </h2>
      <div className="max-w-prose text-base text-pretty text-muted-foreground sm:text-lg">
        {children}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-3">
        <ButtonAnchor href={href} size="lg">
          <HugeiconsIcon icon={Mail01Icon} size={18} data-icon="inline-start" />
          Write to me
        </ButtonAnchor>
        <span className="flex items-center gap-1 text-sm text-muted-foreground">
          <span className="select-all">{CONTACT_EMAIL}</span>
          <CopyEmailButton />
        </span>
      </div>
      <p className="text-sm text-muted-foreground">
        I read every message and usually answer within a few days.
      </p>
    </aside>
  )
}

// client.ts copies the address, then sets `data-status` and fills the live region.
function CopyEmailButton() {
  return (
    <span
      className="group/copy inline-flex items-center"
      data-slot="copy-email"
    >
      <Tooltip
        content={
          <>
            <span className="group-data-[status=copied]/copy:hidden">
              Copy email address
            </span>
            <span className="hidden group-data-[status=copied]/copy:inline">
              Copied
            </span>
          </>
        }
      >
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Copy email address"
          data-action="copy-email"
          data-email={CONTACT_EMAIL}
        >
          <HugeiconsIcon
            icon={Copy01Icon}
            size={16}
            className="group-data-[status=copied]/copy:hidden"
          />
          <HugeiconsIcon
            icon={Tick02Icon}
            size={16}
            className="hidden group-data-[status=copied]/copy:block"
          />
        </Button>
      </Tooltip>
      <span
        role="status"
        className="text-xs group-data-[status=copied]/copy:sr-only"
      />
    </span>
  )
}
