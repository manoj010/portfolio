import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Clock, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { blogPosts } from './extraBlogPosts';
import { formatPostDate, type BlogPost } from './content/blog';

const POSTS_PER_PAGE = 10;
const TOPIC_COUNT = 8;

interface ListState {
  page: number;
  tag: string;
  query: string;
}

function readStateFromUrl(): ListState {
  const params = new URLSearchParams(window.location.search);
  const page = Number.parseInt(params.get('page') ?? '1', 10);

  return {
    page: Number.isFinite(page) && page > 0 ? page : 1,
    tag: params.get('tag') ?? '',
    query: params.get('q') ?? '',
  };
}

function writeStateToUrl(state: ListState, push: boolean) {
  const params = new URLSearchParams();

  if (state.query) params.set('q', state.query);
  if (state.tag) params.set('tag', state.tag);
  if (state.page > 1) params.set('page', String(state.page));

  const search = params.toString();
  const url = `${window.location.pathname}${search ? `?${search}` : ''}`;

  if (url === `${window.location.pathname}${window.location.search}`) return;

  if (push) {
    window.history.pushState({}, '', url);
  } else {
    window.history.replaceState({}, '', url);
  }
}

const topTags = (() => {
  const counts = new Map<string, number>();

  for (const post of blogPosts) {
    for (const tag of post.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, TOPIC_COUNT)
    .map(([tag]) => tag);
})();

function matchesQuery(post: BlogPost, query: string) {
  const needle = query.trim().toLowerCase();

  if (!needle) return true;

  return (
    post.title.toLowerCase().includes(needle) ||
    post.summary.toLowerCase().includes(needle) ||
    post.tags.some((tag) => tag.toLowerCase().includes(needle))
  );
}

/** Page numbers with ellipses, e.g. [1, '…', 4, 5, 6, '…', 15]. */
function getPageItems(current: number, total: number): (number | 'gap')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const items: (number | 'gap')[] = [];

  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) items.push('gap');
    items.push(page);
  });

  return items;
}

const FeaturedPost = ({ post }: { post: BlogPost }) => (
  <a
    href={`/blog/${post.slug}`}
    className="group relative mb-12 block overflow-hidden rounded-[2rem] border border-primary/20 bg-surface-container-lowest p-7 shadow-sm transition-[transform,box-shadow,border-color] duration-500 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_30px_70px_rgba(43,52,55,0.10)] md:p-10"
  >
    <div className="mb-6 flex flex-wrap items-center gap-3 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
      <span className="rounded-full bg-primary px-3 py-1 text-on-primary">Latest</span>
      <span>{formatPostDate(post.date)}</span>
      <span className="h-1 w-1 rounded-full bg-outline-variant" />
      <span className="inline-flex items-center gap-1.5">
        <Clock className="h-3 w-3" />
        {post.readingTime}
      </span>
    </div>
    <h2 className="mb-4 max-w-4xl text-2xl font-extrabold tracking-tight text-on-surface md:text-4xl">
      {post.title}
    </h2>
    <p className="mb-8 max-w-3xl text-base leading-relaxed text-on-surface-variant md:text-lg">{post.summary}</p>
    <span className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-primary">
      Read post
      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
    </span>
  </a>
);

