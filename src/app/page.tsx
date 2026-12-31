import Link from 'next/link';
import { ArrowRight, Code } from 'lucide-react';
import contentStats from '@/generated/content-stats.json';
import { categoryConfig, getConfig } from '@/config/categoryConfig';
import { ITopicCategory } from '@/types/topic';

export default function Home() {
  const categories = Object.keys(categoryConfig).map((categoryId: string) => {
    const conf = getConfig(categoryId as ITopicCategory);
    const display = conf.display;
    return {
      id: categoryId,
      title: conf.title,
      description: conf.description,
      icon: display?.icon ?? Code,
      path: `/topics/${categoryId}`,
      count: contentStats[categoryId as ITopicCategory],
      statsLabel: display?.statsLabel ?? 'Items',
    };
  });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <section className="pt-12 pb-10 sm:pt-20 sm:pb-14">
        <p className="kicker">Interview prep · {categories.length} categories</p>
        <h1 className="mt-4 max-w-5xl font-display text-[clamp(44px,7vw,104px)] leading-[.95] tracking-[-.015em] text-fg">
          Master Your Next <em className="text-accent">Tech Interview</em>
        </h1>
        <p className="mt-6 max-w-2xl font-text text-prose text-fg-2 sm:text-lg sm:leading-snug">
          Comprehensive preparation platform with curated problems, system design concepts, and
          behavioral interview strategies used by engineers at top tech companies.
        </p>
      </section>

      <section
        aria-label="Categories"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
      >
        {categories.map(category => {
          const Icon = category.icon;
          return (
            <Link
              key={category.id}
              href={category.path}
              data-cat={category.id}
              className="group relative flex flex-col rounded-lg border border-hairline bg-surface p-5 transition-colors hover:border-accent hover:bg-raised sm:min-h-64"
            >
              <span className="flex items-center justify-between">
                <span className="star lit" aria-hidden />
                <Icon
                  className="size-4 text-fg-3 transition-colors group-hover:text-accent"
                  aria-hidden
                />
              </span>
              <h2 className="mt-6 font-display text-xl leading-[1.05] text-fg">{category.title}</h2>
              <p className="mt-3 font-text text-base leading-snug text-fg-2">
                {category.description}
              </p>
              <span className="mt-auto flex items-end justify-between gap-2 pt-6">
                <span className="text-xs">
                  <span className="text-accent tabular-nums">{category.count}+</span>{' '}
                  <span className="text-fg-2">{category.statsLabel}</span>
                </span>
                <ArrowRight
                  className="size-4 text-fg-3 transition-[translate,color] group-hover:translate-x-0.5 group-hover:text-accent"
                  aria-hidden
                />
              </span>
            </Link>
          );
        })}
      </section>

      <footer className="mt-20 flex flex-wrap items-baseline justify-between gap-2 border-t border-hairline py-8 text-xs text-fg-2">
        <span className="text-fg">
          cracking<b className="font-medium text-accent">/</b>interview
        </span>
        <span>Empowering developers to succeed in technical interviews</span>
      </footer>
    </div>
  );
}
