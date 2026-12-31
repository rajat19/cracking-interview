'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useAuth } from '@/hooks/useAuth';
import { Bookmark, LogOut, Menu, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { categoryConfig } from '@/config/categoryConfig';
import { UserAvatar } from '@/components/UserAvatar';
import { useViewTransitionEnd } from '@/lib/viewTransition';

// data-cat on each link gives it that category's phosphor (dot + underline). The links fill the
// masthead's height, so their focus ring sits inside.
const catLink =
  "inline-flex items-center gap-1.5 whitespace-nowrap text-fg-2 transition-colors before:size-1.5 before:rounded-full before:bg-accent before:content-[''] hover:text-fg focus-visible:outline-offset-[-2px] aria-[current=page]:text-fg";

const menuItem =
  'flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-xs text-fg-2 transition-colors hover:bg-raised hover:text-fg';

const Navigation = () => {
  const pathname = usePathname();
  const { user, signOut, loading } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  useViewTransitionEnd();

  const navigationLinks = useMemo(
    () =>
      Object.entries(categoryConfig).map(([id, category]) => ({
        id,
        to: category.navigation.path,
        label: category.navigation.label,
        // Also active on the category's problem and problem-set pages
        active:
          pathname === category.navigation.path ||
          pathname.startsWith(`${category.navigation.path}/`),
      })),
    [pathname]
  );
  const activeCat = navigationLinks.find(link => link.active)?.id;
  const close = () => setMobileMenuOpen(false);

  return (
    <header
      data-cat={activeCat}
      className="masthead sticky top-0 z-50 border-b border-hairline bg-bg/82 backdrop-blur-md"
    >
      <div className="flex h-(--masthead-h) items-center gap-6 px-4 sm:px-6">
        <Link
          href="/"
          className="text-sm font-medium tracking-[-.01em] whitespace-nowrap text-fg"
          aria-label="Cracking Interview, home"
        >
          cracking<b className="font-medium text-accent">/</b>interview
          <span className="wordmark-caret" aria-hidden />
        </Link>

        <nav aria-label="Categories" className="hidden self-stretch lg:block">
          <ul className="flex h-full gap-5 text-xs">
            {navigationLinks.map(link => (
              <li key={link.to} className="flex">
                <Link
                  href={link.to}
                  data-cat={link.id}
                  aria-current={link.active ? 'page' : undefined}
                  className={`${catLink} border-b-2 border-transparent aria-[current=page]:border-accent`}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <span className="flex-1" />

        <div className="hidden items-center gap-2 lg:flex">
          {loading ? null : user ? (
            <>
              <Link href="/profile" className={`${menuItem} w-auto`}>
                <Bookmark className="size-3.5" aria-hidden />
                Bookmarks
              </Link>
              <div className="group relative">
                <Link
                  href="/profile"
                  className="flex size-9 items-center justify-center rounded-md hover:bg-raised"
                  aria-label="Profile"
                  aria-haspopup="true"
                >
                  <UserAvatar user={user} size={26} />
                </Link>
                <div className="invisible absolute top-full right-0 w-44 pt-2 opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                  <div className="rounded-lg border border-hairline-strong bg-overlay p-1 shadow-2xl">
                    <Link href="/profile" className={menuItem}>
                      <UserAvatar user={user} size={16} />
                      Profile
                    </Link>
                    <button onClick={signOut} className={menuItem}>
                      <LogOut className="size-3.5" aria-hidden />
                      Sign out
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <Button asChild size="sm">
              <Link href="/auth">Sign in</Link>
            </Button>
          )}
          <ThemeToggle />
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <Button
            variant="outline"
            size="icon"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
          >
            {mobileMenuOpen ? <X aria-hidden /> : <Menu aria-hidden />}
          </Button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          id="mobile-menu"
          aria-label="Menu"
          className="space-y-1 border-t border-hairline bg-surface px-3 pt-3 pb-4 lg:hidden"
        >
          <p className="kicker px-3 pb-1">Categories</p>
          {navigationLinks.map(link => (
            <Link
              key={link.to}
              href={link.to}
              onClick={close}
              data-cat={link.id}
              aria-current={link.active ? 'page' : undefined}
              className={`${catLink} w-full rounded-md px-3 py-2.5 text-sm hover:bg-raised aria-[current=page]:bg-raised`}
            >
              {link.label}
            </Link>
          ))}

          <div className="mt-2 border-t border-hairline pt-3">
            {loading ? null : user ? (
              <>
                <Link href="/profile" onClick={close} className={menuItem}>
                  <Bookmark className="size-3.5" aria-hidden />
                  Bookmarks
                </Link>
                <Link href="/profile" onClick={close} className={menuItem}>
                  <UserAvatar user={user} size={16} />
                  Profile
                </Link>
                <button
                  onClick={() => {
                    signOut();
                    close();
                  }}
                  className={menuItem}
                >
                  <LogOut className="size-3.5" aria-hidden />
                  Sign out
                </button>
              </>
            ) : (
              <Link href="/auth" onClick={close} className={menuItem}>
                Sign in
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
};

export default Navigation;
