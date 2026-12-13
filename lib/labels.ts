// Lightweight 3D → screen labels.
// The 3D scene registers invisible anchors; one regular DOM layer (outside the canvas)
// renders the label content. Each frame we project anchors to screen and move the divs.
// This replaces drei <Html> (one React root per label), which caused unmount errors.
import type { Object3D } from 'three';

export type AnchorEntry = { obj: Object3D; opacity: () => number };

export const anchors = new Map<string, AnchorEntry>();
export const labelEls = new Map<string, HTMLElement>();
