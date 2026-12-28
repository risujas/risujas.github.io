// S start   # tile   ~ cracked tile (falls once you leave it)
// O open hole   X hole with a lid (opens only for the cube's orange side)   . nothing
export const LEVELS = [
  { map: ['S##O'], hint: 'start' },
  { map: ['S##..', '..#..', '..##O'] },
  { map: ['S#X'], hint: 'lid' },
  { map: ['#..', 'X##', '.S#'] },
  { map: ['#S#', '#X#', '.#.'] },
  { map: ['#X#.', 'S.##', '..##'] },
  { map: ['####', 'X.##', 'S.##'] },
  { map: ['SX.', '~#~', '#~#'], hint: 'cracked' },
  { map: ['XS##', '..~#', '.~~~'] },
  { map: ['..~~', '~.~#', 'SX##'] },
  { map: ['S#~#', 'X~.~', '.#~~', '.~~#'] },
  { map: ['.#~~', '~S~~', '~.##', 'X.#~'] },
];

export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

// Where the orange side points after a roll. Axes: x right, y up, z towards the player.
export function turn([x, y, z], dir) {
  if (dir === 'right') return [y, -x, z];
  if (dir === 'left') return [-y, x, z];
  if (dir === 'down') return [x, -z, y];
  return [x, z, -y];
}

export function parse(map) {
  const cells = new Map();
  let start;
  map.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '.') return;
    cells.set(`${x},${y}`, c);
    if (c === 'S') start = { x, y, side: [0, 1, 0], gone: [] };
  }));
  return { cells, start };
}

export function isWin(cells, s) {
  const c = cells.get(`${s.x},${s.y}`);
  return c === 'O' || (c === 'X' && s.side[1] === -1);
}

// The state after a roll, or null when there is nothing to roll onto.
export function step(cells, s, dir) {
  const [dx, dy] = DIRS[dir];
  const from = `${s.x},${s.y}`, to = `${s.x + dx},${s.y + dy}`;
  if (!cells.has(to) || s.gone.includes(to)) return null;
  const gone = cells.get(from) === '~' ? [...s.gone, from].sort() : s.gone;
  return { x: s.x + dx, y: s.y + dy, side: turn(s.side, dir), gone };
}

// Shortest way to win from a state, as a list of directions, or null when there is none.
export function solve(cells, from) {
  const key = s => `${s.x},${s.y}|${s.side}|${s.gone.join(';')}`;
  const seen = new Set([key(from)]);
  let edge = [{ s: from, path: [] }];
  while (edge.length) {
    const next = [];
    for (const { s, path } of edge) {
      if (isWin(cells, s)) return path;
      for (const d in DIRS) {
        const t = step(cells, s, d);
        if (!t || seen.has(key(t))) continue;
        seen.add(key(t));
        next.push({ s: t, path: [...path, d] });
      }
    }
    edge = next;
  }
  return null;
}
