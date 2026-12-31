import { ITopicDifficulty } from '@/types/topic';

export const DIFFICULTIES: ITopicDifficulty[] = ['all', 'easy', 'medium', 'hard'];

// Magnitude: how many of the three pips are lit.
export const DIFFICULTY_LEVEL: Record<Exclude<ITopicDifficulty, 'all'>, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
};

export default DIFFICULTIES;
