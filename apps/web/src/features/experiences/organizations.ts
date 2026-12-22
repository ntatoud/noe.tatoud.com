import type { Experience } from '@ntatoud/content'

export type Organization = {
  id: string
  name: string
  color: string | undefined
  isSchool: boolean
  roles: [Experience, ...Experience[]]
}

const slugify = (name: string) =>
  name
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

// One keepsake each, most recent first; the page and the game must agree on the ids.
export function organizationsOf(
  experiences: readonly Experience[],
): Organization[] {
  const byName = new Map<string, Organization>()
  for (const role of experiences) {
    const known = byName.get(role.organization)
    if (known) known.roles.push(role)
    else
      byName.set(role.organization, {
        id: slugify(role.organization),
        name: role.organization,
        color: role.color,
        isSchool: role.kind === 'education',
        roles: [role],
      })
  }
  return [...byName.values()]
}
