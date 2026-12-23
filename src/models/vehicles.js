// Models face +z. See stegosaurus.js for how a step is written.
export const raceCar = {
  id: 'race-car', name: 'Race car', level: 1, world: 'room',
  ideas: ['Turn it into a police car or an ice cream van.', 'Make it twice as long and give it six wheels.', 'Build a finish line and a crowd to drive past.'],
  steps: [
    { text: 'Two sets of wheels, five studs apart.', bricks: [['wheels', 0, 0, 1, 0, 'slate'], ['wheels', 0, 0, 8, 0, 'slate']] },
    { text: 'A long plate joins them. Add a short one in front.', bricks: [['p8x2', 1, 3, 1, 1, 'black'], ['p2x2', 1, 3, 9, 0, 'black']] },
    { text: 'The jet engine points out of the back.', view: 'back', bricks: [['jet', 1, 4, 1, 2, 'slate']] },
    { text: 'Make the middle wide.', bricks: [['p4x4', 0, 4, 3, 0, 'red']] },
    { text: 'Build the nose. It locks the front plate in place.', bricks: [['b3x2', 1, 4, 7, 1, 'red'], ['p6x1', -1, 4, 10, 0, 'white']] },
    { text: 'Side pods for the air to rush through.', bricks: [['b3x1', 0, 5, 3, 1, 'white'], ['b3x1', 3, 5, 3, 1, 'white'], ['s1x1', 0, 5, 6, 0, 'red'], ['s1x1', 3, 5, 6, 0, 'red']] },
    { text: 'The driver sits under a clear dome.', bricks: [['b2x2', 1, 5, 3, 0, 'red'], ['dome', 1, 5, 5, 0, 'glass']] },
    { text: 'Smooth the nose and the engine cover.', bricks: [['c2x2', 1, 7, 8, 0, 'red'], ['t2x1', 1, 7, 7, 0, 'white'], ['c2x2', 1, 8, 3, 2, 'red']] },
    { text: 'A tall back wing keeps it on the road.', bricks: [['b2x1', 1, 7, 1, 0, 'black'], ['p6x2', -1, 10, 0, 0, 'white'], ['b2x1', -1, 11, 0, 1, 'red'], ['b2x1', 4, 11, 0, 1, 'red']] },
    { text: 'Last touches: lights on the front wing.', bricks: [['p1x1', -1, 5, 10, 0, 'glowY'], ['p1x1', 4, 5, 10, 0, 'glowY']] },
  ],
};

export const monsterTruck = {
  id: 'monster-truck', name: 'Monster truck', level: 1, world: 'desert',
  ideas: ['Give it a face: eyes, teeth, maybe horns.', 'Swap the back for a crane, a tent or a rocket.', 'Build a wall of bricks, press Play and drive through it.'],
  steps: [
    { text: 'Four huge wheels.', bricks: [['bigwheels', 0, 0, 0, 0, 'slate'], ['bigwheels', 0, 0, 6, 0, 'slate']] },
    { text: 'One long plate joins them.', bricks: [['p8x2', 1, 6, 1, 1, 'black']] },
    { text: 'Lay the floor.', bricks: [['p4x4', 0, 7, 0, 0, 'black'], ['p4x4', 0, 7, 4, 0, 'black'], ['p4x2', 0, 7, 8, 0, 'black']] },
    { text: 'Low walls make the back.', bricks: [['b3x1', 0, 8, 1, 1, 'purple'], ['b3x1', 3, 8, 1, 1, 'purple'], ['b4x1', 0, 8, 0, 0, 'purple']] },
    { text: 'The cab and the engine block.', bricks: [['b4x2', 0, 8, 4, 0, 'purple'], ['b4x2', 0, 8, 6, 0, 'purple'], ['b4x1', 0, 8, 8, 0, 'purple']] },
    { text: 'Headlights and a grille.', bricks: [['lamp', 0, 8, 9, 0, 'purple'], ['b2x1', 1, 8, 9, 0, 'grey'], ['lamp', 3, 8, 9, 0, 'purple']] },
    { text: 'See-through windows, and a smooth bonnet.', bricks: [['b4x2', 0, 11, 4, 0, 'glass'], ['s4x2', 0, 11, 6, 0, 'glass'], ['t4x2', 0, 11, 8, 0, 'lime']] },
    { text: 'Put the roof on.', bricks: [['p4x2', 0, 14, 4, 0, 'purple']] },
    { text: 'Four roof lights and two flames.', bricks: [['p1x1', 0, 15, 5, 0, 'glowY'], ['p1x1', 1, 15, 5, 0, 'glowY'], ['p1x1', 2, 15, 5, 0, 'glowY'], ['p1x1', 3, 15, 5, 0, 'glowY'], ['s1x2', 0, 11, 2, 0, 'lime'], ['s1x2', 3, 11, 2, 0, 'lime']] },
  ],
};

