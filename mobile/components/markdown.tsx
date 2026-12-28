import { Fragment, useMemo, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { Renderer, useMarkdown, type MarkedStyles } from 'react-native-marked';
import colors from '@/lib/colors.json';
import { API_URL } from '@/lib/config';
import { RCell } from './r-cell';
import { MONO, Text } from './ui';

/** ```r blocks become runnable cells; other blocks are data or output, shown as plain text. */
class BookRenderer extends Renderer {
  readonly blockLabel: string;

  constructor(blockLabel: string) {
    super();
    this.blockLabel = blockLabel;
  }

  code(text: string, language?: string): ReactNode {
    if (language?.toLowerCase() === 'r') return <RCell key={this.getKey()} code={text} />;
    return (
      <View key={this.getKey()} className="my-3 overflow-hidden rounded-xl border border-line">
        <Text className="border-b border-line bg-paper px-3 py-1.5 font-poppins-semibold text-xs text-muted">{this.blockLabel}</Text>
        <ScrollView horizontal className="bg-white" contentContainerClassName="px-3 py-2">
          <Text selectable className="text-[13px] leading-5" style={{ fontFamily: MONO }}>{text}</Text>
        </ScrollView>
      </View>
    );
  }
}

// Custom fonts carry their own weight, so headings and bold text switch family instead of fontWeight.
const heading = { fontFamily: 'Poppins-SemiBold', fontWeight: 'normal', color: colors.ink } as const;
const STYLES: MarkedStyles = {
  text: { fontFamily: 'Poppins-Regular', fontSize: 16, lineHeight: 26, color: colors.ink },
  strong: { fontFamily: 'Poppins-SemiBold', fontWeight: 'normal' },
  link: { color: colors.teal },
  codespan: { fontFamily: MONO, fontStyle: 'normal', fontWeight: 'normal', color: colors['teal-dark'], backgroundColor: colors['mint-soft'] },
  h1: { ...heading, fontSize: 24 },
  h2: { ...heading, fontSize: 21 },
  h3: { ...heading, fontSize: 18 },
  h4: { ...heading, fontSize: 16 },
};
const THEME = { colors: { text: colors.ink, link: colors.teal, code: colors.paper, border: colors.line } };

/** `blockLabel` names non-R code blocks: data or output in the book, or plain text in a tutor answer. */
export function Markdown({ text, blockLabel = 'Dari buku' }: { text: string; blockLabel?: string }) {
  const renderer = useMemo(() => new BookRenderer(blockLabel), [blockLabel]);
  const elements = useMarkdown(text, { renderer, styles: STYLES, theme: THEME, baseUrl: API_URL });
  return <View>{elements.map((element, index) => <Fragment key={index}>{element}</Fragment>)}</View>;
}
