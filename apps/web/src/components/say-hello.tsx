import { useId, type ReactNode } from 'react'

import { CopyEmail } from '@/components/copy-email'
import { PixelIcon } from '@/components/pixel-icon'
import { ButtonAnchor } from '@/components/ui/button-link'
import { emailHref } from '@/layout/site-config'

type SayHelloProps = {
  title: string
  children: ReactNode
  subject?: string
}

export function SayHello({ title, children, subject }: SayHelloProps) {
  const titleId = useId()

  return (
    <aside
      aria-labelledby={titleId}
      className="mt-14 flex flex-col gap-3 bg-accent p-5 text-accent-foreground pixel-frame sm:p-7"
      data-slot="say-hello"
    >
      <h2 id={titleId} className="text-2xl">
        {title}
      </h2>
      <div className="max-w-prose text-pretty">{children}</div>
      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-3">
        <ButtonAnchor href={emailHref(subject)}>
          <PixelIcon name="mail" />
          Write to me
        </ButtonAnchor>
        <CopyEmail />
      </div>
      <p className="text-sm text-muted-foreground">
        I read every message and usually answer within a few days.
      </p>
    </aside>
  )
}
