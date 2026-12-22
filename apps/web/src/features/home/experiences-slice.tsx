import type { ReactNode } from 'react'

import type { Experience } from '@ntatoud/content'

import GraduationCapIcon from '@hugeicons/core-free-icons/GraduationCapIcon'
import SparklesIcon from '@hugeicons/core-free-icons/SparklesIcon'
import { HugeiconsIcon } from '@hugeicons/react'

import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card'
import { formatMonthRange, formatMonthYear, initials } from '@/lib/format'
import { cn } from '@/lib/utils'

import { Slice } from './slice'

type ExperiencesSliceProps = {
  experiences: readonly Experience[]
}

const today = import.meta.env.BUILD_DATE

const time = (date: string) => new Date(date).getTime()

type Lane = {
  organization: string
  roles: Experience[]
}

function lanes(roles: readonly Experience[]): Lane[] {
  const byOrganization = new Map<string, Experience[]>()
  for (const role of roles) {
    const lane = byOrganization.get(role.organization) ?? []
    lane.push(role)
    byOrganization.set(role.organization, lane)
  }
  const isSchool = (lane: Experience[]) =>
    lane.every((role) => role.kind === 'education')
  return [...byOrganization]
    .map(([organization, lane]) => ({ organization, roles: lane }))
    .reverse()
    .sort((a, b) => Number(isSchool(a.roles)) - Number(isSchool(b.roles)))
}

function timeScale(experiences: readonly Experience[]) {
  const isMilestone = (exp: Experience) =>
    exp.kind === 'milestone' ||
    (exp.kind === 'education' &&
      (!exp.endDate || exp.endDate === exp.startDate))
  const milestones = experiences.filter(isMilestone).reverse()
  const roles = experiences.filter((exp) => !isMilestone(exp)).reverse()

  const origin = Math.min(...experiences.map((exp) => time(exp.startDate)))
  const end = time(today)

  const position = (date: string) =>
    Math.min(100, Math.max(0, ((time(date) - origin) / (end - origin)) * 100))

  const ticks: { date: string; year?: number }[] = []
  const cursor = new Date(origin)
  cursor.setUTCDate(1)
  cursor.setUTCMonth(cursor.getUTCMonth() + 1)
  while (cursor.getTime() < end) {
    ticks.push({
      date: cursor.toISOString(),
      year: cursor.getUTCMonth() === 0 ? cursor.getUTCFullYear() : undefined,
    })
    cursor.setUTCMonth(cursor.getUTCMonth() + 1)
  }

  return {
    origin: new Date(origin).toISOString(),
    lanes: lanes(roles),
    milestones,
    ticks,
    position,
  }
}

function ExperienceDateRange({ experience }: { experience: Experience }) {
  const { startDate, endDate } = experience
  if (!endDate) {
    return (
      <>
        <time dateTime={startDate}>{formatMonthYear(startDate)}</time> – Present
      </>
    )
  }

  const [start, end] = formatMonthRange(startDate, endDate)
  return (
    <>
      <time dateTime={startDate}>{start}</time> –{' '}
      <time dateTime={endDate}>{end}</time>
    </>
  )
}

function ExperienceLogo({ experience }: { experience: Experience }) {
  return (
    <span
      className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border/50 bg-background text-xs text-muted-foreground"
      aria-hidden
    >
      {experience.logo ? (
        <img
          src={experience.logo}
          alt=""
          width={28}
          height={28}
          className="size-full rounded-md object-cover"
        />
      ) : (
        initials(experience.organization)
      )}
    </span>
  )
}

function ExperienceLink({
  experience,
  className,
  label,
  children,
}: {
  experience: Experience
  className?: string
  label?: string
  children?: ReactNode
}) {
  if (!experience.url) {
    return <div className={cn('group', className)}>{children}</div>
  }

  return (
    <HoverCardTrigger
      payload={experience}
      render={
        <a
          href={experience.url}
          target="_blank"
          rel="noreferrer"
          aria-label={label}
          className={cn('group', className)}
        />
      }
    >
      {children}
    </HoverCardTrigger>
  )
}

