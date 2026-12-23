const tower = (x, z) => [0, 3, 6].map((y) => ['r4x4', x, y, z, 0, 'grey']);
// Little blocks along the top of a wall, with gaps between them.
const teeth = (places) => places.map(([x, z, turn]) => ['b2x1', x, 9, z, turn, 'slate']);

export const castle = {
  id: 'castle', name: 'Castle', level: 3, world: 'room',
  ideas: ['Decide who lives here, and what they are afraid of.', 'Add a bridge, a throne room or a dungeon.', 'Press Play and see if your walls survive a cannonball.'],
  steps: [
    { text: 'The two front towers.', bricks: [...tower(0, 8), ...tower(12, 8)] },
    { text: 'The two back towers.', bricks: [...tower(0, 0), ...tower(12, 0)] },
    { text: 'The gate: a big arch and two side walls.', bricks: [
      ['arch6', 5, 0, 9, 0, 'tan'], ['b2x1', 4, 0, 9, 1, 'grey'], ['b2x1', 4, 3, 9, 1, 'grey'],
      ['b2x1', 11, 0, 9, 1, 'grey'], ['b2x1', 11, 3, 9, 1, 'grey'],
    ] },
    { text: 'One long brick locks the gate together.', bricks: [['b8x2', 4, 6, 9, 0, 'grey']] },
    { text: 'The back wall.', view: 'back', bricks: [['b8x2', 4, 0, 1, 0, 'grey'], ['b8x2', 4, 3, 1, 0, 'tan'], ['b8x2', 4, 6, 1, 0, 'grey']] },
    { text: 'The left wall.', bricks: [['b4x2', 1, 0, 4, 1, 'grey'], ['b4x2', 1, 3, 4, 1, 'tan'], ['b4x2', 1, 6, 4, 1, 'grey']] },
    { text: 'The right wall.', bricks: [['b4x2', 13, 0, 4, 1, 'grey'], ['b4x2', 13, 3, 4, 1, 'tan'], ['b4x2', 13, 6, 4, 1, 'grey']] },
    { text: 'Blocks along the front and back walls. Guards hide behind them.', bricks: teeth([[4, 9, 1], [6, 9, 1], [9, 9, 1], [11, 9, 1], [4, 1, 1], [6, 1, 1], [9, 1, 1], [11, 1, 1]]) },
    { text: 'Blocks along the side walls.', bricks: teeth([[1, 4, 0], [1, 7, 0], [13, 4, 0], [13, 7, 0]]) },
    { text: 'Make the towers taller.', bricks: [[0, 8], [12, 8], [0, 0], [12, 0]].map(([x, z]) => ['r4x4', x, 9, z, 0, 'tan']) },
    { text: 'Pointed roofs at the front.', bricks: [['cone4', 0, 12, 8, 0, 'blue'], ['cone4', 12, 12, 8, 0, 'blue'], ['nose', 1, 18, 9, 0, 'blue'], ['nose', 13, 18, 9, 0, 'blue']] },
    { text: 'Flat tops at the back, with flags.', bricks: [
      ['r4x4', 0, 12, 0, 0, 'grey'], ['r4x4', 12, 12, 0, 0, 'grey'], ['flag', 1, 15, 1, 0, 'red'], ['flag', 13, 15, 1, 0, 'red'],
    ] },
    { text: 'A guard, a garden and two torches.', bricks: [
      ['figure', 7, 0, 5, 0, 'red'], ['bush', 4, 0, 4, 0, 'green'], ['flower', 10, 0, 5, 0, 'yellow'], ['flower', 11, 0, 4, 0, 'pink'],
      ['r1x1', 5, 9, 10, 0, 'glowY'], ['r1x1', 10, 9, 10, 0, 'glowY'],
    ] },
  ],
};

const side = (x, y, color) => ['b4x1', x, y, 2, 1, color];

