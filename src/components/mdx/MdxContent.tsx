// Server component: compiles MDX at build time so the HTML ships rendered content and the
// client never downloads the MDX compiler.
import { evaluate } from '@mdx-js/mdx';
import * as runtime from 'react/jsx-runtime';
import { MdxImage } from '@/components/mdx/MdxImage';
import { MdxCodeTabs } from '@/components/mdx/MdxCodeTabs';
import { MdxLink } from '@/components/mdx/MdxLink';
import { MdxCode } from '@/components/mdx/MdxCode';

const components = { MdxImage, MdxCodeTabs, MdxLink, img: MdxImage, code: MdxCode };

export async function MdxContent({ source }: { source: string }) {
  const { default: Content } = await evaluate(source, runtime);
  return (
    <div className="prose prose-slate max-w-none font-sans dark:prose-invert">
      <Content components={components} />
    </div>
  );
}
