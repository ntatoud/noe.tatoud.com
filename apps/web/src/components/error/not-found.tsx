import { Panel } from '@/components/panel'
import { ButtonAnchor, ButtonLink } from '@/components/ui/button-link'
import { emailHref } from '@/layout/site-config'

export function NotFound() {
  return (
    <Panel
      slot="not-found-page"
      skin="paper"
      size="list"
      label="404"
      back={{ to: '/', label: 'Room' }}
    >
      <p className="font-display text-primary">404</p>
      <h1 className="mt-2 text-4xl">This page wandered off.</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        It doesn't exist or has moved. The chihuahua may be lying on it. If a
        link here brought you, tell me and I'll fix it.
      </p>
      <div className="mt-8 flex flex-wrap gap-4">
        <ButtonLink to="/">Back to the room</ButtonLink>
        <ButtonAnchor
          href={emailHref('Broken link on noe.tatoud.com')}
          variant="outline"
        >
          Report the link
        </ButtonAnchor>
      </div>
    </Panel>
  )
}
