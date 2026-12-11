// Small inline icons that stand in for the Hugeicons set the React Bits components were written
// with, so the site ships no icon library.
export const TICK = 'M5 12.5l4.5 4.5L19 7.5'
export const ARROW_RIGHT = 'M4 12h15M13 6l6 6-6 6'
export const ARROW_DOWN = 'M6 9l6 6 6-6'
export const SPARKLE = 'M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7Z'

export function Icon({ icon, size = 20, strokeWidth = 2 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={icon} />
    </svg>
  )
}
