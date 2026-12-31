'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { LogIn } from 'lucide-react';

export default function AuthPage() {
  const { user, loading, signInWithGoogle } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Redirect to home if already authenticated
    if (user) {
      router.push('/');
    }
  }, [user, router]);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
      // User will be redirected by the useEffect above
    } catch (error) {
      console.error('Sign in error:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <p className="kicker animate-pulse">Loading…</p>
      </div>
    );
  }

  if (user) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <p className="kicker">Redirecting…</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-var(--masthead-h))] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-lg border border-hairline bg-surface p-6 sm:p-8">
        <p className="kicker">Interview Prep</p>
        <h1 className="mt-3 font-display text-2xl leading-none text-fg">
          Sign <em className="text-accent">in</em>
        </h1>
        <p className="mt-3 font-text text-base text-fg-2">
          Sign in to track your progress and bookmark problems
        </p>

        <Button onClick={handleSignIn} className="mt-8 w-full" size="lg">
          <LogIn aria-hidden />
          Continue with Google
        </Button>

        <div className="mt-8 border-t border-hairline pt-6">
          <h2 className="kicker">With an account, you can</h2>
          <ul className="mt-3 space-y-2 text-xs text-fg-2">
            <li className="flex items-center gap-3">
              <span className="star lit" aria-hidden />
              Track your progress across all categories
            </li>
            <li className="flex items-center gap-3">
              <span className="star lit" aria-hidden />
              Bookmark important problems and concepts
            </li>
            <li className="flex items-center gap-3">
              <span className="star lit" aria-hidden />
              Sync your data across devices
            </li>
          </ul>
        </div>

        <div className="mt-6 text-center">
          <Button variant="ghost" onClick={() => router.push('/')}>
            Continue as guest
          </Button>
        </div>
      </div>
    </div>
  );
}