export const helicopter = {
  id: 'helicopter', name: 'Helicopter', level: 2, world: 'sea',
  ideas: ['Make a rescue version with a winch.', 'Build a landing pad on a ship or a tower.', 'Give it two sets of blades, or four.'],
  steps: [
    { text: 'Two long skids.', bricks: [['p6x1', 0, 0, 2, 1, 'slate'], ['p6x1', 3, 0, 2, 1, 'slate']] },
    { text: 'Four short legs.', bricks: [['b1x1', 0, 1, 3, 0, 'grey'], ['b1x1', 3, 1, 3, 0, 'grey'], ['b1x1', 0, 1, 6, 0, 'grey'], ['b1x1', 3, 1, 6, 0, 'grey']] },
    { text: 'The floor.', bricks: [['p4x4', 0, 4, 2, 0, 'black'], ['p4x4', 0, 4, 6, 0, 'black']] },
    { text: 'Side walls lock the floor together.', bricks: [['b4x1', 0, 5, 4, 1, 'yellow'], ['b4x1', 3, 5, 4, 1, 'yellow'], ['b4x2', 1, 5, 4, 1, 'black'], ['b4x2', 0, 5, 2, 0, 'yellow']] },
    { text: 'A round nose.', bricks: [['c4x2', 0, 5, 8, 0, 'yellow']] },
    { text: 'The windows. The pilot can see everything.', bricks: [['b4x2', 0, 8, 2, 0, 'yellow'], ['b4x2', 0, 8, 4, 0, 'glass'], ['c4x2', 0, 8, 6, 0, 'glass']] },
    { text: 'The tail is one long brick. It hangs out at the back.', view: 'back', bricks: [['b8x2', 1, 11, -5, 1, 'yellow']] },
    { text: 'The roof holds the tail down.', bricks: [['p4x4', 0, 11, 3, 0, 'yellow'], ['b2x2', 1, 12, 3, 0, 'slate']] },
    { text: 'Tail fin and tail propeller.', view: 'back', bricks: [['b2x1', 1, 14, -5, 1, 'red'], ['prop', 2, 14, -4, 1, 'red'], ['p2x1', 1, 14, -3, 0, 'red']] },
    { text: 'Finish the fin, then add the big blades.', bricks: [['s1x2', 1, 17, -5, 0, 'red'], ['rotor', 1, 15, 4, 0, 'slate']] },
  ],
};

