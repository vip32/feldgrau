/** @file Defines control and building icons on a shared 24-unit SVG grid. */

const paths = {
  dusk: 'M2 17H22M5 21H19M6 17A6 6 0 0 1 18 17M12 3V7M2 8L5 11M22 8L19 11',
  afternoon: 'M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12ZM12 1V5M12 19V23M1 12H5M19 12H23M4 4L7 7M17 17L20 20M4 20L7 17M17 7L20 4',
  freeze: 'M7 4H9V20H7ZM15 4H17V20H15Z',
  resume: 'M7 4L20 12L7 20Z',
  left: 'M15 5L8 12L15 19',
  right: 'M9 5L16 12L9 19',
  plus: 'M4 12H20M12 4V20',
  minus: 'M4 12H20',
  turn: 'M3 3V10H10M3.3 9.5A9 9 0 1 1 4.7 17.4',
  home: 'M12 1V7M12 17V23M1 12H7M17 12H23M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12M11 12H13',
  camera: 'M2 7H7L9 4H15L17 7H22V20H2ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13',
  help: 'M7 8A5 5 0 1 1 14 12Q12 13 12 16M12 19V21',
  close: 'M5 5L19 19M19 5L5 19',
  workshop: 'M2 21V10L12 4L22 10V21ZM7 21V12H17V21M7 15H17M7 18H17M17 7V2H20V9',
  store: 'M2 10L12 3L22 10V21H2ZM6 21V11H18V21M6 11L18 21M6 21L18 11',
  depot: 'M2 21V8L8 3V8L15 3V8L22 3V21ZM5 13H9M11 13H15M17 13H20M5 17H9M11 17H15M17 17H20',
  tower: 'M4 6L12 2L20 6V13H4ZM4 6H20M7 13L5 22M17 13L19 22M6 21L17 13M18 21L7 13M4 10H20',
}

/**
 * Return inline SVG markup for the named icon in the surrounding text color.
 * The icon is decorative, so the enclosing control supplies its accessible name.
 */
export function icon(name: keyof typeof paths) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
}
