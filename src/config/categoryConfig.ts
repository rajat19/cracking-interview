import { ITopicCategory } from '@/types/topic';
import { Brain, Code, Layers, Puzzle, Users } from 'lucide-react';

export interface CategoryFeatures {
  solutionTabs: boolean;
  mdxRenderer: boolean;
}

export interface CategoryDifficulty {
  enabled: boolean;
  levels: string[];
}

export interface CategoryNavigation {
  label: string;
  path: string;
}

export interface CategoryConfig {
  title: string;
  description: string;
  display?: {
    icon: React.ElementType;
    statsLabel: string;
  };
  features: CategoryFeatures;
  difficulty: CategoryDifficulty;
  navigation: CategoryNavigation;
}

export type CategoryConfigMap = Record<ITopicCategory, CategoryConfig>;

export const categoryConfig: CategoryConfigMap = {
  dsa: {
    title: 'Data Structures & Algorithms',
    description: 'Master coding interviews with comprehensive DSA topics',
    display: {
      icon: Code,
      statsLabel: 'Problems',
    },
    features: {
      solutionTabs: true,
      mdxRenderer: true,
    },
    difficulty: {
      enabled: true,
      levels: ['all', 'easy', 'medium', 'hard'],
    },
    navigation: {
      label: 'DSA',
      path: '/topics/dsa',
    },
  },
  'system-design': {
    title: 'System Design',
    description: 'Learn to design scalable systems and architectures',
    display: {
      icon: Brain,
      statsLabel: 'Designs',
    },
    features: {
      solutionTabs: false,
      mdxRenderer: true,
    },
    difficulty: {
      enabled: false,
      levels: [],
    },
    navigation: {
      label: 'System Design',
      path: '/topics/system-design',
    },
  },
  behavioral: {
    title: 'Behavioral',
    description: 'Prepare for behavioral interviews with proven frameworks',
    display: {
      icon: Users,
      statsLabel: 'Questions',
    },
    features: {
      solutionTabs: false,
      mdxRenderer: true,
    },
    difficulty: {
      enabled: false,
      levels: [],
    },
    navigation: {
      label: 'Behavioral',
      path: '/topics/behavioral',
    },
  },
  ood: {
    title: 'Object-Oriented Design',
    description: 'Master object-oriented design principles and patterns',
    display: {
      icon: Layers,
      statsLabel: 'Concepts',
    },
    features: {
      solutionTabs: false,
      mdxRenderer: true,
    },
    difficulty: {
      enabled: false,
      levels: [],
    },
    navigation: {
      label: 'OOD',
      path: '/topics/ood',
    },
  },
  'design-pattern': {
    title: 'Design Patterns',
    description: 'Master design patterns and their implementations',
    display: {
      icon: Puzzle,
      statsLabel: 'Patterns',
    },
    features: {
      solutionTabs: true,
      mdxRenderer: true,
    },
    difficulty: {
      enabled: true,
      levels: ['all', 'easy', 'medium', 'hard'],
    },
    navigation: {
      label: 'Design Patterns',
      path: '/topics/design-pattern',
    },
  },
};

// Utility functions
export function getConfig(categoryId: ITopicCategory): CategoryConfig {
  const config = categoryConfig[categoryId];
  if (!config) {
    throw new Error(`No configuration found for category: ${categoryId}`);
  }
  return config;
}

export function getFeatures(categoryId: ITopicCategory): CategoryFeatures {
  return getConfig(categoryId).features;
}

export function isFeatureEnabled(
  categoryId: ITopicCategory,
  feature: keyof CategoryFeatures
): boolean {
  return getConfig(categoryId).features[feature];
}

export function getName(categoryId: ITopicCategory): string {
  return getConfig(categoryId).title;
}

export function isDifficultyEnabled(categoryId: ITopicCategory): boolean {
  return getConfig(categoryId).difficulty.enabled;
}

export function getDifficultyLevels(categoryId: ITopicCategory): string[] {
  return getConfig(categoryId).difficulty.levels;
}

export function getNavigation(categoryId: ITopicCategory): CategoryNavigation {
  return getConfig(categoryId).navigation;
}
