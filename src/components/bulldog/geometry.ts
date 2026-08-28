/**
 * The bulldog, as numbers.
 *
 * Everything is expressed in a 200x200 viewBox so the dog can be drawn at any size by changing one
 * prop. The head block is the same proportion table `tools/generate-assets.js` uses for the app
 * icon (see its §Geometry comment) — scaled by `HEAD.size` and centred on `HEAD.cx/cy`, which is
 * what makes the launcher icon and the animal on the Home screen recognisably the same dog.
 *
 * Outfits are positioned against these numbers rather than against magic constants of their own,
 * so a hat lands on the head even after the head moves.
 */

export const VIEW_BOX = 200;

export const HEAD = {
  cx: 100,
  cy: 78,
  /** The `size` the icon's fraction table is multiplied by. */
  size: 110,
} as const;

/** Fraction of `HEAD.size`, measured from the head centre. Mirrors the icon generator. */
const f = {
  headX: 0.42,
  headTop: -0.3,
  headBottom: 0.3,
  headRadius: 0.22,
  earInner: 0.3,
  earOuter: 0.55,
  earTop: -0.34,
  earBottom: 0.08,
  earRadius: 0.11,
  muzzleX: 0.29,
  muzzleTop: 0.02,
  muzzleBottom: 0.35,
  muzzleRadius: 0.16,
  eyeX: 0.2,
  eyeY: -0.06,
  eyeR: 0.047,
  browOuterX: 0.28,
  browOuterY: -0.2,
  browInnerX: 0.12,
  browInnerY: -0.15,
  noseX: 0.09,
  noseTop: 0.055,
  noseBottom: 0.15,
  noseRadius: 0.045,
  mouthStem: 0.19,
  jowlX: 0.08,
  jowlR: 0.08,
  stroke: 0.026,
} as const;

const s = (fraction: number): number => HEAD.size * fraction;

/** Absolute head geometry in viewBox units. */
export const head = {
  left: HEAD.cx - s(f.headX),
  right: HEAD.cx + s(f.headX),
  top: HEAD.cy + s(f.headTop),
  bottom: HEAD.cy + s(f.headBottom),
  radius: s(f.headRadius),

  earInner: s(f.earInner),
  earOuter: s(f.earOuter),
  earTop: HEAD.cy + s(f.earTop),
  earBottom: HEAD.cy + s(f.earBottom),
  earRadius: s(f.earRadius),

  muzzleLeft: HEAD.cx - s(f.muzzleX),
  muzzleRight: HEAD.cx + s(f.muzzleX),
  muzzleTop: HEAD.cy + s(f.muzzleTop),
  muzzleBottom: HEAD.cy + s(f.muzzleBottom),
  muzzleRadius: s(f.muzzleRadius),

  eyeX: s(f.eyeX),
  eyeY: HEAD.cy + s(f.eyeY),
  eyeR: s(f.eyeR),

  browOuterX: s(f.browOuterX),
  browOuterY: HEAD.cy + s(f.browOuterY),
  browInnerX: s(f.browInnerX),
  browInnerY: HEAD.cy + s(f.browInnerY),

  noseX: s(f.noseX),
  noseTop: HEAD.cy + s(f.noseTop),
  noseBottom: HEAD.cy + s(f.noseBottom),
  noseRadius: s(f.noseRadius),

  mouthStem: HEAD.cy + s(f.mouthStem),
  jowlX: s(f.jowlX),
  jowlR: s(f.jowlR),

  stroke: s(f.stroke),
} as const;

/**
 * The sitting body.
 *
 * A bulldog sitting square is a wide, low trapezoid with the front legs dropped straight down. It
 * is drawn as one rounded rect plus two paws rather than as an outline, because a filled
 * silhouette survives being 64 px tall in a wardrobe preview and an outline does not.
 */
export const body = {
  left: 56,
  right: 144,
  top: 106,
  bottom: 186,
  radius: 40,

  pawY: 176,
  pawRx: 17,
  pawRy: 11,
  pawOffset: 28,

  /** Where a collar, bandana or bow sits — just under the jowls, on top of the chest. */
  neckY: 116,
  neckHalfWidth: 34,
} as const;

/** Where a held toy sits: beside the right paw, on the floor line. */
export const held = { x: 158, y: 172 } as const;

/** The floor the dog sits on, used by the rug and by the shadow under it. */
export const floor = { y: 186, halfWidth: 76 } as const;
