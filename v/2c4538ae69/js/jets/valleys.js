// The valleys, in the order they unlock. look: colours of rock, grass, woods and water, where trees and snow begin, light and air.
export const VALLEYS = [
  { id: 'alps', name: 'Swiss Alps', line: 'Cliffs, meadows and a river between snowy peaks', level: 1, price: 0, card: ['#1f4a3a', '#7fa6c4'], load: () => import('./land/alps.js'),
    look: { lat: 46.5, day: 178, head: 20, hour: 9.4, clouds: [.42, .30], fog: .00006, woods: [880, 420, .56, .60], snow: [1120, 420, .47, 1], band: [60, .30, .8, 1], rock: [[.115, .110, .104], [.335, .315, .285]], grass: [[.060, .092, .026], [.125, .120, .045]], tree: [.020, .036, .014], soil: [.20, .185, .155], sea: [.022, .075, .072] } },
];
export const valley = id => VALLEYS.find(v => v.id === id) || VALLEYS[0];
