'use strict';
// Browser entry for the level generator. The scripts under ./scripts are the level kit's, unchanged:
//   arch.js    designs the rooms (cells, halls, towers, ramparts)      -> tools/build-rooms.mjs bakes them to JSON
//   themes.js  strings them into a level style and walks the result with the hero's jump
//   mobs.js    the enemy placement, re-run by the game with its own roster
const { generate, checkLevel, THEMES, SIZES } = require('./scripts/themes');
const { place } = require('./scripts/mobs');
const { Rand } = require('./scripts/rng');
module.exports = { generate, checkLevel, THEMES, SIZES, placeMobs: place, Rand };
