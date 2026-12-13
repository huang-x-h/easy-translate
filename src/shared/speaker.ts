/**
 * The little speaker button that plays a word's pronunciation.
 *
 * It is rendered in three places (the selection popup, the vocabulary
 * list, and the review card), and each of them used to carry its own
 * copy of the icon markup. Keeping it here means the icon, the label
 * and the click wiring stay in sync.
 */

export interface SpeakerButtonOptions {
  /** CSS class for the button itself. */
  className: string;
  /** Optional element id. */
  id?: string;
  /** Icon size in pixels. */
  iconSize?: number;
  /** Tooltip text. */
  title?: string;
  /** Called when the user clicks the button. */
  onClick?: (event: MouseEvent) => void;
}

const SPEAKER_ICON = (size: number) => `
  <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor"/>
    <path d="M16 8.5c1.2 1 2 2.1 2 3.5s-.8 2.6-2 3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
  </svg>
`.trim();

/** Build the speaker button as a DOM element. */
export function createSpeakerButton(options: SpeakerButtonOptions): HTMLButtonElement {
  const { className, id, iconSize = 12, title = '播放发音', onClick } = options;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  if (id) button.id = id;
  button.title = title;
  button.setAttribute('aria-label', 'Play pronunciation');
  button.innerHTML = SPEAKER_ICON(iconSize);
  if (onClick) button.addEventListener('click', onClick);
  return button;
}

/** The same button, rendered as an HTML string (for innerHTML-based UIs). */
export function speakerButtonHtml(options: SpeakerButtonOptions): string {
  const { className, id, iconSize = 12, title = '播放发音' } = options;
  const idAttr = id ? ` id="${id}"` : '';
  return `<button type="button"${idAttr} class="${className}" title="${title}" aria-label="Play pronunciation">${SPEAKER_ICON(iconSize)}</button>`;
}
