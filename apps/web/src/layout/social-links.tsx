import { PixelIcon } from '@/components/pixel-icon'
import { ButtonAnchor } from '@/components/ui/button-link'

import { socialLinks } from './site-config'

export function SocialLinks() {
  return (
    <ul className="flex flex-wrap gap-4" data-slot="social-links">
      {socialLinks.map(({ id, label, href, icon }) => (
        <li key={id}>
          <ButtonAnchor
            href={href}
            variant="outline"
            target="_blank"
            rel="noopener noreferrer"
            data-social={id}
          >
            <PixelIcon name={icon} />
            {label}
          </ButtonAnchor>
        </li>
      ))}
    </ul>
  )
}
