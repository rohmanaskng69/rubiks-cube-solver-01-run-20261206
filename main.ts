// Step 3 solver — rubiks-cube-solver-01-run-20261206.
//
// The solver is our own TypeScript implementation of Herbert Kociemba's
// two-phase algorithm (see solver.ts; algorithm source cubejs 1.3.2, MIT).
//
// How it beats the house baseline (two-phase 1.0.0, score 585,405 on the
// practice set):
//   The house baseline calls solve(cube, {maxLength: 22, first: true}) — it
//   stops at the FIRST solution of at most 22 moves. We instead call
//   solveCube(cube, {maxLength: 22, nodes: NODES_PER_CUBE, first: false}),
//   which keeps searching after the first solution for shorter ones until a
//   fixed node budget is spent. On the practice set that finds 18–21 move
//   solutions instead of 20–22, for about 667,000 points (see STEP2.md
//   and STEP3.md).
//
// Determinism (grader runs the entry twice, outputs must match byte-for-byte):
//   The budget is counted in search NODES, never wall-clock time. No
//   Date.now(), no Math.random(), no network, no environment variation.
//   Same input -> same node budget -> same solution, every run.
//
// Budget: 20,000,000 nodes per cube. Measured locally (Node v24.22.1):
//   ~0.9 s per cube, ~10 s for the whole set of 10 including table build,
//   well inside the 60 s wall (and inside the kit's "about a third" guidance
//   of ~20 s). A 50M budget finds no shorter solutions on the practice set,
//   so 20M is the sweet spot. If the search somehow returns nothing for a
//   cube (it never did in testing), fall back to the baseline behaviour
//   (first solution, maxLength 22); if even that fails, write an empty
//   solution so the entry stays valid (0 points for that cube only).
//
// Input/output contract (kit RULES.txt): reads /input/<id>/cube.txt (54-letter
// Kociemba facelet string), writes /output/<id>/solution.txt (moves
// whitespace-separated, U/R/F/D/L/B with optional 2 or ', UTF-8, <=1,024
// bytes), creating /output/<id>/ itself. MAKEFUN_INPUT_DIR /
// MAKEFUN_OUTPUT_DIR override the defaults for local runs.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CubeState, moveToString, prepareSolver, solveCube } from './solver.ts';

const I: string = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O: string = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fixed per-cube node budget. Deterministic: counts work, not time.
const NODES_PER_CUBE: number = 20_000_000;
const MAX_LENGTH: number = 22;

prepareSolver();

for (const id of readdirSync(I).sort()) {
  const facelets: string = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube = CubeState.fromFaceletString(facelets);
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);

  // Primary: keep searching for shorter solutions within the node budget.
  let result = solveCube(cube, { maxLength: MAX_LENGTH, nodes: NODES_PER_CUBE, first: false });
  // Fallback: first solution of at most 22 moves, exactly the house baseline.
  if (result.moves === null) {
    result = solveCube(cube, { maxLength: MAX_LENGTH, first: true });
  }

  const moves = result.moves ?? [];
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveToString).join(' ') + '\n');
}
