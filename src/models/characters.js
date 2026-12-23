export const robot = {
  id: 'robot', name: 'Robot', level: 2, world: 'night',
  ideas: ['Change its job: chef, gardener, bodyguard?', 'Give it four arms, or wheels for legs.', 'Build the tiny robot it looks after.'],
  steps: [
    { text: 'Two big feet.', bricks: [['b3x2', 0, 0, 0, 1, 'slate'], ['b3x2', 4, 0, 0, 1, 'slate']] },
    { text: 'Round legs.', bricks: [['r2x2', 0, 3, 0, 0, 'grey'], ['r2x2', 4, 3, 0, 0, 'grey'], ['r2x2', 0, 6, 0, 0, 'teal'], ['r2x2', 4, 6, 0, 0, 'teal']] },
    { text: 'The hips join both legs.', bricks: [['b6x2', 0, 9, 0, 0, 'slate']] },
    { text: 'The chest, with a glowing heart.', bricks: [['b2x2', 0, 12, 0, 0, 'teal'], ['b2x2', 4, 12, 0, 0, 'teal'], ['b2x1', 2, 12, 0, 0, 'teal'], ['b2x1', 2, 12, 1, 0, 'glowR']] },
    { text: 'Wide shoulders.', bricks: [['b8x2', -1, 15, 0, 0, 'teal']] },
    { text: 'Arms in the air!', bricks: [['b2x1', -1, 18, 0, 1, 'grey'], ['b2x1', 6, 18, 0, 1, 'grey'], ['b2x1', -1, 21, 0, 1, 'teal'], ['b2x1', 6, 21, 0, 1, 'teal']] },
    { text: 'Claws.', bricks: [['spike', -1, 24, 0, 0, 'gold'], ['spike', -1, 24, 1, 0, 'gold'], ['spike', 6, 24, 0, 0, 'gold'], ['spike', 6, 24, 1, 0, 'gold']] },
    { text: 'A neck, and the plate for the head.', bricks: [['r2x2', 2, 18, 0, 0, 'slate'], ['p4x2', 1, 21, 0, 0, 'slate']] },
    { text: 'The mouth.', bricks: [['b4x1', 1, 22, 0, 0, 'teal'], ['b1x1', 1, 22, 1, 0, 'teal'], ['mouth', 2, 22, 1, 0, 'grey'], ['b1x1', 4, 22, 1, 0, 'teal']] },
    { text: 'The eyes.', bricks: [['b4x1', 1, 25, 0, 0, 'teal'], ['eye', 1, 25, 1, 0, 'teal'], ['b2x1', 2, 25, 1, 0, 'teal'], ['eye', 4, 25, 1, 0, 'teal']] },
    { text: 'A flat top and an antenna.', bricks: [['p4x2', 1, 28, 0, 0, 'slate'], ['antenna', 1, 29, 0, 0, 'glowR'], ['antenna', 4, 29, 0, 0, 'glowR'], ['dome', 2, 29, 0, 0, 'ruby']] },
  ],
};

export const dragon = {
  id: 'dragon', name: 'Dragon', level: 3, world: 'desert',
  ideas: ['Give it a second head.', 'Make an ice dragon with clear and glowing blue bricks.', 'Build the castle it guards, or the egg it came from.'],
  steps: [
    { text: 'Four strong feet.', bricks: [['b2x2', 0, 0, 1, 0, 'green'], ['b2x2', 4, 0, 1, 0, 'green'], ['b2x2', 0, 0, 7, 0, 'green'], ['b2x2', 4, 0, 7, 0, 'green']] },
    { text: 'Join each pair of legs.', bricks: [['b6x2', 0, 3, 1, 0, 'green'], ['b6x2', 0, 3, 7, 0, 'green']] },
    { text: 'The body is one long brick.', bricks: [['b8x2', 2, 6, 1, 1, 'lime']] },
    { text: 'Round off the hips and shoulders.', bricks: [['s2x2', 0, 6, 1, 3, 'green'], ['s2x2', 4, 6, 1, 1, 'green'], ['s2x2', 0, 6, 7, 3, 'green'], ['s2x2', 4, 6, 7, 1, 'green']] },
    { text: 'The tail reaches out at the back.', view: 'back', bricks: [['b4x2', 2, 9, -2, 1, 'lime'], ['b4x2', 2, 12, -5, 1, 'green'], ['s2x2', 2, 12, -1, 0, 'green']] },
    { text: 'The end of the tail.', view: 'back', bricks: [['s2x2', 2, 15, -5, 2, 'lime'], ['spike', 2, 15, -3, 0, 'orange'], ['spike', 3, 15, -3, 0, 'orange']] },
    { text: 'A plate across the back holds the wings.', bricks: [['p6x2', 0, 9, 3, 0, 'green'], ['b2x2', 2, 9, 5, 0, 'lime']] },
    { text: 'Spread the wings!', bricks: [['wingR', 4, 10, 3, 0, 'orange'], ['wingL', -2, 10, 3, 0, 'orange']] },
    { text: 'Make the wings bigger.', bricks: [['wingR', 5, 11, 3, 0, 'orange'], ['wingL', -3, 11, 3, 0, 'orange']] },
    { text: 'The neck climbs up and forward.', bricks: [['b2x2', 2, 9, 7, 0, 'lime'], ['b2x2', 2, 12, 7, 0, 'green'], ['b2x2', 2, 15, 8, 0, 'lime']] },
    { text: 'The jaw.', bricks: [['p4x2', 2, 18, 8, 1, 'green'], ['mouth', 2, 19, 11, 0, 'green'], ['b2x2', 2, 19, 9, 0, 'green'], ['b2x1', 2, 19, 8, 0, 'green']] },
    { text: 'Eyes, and a smooth nose.', bricks: [['eye', 2, 22, 10, 0, 'lime'], ['eye', 3, 22, 10, 0, 'lime'], ['t1x1', 2, 22, 11, 0, 'green'], ['t1x1', 3, 22, 11, 0, 'green'], ['b2x2', 2, 22, 8, 0, 'green']] },
    { text: 'Horns, and spikes down its back.', bricks: [['spike', 2, 25, 8, 0, 'white'], ['spike', 3, 25, 8, 0, 'white'], ['spike', 2, 12, 5, 0, 'orange'], ['spike', 3, 12, 5, 0, 'orange'], ['spike', 2, 10, 3, 0, 'orange'], ['spike', 3, 10, 3, 0, 'orange']] },
  ],
};
