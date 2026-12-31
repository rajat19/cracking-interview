'use client';

import { useId, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { LANGUAGES_MAP } from '@/config/language';
import { ISolutionEntry } from '@/types/topic';
import Image from 'next/image';
import assetPath from '@/lib/assetPath';

interface SolutionTabsProps {
  solutions: Record<string, ISolutionEntry>;
  showHeader?: boolean;
}

// Prism theme from the Night Shift tokens, so it follows data-theme and data-cat with no JS.
const c = (color: string, extra: CSSProperties = {}): CSSProperties => ({ color, ...extra });
const nightShiftCode: Record<string, CSSProperties> = {
  'code[class*="language-"]': c('var(--text)', {
    fontFamily: 'var(--font-mono)',
    background: 'none',
  }),
  'pre[class*="language-"]': c('var(--text)', { fontFamily: 'var(--font-mono)', overflow: 'auto' }),
  comment: c('var(--text-3)', { fontStyle: 'italic' }),
  prolog: c('var(--text-3)'),
  doctype: c('var(--text-3)'),
  cdata: c('var(--text-3)'),
  punctuation: c('var(--text-2)'),
  operator: c('var(--text-2)'),
  keyword: c('var(--accent)'),
  atrule: c('var(--accent)'),
  'attr-value': c('var(--accent)'),
  string: c('var(--sd)'),
  char: c('var(--sd)'),
  'template-string': c('var(--sd)'),
  regex: c('var(--sd)'),
  number: c('var(--ood)'),
  boolean: c('var(--ood)'),
  constant: c('var(--ood)'),
  symbol: c('var(--ood)'),
  property: c('var(--ood)'),
  function: c('var(--dp)'),
  'class-name': c('var(--dp)'),
  builtin: c('var(--dp)'),
  annotation: c('var(--beh)'),
  'attr-name': c('var(--beh)'),
  tag: c('var(--beh)'),
  important: c('var(--beh)', { fontWeight: 700 }),
};

const getDefaultLanguage = (solutions: Record<string, ISolutionEntry>): string => {
  return 'java' in solutions ? 'java' : (Object.keys(solutions)[0] ?? '');
};

export function SolutionTabs({ solutions, showHeader = true }: SolutionTabsProps) {
  const [activeLanguage, setActiveLanguage] = useState<string>(getDefaultLanguage(solutions));
  const id = useId();
  const active = solutions[activeLanguage];

  // Tabs pattern: arrows and Home/End move between languages; only the selected tab is in the
  // Tab order.
  const keys = Object.keys(solutions).filter(key => LANGUAGES_MAP[solutions[key].language]);
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = keys.indexOf(activeLanguage);
    const moves: Record<string, number> = {
      ArrowRight: i + 1,
      ArrowLeft: i - 1,
      Home: 0,
      End: keys.length - 1,
    };
    if (!(e.key in moves)) return;
    e.preventDefault();
    const key = keys[(moves[e.key] + keys.length) % keys.length];
    setActiveLanguage(key);
    document.getElementById(`${id}-${key}`)?.focus();
  };

  return (
    <section className={showHeader ? 'mt-12' : 'not-prose my-6'}>
      {showHeader && (
        <h2 className="mb-4 border-t border-hairline pt-10 font-display text-[clamp(28px,3vw,40px)] leading-none text-fg italic">
          Solutions
        </h2>
      )}

      <div className="overflow-hidden rounded-lg border border-hairline bg-surface font-mono">
        <div
          role="tablist"
          aria-label="Solution language"
          className="flex overflow-x-auto border-b border-hairline bg-bg text-xs"
        >
          {Object.entries(solutions).map(([solutionKey, sol]) => {
            const languageInfo = LANGUAGES_MAP[sol.language];
            if (!languageInfo) {
              console.warn(`Language "${sol.language}" not found in LANGUAGES_MAP`);
              return null;
            }
            const selected = activeLanguage === solutionKey;

            return (
              <button
                key={solutionKey}
                role="tab"
                id={`${id}-${solutionKey}`}
                aria-selected={selected}
                aria-controls={`${id}-panel`}
                tabIndex={selected ? 0 : -1}
                onKeyDown={onTabKey}
                className="flex h-10 shrink-0 cursor-pointer items-center gap-2 border-t-2 border-r border-t-transparent border-r-hairline px-4 text-fg-2 transition-colors hover:text-fg focus-visible:outline-offset-[-2px] aria-selected:border-t-accent aria-selected:bg-surface aria-selected:text-fg"
                onClick={() => setActiveLanguage(solutionKey)}
              >
                <Image
                  src={assetPath(`/assets/img/lang/${sol.language}.svg`)}
                  alt=""
                  width={14}
                  height={14}
                  className={`size-3.5 ${selected ? '' : 'opacity-70 grayscale'}`}
                />
                {languageInfo.name}
              </button>
            );
          })}
        </div>

        {active && (
          <div
            role="tabpanel"
            id={`${id}-panel`}
            aria-labelledby={`${id}-${activeLanguage}`}
            tabIndex={0}
            className="focus-visible:outline-offset-[-2px]"
          >
            <SyntaxHighlighter
              language={LANGUAGES_MAP[active.language].extension}
              style={nightShiftCode}
              showLineNumbers
              lineNumberStyle={{
                // Prism gives line numbers the `comment` class; keep them upright.
                color: 'var(--text-3)',
                fontStyle: 'normal',
                minWidth: '2.5em',
                paddingRight: '1.25em',
              }}
              customStyle={{
                margin: 0,
                padding: '1rem 1.25rem',
                background: 'transparent',
                fontSize: '13px',
                lineHeight: 1.65,
                tabSize: 4,
              }}
            >
              {active.code}
            </SyntaxHighlighter>
          </div>
        )}
      </div>
    </section>
  );
}

export default SolutionTabs;
