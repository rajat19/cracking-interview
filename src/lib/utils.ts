import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Canonical URL of a problem page (without basePath; next/link and router add it).
export const topicPath = (category: string, id: string) => `/topics/${category}/${id}/`;
