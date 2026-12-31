'use client';

import { ITopicDifficulty } from '@/types/topic';
import DIFFICULTIES from '@/config/difficulty';

interface DifficultyFilterProps {
  difficultyFilter: ITopicDifficulty;
  onChangeDifficulty: (value: ITopicDifficulty) => void;
}

// Segmented control; the selected level fills with the category accent, never a traffic-light colour.
const DifficultyFilter = ({ difficultyFilter, onChangeDifficulty }: DifficultyFilterProps) => (
  <div className="flex" role="group" aria-label="Difficulty">
    {DIFFICULTIES.map(difficulty => (
      <button
        key={difficulty}
        type="button"
        aria-pressed={difficultyFilter === difficulty}
        onClick={() => onChangeDifficulty(difficulty)}
        className="-ml-px h-8 flex-1 cursor-pointer border border-hairline-strong bg-raised px-2 font-mono text-2xs tracking-[.1em] text-fg-2 uppercase transition-colors first:ml-0 first:rounded-l-md last:rounded-r-md hover:text-fg focus-visible:relative focus-visible:z-10 aria-pressed:relative aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-on-accent"
      >
        {difficulty}
      </button>
    ))}
  </div>
);

export default DifficultyFilter;
