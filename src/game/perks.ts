// Knacks: small standing habits the hero learns at a rest stop, one at each. Every number a knack uses is in this table.

export interface Knack {
  name: string;
  blurb: string;
  /** How strong it is: a share, a multiplier or a count, as its blurb says. */
  n: number;
  tint: number;
}

export const KNACKS: Record<string, Knack> = {
  harvest: { name: 'Harvest', blurb: 'A kill with the blade gives back 4% of your life.', n: 0.04, tint: 0xff6a5a },
  quick: { name: 'Quick Hands', blurb: 'Bow, gun and sigil are ready again 30% sooner.', n: 1.3, tint: 0xb48cff },
  hide: { name: 'Thick Hide', blurb: 'Every wound is 15% lighter.', n: 0.85, tint: 0x7dffb0 },
  fuse: { name: 'Long Fuse', blurb: 'Bleeding, poison and burning last half again as long.', n: 1.5, tint: 0xffa040 },
  first: { name: 'First Blood', blurb: 'A blow on a foe that is still unhurt does 50% more.', n: 1.5, tint: 0xff6a5a },
  draught: { name: 'Deep Draught', blurb: 'One more flask, and each draught heals 30% more.', n: 1.3, tint: 0x7dffb0 },
  magpie: { name: 'Magpie', blurb: 'Foes drop 35% more embers.', n: 1.35, tint: 0xffc070 },
  cornered: { name: 'Cornered', blurb: 'Under a third of your life, your blows do 30% more.', n: 1.3, tint: 0xb48cff },
};
/** Life share under which Cornered counts. */
export const CORNERED_AT = 1 / 3;
