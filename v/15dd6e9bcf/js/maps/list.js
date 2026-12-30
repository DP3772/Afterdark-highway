// Every map, in the order the picker shows them. One line per map; its file is loaded only when the map is picked.
// card: the two colours of its button in the garage.
export const LIST = [
  { id: 'tokyo', name: 'Tokyo', place: 'Japan', line: 'Elevated expressway, midnight rain', level: 1, price: 0, card: ['#111c33', '#5b1838'], load: () => import('./tokyo.js') },
  { id: 'keys', name: 'Florida Keys', place: 'USA', line: 'Long bridges over bright turquoise water', level: 1, price: 0, card: ['#0b6f86', '#2fb9b0'], load: () => import('./keys.js') },
  { id: 'oaxaca', name: 'Oaxaca coast', place: 'Mexico', line: 'Pacific cliffs and painted towns at sunset', level: 3, price: 1500, card: ['#6b2b3d', '#c5622a'], load: () => import('./oaxaca.js') },
  { id: 'atlas', name: 'Atlas Mountains', place: 'Morocco', line: 'Red earth villages on a high mountain pass', level: 3, price: 1500, card: ['#5e2415', '#b5653a'], load: () => import('./atlas.js') },
  { id: 'monument', name: 'Monument Valley', place: 'USA', line: 'Straight desert road through red rock towers', level: 6, price: 3000, card: ['#7a2c17', '#d0763a'], load: () => import('./monument.js') },
  { id: 'fuji', name: 'Mount Fuji', place: 'Japan', line: 'Lakeside cherry blossoms at dawn', level: 8, price: 4500, card: ['#46507e', '#d38aa0'], load: () => import('./fuji.js') },
  { id: 'iceland', name: 'Iceland', place: 'Ring Road', line: 'Black lava fields under the northern lights', level: 10, price: 6000, card: ['#0c1a24', '#1c6b55'], load: () => import('./iceland.js') },
];
