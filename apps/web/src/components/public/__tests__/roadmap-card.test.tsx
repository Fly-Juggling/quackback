// @vitest-environment happy-dom
/**
 * RoadmapCard — the public roadmap board card.
 *
 * Covers the data contract that matters: the vote count and comment count
 * both render from the post data passed in, next to each other.
 */
import { describe, expect, it, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { IntlProvider } from 'react-intl'

vi.mock('@tanstack/react-router', () => ({
  Link: ({
    to: _to,
    params: _params,
    children,
    ...rest
  }: {
    to: string
    params?: Record<string, string>
    children: React.ReactNode
    [key: string]: unknown
  }) => <a {...(rest as React.HTMLAttributes<HTMLAnchorElement>)}>{children}</a>,
}))

const translation = vi.hoisted(() => ({
  on: false,
  title: null as string | null,
  asked: [] as Array<{ surface: string; postId: string; enabled: boolean }>,
}))
vi.mock('@/lib/client/hooks/use-root-context', () => ({
  usePostTranslationOn: () => translation.on,
}))
vi.mock('@/lib/client/hooks/use-post-translations', () => ({
  useListedPostTitle: (surface: string, postId: string, title: string, enabled: boolean) => {
    translation.asked.push({ surface, postId, enabled })
    return enabled && translation.title
      ? { title: translation.title, translated: true }
      : { title, translated: false }
  },
}))

const vote = vi.hoisted(() => ({ handleVote: vi.fn(), openAuth: vi.fn() }))
vi.mock('@/lib/client/hooks/use-post-vote', () => ({
  usePostVote: ({ voteCount }: { voteCount: number }) => ({
    voteCount,
    hasVoted: false,
    isPending: false,
    handleVote: vote.handleVote,
  }),
}))
vi.mock('@/lib/client/hooks/use-ensure-anon-session', () => ({
  useEnsureAnonSession: () => async () => true,
}))
vi.mock('@/components/auth/auth-popover-context', () => ({
  useAuthPopover: () => ({ openAuthPopover: vote.openAuth }),
}))

import { RoadmapCard } from '../roadmap-card'

const renderCard = (card: React.ReactElement) =>
  render(<IntlProvider locale="en">{card}</IntlProvider>)

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  translation.on = false
  translation.title = null
  translation.asked = []
})

describe('RoadmapCard', () => {
  it('renders the vote count and comment count side by side', () => {
    renderCard(
      <RoadmapCard
        id="post_1"
        title="Add dark mode"
        voteCount={42}
        commentCount={7}
        board={{ slug: 'general', name: 'General' }}
      />
    )

    expect(screen.getByText('42')).toBeInTheDocument()
    expect(screen.getByText('7')).toBeInTheDocument()
  })

  it('omits the comment count indicator when there are no comments', () => {
    renderCard(
      <RoadmapCard
        id="post_2"
        title="Add light mode"
        voteCount={3}
        commentCount={0}
        board={{ slug: 'general', name: 'General' }}
      />
    )

    expect(screen.queryByTestId('roadmap-card-comment-count')).not.toBeInTheDocument()
  })
})

describe('RoadmapCard excerpt', () => {
  const card = (
    <RoadmapCard
      id="post_6"
      title="Dunkelmodus"
      excerpt="Bitte ein dunkles Design"
      voteCount={1}
      commentCount={0}
      board={{ slug: 'general', name: 'General' }}
    />
  )

  it('shows the start of the post under its title', () => {
    renderCard(card)
    expect(screen.getByText('Bitte ein dunkles Design')).toBeInTheDocument()
  })

  it('leaves it out beside a translated title, since it is not translated', () => {
    translation.on = true
    translation.title = 'Dark mode'
    renderCard(card)
    expect(screen.getByText('Dark mode')).toBeInTheDocument()
    expect(screen.queryByText('Bitte ein dunkles Design')).not.toBeInTheDocument()
  })
})

describe('RoadmapCard voting', () => {
  const card = (props: Partial<React.ComponentProps<typeof RoadmapCard>> = {}) => (
    <RoadmapCard
      id="post_5"
      title="Vote on me"
      voteCount={5}
      commentCount={0}
      board={{ slug: 'general', name: 'General' }}
      {...props}
    />
  )

  it('votes from the card, with the button outside the link to the post', async () => {
    renderCard(card({ canVote: true }))
    const button = screen.getByTestId('vote-button')
    expect(button.closest('a')).toBeNull()
    expect(screen.getByText('Vote on me').closest('a')).not.toBeNull()
    fireEvent.click(button)
    await vi.waitFor(() => expect(vote.handleVote).toHaveBeenCalledTimes(1))
  })

  it('asks a signed-out viewer who may not vote to sign in', () => {
    renderCard(card())
    fireEvent.click(screen.getByTestId('vote-button'))
    expect(vote.openAuth).toHaveBeenCalledWith({ mode: 'login' })
    expect(vote.handleVote).not.toHaveBeenCalled()
  })

  it('takes no vote from a signed-in viewer the board denies, or on a read-only board', () => {
    renderCard(card({ isAuthenticated: true }))
    fireEvent.click(screen.getByTestId('vote-button'))
    cleanup()
    renderCard(card({ canVote: true, votingClosed: true }))
    expect(screen.getByTestId('vote-button').tagName).toBe('DIV')
    fireEvent.click(screen.getByTestId('vote-button'))
    expect(vote.handleVote).not.toHaveBeenCalled()
    expect(vote.openAuth).not.toHaveBeenCalled()
  })
})

describe('RoadmapCard translation', () => {
  it('shows the title in the reader language, marked with it, when posts are translated', () => {
    translation.on = true
    translation.title = 'Mode sombre'
    render(
      <IntlProvider locale="fr">
        <RoadmapCard
          id="post_3"
          title="Dunkelmodus"
          voteCount={1}
          commentCount={0}
          board={{ slug: 'general', name: 'General' }}
        />
      </IntlProvider>
    )
    expect(screen.getByText('Mode sombre')).toHaveAttribute('lang', 'fr')
    expect(screen.queryByText('Dunkelmodus')).not.toBeInTheDocument()
    expect(translation.asked).toContainEqual({ surface: 'portal', postId: 'post_3', enabled: true })
  })

  it('asks nothing and shows the original when posts are not translated', () => {
    renderCard(
      <RoadmapCard
        id="post_4"
        title="Dunkelmodus"
        voteCount={1}
        commentCount={0}
        board={{ slug: 'general', name: 'General' }}
      />
    )
    expect(screen.getByText('Dunkelmodus')).not.toHaveAttribute('lang')
    expect(translation.asked.every((a) => !a.enabled)).toBe(true)
  })
})
