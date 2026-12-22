import type { CSSProperties } from 'react'

import { createFileRoute } from '@tanstack/react-router'

import { Panel } from '@/components/panel'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { pageHead } from '@/features/seo/page-head'
import { STATIC_PAGES } from '@/lib/site'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/styleguide')({
  component: StyleguidePage,
  head: () => pageHead(STATIC_PAGES.styleguide.path),
})

function StyleguidePage() {
  return (
    <Panel
      slot="styleguide-page"
      skin="paper"
      size="read"
      label="Nova"
      back={{ to: '/', label: 'Room' }}
    >
      <section className="mb-16">
        <Badge className="mb-4" variant="outline">
          Design System v3
        </Badge>
        <h1 className="mb-4 font-display text-5xl">Nova</h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          The look of this room: nebula violet and star yellow on a night sky,
          square corners, thick pixel outlines and light that falls in flat
          bands.
        </p>
      </section>

      <section className="mb-16">
        <h2 className="mb-8 font-display text-3xl">Color Palette</h2>

        <div className="mb-12">
          <h3 className="mb-4 text-sm font-medium text-muted-foreground">
            Nebula Tones
          </h3>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-11">
            <ColorSwatch name="50" className="bg-nebula-50" />
            <ColorSwatch name="100" className="bg-nebula-100" />
            <ColorSwatch name="200" className="bg-nebula-200" />
            <ColorSwatch name="300" className="bg-nebula-300" />
            <ColorSwatch name="400" className="bg-nebula-400" />
            <ColorSwatch name="500" className="bg-nebula-500" primary />
            <ColorSwatch name="600" className="bg-nebula-600" />
            <ColorSwatch name="700" className="bg-nebula-700" />
            <ColorSwatch name="800" className="bg-nebula-800" />
            <ColorSwatch name="900" className="bg-nebula-900" />
            <ColorSwatch name="950" className="bg-nebula-950" />
          </div>
        </div>

        <div className="mb-12">
          <h3 className="mb-4 text-sm font-medium text-muted-foreground">
            Star Tones
          </h3>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-11">
            <ColorSwatch name="50" className="bg-star-50" />
            <ColorSwatch name="100" className="bg-star-100" />
            <ColorSwatch name="200" className="bg-star-200" />
            <ColorSwatch name="300" className="bg-star-300" />
            <ColorSwatch name="400" className="bg-star-400" primary />
            <ColorSwatch name="500" className="bg-star-500" />
            <ColorSwatch name="600" className="bg-star-600" />
            <ColorSwatch name="700" className="bg-star-700" />
            <ColorSwatch name="800" className="bg-star-800" />
            <ColorSwatch name="900" className="bg-star-900" />
            <ColorSwatch name="950" className="bg-star-950" />
          </div>
        </div>

        <div className="grid gap-8 sm:grid-cols-2">
          <div>
            <h3 className="mb-4 text-sm font-medium text-muted-foreground">
              Semantic Colors
            </h3>
            <div className="space-y-3">
              <SemanticColor name="Background" className="bg-background" />
              <SemanticColor name="Foreground" className="bg-foreground" />
              <SemanticColor name="Card" className="bg-card" />
              <SemanticColor name="Primary" className="bg-primary" />
              <SemanticColor name="Secondary" className="bg-secondary" />
              <SemanticColor name="Muted" className="bg-muted" />
              <SemanticColor name="Accent" className="bg-accent" />
              <SemanticColor name="Border" className="bg-border" />
            </div>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-medium text-muted-foreground">
              Usage Guidelines
            </h3>
            <div className="space-y-4 text-sm text-muted-foreground">
              <p>
                <strong className="text-foreground">Primary</strong> is nebula
                violet by day and star yellow by night. Use for main actions,
                links and the current place.
              </p>
              <p>
                <strong className="text-foreground">Secondary</strong> swaps the
                two. Use for secondary actions, badges and highlights.
              </p>
              <p>
                <strong className="text-foreground">
                  Muted (nebula-100/200)
                </strong>{' '}
                for subtle backgrounds, hover states, and secondary surfaces.
              </p>
              <p>
                <strong className="text-foreground">
                  Deep (nebula-800/900)
                </strong>{' '}
                for emphasis, selected states, and high-contrast text.
              </p>
              <p>
                <strong className="text-foreground">Never</strong> use pure
                black or white: always tint toward the night sky.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mb-16">
        <h2 className="mb-8 font-display text-3xl">Typography</h2>

        <div className="space-y-12">
          <div>
            <h3 className="mb-4 text-sm font-medium text-muted-foreground">
              Display: Pixelify Sans
            </h3>
            <div className="space-y-4">
              <TypeSpecimen label="Heading 1" className="font-display text-5xl">
                The quick brown fox jumps over the lazy dog
              </TypeSpecimen>
              <TypeSpecimen label="Heading 2" className="font-display text-4xl">
                The quick brown fox jumps over the lazy dog
              </TypeSpecimen>
              <TypeSpecimen label="Heading 3" className="font-display text-3xl">
                The quick brown fox jumps over the lazy dog
              </TypeSpecimen>
              <TypeSpecimen label="Heading 4" className="font-display text-2xl">
                The quick brown fox jumps over the lazy dog
              </TypeSpecimen>
            </div>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-medium text-muted-foreground">
              Body: DM Sans
            </h3>
            <div className="space-y-4">
              <TypeSpecimen label="Body Large" className="text-lg">
                The quick brown fox jumps over the lazy dog. Pack my box with
                five dozen liquor jugs.
              </TypeSpecimen>
              <TypeSpecimen label="Body" className="text-base">
                The quick brown fox jumps over the lazy dog. Pack my box with
                five dozen liquor jugs.
              </TypeSpecimen>
              <TypeSpecimen label="Body Small" className="text-sm">
                The quick brown fox jumps over the lazy dog. Pack my box with
                five dozen liquor jugs.
              </TypeSpecimen>
              <TypeSpecimen
                label="Caption"
                className="text-xs text-muted-foreground"
              >
                The quick brown fox jumps over the lazy dog. Pack my box with
                five dozen liquor jugs.
              </TypeSpecimen>
            </div>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-medium text-muted-foreground">
              Mono (system monospace)
            </h3>
            <div className="space-y-4">
              <TypeSpecimen label="Code" className="font-mono text-sm">
                const nova = 'a new star'
              </TypeSpecimen>
              <TypeSpecimen
                label="Code Block"
                className="bg-muted p-4 font-mono text-sm"
              >
                {`function greet(name: string) {
  return \`Hello, \${name}!\`
}`}
              </TypeSpecimen>
            </div>
          </div>
        </div>
      </section>

      <section className="mb-16">
        <h2 className="mb-8 font-display text-3xl">Buttons</h2>

        <div className="space-y-8">
          <div>
            <h3 className="mb-4 text-sm font-medium text-muted-foreground">
              Variants
            </h3>
            <div className="flex flex-wrap gap-4">
              <Button variant="default">Default</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Destructive</Button>
              <Button variant="link">Link</Button>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              <strong className="text-foreground">Default</strong> is for main
              actions. <strong className="text-foreground">Secondary</strong> is
              for calm accents.
            </p>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-medium text-muted-foreground">
              Sizes
            </h3>
            <div className="flex flex-wrap items-center gap-4">
              <Button size="sm">Small</Button>
              <Button size="default">Default</Button>
              <Button size="lg">Large</Button>
            </div>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-medium text-muted-foreground">
              States
            </h3>
            <div className="flex flex-wrap gap-4">
              <Button>Normal</Button>
              <Button disabled>Disabled</Button>
              <Button variant="secondary">Secondary Normal</Button>
              <Button variant="secondary" disabled>
                Secondary Disabled
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="mb-16">
        <h2 className="mb-8 font-display text-3xl">Spacing & Frames</h2>

        <div className="grid gap-8 sm:grid-cols-2">
          <div>
            <h3 className="mb-4 text-sm font-medium text-muted-foreground">
              Frames
            </h3>
            <div className="space-y-6">
              <FrameDemo name="pixel-frame" className="pixel-frame" />
              <FrameDemo
                name="pixel-frame-focus"
                className="pixel-frame-focus"
              />
              <FrameDemo name="pixel-key" className="pixel-key" />
              <FrameDemo name="pixel-key-down" className="pixel-key-down" />
            </div>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-medium text-muted-foreground">
              Spacing Scale
            </h3>
            <div className="space-y-2">
              {[1, 2, 3, 4, 6, 8, 12, 16].map((n) => (
                <div key={n} className="flex items-center gap-4">
                  <span className="w-12 text-sm text-muted-foreground">
                    {n}
                  </span>
                  <div
                    className="h-4 w-(--swatch-width) bg-nebula-200 dark:bg-nebula-800"
                    style={
                      { '--swatch-width': `${n * 0.25}rem` } as CSSProperties
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="pt-8">
        <p className="text-sm text-muted-foreground">
          Nova Design System v3.0. Built one pixel at a time.
        </p>
      </section>
    </Panel>
  )
}

function ColorSwatch({
  name,
  className,
  primary = false,
}: {
  name: string
  className: string
  primary?: boolean
}) {
  return (
    <div className="space-y-1">
      <div className={cn('h-16', className, primary && 'pixel-frame')} />
      <p className="text-center text-xs text-muted-foreground">{name}</p>
    </div>
  )
}

function SemanticColor({
  name,
  className,
}: {
  name: string
  className: string
}) {
  return (
    <div className="flex items-center gap-4">
      <div className={cn('size-8 pixel-frame', className)} />
      <span className="text-sm">{name}</span>
    </div>
  )
}

function TypeSpecimen({
  label,
  className,
  children,
}: {
  label: string
  className: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={className}>{children}</p>
    </div>
  )
}

function FrameDemo({ name, className }: { name: string; className: string }) {
  return (
    <div className="flex items-center gap-4">
      <div
        className={cn('size-12 bg-nebula-200 dark:bg-nebula-800', className)}
      />
      <span className="text-sm text-muted-foreground">{name}</span>
    </div>
  )
}
