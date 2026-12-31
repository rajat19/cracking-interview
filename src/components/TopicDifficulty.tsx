import { ITopicDifficulty } from '@/types/topic';
import { DIFFICULTY_LEVEL } from '@/config/difficulty';

interface TopicDifficultyProps {
  difficulty: ITopicDifficulty;
}

// Difficulty as stellar magnitude: lit pips plus the word, never colour alone.
const TopicDifficulty = ({ difficulty }: TopicDifficultyProps) => {
  if (difficulty === 'all' || !(difficulty in DIFFICULTY_LEVEL)) {
    return null;
  }
  const level = DIFFICULTY_LEVEL[difficulty];

  return (
    <span className="mag">
      {[1, 2, 3].map(i => (
        <i key={i} className={i <= level ? 'on' : ''} aria-hidden />
      ))}
      {difficulty}
    </span>
  );
};

export default TopicDifficulty;
