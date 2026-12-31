'use client';

import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ITopic } from '@/types/topic';
import Image from 'next/image';
import PLATFORMS from '@/config/platform';
import assetPath from '@/lib/assetPath';

interface PlatformLinksProps {
  topic: ITopic;
}

const PlatformLink = ({
  platform,
  topic,
}: {
  platform: (typeof PLATFORMS)[number];
  topic: ITopic;
}) => {
  const identifier = platform.identifier as keyof ITopic;
  const problemId = topic[identifier] as string;
  const url = `${platform.base}${problemId}${platform.suffix}`;

  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="chip">
      <Image
        src={assetPath(`/assets/img/platform/${platform.img}`)}
        alt=""
        width={12}
        height={12}
        className="size-3"
        onError={e => {
          // Fallback if image doesn't exist
          (e.target as HTMLImageElement).style.display = 'none';
        }}
      />
      {platform.name}
      <ArrowUpRight className="size-3" aria-hidden />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
};

export const PlatformLinks: React.FC<PlatformLinksProps> = ({ topic }) => {
  // Get available platforms for this topic
  const availablePlatforms = PLATFORMS.filter(platform => {
    const identifier = platform.identifier as keyof ITopic;
    return topic[identifier] && ['string', 'number'].includes(typeof topic[identifier]);
  });

  if (availablePlatforms.length === 0) {
    return null;
  }

  return (
    <section className="flex flex-col gap-2 sm:flex-row sm:items-baseline">
      <h2 className="kicker shrink-0 sm:w-36">Practice on</h2>
      <div className="flex flex-wrap gap-1.5">
        {availablePlatforms.map(platform => (
          <PlatformLink key={platform.identifier} platform={platform} topic={topic} />
        ))}
      </div>
    </section>
  );
};
