import { CopyEmail } from '@/components/copy-email'
import { Panel } from '@/components/panel'
import { PixelIcon } from '@/components/pixel-icon'
import { ButtonAnchor } from '@/components/ui/button-link'
import { emailHref } from '@/layout/site-config'
import { SocialLinks } from '@/layout/social-links'
import { BUILD_DATE } from '@/lib/format'

export function ContactPage() {
  return (
    <Panel
      slot="contact-page"
      skin="letter"
      size="list"
      label="By air mail"
      back={{ to: '/', label: 'Room' }}
    >
      <h1 className="text-4xl">Say hello</h1>
      <p className="mt-4 text-lg text-pretty">
        Something on your mind about a post, a talk or a project? Drop me a
        letter.
      </p>
      <div className="mt-6 flex flex-col items-start gap-4">
        <ButtonAnchor href={emailHref()} size="lg">
          <PixelIcon name="mail" className="size-5" />
          Write to me
        </ButtonAnchor>
        <CopyEmail />
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        I read every message and usually answer within a few days.
      </p>
      <h2 className="mt-10 text-2xl">Elsewhere</h2>
      <div className="mt-4">
        <SocialLinks />
      </div>
      <p className="mt-10 text-xs text-muted-foreground">
        © {BUILD_DATE.slice(0, 4)} Noé Tatoud
      </p>
    </Panel>
  )
}
