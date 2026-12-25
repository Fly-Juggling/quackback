import { ArrowPathIcon } from '@heroicons/react/24/solid'
import { useQuery } from '@tanstack/react-query'
import { useIntl } from 'react-intl'
import { useInfiniteScroll } from '@/lib/client/hooks/use-infinite-scroll'
import { useSessionContext } from '@/lib/client/hooks/use-root-context'
import { portalQueries } from '@/lib/client/queries/portal'
import { RoadmapCard } from './roadmap-card'
import {
  usePublicRoadmapPosts,
  flattenRoadmapViewPosts,
} from '@/lib/client/hooks/use-roadmap-posts-query'
import type { RoadmapId, PostStatusId } from '@quackback/ids'
import type { RoadmapFilters } from '@/lib/shared/types'

interface RoadmapColumnProps {
  roadmapId: RoadmapId
  statusId?: PostStatusId
  bucketId?: string
  title: string
  icon?: string | null
  color: string
  filters?: RoadmapFilters
}

export function RoadmapColumn({
  roadmapId,
  statusId,
  bucketId,
  title,
  icon,
  color,
  filters,
}: RoadmapColumnProps) {
  const intl = useIntl()
  const session = useSessionContext()
  const isRealUser = !!session?.user && session.user.principalType !== 'anonymous'
  const { data: capabilities } = useQuery(portalQueries.boardCapabilities())
  const { data, isFetchingNextPage, hasNextPage, fetchNextPage, isLoading } = usePublicRoadmapPosts(
    {
      roadmapId,
      statusId,
      bucketId,
      filters,
    }
  )

  const posts = flattenRoadmapViewPosts(data)
  const total = data?.pages[0]?.total ?? 0

  const sentinelRef = useInfiniteScroll({
    hasMore: hasNextPage,
    isFetching: isFetchingNextPage,
    onLoadMore: fetchNextPage,
  })

  // Tinted in the status colour; the words are held nearer the text colour so
  // a pale one still reads.
  const pillStyle = {
    borderColor: color,
    backgroundColor: `color-mix(in oklab, ${color} 10%, transparent)`,
    color: `color-mix(in oklab, ${color} 65%, var(--foreground))`,
  }

  return (
    <section
      aria-label={title}
      className="roadmap-column flex h-full flex-col rounded-xl bg-muted/50 p-4"
    >
      <h2
        className="roadmap-column__title mb-4 inline-flex max-w-full items-center gap-1.5 self-start rounded-lg border px-2.5 py-1 text-xs font-bold"
        style={pillStyle}
      >
        {icon && <span aria-hidden>{icon}</span>}
        <span className="truncate">{title}</span>
        <span className="roadmap-column__count tabular-nums">{total}</span>
      </h2>
      {isLoading ? (
        <div className="flex justify-center py-8 animate-in fade-in duration-200">
          <ArrowPathIcon className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : posts.length === 0 ? (
        <div className="flex justify-center py-8 animate-in fade-in duration-200">
          <p className="text-sm text-muted-foreground">
            {intl.formatMessage({
              id: 'portal.roadmap.column.empty',
              defaultMessage: 'No items yet',
            })}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map((post, index) => (
            <div
              key={post.id}
              className="animate-in fade-in duration-200 fill-mode-backwards"
              style={{ animationDelay: `${Math.min(index * 30, 150)}ms` }}
            >
              <RoadmapCard
                id={post.id}
                title={post.title}
                voteCount={post.voteCount}
                commentCount={post.commentCount}
                board={{ slug: post.board.slug, name: post.board.name }}
                excerpt={post.excerpt}
                eta={post.eta}
                canVote={capabilities?.permissions[post.board.id]?.canVote ?? false}
                votingClosed={capabilities?.permissions[post.board.id]?.readOnly ?? false}
                isAuthenticated={isRealUser}
              />
            </div>
          ))}
          {hasNextPage && (
            <div ref={sentinelRef} className="py-2 flex justify-center">
              {isFetchingNextPage && (
                <ArrowPathIcon className="h-4 w-4 animate-spin text-muted-foreground" />
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