function ExperiencePreview() {
  return (
    <HoverCardContent<Experience>
      className="flex w-72 flex-col overflow-hidden"
      data-name="experience-preview"
    >
      {({ payload }) =>
        payload?.url && (
          <>
            {payload.preview && (
              <img
                src={payload.preview}
                alt=""
                width={640}
                height={360}
                className="aspect-video w-full border-b border-border object-cover object-top"
              />
            )}
            <span className="flex flex-col gap-0.5 p-2.5">
              <span className="text-sm text-foreground">
                {payload.title} · {payload.organization}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {new URL(payload.url).host}
              </span>
            </span>
          </>
        )
      }
    </HoverCardContent>
  )
}

type Position = (date: string) => number

function roleFill(exp: Experience) {
  if (exp.color) return 'brand-fill'
  return exp.kind === 'work' || exp.kind === 'internship'
    ? 'bg-primary'
    : 'bg-secondary'
}

function TimelineMilestone({
  experience: exp,
  index,
  position,
}: {
  experience: Experience
  index: number
  position: Position
}) {
  const date = exp.endDate ?? exp.startDate
  const lower = index % 2 === 1
  const at = position(date)
  const alignEnd = at > 50
  return (
    <div
      className="absolute inset-y-0 left-(--at) w-0"
      style={{ '--at': `${at}%`, '--brand': exp.color }}
      data-slot="experiences-milestone"
    >
      <span
        className={cn(
          'absolute bottom-6 left-0 border-l border-dashed',
          lower ? 'top-19' : 'top-9',
          exp.color ? 'border-(--brand)/60' : 'border-olive-500/60',
        )}
        aria-hidden
      />
      <ExperienceLink
        experience={exp}
        className={cn(
          'absolute flex w-max items-center gap-2',
          alignEnd
            ? 'right-0 translate-x-3.5 flex-row-reverse text-right'
            : 'left-0 -translate-x-3.5',
          lower ? 'top-10' : 'top-0',
        )}
      >
        <span
          className={cn(
            'flex size-7 items-center justify-center rounded-full',
            exp.color
              ? 'brand-fill text-primary-foreground'
              : 'bg-secondary text-secondary-foreground',
          )}
        >
          <HugeiconsIcon
            icon={exp.kind === 'education' ? GraduationCapIcon : SparklesIcon}
            size={16}
          />
        </span>
        <span className="flex flex-col">
          <time
            dateTime={date}
            className="text-xs text-muted-foreground tabular-nums group-hover:text-foreground"
          >
            {formatMonthYear(date)}
          </time>
          <span className="text-sm text-foreground underline-offset-4 group-hover:underline">
            {exp.title} · {exp.organization}
          </span>
        </span>
      </ExperienceLink>
    </div>
  )
}

function TimelineRole({
  experience: exp,
  next,
  alignEnd,
  position,
}: {
  experience: Experience
  next: Experience | undefined
  alignEnd: boolean
  position: Position
}) {
  const from = position(exp.startDate)
  const to = position(exp.endDate ?? today)
  const room =
    next && to > from
      ? `calc(${((position(next.startDate) - from) / (to - from)) * 100}% - 0.75rem)`
      : 'none'
  return (
    <li
      className="absolute inset-y-0 left-(--from) w-(--span)"
      style={{
        '--from': `${from}%`,
        '--span': `${to - from}%`,
        '--brand': exp.color,
        '--room': room,
      }}
      data-slot="experiences-role"
    >
      <ExperienceLink
        experience={exp}
        label={`${exp.title} at ${exp.organization}`}
        className={cn(
          'block h-full rounded-full transition hover:brightness-110',
          roleFill(exp),
          exp.kind === 'internship' && 'opacity-50',
          !exp.endDate && 'rounded-r-none',
        )}
      />
      <span
        className={cn(
          'absolute top-4 flex w-max max-w-(--room) flex-col bg-background',
          alignEnd ? 'right-0 text-right' : 'left-0',
        )}
      >
        <span className="text-xs text-muted-foreground tabular-nums">
          <ExperienceDateRange experience={exp} />
        </span>
        <span className="text-sm text-foreground">{exp.title}</span>
      </span>
    </li>
  )
}