export const cottage = {
  id: 'cottage', name: 'Cottage', level: 3, world: 'room',
  ideas: ['Add a second floor, a balcony or a slide.', 'Make it a shop, a school or a witch\u2019s house.', 'Build the whole street.'],
  steps: [
    { text: 'The floor, and a step for the door.', bricks: [['p8x8', 0, 0, 0, 0, 'tan'], ['p2x2', 3, 0, 8, 0, 'grey']] },
    { text: 'The front wall starts at the door.', bricks: [['door', 3, 1, 6, 0, 'red'], ['b3x1', 0, 1, 6, 0, 'white'], ['b3x1', 5, 1, 6, 0, 'white']] },
    { text: 'The bottom of the other walls.', bricks: [side(0, 1, 'white'), side(7, 1, 'white'), ['b8x1', 0, 1, 1, 0, 'white']] },
    { text: 'Two windows.', bricks: [['window', 1, 4, 6, 0, 'white'], ['window', 5, 4, 6, 0, 'white'], ['b1x1', 0, 4, 6, 0, 'white'], ['b1x1', 7, 4, 6, 0, 'white']] },
    { text: 'Walls, second row.', bricks: [side(0, 4, 'white'), side(7, 4, 'white'), ['b8x1', 0, 4, 1, 0, 'white']] },
    { text: 'Walls, third row.', bricks: [side(0, 7, 'white'), side(7, 7, 'white'), ['b8x1', 0, 7, 1, 0, 'white'], ['b1x1', 0, 7, 6, 0, 'white'], ['b1x1', 7, 7, 6, 0, 'white']] },
    { text: 'Wooden beams tie the walls together.', bricks: [['p8x1', 0, 10, 6, 0, 'brown'], ['p8x1', 0, 10, 1, 0, 'brown'], ['p4x1', 0, 10, 2, 1, 'brown'], ['p4x1', 7, 10, 2, 1, 'brown']] },
    { text: 'The first row of roof, and the wall ends.', bricks: [
      ['s4x2', 0, 11, 6, 0, 'red'], ['s4x2', 4, 11, 6, 0, 'red'], ['s4x2', 0, 11, 0, 2, 'red'], ['s4x2', 4, 11, 0, 2, 'red'],
      side(0, 11, 'white'), side(7, 11, 'white'),
    ] },
    { text: 'The second row steps inwards.', bricks: [
      ['s4x2', 0, 14, 5, 0, 'red'], ['s4x2', 4, 14, 5, 0, 'red'], ['s4x2', 0, 14, 1, 2, 'red'], ['s4x2', 4, 14, 1, 2, 'red'],
      ['b2x1', 0, 14, 3, 1, 'white'], ['b2x1', 7, 14, 3, 1, 'white'],
    ] },
    { text: 'The third row nearly meets.', bricks: [
      ['s4x2', 0, 17, 4, 0, 'red'], ['s4x2', 4, 17, 4, 0, 'red'], ['s4x2', 0, 17, 2, 2, 'red'], ['s4x2', 4, 17, 2, 2, 'red'],
    ] },
    { text: 'Close the roof. Leave room for a chimney.', bricks: [['ridge4', 0, 20, 3, 0, 'red'], ['ridge2', 4, 20, 3, 0, 'red'], ['b2x2', 6, 20, 3, 0, 'slate'], ['r1x1', 6, 23, 3, 0, 'slate']] },
    { text: 'A garden.', bricks: [
      ['fence', -1, 0, 10, 0, 'white'], ['fence', 5, 0, 10, 0, 'white'], ['pine', 9, 0, 6, 0, 'green'], ['bush', -3, 0, 6, 0, 'green'],
      ['flower', 0, 0, 8, 0, 'pink'], ['flower', 1, 0, 9, 0, 'yellow'], ['flower', 6, 0, 8, 0, 'red'], ['flower', 7, 0, 9, 0, 'purple'],
    ] },
  ],
};
