import { useContext } from 'react'
import { Link } from '@tanstack/react-router'
import { IntlContext } from 'react-intl'
import { Squares2X2Icon, CalendarIcon } from '@heroicons/react/24/solid'
import { ChatBubbleLeftIcon } from '@heroicons/react/24/outline'
import { Badge } from '@/components/ui/badge'
import { formatMonthYear } from '@/lib/shared/utils'
import { contentLangProps } from '@/lib/shared/i18n'
import { useListedPostTitle } from '@/lib/client/hooks/use-post-translations'
import { usePostTranslationOn } from '@/lib/client/hooks/use-root-context'
import { AuthVoteButton } from './auth-vote-button'
import type { PostId } from '@quackback/ids'

interface RoadmapCardProps {
  id: string
  title: string
  voteCount: number
  commentCount: number
  board: {
    slug: string
    name: string
  }
  /** Target ship date; rendered as a "Mar 2027" chip when present. */
  eta?: Date | string | null
  /** Whether the viewer can vote on the post's board */
  canVote?: boolean
  /** The board is read-only: the count shows and voting is closed */
  votingClosed?: boolean
  /** Whether the viewer is a signed-in real (non-anonymous) user */
  isAuthenticated?: boolean
}

export function RoadmapCard({
  id,
  title,
  voteCount,
  commentCount,
  board,
  eta,
  canVote = false,
  votingClosed = false,
  isAuthenticated = false,
}: RoadmapCardProps): React.ReactElement {
  const locale = useContext(IntlContext)?.locale
  const etaLabel = formatMonthYear(eta, locale)
  // The portal's roadmap only; the admin roadmap has its own card.
  const listed = useListedPostTitle('portal', id, title, usePostTranslationOn())
  return (
    <div className="roadmap-card portal-card [--portal-card-base:var(--post-card-background)] [--portal-card-edge-colour:var(--post-card-border)] [--portal-card-edge:50%] flex [border-radius:var(--radius)] border hover:bg-[var(--post-card-background)]/80 transition-colors">
      {/* Beside the link, not inside it: voting must not open the post. */}
      <div className="roadmap-card__vote shrink-0 ps-3 py-3">
        <AuthVoteButton
          postId={id as PostId}
          voteCount={voteCount}
          canVote={canVote}
          votingClosed={votingClosed}
          isAuthenticated={isAuthenticated}
        />
      </div>
      <Link
        to="/b/$slug/posts/$postId"
        params={{ slug: board.slug, postId: id }}
        className="roadmap-card__content flex-1 min-w-0 p-3"
      >
        <p
          className="text-sm font-medium text-foreground line-clamp-2"
          {...(listed.translated ? contentLangProps(locale) : {})}
        >
          {listed.title}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
          <Badge variant="secondary" className="text-[11px] inline-flex items-center gap-0.5">
            <Squares2X2Icon className="h-3 w-3 text-muted-foreground" />
            <span>{board.name}</span>
          </Badge>
          {etaLabel && (
            <Badge variant="secondary" className="text-[11px] inline-flex items-center gap-0.5">
              <CalendarIcon className="h-3 w-3 text-muted-foreground" />
              {etaLabel}
            </Badge>
          )}
          {commentCount > 0 && (
            <span
              data-testid="roadmap-card-comment-count"
              className="ms-auto flex items-center gap-0.5"
            >
              <ChatBubbleLeftIcon className="h-3 w-3" />
              {commentCount}
            </span>
          )}
        </div>
      </Link>
    </div>
  )
}
