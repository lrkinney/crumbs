/**
 * Photos and clips that steps can share, keyed by the `media` id on a step. A clip is a short, silent, looping video.
 * Until `src` is set the step shows a labelled placeholder where it will play.
 * To add one: put the file in `public/step-media/` and set `src: '/step-media/<name>.mp4'` (MP4/H.264, about 4:3, 6–10 s, keep it small, a few MB at most).
 */
export interface StepMedia { kind: 'video' | 'photo'; label: string; src?: string }

export const stepMedia: Record<string, StepMedia> = {
  // Garlic is in 17 of the 32 recipes, so this one clip covers more steps than any other.
  'mince-garlic': { kind: 'video', label: 'How to mince garlic', src: '/step-media/mince-garlic.mp4' },
};
