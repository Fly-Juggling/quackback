/**
 * With Roadmap as the first tab, a bare "/" opens the roadmap. The feed stays
 * at "/" and is reached by its tab, which carries a search; every link that
 * already names a filter keeps opening the feed.
 */
import { describe, expect, it } from 'vitest'
import { isRedirect } from '@tanstack/react-router'
import { DEFAULT_FEATURE_FLAGS, getProductFlagUpdate } from '@/lib/shared/types/settings'
import { FEEDBACK_TAB_SEARCH, portalHomePath } from '@/lib/shared/portal-header-nav'
import type { PortalNavConfig } from '@/lib/shared/types/settings'

const { Route } = await import('../_portal/index')
const beforeLoad = Route.options.beforeLoad as unknown as (ctx: unknown) => void

const roadmapFirst = {
  items: [
    { id: 'roadmap', type: 'roadmap' },
    { id: 'feedback', type: 'feedback', label: 'Feature requests' },
  ],
} satisfies PortalNavConfig

function open(
  nav: PortalNavConfig | undefined,
  { search = {}, cause = 'enter', feedback = true }: Record<string, unknown> = {}
): string | null {
  const featureFlags = {
    ...DEFAULT_FEATURE_FLAGS,
    ...getProductFlagUpdate('feedback', feedback as boolean),
  }
  try {
    beforeLoad({
      cause,
      location: { search },
      context: { settings: { featureFlags, portalConfig: { nav } } },
    })
    return null
  } catch (thrown) {
    if (!isRedirect(thrown)) throw thrown
    return String(thrown.options.to)
  }
}

describe('portal home', () => {
  it('opens the roadmap when it is the first tab', () => {
    expect(open(roadmapFirst)).toBe('/roadmap')
  })

  it('opens the feed by default, and when Feedback is first', () => {
    expect(open(undefined)).toBeNull()
    expect(open({ items: [...roadmapFirst.items].reverse() })).toBeNull()
  })

  it('opens the feed when a search asks for it', () => {
    expect(open(roadmapFirst, { search: FEEDBACK_TAB_SEARCH })).toBeNull()
    expect(open(roadmapFirst, { search: { board: 'bugs' } })).toBeNull()
    expect(open(roadmapFirst, { search: { board: undefined } })).toBe('/roadmap')
  })

  it('stays on the feed when its filters are cleared', () => {
    expect(open(roadmapFirst, { cause: 'stay' })).toBeNull()
  })

  it('does not send anyone to a roadmap that is off', () => {
    expect(open(roadmapFirst, { feedback: false })).toBeNull()
  })

  it('passes over a hidden first tab and a link', () => {
    const [roadmap, feedback] = roadmapFirst.items
    expect(portalHomePath({ items: [{ ...roadmap, enabled: false }, feedback] })).toBe('/')
    expect(
      portalHomePath({
        items: [{ id: 'l', type: 'link', label: 'Site', url: 'https://a.com' }, roadmap, feedback],
      })
    ).toBe('/roadmap')
  })
})