function TimelineLane({
  lane: { organization, roles },
  position,
}: {
  lane: Lane
  position: Position
}) {
  const [first] = roles as [Experience, ...Experience[]]
  const last = roles.at(-1) ?? first
  const start = position(first.startDate)
  const end = position(last.endDate ?? today)
  const alignEnd = start > 50

  return (
    <li
      style={{ '--start': `${start}%`, '--after': `${100 - end}%` }}
      data-slot="experiences-lane"
    >
      <div
        className={cn(
          'mb-2 flex',
          alignEnd ? 'justify-end pr-(--after)' : 'pl-(--start)',
        )}
      >
        <ExperienceLink
          experience={last}
          className={cn(
            'relative flex items-center gap-2 rounded-md bg-background',
            alignEnd && 'flex-row-reverse',
          )}
        >
          <ExperienceLogo experience={last} />
          <span className="text-sm text-foreground underline-offset-4 group-hover:underline">
            {organization}
          </span>
        </ExperienceLink>
      </div>

      <ol className="relative h-3">
        {roles.map((exp, index) => (
          <TimelineRole
            key={exp.slug}
            experience={exp}
            next={roles[index + 1]}
            alignEnd={alignEnd}
            position={position}
          />
        ))}
      </ol>
      <div className="h-16" aria-hidden />
    </li>
  )
}

function TimelineAxis({
  origin,
  ticks,
  position,
}: {
  origin: string
  ticks: ReadonlyArray<{ date: string; year?: number }>
  position: Position
}) {
  return (
    <div
      className="relative h-6 border-t border-border text-xs text-muted-foreground tabular-nums"
      aria-hidden
      data-slot="experiences-axis"
    >
      {ticks.map((tick) => (
        <span
          key={tick.date}
          className={cn(
            'absolute top-0 left-(--at) w-px bg-border',
            tick.year ? 'h-2' : 'h-1',
          )}
          style={{ '--at': `${position(tick.date)}%` }}
        >
          {tick.year && (
            <span className="absolute top-2.5 -translate-x-1/2">
              {tick.year}
            </span>
          )}
        </span>
      ))}
      <time dateTime={origin} className="absolute top-2.5 left-0">
        {formatMonthYear(origin)}
      </time>
      <span className="absolute top-2.5 right-0">Today</span>
    </div>
  )
}

export function ExperiencesSlice({ experiences }: ExperiencesSliceProps) {
  const { origin, lanes, milestones, ticks, position } = timeScale(experiences)

  return (
    <Slice
      title="Where I have been"
      description="Where I have worked, studied and volunteered so far."
      slot="experiences-slice"
    >
      <HoverCard delay={200}>
        <div className="-mx-4 overflow-x-auto px-4 pb-2">
          <div
            className={cn(
              'relative min-w-3xl',
              milestones.length > 1 ? 'pt-26' : 'pt-16',
            )}
            data-slot="experiences-timeline"
          >
            {milestones.map((exp, index) => (
              <TimelineMilestone
                key={exp.slug}
                experience={exp}
                index={index}
                position={position}
              />
            ))}

            <ol className="relative flex flex-col gap-6 pt-4 pb-6">
              {lanes.map((lane) => (
                <TimelineLane
                  key={lane.organization}
                  lane={lane}
                  position={position}
                />
              ))}
            </ol>

            <TimelineAxis origin={origin} ticks={ticks} position={position} />
          </div>
        </div>
        <ExperiencePreview />
      </HoverCard>
    </Slice>
  )
}
