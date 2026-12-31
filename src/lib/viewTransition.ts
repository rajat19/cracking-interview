'use client';

// List -> problem View Transition for client-side navigations. The App Router never does a
// document navigation, so CSS @view-transition can't fire; React's <ViewTransition> needs the
// experimental React channel. Instead router.push runs inside document.startViewTransition and
// the transition's update resolves once the new route has committed.
import { startTransition, useLayoutEffect, type MouseEvent } from 'react';
import { usePathname, useRouter } from 'next/navigation';

export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// A skipped transition (another one started, the tab is hidden) still runs `update`; only the
// animation is lost, so its rejected `ready` is expected and handled here.
export function startViewTransition(update: () => void | Promise<void>) {
  const transition = document.startViewTransition(update);
  transition.ready.catch(() => {
    /* skipped: nothing to animate */
  });
  return transition;
}

let finish: (() => void) | null = null;
// The list title holding the name. A second click before the first route commits takes it
// over, so two titles never share the name (the browser would drop the transition).
let named: HTMLElement | null = null;

// A loop rather than /\/+$/, which backtracks on long runs of slashes.
const trimSlashes = (path: string) => {
  let end = path.length;
  while (end > 1 && path[end - 1] === '/') end--;
  return path.slice(0, end);
};

const samePath = (href: string, pathname: string) =>
  trimSlashes(new URL(href, window.location.href).pathname) === trimSlashes(pathname);

// Call once in a component that is always mounted (the masthead).
export function useViewTransitionEnd() {
  const pathname = usePathname();
  useLayoutEffect(() => finish?.(), [pathname]);
}

// Click handler for a problem link: `title` (the list item's title) becomes the page's h1.
export function useProblemLinkTransition() {
  const router = useRouter();
  const pathname = usePathname();

  return (e: MouseEvent<HTMLAnchorElement>, href: string, title: HTMLElement | null) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
      return;
    if (!title || !document.startViewTransition || prefersReducedMotion()) return;
    if (samePath(href, pathname)) return;

    e.preventDefault();
    const root = document.documentElement;
    // Only one element may carry the name per snapshot: the list title in the old one,
    // the h1 (.vt-problem-title) in the new one.
    if (named) named.style.viewTransitionName = '';
    named = title;
    title.style.viewTransitionName = 'problem-title';
    root.dataset.vtFromList = '';

    startViewTransition(
      () =>
        new Promise<void>(resolve => {
          let settled = false;
          const done = () => {
            if (settled) return;
            settled = true;
            if (finish === done) finish = null;
            if (named === title) {
              named = null;
              title.style.viewTransitionName = '';
              delete root.dataset.vtFromList;
            }
            resolve();
          };
          finish = done;
          // Don't hold the page frozen if the route never commits (failed fetch).
          setTimeout(done, 2000);
          startTransition(() => router.push(href));
        })
    );
  };
}
