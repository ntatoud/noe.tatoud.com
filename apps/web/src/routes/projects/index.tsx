import { createFileRoute } from '@tanstack/react-router'

import { projects } from 'virtual:content'

import { ProjectsPage } from '@/features/projects/projects-page'
import { pageHead } from '@/features/seo/page-head'
import { STATIC_PAGES } from '@/lib/site'

export const Route = createFileRoute('/projects/')({
  component: ProjectsPageRoute,
  head: () => pageHead(STATIC_PAGES.projects.path),
})

function ProjectsPageRoute() {
  return <ProjectsPage projects={projects} />
}
