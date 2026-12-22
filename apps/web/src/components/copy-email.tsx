import { PixelIcon } from '@/components/pixel-icon'
import { Button } from '@/components/ui/button'
import { CONTACT_EMAIL } from '@/layout/site-config'

// client.ts copies the address, then sets `data-status` and fills the live region.
export function CopyEmail() {
  return (
    <span
      className="group/copy inline-flex flex-wrap items-center gap-2 text-sm text-muted-foreground"
      data-slot="copy-email"
    >
      <span className="select-all">{CONTACT_EMAIL}</span>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Copy email address"
        title="Copy email address"
        data-action="copy-email"
        data-email={CONTACT_EMAIL}
      >
        <PixelIcon
          name="copy"
          className="size-4 group-data-[status=copied]/copy:hidden"
        />
        <PixelIcon
          name="check"
          className="hidden size-4 group-data-[status=copied]/copy:block"
        />
      </Button>
      <span role="status" className="text-xs" />
    </span>
  )
}