export const rocket = {
  id: 'rocket', name: 'Moon rocket', level: 2, world: 'space',
  ideas: ['Add boosters on the sides.', 'Build a launch tower next to it.', 'Design the planet it lands on, and who lives there.'],
  steps: [
    { text: 'Four rocket engines in a square.', bricks: [['engine', 0, 0, 0, 0, 'slate'], ['engine', 2, 0, 0, 0, 'slate'], ['engine', 0, 0, 2, 0, 'slate'], ['engine', 2, 0, 2, 0, 'slate']] },
    { text: 'One plate holds them all.', bricks: [['p4x4', 0, 4, 0, 0, 'grey']] },
    { text: 'A cross of plates, ready for the fins.', bricks: [['p8x2', -2, 5, 1, 0, 'grey'], ['p3x2', 1, 5, -2, 1, 'grey'], ['p3x2', 1, 5, 3, 1, 'grey']] },
    { text: 'Four tiny corners make it level.', bricks: [['p1x1', 0, 5, 0, 0, 'grey'], ['p1x1', 3, 5, 0, 0, 'grey'], ['p1x1', 0, 5, 3, 0, 'grey'], ['p1x1', 3, 5, 3, 0, 'grey']] },
    { text: 'The first round body part.', bricks: [['r4x4', 0, 6, 0, 0, 'white']] },
    { text: 'Four fins, one on each side.', bricks: [['s2x2', -2, 6, 1, 3, 'red'], ['s2x2', 4, 6, 1, 1, 'red'], ['s2x2', 1, 6, 4, 0, 'red'], ['s2x2', 1, 6, -2, 2, 'red']] },
    { text: 'Stack the body.', bricks: [['r4x4', 0, 9, 0, 0, 'white'], ['r4x4', 0, 12, 0, 0, 'red'], ['r4x4', 0, 15, 0, 0, 'white']] },
    { text: 'A ring with four windows: lights, facing out.', bricks: [['p4x4', 0, 18, 0, 0, 'grey'], ['lamp', 1, 19, 3, 0, 'navy'], ['lamp', 2, 19, 0, 2, 'navy'], ['lamp', 0, 19, 1, 3, 'navy'], ['lamp', 3, 19, 2, 1, 'navy'], ['b2x2', 1, 19, 1, 0, 'navy']] },
    { text: 'The top part of the body.', bricks: [['r4x4', 0, 22, 0, 0, 'white']] },
    { text: 'The big cone and the nose.', bricks: [['cone4', 0, 25, 0, 0, 'red'], ['nose', 1, 31, 1, 0, 'white']] },
    { text: 'An astronaut plants a flag.', bricks: [['figure', -5, 0, 3, 0, 'white'], ['flag', -7, 0, 3, 0, 'orange']] },
  ],
};

export const starfighter = {
  id: 'starfighter', name: 'Starfighter', level: 2, world: 'space',
  ideas: ['Invent the alien who flies it.', 'Make a rival ship in different colours.', 'Turn on Mirror and build your own ship from the middle out.'],
  steps: [
    { text: 'Two landing legs.', bricks: [['b2x2', 4, 0, 1, 0, 'slate'], ['b2x2', 4, 0, 7, 0, 'slate']] },
    { text: 'The spine of the ship.', bricks: [['p8x2', 4, 3, 1, 1, 'grey']] },
    { text: 'A square plate to hold the wings.', bricks: [['p4x4', 3, 4, 1, 0, 'grey']] },
    { text: 'The nose sticks out over the front.', bricks: [['b2x2', 4, 4, 5, 0, 'white'], ['b4x2', 4, 4, 7, 1, 'white']] },
    { text: 'Two wings. They sweep back.', bricks: [['wingR', 6, 5, 1, 0, 'white'], ['wingL', 0, 5, 1, 0, 'white']] },
    { text: 'The main engine and the seat.', bricks: [['jet', 4, 5, 1, 2, 'slate'], ['b2x2', 4, 5, 3, 0, 'navy']] },
    { text: 'A clear cockpit and a smooth nose.', bricks: [['c2x2', 4, 7, 5, 0, 'glass'], ['t2x2', 4, 7, 7, 0, 'orange'], ['c2x2', 4, 7, 9, 0, 'white']] },
    { text: 'Two more engines on the wings.', bricks: [['jet', 7, 6, 1, 2, 'navy'], ['jet', 1, 6, 1, 2, 'navy']] },
    { text: 'Tail fins on top of the engines.', bricks: [['s1x2', 8, 9, 1, 0, 'orange'], ['s1x2', 1, 9, 1, 0, 'orange'], ['c2x2', 4, 8, 3, 2, 'white'], ['p2x1', 4, 8, 2, 0, 'glowB']] },
    { text: 'Laser tips.', bricks: [['p1x1', 9, 6, 1, 0, 'glowR'], ['p1x1', 0, 6, 1, 0, 'glowR'], ['spike', 6, 6, 4, 0, 'glowR'], ['spike', 3, 6, 4, 0, 'glowR']] },
  ],
};

