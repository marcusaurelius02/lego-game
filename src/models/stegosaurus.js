// Each step is a list of bricks: [part, x, y, z, turns, colour]. Every step
// must be buildable with real bricks, from the ground up. The tests check it.
const BODY = 'sky';
const FIN = 'orange';

export default {
  id: 'stegosaurus',
  name: 'Stegosaurus',
  level: 1,
  world: 'room',
  theta: -0.6,
  ideas: ['Change its colours to hide it in a jungle, or on Mars.', 'Swap the head for one you invent.', 'Build its baby, with half the bricks.'],
  steps: [
    { text: 'Start with the four feet.', bricks: [
      ['b2x1', 5, 0, 0, 0, 'blue'], ['b2x1', 5, 0, 3, 0, 'blue'],
      ['b2x1', 9, 0, 0, 0, 'blue'], ['b2x1', 9, 0, 3, 0, 'blue'],
    ] },
    { text: 'Two flat plates make the tummy.', bricks: [
      ['p4x4', 4, 3, 0, 0, 'yellow'], ['p4x4', 8, 3, 0, 0, 'yellow'],
    ] },
    { text: 'Join the plates together. This makes it strong.', bricks: [
      ['b4x2', 5, 4, 0, 0, BODY], ['b4x2', 5, 4, 2, 0, BODY],
    ] },
    { text: 'The chin sticks out at the front.', bricks: [['b4x2', 1, 4, 1, 0, BODY]] },
    { text: 'The tail sticks out at the back.', bricks: [
      ['b4x2', 9, 4, 1, 0, BODY], ['b2x1', 9, 4, 0, 0, BODY], ['b2x1', 9, 4, 3, 0, BODY],
    ] },
    { text: 'Add the nose. The slope points forward.', bricks: [['s2x2', 1, 7, 1, 3, BODY]] },
    { text: 'Now it can see! One eye looks each way.', bricks: [
      ['eye', 3, 7, 1, 2, BODY], ['eye', 3, 7, 2, 0, BODY],
    ] },
    { text: 'A neck and a smooth flat head.', bricks: [
      ['b2x1', 4, 7, 1, 1, BODY], ['t2x2', 2, 10, 1, 0, 'blue'],
    ] },
    { text: 'Three slopes down this side.', bricks: [
      ['s2x2', 5, 7, 2, 0, BODY], ['s2x2', 7, 7, 2, 0, BODY], ['s2x2', 9, 7, 2, 0, BODY],
    ] },
    { text: 'Now three slopes on the other side.', view: 'back', bricks: [
      ['s2x2', 5, 7, 0, 2, BODY], ['s2x2', 7, 7, 0, 2, BODY], ['s2x2', 9, 7, 0, 2, BODY],
    ] },
    { text: 'Make the tail longer.', bricks: [['b4x2', 11, 7, 1, 0, BODY]] },
    { text: 'Build up a round back.', bricks: [
      ['b4x2', 6, 10, 1, 0, BODY], ['s2x2', 4, 10, 1, 3, BODY], ['s2x2', 10, 10, 1, 1, BODY],
    ] },
    { text: 'The first back plate. Two slopes make a point.', bricks: [
      ['s1x2', 5, 13, 1, 3, FIN], ['s1x2', 7, 13, 1, 1, FIN],
    ] },
    { text: 'The second back plate goes a little further back.', bricks: [
      ['s1x2', 7, 13, 2, 3, FIN], ['s1x2', 9, 13, 2, 1, FIN],
    ] },
    { text: 'Four orange cones make the back plates spiky.', bricks: [
      ['cone', 6, 16, 1, 0, FIN], ['cone', 7, 16, 1, 0, FIN],
      ['cone', 8, 16, 2, 0, FIN], ['cone', 9, 16, 2, 0, FIN],
    ] },
    { text: 'Last step: four tail spikes. Watch out!', bricks: [
      ['cone', 12, 10, 1, 0, 'white'], ['cone', 12, 10, 2, 0, 'white'],
      ['cone', 14, 10, 1, 0, 'white'], ['cone', 14, 10, 2, 0, 'white'],
    ] },
  ],
};
