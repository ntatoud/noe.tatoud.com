import { createFileRoute } from '@tanstack/react-router'

import { loadProject, projects } from 'virtual:content'

import { ProjectPage } from '@/features/projects/project-page'
import { pageHead } from '@/features/seo/page-head'
import { loadDocument } from '@/lib/load-document'
import { others } from '@/lib/more'

export const Route = createFileRoute('/projects/$slug')({
  component: ProjectPageRoute,
  loader: async ({ params }) => ({
    project: await loadDocument(loadProject, params.slug),
  }),
  head: ({ match }) => pageHead(match.pathname),
})

function ProjectPageRoute() {
  const { project } = Route.useLoaderData()
  return (
    <ProjectPage
      project={project}
      moreProjects={others(projects, project.slug)}
    />
  )
}
