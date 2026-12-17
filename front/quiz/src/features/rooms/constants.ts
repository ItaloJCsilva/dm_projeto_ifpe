export interface OptionPalette {
  background: string;
  pressed: string;
  text: string;
}

/** Paleta estilo Kahoot para as alternativas, alternando por posição. */
export const OPTION_PALETTE: OptionPalette[] = [
  { background: '#D32045', pressed: '#B01436', text: '#FFFFFF' },
  { background: '#1764C9', pressed: '#104FA6', text: '#FFFFFF' },
  { background: '#D18F00', pressed: '#AD7500', text: '#FFFFFF' },
  { background: '#218B16', pressed: '#176E0F', text: '#FFFFFF' },
  { background: '#7A3DB8', pressed: '#612D95', text: '#FFFFFF' },
  { background: '#0B7C8C', pressed: '#07606C', text: '#FFFFFF' },
];

export function getOptionPalette(index: number): OptionPalette {
  return OPTION_PALETTE[index % OPTION_PALETTE.length];
}

export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
