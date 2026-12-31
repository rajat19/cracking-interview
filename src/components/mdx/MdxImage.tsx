'use client';

import { useState } from 'react';
import Image from 'next/image';
import Zoom from 'react-medium-image-zoom';
import 'react-medium-image-zoom/dist/styles.css';
import assetPath from '@/lib/assetPath';

interface MdxImageProps {
  src: string;
  alt: string;
}

export function MdxImage({ src, alt }: MdxImageProps) {
  const [imageError, setImageError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const imageSrc = /^(https?:)?\/\//.test(src) ? src : assetPath(`/assets/img/${src}`);

  const handleImageLoad = () => {
    setIsLoading(false);
  };

  const handleImageError = () => {
    setImageError(true);
    setIsLoading(false);
  };

  if (imageError) {
    return (
      <div className="not-prose my-6 rounded-lg border border-danger/40 p-4 font-mono text-xs">
        <p className="text-danger">Failed to load image: {src}</p>
        <p className="mt-1 text-fg-2">Expected path: /assets/img/{src}</p>
      </div>
    );
  }

  return (
    // Diagrams are often transparent PNGs drawn for white paper, so they sit on a paper plate.
    <figure className="my-8">
      <div className="relative">
        {isLoading && (
          <div className="absolute inset-0 animate-pulse rounded-lg bg-raised" aria-hidden />
        )}
        <Zoom>
          <Image
            src={imageSrc}
            alt={alt ?? 'Image'}
            width={400}
            height={300}
            className="mx-auto h-auto max-w-full rounded-lg border border-hairline bg-[#fffdf8]"
            onLoad={handleImageLoad}
            onError={handleImageError}
          />
        </Zoom>
      </div>
    </figure>
  );
}
