import { useEffect, useMemo, useRef, useState } from 'react'
import { useIntl, FormattedMessage } from 'react-intl'
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/solid'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'

type RoadmapSort = 'votes' | 'newest' | 'oldest'

interface PublicRoadmapToolbarProps {
  currentSort: RoadmapSort
  onSortChange: (sort: RoadmapSort) => void
  currentSearch?: string
  onSearchChange: (search: string | undefined) => void
  /** Optional slot rendered after the search button on the right (typically the Filter button). */
  filterButton?: React.ReactNode
}

export function PublicRoadmapToolbar({
  currentSort,
  onSortChange,
  currentSearch,
  onSearchChange,
  filterButton,
}: PublicRoadmapToolbarProps): React.ReactElement {
  const intl = useIntl()
  const [searchValue, setSearchValue] = useState(currentSearch ?? '')
  // The last query this field applied. When the URL catches up to it, the
  // field keeps whatever was typed meanwhile; any other change (Clear all,
  // Back) comes from elsewhere and replaces the field.
  const appliedRef = useRef((currentSearch ?? '').trim())
  const onSearchChangeRef = useRef(onSearchChange)
  useEffect(() => {
    onSearchChangeRef.current = onSearchChange
  })
  useEffect(() => {
    const external = currentSearch ?? ''
    if (external.trim() === appliedRef.current) return
    appliedRef.current = external.trim()
    setSearchValue(external)
  }, [currentSearch])
  useEffect(() => {
    const query = searchValue.trim()
    if (query === appliedRef.current) return
    const timeoutId = setTimeout(() => {
      appliedRef.current = query
      onSearchChangeRef.current(query || undefined)
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [searchValue])

  const searchLabel = intl.formatMessage({
    id: 'portal.feedback.toolbar.searchLabel',
    defaultMessage: 'Search posts',
  })

  const handleClearSearch = (): void => {
    setSearchValue('')
    appliedRef.current = ''
    onSearchChange(undefined)
  }

  const sortOptions = useMemo<ComboboxOption<RoadmapSort>[]>(
    () => [
      {
        value: 'votes',
        label: intl.formatMessage({
          id: 'portal.roadmap.toolbar.sortVotes',
          defaultMessage: 'Most votes',
        }),
      },
      {
        value: 'newest',
        label: intl.formatMessage({
          id: 'portal.roadmap.toolbar.sortNewest',
          defaultMessage: 'Newest',
        }),
      },
      {
        value: 'oldest',
        label: intl.formatMessage({
          id: 'portal.roadmap.toolbar.sortOldest',
          defaultMessage: 'Oldest',
        }),
      },
    ],
    [intl]
  )

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:gap-x-4">
      {/* Sort */}
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-xs text-muted-foreground hidden sm:inline">
          <FormattedMessage id="portal.roadmap.toolbar.sortBy" defaultMessage="Sort by" />
        </span>
        <Combobox
          value={currentSort}
          onValueChange={onSortChange}
          options={sortOptions}
          size="sm"
          className="w-[140px]"
        />
      </div>

      {/* Search and filter; on a phone they take a row of their own. */}
      <div className="flex min-w-0 flex-1 basis-60 items-center gap-2 sm:ms-auto sm:max-w-sm">
        <label className="flex h-11 lg:h-9 min-w-0 flex-1 items-center gap-2 rounded-full border border-border bg-transparent ps-3 pe-1 text-sm focus-within:ring-2 focus-within:ring-ring/50">
          <MagnifyingGlassIcon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          <input
            type="search"
            aria-label={searchLabel}
            placeholder={searchLabel}
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            dir="auto"
            className="typed-field min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
          />
          {searchValue && (
            <button
              type="button"
              onClick={handleClearSearch}
              aria-label={intl.formatMessage({
                id: 'portal.feedback.toolbar.clearSearch',
                defaultMessage: 'Clear search',
              })}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <XMarkIcon className="h-3.5 w-3.5" />
            </button>
          )}
        </label>

        {filterButton}
      </div>
    </div>
  )
}
