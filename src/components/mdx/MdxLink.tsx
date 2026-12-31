import { ArrowUpRight } from 'lucide-react';

interface MdxLinkProps {
  href: string;
  children: React.ReactNode;
  className?: string;
}

export function MdxLink({ href, children, className = '' }: MdxLinkProps) {
  const isExternal = href.startsWith('http://') || href.startsWith('https://');

  return (
    <a
      href={href}
      target={isExternal ? '_blank' : undefined}
      rel={isExternal ? 'noopener noreferrer' : undefined}
      className={`text-accent underline underline-offset-[3px] ${className}`}
    >
      {children}
      {isExternal && <ArrowUpRight className="ml-0.5 inline size-3.5 align-[-2px]" aria-hidden />}
    </a>
  );
}
