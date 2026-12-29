// The cities, in the order they unlock.
export const CITIES = [
  { id: 'philly', name: 'Philadelphia', place: 'Pennsylvania', line: 'A granite plaza, brick rowhouses and benches everywhere', level: 1, price: 0, card: ['#7a2f22', '#c98a4b'], load: () => import('./philly.js') },
  { id: 'newyork', name: 'New York', place: 'New York', line: 'Brownstones, yellow cabs, long marble ledges and a schoolyard', level: 2, price: 1000, card: ['#2b3a55', '#d8a02c'], load: () => import('./newyork.js') },
];
export const city = id => CITIES.find(c => c.id === id) || CITIES[0];
