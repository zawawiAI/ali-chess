import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { gambits, loadGambit } from '../src/gambits.js';

for (const lesson of Object.values(gambits)) {
  test(`${lesson.name} can be played and resumed at every step`, () => {
    for (const [index, step] of lesson.steps.entries()) {
      const game = new Chess();
      const played = loadGambit(game, lesson, index);
      assert.equal(game.turn(), 'w');
      assert.ok(game.moves().includes(step.move));
      game.move(step.move);
      if (step.reply) game.move(step.reply);
      const resumed = new Chess();
      const history = loadGambit(resumed, lesson, index + 1);
      assert.equal(game.fen(), resumed.fen());
      assert.equal(history.length, played.length + (step.reply ? 2 : 1));
    }
  });
}
