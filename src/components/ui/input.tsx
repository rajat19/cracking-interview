import * as React from 'react';

import { cn } from '@/lib/utils';

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-9 w-full rounded-md border border-hairline bg-surface px-3 font-mono text-xs text-fg transition-colors placeholder:text-fg-3 hover:border-hairline-strong focus-visible:border-accent focus-visible:outline-offset-1 disabled:cursor-not-allowed disabled:opacity-55',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export { Input };
