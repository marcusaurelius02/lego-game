// A 200-brick street racer, built the way real sets are: a strong frame inside,
// stripes made from two-colour bricks, and curved panels on the outside.
const both = (make) => [make(0), make(7)]; // the same brick on the left and right

// The side stripes lean forwards: each layer is one stud further on. A layer is
// two plates high, and two-colour bricks make the slanted edges.
// b = back edge, # = blue, f = front edge, . = grey
const STRIPES = ['##fb#fb#', '###fb#fb', '####fb#f'];
function stripes(x, layer) {
  const row = STRIPES[layer];
  const y = 1 + layer * 2;
  const out = [];
  for (let i = 0; i < row.length;) {
    let run = 1;
    if (row[i] === 'f' || row[i] === 'b') {
      out.push([row[i] === 'f' ? 'slashF' : 'slashB', x, y, 4 + i, 0, 'blue']);
    } else {
      while (row[i + run] === row[i] && run < 2) run += 1;
      for (const up of [0, 1]) out.push([`p${run}x1`, x, y + up, 4 + i, run > 1 ? 1 : 0, row[i] === '#' ? 'blue' : 'grey']);
    }
    i += run;
  }
  return out;
}

export const streetRacer = {
  id: 'street-racer', name: 'Street racer', level: 3, world: 'night',
  ideas: ['Design your own stripes. Plan them on squared paper first.', 'Change the front: new lights, a new grille, a wider bumper.', 'Build a rival car, a garage or a race track.'],
  steps: [
    { text: 'Two sets of racing wheels.', bricks: [['archwheels', 0, 0, 0, 0, 'grey'], ['archwheels', 0, 0, 12, 0, 'grey']] },
    { text: 'The floor between them, with a glowing strip on each side.', bricks: [
      ['p6x6', 1, 0, 4, 0, 'black'], ['p6x2', 1, 0, 10, 0, 'black'], ...both((x) => ['p8x1', x, 0, 4, 1, 'glowB']),
    ] },
    { text: 'A strong frame inside. Nobody will see it, but it holds everything.', bricks: [
      ...[1, 3, 5].flatMap((x) => [['b2x2', x, 1, 4, 0, 'slate'], ['b2x2', x, 1, 10, 0, 'slate']]), ['b2x1', 1, 1, 6, 1, 'slate'], ['b2x1', 1, 1, 8, 1, 'slate'], ['b2x1', 6, 1, 6, 1, 'slate'], ['b2x1', 6, 1, 8, 1, 'slate'],
      ...[4, 10].flatMap((z) => [['b1x2', 1, z], ['b2x2', 2, z], ['b2x2', 4, z], ['b1x2', 6, z]].map(([t, x]) => (
        t === 'b1x2' ? ['b2x1', x, 4, z, 1, 'slate'] : [t, x, 4, z, 0, 'slate']))), ['b2x1', 1, 4, 6, 1, 'slate'], ['b2x1', 1, 4, 8, 1, 'slate'], ['b2x1', 6, 4, 6, 1, 'slate'], ['b2x1', 6, 4, 8, 1, 'slate'],
    ] },
    { text: 'Left side: the first layer. Two-colour bricks make the slanted edges.', bricks: stripes(0, 0) },
    { text: 'Left side: the next layer moves one stud forwards.', bricks: stripes(0, 1) },
    { text: 'Left side: the last layer.', bricks: stripes(0, 2) },
    { text: 'Right side: the same stripes.', view: 'right', bricks: stripes(7, 0) },
    { text: 'Right side: one stud forwards again.', view: 'right', bricks: stripes(7, 1) },
    { text: 'Right side: the last layer.', view: 'right', bricks: stripes(7, 2) },
    { text: 'The front bumper sits just above the road.', bricks: [
      ['p4x1', 0, 0, 16, 0, 'blue'], ['p4x1', 4, 0, 16, 0, 'blue'], ['p4x2', 0, 0, 17, 0, 'black'], ['p4x2', 4, 0, 17, 0, 'black'], ['b8x1', 0, 1, 16, 0, 'grey'], ['grille', 2, 1, 17, 0, 'grey'],
      ['p2x1', 0, 1, 17, 0, 'grey'], ['p2x1', 6, 1, 17, 0, 'grey'], ['p1x1', 0, 2, 17, 0, 'grey'], ['p1x1', 1, 2, 17, 0, 'amber'],
      ['p1x1', 6, 2, 17, 0, 'amber'], ['p1x1', 7, 2, 17, 0, 'grey'], ['p2x1', 0, 3, 17, 0, 'grey'], ['p2x1', 6, 3, 17, 0, 'grey'],
      ['t4x1', 0, 1, 18, 0, 'black'], ['t4x1', 4, 1, 18, 0, 'black'],
    ] },
    { text: 'Twin headlights on both sides of the grille.', bricks: [
      ['b8x1', 0, 4, 16, 0, 'grey'], ['headlight', 0, 4, 17, 0, 'grey'], ['grille', 2, 4, 17, 0, 'grey'], ['headlight', 6, 4, 17, 0, 'grey'],
    ] },
    { text: 'The back bumper, with twin exhaust pipes and a number plate.', view: 'back', bricks: [
      ['p2x2', 0, 0, -3, 0, 'black'], ['p2x1', 0, 0, -1, 0, 'black'], ['t2x1', 0, 1, -3, 0, 'black'], ['exhaust', 2, 0, -2, 2, 'black'], ['exhaust', 4, 0, -2, 2, 'black'], ['p2x2', 6, 0, -3, 0, 'black'], ['p2x1', 6, 0, -1, 0, 'black'], ['t2x1', 6, 1, -3, 0, 'black'], ['b8x1', 0, 1, -1, 0, 'grey'],
      ['numberplate', 3, 1, -2, 2, 'grey'], ...[0, 5].flatMap((x) => [['p3x1', x, 1, -2, 0, 'grey'], ['p3x1', x, 2, -2, 0, 'blue'], ['p3x1', x, 3, -2, 0, 'grey']]),
    ] },
    { text: 'Round tail lights.', view: 'back', bricks: [
      ['b8x1', 0, 4, -1, 0, 'grey'], ['taillight', 0, 4, -2, 2, 'grey'], ['b4x1', 2, 4, -2, 0, 'slate'], ['taillight', 6, 4, -2, 2, 'grey'],
    ] },
    { text: 'Ten plates lock the front, middle and back together.', bricks: [-2, 2, 6, 10, 14].flatMap((z) => [
      ['p4x4', 0, 7, z, 0, 'grey'], ['p4x4', 4, 7, z, 0, 'grey'],
    ]) },
    { text: 'A smooth black floor inside.', bricks: [
      ['t2x2', 2, 8, 9, 0, 'black'], ['t2x2', 4, 8, 9, 0, 'black'], ['t4x1', 2, 8, 7, 0, 'black'], ['t4x1', 2, 8, 4, 0, 'black'],
      ['t2x1', 2, 8, 1, 0, 'black'], ['t2x1', 4, 8, 1, 0, 'black'],
    ] },
    { text: 'A dashboard with a glowing dial.', bricks: [
      ['p4x1', 2, 8, 8, 0, 'black'], ['t1x1', 2, 9, 8, 0, 'black'], ['t1x1', 3, 9, 8, 0, 'black'], ['t1x1', 4, 9, 8, 0, 'glowG'], ['t1x1', 5, 9, 8, 0, 'black'],
    ] },
    { text: 'Racing seats. The driver holds the wheel.', bricks: [
      ['seat', 2, 8, 5, 0, 'blue'], ['seat', 4, 8, 5, 0, 'blue'], ['driver', 4, 8, 6, 0, 'white'], ['p2x1', 2, 8, 6, 0, 'blue'],
    ] },
    { text: 'Two speed-boost tanks behind the seats.', view: 'back', bricks: [
      ['t4x1', 2, 8, 2, 0, 'black'], ['p4x1', 2, 8, 3, 0, 'black'], ['r1x1', 3, 9, 3, 0, 'sky'], ['r1x1', 4, 9, 3, 0, 'sky'], ['p1x1', 3, 12, 3, 0, 'silver'], ['p1x1', 4, 12, 3, 0, 'silver'],
    ] },
    { text: 'The bonnet starts flat. Leave space for the mirrors.', bricks: [
      ['p4x2', 0, 8, 12, 0, 'grey'], ['p4x2', 4, 8, 12, 0, 'grey'],
      ['t2x1', 1, 9, 12, 1, 'grey'], ['t1x1', 0, 9, 13, 0, 'grey'], ['t2x1', 2, 9, 12, 1, 'blue'], ['t2x2', 3, 9, 12, 0, 'silver'],
      ['t2x1', 5, 9, 12, 1, 'blue'], ['t2x1', 6, 9, 12, 1, 'grey'], ['t1x1', 7, 9, 13, 0, 'grey'],
    ] },
    { text: 'Long curves carry the stripes down to the grille.', bricks: [
      ['bonnet2', 0, 8, 14, 0, 'grey'], ['bonnet1', 2, 8, 14, 0, 'blue'], ['bonnet2', 3, 8, 14, 0, 'silver'], ['bonnet1', 5, 8, 14, 0, 'blue'], ['bonnet2', 6, 8, 14, 0, 'grey'],
    ] },
    { text: 'Mirrors.', bricks: [['mirrorL', 0, 9, 12, 0, 'grey'], ['mirrorR', 7, 9, 12, 0, 'grey']] },
    { text: 'Dark glass. The sides lean in, like on a real car.', bricks: [
      ['glassF', 0, 8, 8, 0, 'smoke'], ['glassF', 0, 8, 0, 2, 'smoke'], ['glassS', 0, 8, 4, 3, 'smoke'], ['glassS', 6, 8, 4, 1, 'smoke'],
    ] },
    { text: 'The roof ties the glass together.', bricks: [['p6x2', 1, 14, 3, 0, 'grey'], ['p6x2', 1, 14, 5, 0, 'grey'], ['p6x2', 1, 14, 7, 0, 'grey']] },
    { text: 'Smooth the roof. Curved tiles go at the front and back.', bricks: [1, 3, 5].flatMap((x) => [
      ['lip', x, 15, 7, 0, 'grey'], ['t2x2', x, 15, 5, 0, 'grey'], ['lip', x, 15, 3, 2, 'grey'],
    ]) },
    { text: 'The boot, and two posts for the wing.', view: 'back', bricks: [
      ['t2x1', 0, 8, -2, 1, 'grey'], ['t2x1', 7, 8, -2, 1, 'grey'], ['t1x1', 1, 8, -2, 0, 'grey'], ['t1x1', 6, 8, -2, 0, 'grey'],
      ['b1x1', 1, 8, -1, 0, 'black'], ['b1x1', 6, 8, -1, 0, 'black'], ['lip', 2, 8, -2, 2, 'grey'], ['lip', 4, 8, -2, 2, 'grey'],
      ['p1x1', 1, 11, -1, 0, 'black'], ['p1x1', 6, 11, -1, 0, 'black'],
    ] },
    { text: 'The big blue wing. Now press Play!', view: 'back', bricks: [['aerofoil', 0, 12, -2, 0, 'blue']] },
  ],
};
