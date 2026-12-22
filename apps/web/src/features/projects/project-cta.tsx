import type { ProjectCtaFrontmatter } from '@ntatoud/content'

import { PixelIcon } from '@/components/pixel-icon'
import { ButtonAnchor } from '@/components/ui/button-link'

export function ProjectCta({
  title,
  description,
  href,
  buttonLabel,
}: ProjectCtaFrontmatter) {
  return (
    <aside
      className="mt-14 flex flex-col gap-3 bg-accent p-5 text-accent-foreground pixel-frame sm:p-7"
      data-slot="project-cta"
    >
      <h2 className="text-2xl">{title}</h2>
      {description && (
        <div className="max-w-prose text-pretty">{description}</div>
      )}
      <div className="mt-2">
        <ButtonAnchor href={href}>
          {buttonLabel}
          <PixelIcon name="forward" />
        </ButtonAnchor>
      </div>
    </aside>
  )
}
