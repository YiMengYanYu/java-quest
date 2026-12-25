import { createTheme, type MantineColorsTuple } from '@mantine/core';

const quest: MantineColorsTuple = [
  '#f1efff',
  '#e2deff',
  '#c7beff',
  '#aa9cff',
  '#907dff',
  '#7d6bff',
  '#6553f6',
  '#5443df',
  '#4637c4',
  '#3a2da4',
];

const gold: MantineColorsTuple = [
  '#fff9e6',
  '#fff0c2',
  '#ffe08a',
  '#ffcd4d',
  '#ffbb24',
  '#f4a90b',
  '#d88c00',
  '#b06d00',
  '#8a5500',
  '#6d4300',
];

export const theme = createTheme({
  primaryColor: 'quest',
  primaryShade: { light: 6, dark: 5 },
  defaultRadius: 'lg',
  fontFamily:
    '"Space Grotesk", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif',
  fontFamilyMonospace: '"JetBrains Mono", "SFMono-Regular", Consolas, "Liberation Mono", monospace',
  headings: {
    fontFamily:
      '"Space Grotesk", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif',
    fontWeight: '700',
  },
  colors: { quest, gold },
});
