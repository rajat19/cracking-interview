// Build-time only: reads src/content and src/generated from disk. Never import from client code.
import fs from 'node:fs';
import path from 'node:path';
import fm from 'front-matter';
import type { ISolutionEntry, ITopic, ITopicCategory, ITopicList } from '@/types/topic';
import config from '@/config';
import { categoryConfig } from '@/config/categoryConfig';

export const CATEGORIES = Object.keys(categoryConfig) as ITopicCategory[];

interface FrontmatterData {
  title?: string;
  difficulty?: string;
  tc?: string;
  sc?: string;
  description?: string;
  tags?: string[];
  [key: string]: unknown;
}

const root = process.cwd();
const readJson = <T>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf8'));

const createExcerpt = (markdown: string, maxLength = 200): string => {
  const text = markdown
    .replace(/```[\s\S]*?```/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_`>-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > maxLength ? text.slice(0, maxLength - 1) + '…' : text;
};

const getDifficulty = (category: ITopicCategory, value?: string): ITopic['difficulty'] => {
  if (!config.showDifficulty(category) || !value) return 'medium';
  const diff = value.toLowerCase();
  return diff === 'easy' || diff === 'hard' ? diff : 'medium';
};

// Sidebar/list data: only the fields ITopicList needs, from the generated index.
export const loadTopicsList = (category: ITopicCategory): ITopicList[] =>
  readJson<ITopicList[]>(path.join(root, 'src/generated', `${category}-index.json`)).map(
    ({ id, title, difficulty, timeComplexity, spaceComplexity, companies, tags }) => ({
      id,
      title,
      difficulty,
      timeComplexity,
      spaceComplexity,
      companies,
      tags,
    })
  );

// Full topic (frontmatter, MDX body, solutions) for one problem page.
export const loadTopic = (category: ITopicCategory, topicId: string): ITopic | null => {
  const file = path.join(root, 'src/content', category, 'posts', `${topicId}.mdx`);
  if (!fs.existsSync(file)) return null;

  const { attributes, body } = fm<FrontmatterData>(fs.readFileSync(file, 'utf8'));
  const topic: ITopic = {
    id: topicId,
    ...attributes,
    title: attributes.title || topicId,
    difficulty: getDifficulty(category, attributes.difficulty),
    timeComplexity: attributes.tc,
    spaceComplexity: attributes.sc,
    description: attributes.description || createExcerpt(body),
    content: body.trim(),
    tags: Array.isArray(attributes.tags) ? attributes.tags : undefined,
  };

  const solutionsFile = path.join(root, 'src/generated/solutions', category, `${topicId}.json`);
  if (config.hasSolutions(category) && fs.existsSync(solutionsFile)) {
    topic.solutions = readJson<Record<string, ISolutionEntry>>(solutionsFile);
  }
  return topic;
};
