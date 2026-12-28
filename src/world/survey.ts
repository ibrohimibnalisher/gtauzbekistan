import type { Facade } from './textures';

/** How a building looks from the street: a point inside its outline, the kind of front, the colour of its walls and, where the map is wrong, its height. */
export type Seen = [x: number, z: number, look: Facade, wall: number, height?: number];
/**
 * Buildings compared with the real ones, street by street. The map knows where they stand; what they look like was
 * looked at in street panoramas and is written here in our own words. No picture is part of the game.
 */
export const SURVEY: readonly Seen[] = [
  // Around the square of Amir Temur
  [-665.5, -748.2, 'ribs', 0xeef0f1], [-587.7, -720.7, 'ribs', 0xeef0f1], [-104.6, -163.5, 'arcade', 0xf3dfae, 15], [-177.4, 98.8, 'arcade', 0xf4e4c0], [118.9, -128.5, 'arcade', 0xf6d99a, 11.5],
  // Amir Temur avenue, north
  [78.9, -320.6, 'plaster', 0xe9e2d2], [103.9, -320.7, 'ribs', 0xf4f3ee, 19], [35.6, -335.4, 'plaster', 0xf3dfae, 9.5], [8.7, -577.1, 'blue', 0xd6dcda], [33, -586.3, 'white', 0xe9e4d8],
  [147.1, -710.3, 'ribs', 0xb9bdbd, 24], [158, -655.4, 'shop', 0xd8cfbf], [166.5, -661.5, 'blue', 0xe2d8c4, 26], [170.1, -664.1, 'plaster', 0xe2d8c4], [238.3, -636.2, 'blue', 0xe6ddca, 22], [268.4, -641.8, 'blue', 0xe6ddca, 22],
  [112.4, -887.6, 'plaster', 0xf0c9a4, 14], [87.4, -821.1, 'ribs', 0xf2f3f1], [307.7, -1054, 'blue', 0x9fb3bf], [283.2, -1214.4, 'blue', 0x8fa3ad],
  // Amir Temur avenue, south
  [-7.9, 387.1, 'white', 0xffffff], [-89, 380.7, 'blue', 0xeceae2, 21],
  // Mustaqillik avenue
  [290.6, -202.4, 'ribs', 0xeeeeea], [764.2, -385.9, 'panel', 0xf1eee4], [804.5, -409.2, 'panel', 0xf1eee4],
  // Shahrisabz street
  [591, 265.6, 'panel', 0xe9c9b2], [284.2, 644.3, 'blue', 0xc9d6de], [328.1, 661.8, 'blue', 0xc9d6de], [301.1, 666.3, 'ribs', 0xb7b5ae], [380.4, 381.8, 'panel', 0xf2f3f4], [363.1, 351.7, 'plaster', 0xe3d6bd], [319.2, 330.7, 'plaster', 0xe3d6bd], [370.9, -595.7, 'ribs', 0xf8f8f6, 14],
  // Sodiq Azimov and Mahtumquli streets
  [797.6, 763.4, 'plaster', 0xf3e3b0], [1067.5, 205.9, 'panel', 0xd8d2c4, 17], [887.4, 373.4, 'brick', 0xd9b99a], [810.8, 237.6, 'plaster', 0xf2e2b8],
  // Alisher Navoiy street
  [-279.2, -788.4, 'blue', 0xf4f1e8], [-251.9, -851.4, 'panel', 0xf4f3ee, 25], [-119.9, -626, 'blue', 0xf5f6f4, 30], [-633, -923.7, 'ribs', 0xf3ecd9], [-494.5, -853.8, 'plaster', 0xf4e3b4], [-460.7, -859.4, 'plaster', 0xf4e3b4], [-458.6, -884, 'plaster', 0xf2dcb0],
  // Islom Karimov and Sharof Rashidov
  [-266.5, 474, 'plaster', 0xf0e2b6, 13], [-623.5, 368.1, 'white', 0xf0ebdd], [-647.2, 241, 'plaster', 0xf0d8c0], [-651.1, 225.5, 'plaster', 0xf0d8c0], [-385.1, 479.6, 'arcade', 0xf7e2b0, 8], [-985.2, 161.6, 'brick', 0xf3dfb4, 17], [-1115.1, 309.4, 'panel', 0xc9c6bd],
  // Tashkent City, the houses beside Nest One
  [-2241.7, -92.8, 'panel', 0xcfcdc7], [-2383, -91.9, 'panel', 0xcfcdc7], [-2257.3, -124.8, 'panel', 0xcfcdc7], [-2401.3, -124.1, 'panel', 0xd6d3cc],
  // Round the square of Drujba
  [-3486, 2.9, 'panel', 0xe6d9b4], [-3449.7, 52.5, 'plaster', 0xd9d2c4],
];
