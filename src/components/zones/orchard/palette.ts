/** The orchard is drier and sunnier than the lawn. Soil, wood and stone come from the shared TONES. */
export const HILL = {
  sky: { base: '#dfe3c9', pale: '#ebe8d0' },
  ridge: { far: '#cdd6b9', middle: '#bccaa2', near: '#adbf8d', trees: '#97ae79', field: '#c9d0a6' },
  grass: {
    straw: '#ded6a4',
    pale: '#ccce96',
    light: '#bcc585',
    base: '#adba78',
    shade: '#9cad6c',
    deep: '#85995c',
    dark: '#6e844d',
  },
  crown: { pale: '#c0cd8b', light: '#a3b970', base: '#86a05a', shade: '#6d894c', deep: '#577341' },
  fruit: { light: '#efc07a', base: '#dc9a58', shade: '#c17a48', leaf: '#7d9653' },
  petal: { cream: '#f3ecd2', butter: '#ecd58c' },
} as const
