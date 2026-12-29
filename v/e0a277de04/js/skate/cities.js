// The cities, in the order they unlock.
export const CITIES = [
  { id: 'philly', name: 'Philadelphia', place: 'Pennsylvania', line: 'A granite plaza, brick rowhouses and benches everywhere', level: 1, price: 0, card: ['#7a2f22', '#c98a4b'], load: () => import('./philly.js') },
  { id: 'newyork', name: 'New York', place: 'New York', line: 'Brownstones, yellow cabs, long marble ledges and a schoolyard', level: 2, price: 1000, card: ['#2b3a55', '#d8a02c'], load: () => import('./newyork.js') },
  { id: 'losangeles', name: 'Los Angeles', place: 'California', line: 'Palms, a beach path, banks by the sand and a schoolyard', level: 4, price: 2200, card: ['#1f6f86', '#f0a24a'], load: () => import('./losangeles.js') },
  { id: 'barcelona', name: 'Barcelona', place: 'Catalonia', line: 'A museum square of low stone blocks, balconies and palms', level: 6, price: 3800, card: ['#7a3b1e', '#e8c27a'], load: () => import('./barcelona.js') },
];
export const city = id => CITIES.find(c => c.id === id) || CITIES[0];
