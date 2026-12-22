import type { StageItem } from '@ntatoud/content'

import {
  CardDescription,
  CardTags,
  CardTitle,
  ContentCard,
} from '@/components/content-card'
import { KindChip } from '@/components/kind-chip'
import { formatMonthYear, initials } from '@/lib/format'

import { eventPlace } from './event-place'

type TalkCardProps = {
  talk: StageItem
}

export function TalkCard({ talk }: TalkCardProps) {
  const event = talk.events[0]

  return (
    <ContentCard
      slot="talk-card"
      link={{ to: '/talks/$slug', slug: talk.slug }}
    >
      <div className="flex items-center justify-between gap-2">
        <TalkKindChip kind={talk.kind} />
        {event && (
          <time
            dateTime={event.date}
            className="text-xs text-muted-foreground tabular-nums"
          >
            {formatMonthYear(event.date)}
          </time>
        )}
      </div>
      <CardTitle>{talk.title}</CardTitle>
      <CardDescription>{talk.description}</CardDescription>
      <CardTags tags={talk.tags} />
      {event && (
        <div className="flex items-center gap-2 pt-1">
          <span className="flex size-8 shrink-0 items-center justify-center bg-muted text-xs text-muted-foreground">
            {event.logo ? (
              <img
                src={event.logo}
                alt=""
                width={32}
                height={32}
                className="size-full object-cover"
              />
            ) : (
              initials(event.event)
            )}
          </span>
          <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
            {eventPlace(event)}
          </span>
        </div>
      )}
    </ContentCard>
  )
}

export const TALK_KIND_LABEL: Record<StageItem['kind'], string> = {
  talk: 'Talk',
  workshop: 'Workshop',
}

export function TalkKindChip({ kind }: { kind: StageItem['kind'] }) {
  const isWorkshop = kind === 'workshop'
  return (
    <KindChip
      icon={isWorkshop ? 'wrench' : 'microphone'}
      label={TALK_KIND_LABEL[kind]}
      tone={isWorkshop ? 'star' : 'nebula'}
    />
  )
}
