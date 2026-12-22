import type { Experience } from '@ntatoud/content'

import { ListingPage } from '@/components/listing-page'
import { formatMonthRange, formatMonthYear, initials } from '@/lib/format'
import { inlineLink } from '@/lib/link-styles'

import { type Organization, organizationsOf } from './organizations'

type ExperiencesPageProps = { experiences: readonly Experience[] }

export function ExperiencesPage({ experiences }: ExperiencesPageProps) {
  const organizations = organizationsOf(experiences)
  return (
    <ListingPage
      slot="experiences-page"
      skin="brass"
      label="Keepsakes"
      title="Experience"
      subtitle="Where I have worked, studied and volunteered so far. Each one left me a keepsake."
      listTitle="All organizations"
    >
      {organizations.map((organization) => (
        <OrganizationCard key={organization.id} organization={organization} />
      ))}
    </ListingPage>
  )
}

function OrganizationCard({ organization }: { organization: Organization }) {
  const { id, name, roles } = organization
  const { logo, url, preview } = roles[0]
  // `data-points-to` lets client.ts light up its keepsake in the room.
  return (
    <li
      className="flex flex-col bg-card text-card-foreground pixel-frame"
      data-slot="organization-card"
      data-points-to={`keepsake:${id}`}
    >
      <div className="flex items-center gap-3 p-4 pb-2">
        <span
          className="flex size-10 shrink-0 items-center justify-center bg-muted font-display text-muted-foreground"
          aria-hidden
        >
          {logo ? (
            <img
              src={logo}
              alt=""
              width={40}
              height={40}
              className="size-full object-cover"
            />
          ) : (
            initials(name)
          )}
        </span>
        <h3 className="min-w-0 flex-1 text-xl leading-tight">
          {url ? (
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className={inlineLink}
            >
              {name}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : (
            name
          )}
        </h3>
      </div>
      <ol className="flex flex-col gap-1.5 px-4 pb-4">
        {roles.map((role) => (
          <li
            key={role.slug}
            className="flex flex-wrap justify-between gap-x-3"
          >
            <span>{role.title}</span>
            <span className="text-sm text-muted-foreground tabular-nums">
              <RoleDates role={role} />
            </span>
          </li>
        ))}
      </ol>
      {preview && (
        <img
          src={preview}
          alt=""
          width={640}
          height={360}
          loading="lazy"
          decoding="async"
          className="h-24 w-full object-cover object-top"
        />
      )}
    </li>
  )
}

function RoleDates({ role: { startDate, endDate } }: { role: Experience }) {
  if (!endDate)
    return (
      <>
        <time dateTime={startDate}>{formatMonthYear(startDate)}</time> – Present
      </>
    )
  if (endDate === startDate)
    return <time dateTime={startDate}>{formatMonthYear(startDate)}</time>
  const [start, end] = formatMonthRange(startDate, endDate)
  return (
    <>
      <time dateTime={startDate}>{start}</time> –{' '}
      <time dateTime={endDate}>{end}</time>
    </>
  )
}