export const pirateShip = {
  id: 'pirate-ship', name: 'Pirate ship', level: 3, world: 'sea',
  ideas: ['Add a crew, a parrot or a sea monster.', 'Build the treasure island.', 'Make it a ghost ship with glowing bricks, and switch to night.'],
  steps: [
    { text: 'The bottom of the ship.', bricks: [['b8x2', 1, 0, 3, 1, 'brown'], ['b8x2', 3, 0, 3, 1, 'brown']] },
    { text: 'Fill the middle.', bricks: [['b6x2', 2, 3, 3, 1, 'brown'], ['b4x1', 1, 3, 9, 0, 'brown']] },
    { text: 'Upside-down slopes lean out on both sides.', bricks: [['i2x2', 0, 3, 3, 3, 'brown'], ['i2x2', 0, 3, 5, 3, 'brown'], ['i2x2', 0, 3, 7, 3, 'brown'], ['i2x2', 4, 3, 3, 1, 'brown'], ['i2x2', 4, 3, 5, 1, 'brown'], ['i2x2', 4, 3, 7, 1, 'brown']] },
    { text: 'Two more make the front.', bricks: [['i2x2', 1, 3, 10, 0, 'brown'], ['i2x2', 3, 3, 10, 0, 'brown']] },
    { text: 'Lay the deck.', bricks: [['p6x6', 0, 6, 3, 0, 'tan'], ['p4x2', 1, 6, 9, 0, 'tan'], ['p4x1', 1, 6, 11, 0, 'tan']] },
    { text: 'Rails to stop the crew falling in.', bricks: [['b6x1', 0, 7, 3, 1, 'brown'], ['b6x1', 5, 7, 3, 1, 'brown'], ['b2x1', 1, 7, 10, 1, 'brown'], ['b2x1', 4, 7, 10, 1, 'brown']] },
    { text: 'The captain\u2019s cabin.', view: 'back', bricks: [['b4x2', 1, 7, 3, 0, 'red'], ['p6x2', 0, 10, 3, 0, 'gold']] },
    { text: 'The bottom of the mast and a pointy front.', bricks: [['r2x2', 2, 7, 6, 0, 'brown'], ['s2x2', 2, 7, 10, 0, 'gold']] },
    { text: 'Start the sail.', bricks: [['b4x1', 1, 7, 8, 0, 'white'], ['b4x1', 1, 10, 8, 0, 'red'], ['b4x1', 1, 13, 8, 0, 'white']] },
    { text: 'Raise the mast behind it.', bricks: [['pillar', 2, 10, 7, 0, 'brown'], ['pillar', 3, 10, 7, 0, 'brown']] },
    { text: 'Finish the sail.', bricks: [['b4x1', 1, 16, 8, 0, 'red'], ['b4x1', 1, 19, 8, 0, 'white'], ['b4x1', 1, 22, 8, 0, 'red']] },
    { text: 'A beam ties the sail to the mast.', bricks: [['p4x2', 1, 25, 7, 0, 'brown'], ['flag', 2, 26, 7, 0, 'black']] },
    { text: 'The captain and two lanterns.', bricks: [['figure', 2, 11, 4, 0, 'red'], ['r1x1', 0, 11, 3, 0, 'glowY'], ['r1x1', 5, 11, 3, 0, 'glowY']] },
  ],
};

const both = (make) => [make(0), make(7)]; // the same brick on the left and right side

