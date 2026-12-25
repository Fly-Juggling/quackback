import { useContext } from 'react'
import { Link } from '@tanstack/react-router'
import { IntlContext } from 'react-intl'
import { CalendarIcon } from '@heroicons/react/24/solid'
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
  /** The start of the post's text, shown under the title */
  excerpt?: string | null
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
  excerpt,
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
      <div className="roadmap-card__vote shrink-0 ps-4 py-4">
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
        className="roadmap-card__content flex-1 min-w-0 p-4"
      >
        <p
          className="font-heading text-base font-semibold leading-snug text-foreground line-clamp-2"
          {...(listed.translated ? contentLangProps(locale) : {})}
        >
          {listed.title}
        </p>
        {/* The excerpt is in the language it was written in, so a translated
            title stands alone. */}
        {excerpt && !listed.translated && (
          <p className="mt-1 text-sm text-muted-foreground line-clamp-2" dir="auto">
            {excerpt}
          </p>
        )}
        {(etaLabel || commentCount > 0) && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {etaLabel && (
              <Badge variant="secondary" className="text-[11px] inline-flex items-center gap-0.5">
                <CalendarIcon className="h-3 w-3 text-muted-foreground" />
                {etaLabel}
              </Badge>
            )}
            {commentCount > 0 && (
              <span
                data-testid="roadmap-card-comment-count"
                className="ms-auto flex items-center gap-1"
              >
                <ChatBubbleLeftIcon className="h-3.5 w-3.5" />
                {commentCount}
              </span>
            )}
          </div>
        )}
      </Link>
    </div>
  )
}
