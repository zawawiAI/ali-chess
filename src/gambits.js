export const gambits = {
  queen: {
    name: 'Queen’s Gambit',
    goal: 'Offer a side pawn to pull Black’s pawn away from the center.',
    setup: ['d4', 'd5'],
    steps: [
      { move: 'c4', reply: 'dxc4', hint: 'Which pawn can step forward and challenge Black’s pawn on d5?' },
      { move: 'e3', reply: 'Nf6', hint: 'Open a diagonal for the bishop beside your king so it can reach c4.' },
      { move: 'Bxc4', hint: 'Develop that bishop and take back the pawn on c4.' }
    ],
    takeaway: 'You pulled Black’s pawn out of the center and recovered the pawn while bringing your bishop into play.'
  },
  king: {
    name: 'King’s Gambit',
    goal: 'Offer the f-pawn to open lines and attack quickly.',
    setup: ['e4', 'e5'],
    steps: [
      { move: 'f4', reply: 'exf4', hint: 'Push the pawn beside your e-pawn to challenge Black’s center.' },
      { move: 'Nf3', reply: 'd5', hint: 'Develop the knight on your king’s side so it guards h4.' },
      { move: 'exd5', hint: 'Use your center pawn to capture the black pawn that just advanced.' }
    ],
    takeaway: 'Your knight guards h4 and your e-pawn challenged Black’s center. Moving the f-pawn also leaves your king more exposed.'
  },
  evans: {
    name: 'Evans Gambit',
    goal: 'Offer a pawn to gain time for a strong center.',
    setup: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'],
    steps: [
      { move: 'b4', reply: 'Bxb4', hint: 'Which queenside pawn can step forward and attack Black’s bishop on c5?' },
      { move: 'c3', reply: 'Ba5', hint: 'Attack the bishop again with a pawn while preparing to push d4.' },
      { move: 'd4', hint: 'Push the queen’s pawn two squares to claim more of the center.' }
    ],
    takeaway: 'You used the pawn offer to make Black’s bishop move and built a center with pawns on d4 and e4.'
  },
  danish: {
    name: 'Danish Gambit',
    goal: 'Offer pawns to bring both bishops into play quickly.',
    setup: ['e4', 'e5', 'd4', 'exd4'],
    steps: [
      { move: 'c3', reply: 'dxc3', hint: 'Move the c-pawn one square to challenge the black pawn on d4.' },
      { move: 'Bc4', reply: 'cxb2', hint: 'Bring your kingside bishop out to aim at the pawn on f7.' },
      { move: 'Bxb2', hint: 'Use your other bishop to capture the pawn beside your rook.' }
    ],
    takeaway: 'Both bishops are active. You’re down two pawns, so those open diagonals are what you gained from the trade.'
  },
  morra: {
    name: 'Smith–Morra Gambit',
    goal: 'Answer the Sicilian Defense by trading a pawn for quick development.',
    setup: ['e4', 'c5', 'd4', 'cxd4'],
    steps: [
      { move: 'c3', reply: 'dxc3', hint: 'Offer the c-pawn so your queenside knight can enter the game with a capture.' },
      { move: 'Nxc3', reply: 'Nc6', hint: 'Capture the pawn with your queenside knight.' },
      { move: 'Nf3', hint: 'Bring out your other knight to help control the center.' }
    ],
    takeaway: 'Both knights are out. The open c-file can give a rook a job later.'
  },
  vienna: {
    name: 'Vienna Gambit',
    goal: 'Challenge Black’s e-pawn and practice against a push in the center.',
    setup: ['e4', 'e5', 'Nc3', 'Nf6'],
    steps: [
      { move: 'f4', reply: 'd5', hint: 'Advance the f-pawn two squares to put pressure on e5.' },
      { move: 'fxe5', reply: 'Nxe4', hint: 'Use the pawn you just moved to capture on e5 and attack Black’s knight.' },
      { move: 'Nf3', hint: 'Develop your last knight to support the advanced pawn on e5.' }
    ],
    takeaway: 'Black answered the pawn offer by pushing d5. You put a pawn on e5 and developed a knight that protects it.'
  }
};

export function loadGambit(game, lesson, step) {
  const played = lesson.setup.map((move) => game.move(move));
  for (const { move, reply } of lesson.steps.slice(0, step)) {
    played.push(game.move(move));
    if (reply) played.push(game.move(reply));
  }
  return played;
}
