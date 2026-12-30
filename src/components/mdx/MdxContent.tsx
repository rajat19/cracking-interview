// Server component: compiles MDX at build time so the HTML ships rendered content and the
// client never downloads the MDX compiler.
import { evaluate } from '@mdx-js/mdx';
import * as runtime from 'react/jsx-runtime';
import { MdxImage } from '@/components/mdx/MdxImage';
import { MdxCodeTabs } from '@/components/mdx/MdxCodeTabs';
import { MdxLink } from '@/components/mdx/MdxLink';
import { MdxCode } from '@/components/mdx/MdxCode';
import type { ISolutionEntry } from '@/types/topic';

const components = { MdxImage, MdxCodeTabs, MdxLink, img: MdxImage, code: MdxCode };

interface MdxContentProps {
  source: string;
  // The post's code files, keyed `<subfolder>_<ext>` by scripts/generate-content.ts
  solutions?: Record<string, ISolutionEntry>;
}

export async function MdxContent({ source, solutions = {} }: MdxContentProps) {
  const { default: Content } = await evaluate(source, runtime);

  // `<MdxCodeTabs path="<category>/code/<post>/<subfolder>" />` shows that subfolder's files.
  const CodeTabs = ({ path, langs }: { path: string; langs: string[] }) => {
    const subfolder = path.split('/code/')[1]?.split('/')[1];
    const picked = Object.fromEntries(
      Object.entries(solutions).filter(([key]) => !subfolder || key.startsWith(`${subfolder}_`))
    );
    return <MdxCodeTabs path={path} langs={langs} solutions={picked} />;
  };

  return (
    <div className="prose prose-slate max-w-none font-sans dark:prose-invert">
      <Content components={{ ...components, MdxCodeTabs: CodeTabs }} />
    </div>
  );
}
