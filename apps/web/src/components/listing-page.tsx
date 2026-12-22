import type { ReactNode } from 'react'

import { Panel, type Skin } from '@/components/panel'

type ListingPageProps = {
  slot: string
  skin: Skin
  label: string
  title: string
  subtitle: string
  listTitle: string
  intro?: ReactNode
  outro?: ReactNode
  children: ReactNode
}

export function ListingPage({
  slot,
  skin,
  label,
  title,
  subtitle,
  listTitle,
  intro,
  outro,
  children,
}: ListingPageProps) {
  return (
    <Panel
      slot={slot}
      skin={skin}
      size="list"
      label={label}
      back={{ to: '/', label: 'Room' }}
    >
      <h1 className="text-4xl">{title}</h1>
      <p className="mt-3 text-pretty text-muted-foreground">{subtitle}</p>
      {intro}
      <h2 className="sr-only">{listTitle}</h2>
      <ul className="panel-list mt-6" data-slot={`${slot}-list`}>
        {children}
      </ul>
      {outro}
    </Panel>
  )
}
