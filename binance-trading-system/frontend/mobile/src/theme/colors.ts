export const colors = {
  bgPrimary: '#0B0E11',
  bgSecondary: '#1E2329',
  bgTertiary: '#2B3139',
  border: '#2B3139',
  textPrimary: '#EAECEF',
  textSecondary: '#848E9C',
  green: '#0ECB81',
  red: '#F6465D',
  yellow: '#F0B90B',
  blue: '#1E90FF',
} as const;

export type ColorKey = keyof typeof colors;