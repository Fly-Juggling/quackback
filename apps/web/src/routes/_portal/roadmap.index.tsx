import { createFileRoute, notFound } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { FormattedMessage } from 'react-intl'
import { z } from 'zod'
import { RoadmapBoard } from '@/components/public/roadmap-board'
import { portalQueries } from '@/lib/client/queries/portal'
import { readBatch } from '@/lib/client/queries/read-batch'
import { isProductEnabled } from '@/lib/shared/types/settings'
import { pageCanonical } from '@/lib/shared/section-links'

const searchSchema = z.object({
  roadmap: z.string().optional(),
  search: z.string().optional(),
  board: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  segments: z.array(z.string()).optional(),
  sort: z.enum(['votes', 'newest', 'oldest']).optional(),
})

export const Route = createFileRoute('/_portal/roadmap/')({
  validateSearch: searchSchema,
  loader: async ({ context }) => {
    const { queryClient, settings, userRole } = context
    if (!isProductEnabled(settings?.featureFlags, 'feedback')) throw notFound()

    // The shell's lists in one request; the columns ask for their posts once it renders.
    const ensure = readBatch(queryClient)
    const [roadmaps] = await Promise.all([
      ensure(portalQueries.roadmaps()),
      ensure(portalQueries.statuses()),
      ensure(portalQueries.boards()),
      ensure(portalQueries.tags()),
      // Only the cards' vote buttons need it, so a failure must not lose the page.
      queryClient.ensureQueryData(portalQueries.boardCapabilities()).catch(() => null),
    ])

    return {
      firstRoadmapId: roadmaps[0]?.id ?? null,
      workspaceName: settings?.name ?? 'Quackback',
      canonicalUrl: pageCanonical('roadmap', '/roadmap', context),
      userRole: userRole ?? null,
    }
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {}
    const { workspaceName, canonicalUrl } = loaderData
    const title = `Roadmap - ${workspaceName}`
    const description = `See what ${workspaceName} is working on and what's coming next.`
    return {
      meta: [
        { title },
        { name: 'description', content: description },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        ...(canonicalUrl ? [{ property: 'og:url', content: canonicalUrl }] : []),
        { name: 'twitter:title', content: title },
        { name: 'twitter:description', content: description },
      ],
      links: canonicalUrl ? [{ rel: 'canonical', href: canonicalUrl }] : [],
    }
  },
  component: RoadmapPage,
})

function RoadmapPage() {
  const { firstRoadmapId, userRole } = Route.useLoaderData()
  const { roadmap: selectedRoadmapFromUrl } = Route.useSearch()

  const { data: roadmaps } = useSuspenseQuery(portalQueries.roadmaps())

  // Use URL param if present, otherwise fall back to first roadmap
  const initialSelectedId = selectedRoadmapFromUrl ?? firstRoadmapId

  const isTeamMember = userRole === 'admin' || userRole === 'member'

  return (
    // The page grows with its longest column; only the columns' row scrolls sideways.
    <div className="w-full py-8">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 mb-6 animate-in fade-in duration-200 fill-mode-backwards">
        <h1 className="text-3xl font-bold mb-2">
          <FormattedMessage id="portal.roadmap.title" defaultMessage="Roadmap" />
        </h1>
        <p className="text-muted-foreground">
          <FormattedMessage
            id="portal.roadmap.description"
            defaultMessage="See what we're working on and what's coming next."
          />
        </p>
      </div>

      <div
        className="animate-in fade-in duration-300 fill-mode-backwards"
        style={{ animationDelay: '100ms' }}
      >
        <RoadmapBoard
          initialRoadmaps={roadmaps}
          initialSelectedRoadmapId={initialSelectedId}
          isTeamMember={isTeamMember}
        />
      </div>
    </div>
  )
}
