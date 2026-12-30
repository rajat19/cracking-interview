// Builds docs/design/data/dsa.json from the real content. Run: node docs/design/extract-data.mjs
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const posts = join(root, 'src/content/dsa/posts');
const code = join(root, 'src/content/dsa/code');
const FEATURED = 'minimum-window-substring';

// Constellations, most specific first: a problem lives in the first one its tags hit.
const PATTERNS = [
  ['sliding-window', 'Sliding Window', ['sliding-window']],
  ['two-pointers', 'Two Pointers', ['two-pointers']],
  ['binary-search', 'Binary Search', ['binary-search']],
  ['backtracking', 'Backtracking', ['backtracking']],
  ['trie', 'Trie', ['trie']],
  ['heap', 'Heaps', ['heap', 'heap-priority-queue', 'quickselect']],
  ['linked-list', 'Linked Lists', ['linked-list']],
  ['tree', 'Trees', ['tree', 'binary-tree', 'binary-search-tree']],
  ['graph', 'Graphs', ['graph', 'topological-sort', 'union-find', 'breadth-first-search', 'depth-first-search']],
  ['dp', 'Dynamic Programming', ['dynamic-programming', 'memoization']],
  ['stack', 'Stacks & Queues', ['stack', 'monotonic-stack', 'queue']],
  ['bits', 'Bit Manipulation', ['bit-manipulation']],
  ['greedy', 'Greedy', ['greedy']],
  ['divide', 'Divide & Conquer', ['divide-and-conquer', 'merge-sort', 'recursion']],
  ['matrix', 'Matrix', ['matrix']],
  ['design', 'Design', ['design', 'iterator']],
  ['hashing', 'Hashing', ['hash-table', 'hash-function', 'counting', 'prefix-sum']],
  ['sorting', 'Sorting', ['sorting', 'bucket-sort']],
  ['math', 'Math', ['math', 'geometry', 'combinatorics', 'simulation', 'randomized']],
  ['string', 'Strings', ['string', 'strings', 'string-matching']],
  ['array', 'Arrays', ['array']],
];

function frontmatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return [{}, src];
  const fm = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([\w-]+):(.*)$/);
    if (!kv) continue;
    const v = kv[2].trim();
    fm[kv[1]] = v.startsWith('[') ? v.slice(1, -1).split(',').map(s => s.trim()).filter(Boolean) : v;
  }
  return [fm, m[2]];
}

// "O(n<sup>2</sup>)" -> "O(n^2)", "&#8730;" -> "√"
const plain = s => (s || '').replace(/<sup>([^<]*)<\/sup>/g, '^$1').replace(/&#8730;/g, '√').replace(/<[^>]+>/g, '');

const problems = readdirSync(posts)
  .filter(f => f.endsWith('.mdx'))
  .map(f => {
    const id = f.replace(/\.mdx$/, '');
    const [fm] = frontmatter(readFileSync(join(posts, f), 'utf8'));
    const tags = fm.tags || [];
    const pattern = (PATTERNS.find(([, , hits]) => tags.some(t => hits.includes(t))) || PATTERNS.at(-1))[0];
    return {
      id,
      title: fm.title || id,
      difficulty: fm.difficulty || 'medium',
      tags,
      pattern,
      companies: fm.companies || [],
      tc: plain(fm.tc),
      sc: plain(fm.sc),
      leetid: fm.leetid ? Number(fm.leetid) : null,
    };
  })
  .sort((a, b) => a.title.localeCompare(b.title));

const setsSrc = readFileSync(join(root, 'src/config/problem-sets/dsa.ts'), 'utf8');
const blindBlock = setsSrc.match(/id:\s*'blind-75'[\s\S]*?questions:\s*\[([\s\S]*?)\]/)[1];
const blind75 = [...blindBlock.matchAll(/'([^']+)'/g)].map(m => m[1]);

// Featured problem: statement, examples and code, split out of the MDX body.
const [, body] = frontmatter(readFileSync(join(posts, `${FEATURED}.mdx`), 'utf8'));
const sections = body.split(/\n---\n/);
const section = name => (sections.find(s => s.includes(`## ${name}`)) || '').replace(`## ${name}`, '').trim();
// Odd chunks between ``` fences are the example blocks; each line either starts a field or continues the last one.
const examples = section('Test Cases').split('```').filter((_, i) => i % 2).map(block => {
  const ex = {};
  let key;
  for (const line of block.split('\n')) {
    const f = line.match(/^(Input|Output|Explanation):(.*)$/);
    if (f) ex[(key = f[1].toLowerCase())] = f[2].trim();
    else if (key) ex[key] = `${ex[key]}\n${line}`.trim();
  }
  return ex;
});
const exts = { py: 'Python', java: 'Java', cpp: 'C++', c: 'C', kt: 'Kotlin' };
const featured = {
  id: FEATURED,
  statement: sections[0].trim(),
  explanation: section('How to Solve'),
  examples,
  code: Object.fromEntries(
    Object.keys(exts)
      .filter(ext => existsSync(join(code, FEATURED, `solution.${ext}`)))
      .map(ext => [ext, { label: exts[ext], src: readFileSync(join(code, FEATURED, `solution.${ext}`), 'utf8') }])
  ),
};

const out = {
  source: 'src/content/dsa/posts/*.mdx, src/config/problem-sets/dsa.ts',
  patterns: PATTERNS.map(([id, name]) => ({ id, name, count: problems.filter(p => p.pattern === id).length })).filter(p => p.count),
  problems,
  sets: { 'blind-75': blind75.filter(id => problems.some(p => p.id === id)) },
  featured,
};

mkdirSync(join(here, 'data'), { recursive: true });
writeFileSync(join(here, 'data/dsa.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`${problems.length} problems, ${out.patterns.length} patterns, ${out.sets['blind-75'].length}/${blind75.length} Blind 75, featured ${FEATURED}`);
console.log(out.patterns.map(p => `${p.name} ${p.count}`).join(' · '));
