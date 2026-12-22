import { Panel } from '@/components/panel'

// Says nothing about the error: it can carry absolute server paths.
export function ErrorPage() {
  return (
    <Panel
      slot="error-page"
      skin="paper"
      size="list"
      label="Oops"
      back={{ to: '/', label: 'Room' }}
    >
      <h1 className="text-4xl">Something went wrong</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        This page failed to load. Try again in a moment.
      </p>
    </Panel>
  )
}
