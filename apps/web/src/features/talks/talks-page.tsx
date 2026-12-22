import type { StageItem } from '@ntatoud/content'

import { ListingPage } from '@/components/listing-page'
import { TalkCard } from '@/features/talks/talk-card'

type TalksPageProps = {
  talks: readonly StageItem[]
}

export function TalksPage({ talks }: TalksPageProps) {
  return (
    <ListingPage
      slot="talks-page"
      skin="tv"
      label="Channel 3"
      title="Talks"
      subtitle="Talks and hands-on workshops I have given."
      listTitle="All talks"
    >
      {talks.map((talk) => (
        <TalkCard key={talk.slug} talk={talk} />
      ))}
    </ListingPage>
  )
}