const PostRow = ({ post }: { post: BlogPost }) => (
  <li>
    <a
      href={`/blog/${post.slug}`}
      className="group grid grid-cols-1 gap-3 px-6 py-6 transition-colors hover:bg-surface-container-low md:grid-cols-[8.5rem_1fr_auto] md:gap-8 md:px-8"
    >
      <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant md:flex-col md:items-start md:gap-1.5 md:pt-1.5">
        <time dateTime={post.date}>{formatPostDate(post.date)}</time>
        <span className="inline-flex items-center gap-1.5 md:font-semibold md:normal-case md:tracking-normal">
          <Clock className="h-3 w-3" />
          {post.readingTime}
        </span>
      </div>

      <div className="min-w-0">
        <h3 className="mb-2 text-lg font-bold tracking-tight text-on-surface transition-colors group-hover:text-primary md:text-xl">
          {post.title}
        </h3>
        <p className="line-clamp-2 text-sm leading-relaxed text-on-surface-variant md:text-[15px]">{post.summary}</p>
        {post.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {post.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-surface-container-low px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <ArrowUpRight className="hidden h-5 w-5 shrink-0 text-on-surface-variant opacity-40 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary group-hover:opacity-100 md:mt-1.5 md:block" />
    </a>
  </li>
);

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

const Pagination = ({ page, totalPages, onChange }: PaginationProps) => {
  if (totalPages <= 1) return null;

  const buttonBase =
    'inline-flex h-10 min-w-10 items-center justify-center rounded-xl px-3 text-sm font-bold transition-colors disabled:pointer-events-none disabled:opacity-30';

  return (
    <nav aria-label="Blog pages" className="mt-10 flex items-center justify-center gap-1.5 md:gap-2">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        className={`${buttonBase} gap-1 text-on-surface-variant hover:bg-surface-container-low hover:text-primary`}
        aria-label="Previous page"
      >
        <ChevronLeft className="h-4 w-4" />
        <span className="hidden sm:inline">Prev</span>
      </button>

      {getPageItems(page, totalPages).map((item, index) =>
        item === 'gap' ? (
          <span key={`gap-${index}`} className="px-1 text-on-surface-variant">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            aria-current={item === page ? 'page' : undefined}
            className={`${buttonBase} ${
              item === page
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:bg-surface-container-low hover:text-primary'
            }`}
          >
            {item}
          </button>
        ),
      )}

      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page === totalPages}
        className={`${buttonBase} gap-1 text-on-surface-variant hover:bg-surface-container-low hover:text-primary`}
        aria-label="Next page"
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
};

export const ExtraBlogListPage = () => {
  const [state, setState] = useState<ListState>(readStateFromUrl);
  const listRef = useRef<HTMLDivElement>(null);
  const { tag, query } = state;

  useEffect(() => {
    const handlePopState = () => setState(readStateFromUrl());

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const isFiltering = Boolean(tag || query.trim());
  const filteredPosts = useMemo(
    () => blogPosts.filter((post) => (!tag || post.tags.includes(tag)) && matchesQuery(post, query)),
    [tag, query],
  );

  // Hoist the newest post into a featured slot only on the unfiltered first page.
  const featured = !isFiltering ? filteredPosts[0] : undefined;
  const listPosts = featured ? filteredPosts.slice(1) : filteredPosts;
  const totalPages = Math.max(1, Math.ceil(listPosts.length / POSTS_PER_PAGE));
  const page = Math.min(state.page, totalPages);
  const pagePosts = listPosts.slice((page - 1) * POSTS_PER_PAGE, page * POSTS_PER_PAGE);
  const rangeStart = listPosts.length === 0 ? 0 : (page - 1) * POSTS_PER_PAGE + 1;
  const rangeEnd = Math.min(page * POSTS_PER_PAGE, listPosts.length);

  const updateFilters = (next: Partial<ListState>) => {
    const nextState = { ...state, ...next, page: 1 };
    setState(nextState);
    writeStateToUrl(nextState, false);
  };

  const goToPage = (nextPage: number) => {
    const nextState = { ...state, page: nextPage };
    setState(nextState);
    writeStateToUrl(nextState, true);
    listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main className="min-h-screen bg-surface px-6 pb-24 pt-36 md:pb-32 md:pt-44">
      <div className="content-container">
        <div className="mb-12 flex flex-col gap-8">
          <a
            href="/"
            className="group inline-flex w-fit items-center gap-2 text-sm font-bold uppercase tracking-widest text-on-surface-variant transition-all hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            Home
          </a>

          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-3xl">
              <span className="mb-5 block text-[10px] font-bold uppercase tracking-[0.4em] text-primary md:text-xs">
                Blog · {blogPosts.length} posts
              </span>
              <h1 className="mb-5 text-4xl font-extrabold tracking-tight md:text-6xl">Notes from the workbench.</h1>
              <p className="text-lg leading-relaxed text-on-surface-variant">
                Personal notes, build logs, and small lessons from projects I am learning through.
              </p>
            </div>

            <label className="relative w-full md:w-80">
              <span className="sr-only">Search posts</span>
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
              <input
                type="search"
                value={query}
                onChange={(event) => updateFilters({ query: event.target.value })}
                placeholder="Search posts…"
                className="h-12 w-full rounded-2xl border border-outline-variant/30 bg-surface-container-lowest pl-11 pr-4 text-sm text-on-surface outline-none transition-colors placeholder:text-on-surface-variant/70 focus:border-primary/50"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by topic">
            {['', ...topTags].map((topic) => {
              const active = tag === topic;

              return (
                <button
                  key={topic || 'all'}
                  type="button"
                  onClick={() => updateFilters({ tag: topic })}
                  aria-pressed={active}
                  className={`rounded-full border px-4 py-2 text-[11px] font-bold uppercase tracking-widest transition-colors ${
                    active
                      ? 'border-primary bg-primary text-on-primary'
                      : 'border-outline-variant/30 text-on-surface-variant hover:border-primary/40 hover:text-primary'
                  }`}
                >
                  {topic || 'All'}
                </button>
              );
            })}
            {tag && !topTags.includes(tag) && (
              <span className="rounded-full border border-primary bg-primary px-4 py-2 text-[11px] font-bold uppercase tracking-widest text-on-primary">
                {tag}
              </span>
            )}
          </div>
        </div>

        {featured && page === 1 && <FeaturedPost post={featured} />}

        <div ref={listRef} className="scroll-mt-32">
          <div className="mb-4 flex items-center justify-between gap-4 text-xs font-bold uppercase tracking-widest text-on-surface-variant">
            <span>
              {listPosts.length === 0
                ? 'No posts found'
                : `Showing ${rangeStart}–${rangeEnd} of ${listPosts.length}${featured ? ' more' : ''}`}
            </span>
            {isFiltering && (
              <button
                type="button"
                onClick={() => updateFilters({ tag: '', query: '' })}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-primary"
              >
                <X className="h-3.5 w-3.5" />
                Clear filters
              </button>
            )}
          </div>

          {pagePosts.length > 0 ? (
            <ul className="divide-y divide-outline-variant/20 overflow-hidden rounded-[2rem] border border-outline-variant/20 bg-surface-container-lowest shadow-sm">
              {pagePosts.map((post) => (
                <PostRow key={post.slug} post={post} />
              ))}
            </ul>
          ) : (
            <div className="rounded-[2rem] border border-dashed border-outline-variant/40 px-8 py-16 text-center text-on-surface-variant">
              Nothing matches that yet. Try another word or topic.
            </div>
          )}

          <Pagination page={page} totalPages={totalPages} onChange={goToPage} />
        </div>
      </div>
    </main>
  );
};
