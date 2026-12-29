// Every map, in the order the picker shows them. One line per map; its file is loaded only when the map is picked.
// card: the two colours of its button in the garage.
export const LIST = [
  { id: 'tokyo', name: 'Tokyo', place: 'Japan', line: 'Elevated expressway, midnight rain', level: 1, price: 0, card: ['#111c33', '#5b1838'], load: () => import('./tokyo.js') },
  { id: 'keys', name: 'Florida Keys', place: 'USA', line: 'Long bridges over bright turquoise water', level: 1, price: 0, card: ['#0b6f86', '#2fb9b0'], load: () => import('./keys.js') },
  { id: 'oaxaca', name: 'Oaxaca coast', place: 'Mexico', line: 'Pacific cliffs and painted towns at sunset', level: 3, price: 1500, card: ['#6b2b3d', '#c5622a'], load: () => import('./oaxaca.js') },
];
