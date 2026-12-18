// Level definitions for Velvet Paw: tile maps, guard patrol routes, cameras.
// Map legend: # wall, C display case (cover), T plant (soft cover, slows
// detection), P player start, E exit door, * gem, . floor.
export const TILE = 40;
export const COLS = 24;
export const ROWS = 15;

export const LEVELS = [
  {
    name: "Gallery of First Light",
    subtitle: "Two sleepy guards. Learn the cones.",
    quota: 3,
    map: [
      "########################",
      "#P....#......*.....#...#",
      "#.....#..CC........#.*.#",
      "#..T..#..CC...##...#...#",
      "#.....#.......##...##.##",
      "#..*.......T.......#...#",
      "####.#####.#####...#.#.#",
      "#......#.......#...#.#.#",
      "#.CC...#..*....#.*.#...#",
      "#.CC...#####.###.#####.#",
      "#......#.....#.........#",
      "#..T...#..C..#..CC..T..#",
      "#......#..C..#..CC.....#",
      "#.*....#.....#......*.E#",
      "########################",
    ],
    guards: [
      { path: [[8, 1], [16, 1]], speed: 52, pause: 1.1 },
      { path: [[15, 10], [21, 10], [21, 13], [15, 13]], speed: 48, pause: 1.4 },
    ],
    cameras: [],
  },
  {
    name: "The Sapphire Wing",
    subtitle: "Cameras sweep the hall. Pebbles are your friends.",
    quota: 4,
    map: [
      "########################",
      "#P...#.....*....#.....*#",
      "#....#..CC......#..CC..#",
      "#.T..#..CC..##..#..CC..#",
      "#....###....##..###....#",
      "#..*....T.......T...*..#",
      "###.######.####.######.#",
      "#......#......#......#.#",
      "#.CC...#..*...#..CC..#.#",
      "#.CC...#......#..CC..#.#",
      "#......####.#######..#.#",
      "#..T.............#...#.#",
      "#....CC....#..*..#.*.#.#",
      "#.*..CC....#.....#..TE.#",
      "########################",
    ],
    guards: [
      { path: [[7, 1], [14, 1]], speed: 58, pause: 0.9 },
      { path: [[1, 7], [1, 12]], speed: 56, pause: 0.8 },
      { path: [[12, 12], [16, 12], [16, 13], [12, 13]], speed: 60, pause: 0.7 },
    ],
    cameras: [
      { x: 11, y: 6, base: Math.PI / 2, sweep: 0.85, speed: 0.55 },
      { x: 18, y: 1, base: Math.PI / 2, sweep: 0.7, speed: 0.7 },
    ],
  },
  {
    name: "Vault of the Sunken Crown",
    subtitle: "Four guards, two cameras, one crown. Stay a shadow.",
    quota: 5,
    map: [
      "########################",
      "#P..#......*....#.....*#",
      "#...#..CC.......#..CC..#",
      "#.T.#..CC..###..#..CC..#",
      "#...###....#....###....#",
      "#..*...T...#..T.....*..#",
      "##.#####.###.#####.###.#",
      "#.....#......*.....#...#",
      "#.CC..#..CC....CC..#.*.#",
      "#.CC..#..CC....CC..#...#",
      "#.....####..#######.##.#",
      "#..T......#......#.....#",
      "#...CC....#..*...#..CC.#",
      "#*..CC....#......#.*.TE#",
      "########################",
    ],
    guards: [
      { path: [[6, 1], [14, 1]], speed: 64, pause: 0.7 },
      { path: [[17, 5], [21, 5]], speed: 62, pause: 0.8 },
      { path: [[1, 7], [1, 13]], speed: 60, pause: 0.6 },
      { path: [[12, 11], [15, 11], [15, 13], [12, 13]], speed: 66, pause: 0.5 },
    ],
    cameras: [
      { x: 11, y: 6, base: Math.PI / 2, sweep: 0.95, speed: 0.75 },
      { x: 6, y: 10, base: -Math.PI / 2, sweep: 0.8, speed: 0.65 },
    ],
  },
];