export const streetRacer = {
  id: 'street-racer', name: 'Street racer', level: 3, world: 'night',
  ideas: ['Give it your own colours, stripes and racing number.', 'Swap the back wing for jet engines, then press Play.', 'Build a rival car, a garage or a race track.'],
  steps: [
    { text: 'Two sets of sports wheels, with a big flat plate between them.', bricks: [
      ['carwheels', 0, 0, 0, 0, 'grey'], ['p8x8', 0, 0, 4, 0, 'black'], ['carwheels', 0, 0, 12, 0, 'grey'],
    ] },
    { text: 'The doors.', bricks: both((x) => ['b8x1', x, 1, 4, 1, 'grey']) },
    { text: 'A blue stripe down each side.', bricks: [...both((x) => ['p8x1', x, 4, 4, 1, 'blue']), ...both((x) => ['p8x1', x, 5, 4, 1, 'grey'])] },
    { text: 'The front bumper sits low, close to the road.', bricks: [
      ['p8x2', 0, 0, 16, 0, 'blue'], ['p2x2', 0, 1, 16, 0, 'grey'], ['p4x2', 2, 1, 16, 0, 'black'], ['p2x2', 6, 1, 16, 0, 'grey'], ['p8x2', 0, 2, 16, 0, 'grey'],
    ] },
    { text: 'Four headlights and a black grille.', bricks: [
      ['b8x1', 0, 3, 16, 0, 'grey'], ['lamp', 0, 3, 17, 0, 'slate'], ['lamp', 1, 3, 17, 0, 'slate'], ['b4x1', 2, 3, 17, 0, 'black'],
      ['lamp', 6, 3, 17, 0, 'slate'], ['lamp', 7, 3, 17, 0, 'slate'],
    ] },
    { text: 'The back bumper.', view: 'back', bricks: [['p8x2', 0, 0, -2, 0, 'black'], ['p8x2', 0, 1, -2, 0, 'grey'], ['p8x2', 0, 2, -2, 0, 'grey']] },
    { text: 'Four red tail lights.', view: 'back', bricks: [
      ['b8x1', 0, 3, -1, 0, 'grey'], ['b1x1', 0, 3, -2, 0, 'glowR'], ['b1x1', 1, 3, -2, 0, 'ruby'], ['b4x1', 2, 3, -2, 0, 'slate'],
      ['b1x1', 6, 3, -2, 0, 'ruby'], ['b1x1', 7, 3, -2, 0, 'glowR'],
    ] },
    { text: 'Big plates lock the whole car together.', bricks: [
      ['p8x8', 0, 6, 2, 0, 'grey'], ['p8x8', 0, 6, 10, 0, 'grey'], ['p4x4', 0, 6, -2, 0, 'grey'], ['p4x4', 4, 6, -2, 0, 'grey'],
    ] },
    { text: 'Racing stripes on the bonnet.', bricks: [
      ['t4x1', 2, 7, 14, 1, 'blue'], ['t2x1', 2, 7, 12, 1, 'blue'], ['t4x1', 5, 7, 14, 1, 'blue'], ['t2x1', 5, 7, 12, 1, 'blue'],
      ['t4x2', 3, 7, 14, 1, 'silver'], ['t2x2', 3, 7, 12, 0, 'silver'],
    ] },
    { text: 'Plates on both sides of the bonnet.', bricks: [
      ['p4x2', 0, 7, 14, 1, 'grey'], ['p2x2', 0, 7, 12, 0, 'grey'], ['p4x2', 6, 7, 14, 1, 'grey'], ['p2x2', 6, 7, 12, 0, 'grey'],
    ] },
    { text: 'The driver gets in.', bricks: [['driver', 4, 7, 8, 0, 'white'], ['b2x1', 4, 7, 6, 0, 'blue'], ['b2x1', 2, 7, 6, 0, 'blue']] },
    { text: 'Dark glass all around.', bricks: [
      ['screen', 1, 7, 9, 0, 'smoke'], ['screen', 1, 7, 2, 2, 'smoke'], ['pane', 1, 7, 5, 1, 'smoke'], ['pane', 6, 7, 5, 1, 'smoke'],
    ] },
    { text: 'Smooth edges under the windows, and two mirrors.', bricks: [
      ...both((x) => ['t2x1', x, 7, 2, 1, 'grey']), ...both((x) => ['t4x1', x, 7, 4, 1, 'grey']), ...both((x) => ['p4x1', x, 7, 8, 1, 'grey']),
      ...both((x) => ['s1x1', x, 8, 10, 0, 'grey']),
    ] },
    { text: 'The roof.', bricks: [['p6x6', 1, 13, 4, 0, 'grey']] },
    { text: 'Make the roof smooth.', bricks: [4, 6, 8].flatMap((z) => [['t4x2', 1, 14, z, 0, 'grey'], ['t2x2', 5, 14, z, 0, 'grey']]) },
    { text: 'The boot, with two posts for the wing.', view: 'back', bricks: [
      ['b1x1', 2, 7, -1, 0, 'black'], ['b1x1', 5, 7, -1, 0, 'black'], ['b1x1', 2, 10, -1, 0, 'black'], ['b1x1', 5, 10, -1, 0, 'black'],
      ['t4x2', 0, 7, 0, 0, 'grey'], ['t4x2', 4, 7, 0, 0, 'grey'], ['t4x1', 0, 7, -2, 0, 'grey'], ['t4x1', 4, 7, -2, 0, 'grey'],
    ] },
    { text: 'The huge blue wing. Now press Play!', view: 'back', bricks: [
      ['p8x2', 0, 13, -2, 0, 'blue'], ['t4x2', 2, 14, -2, 0, 'blue'], ...both((x) => ['p2x1', x, 14, -2, 1, 'blue']), ...both((x) => ['p2x1', x, 15, -2, 1, 'blue']),
    ] },
  ],
};
