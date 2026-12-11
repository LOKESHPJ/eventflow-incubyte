const PHOTOS: Record<string, string> = {
  music: '/categories/live-music.jpg',
  'live music': '/categories/live-music.jpg',
  conference: '/categories/big-ideas.jpg',
  'big ideas': '/categories/big-ideas.jpg',
  theatre: '/categories/theatre.jpg',
  theater: '/categories/theatre.jpg',
  sports: '/categories/sports.jpg',
  comedy: '/categories/comedy.jpg',
  workshop: '/categories/workshops.jpg',
  workshops: '/categories/workshops.jpg',
  party: '/categories/party.jpg',
  pub: '/categories/party.jpg',
  nightlife: '/categories/party.jpg',
};

export function eventImage(category: string): string | null {
  return PHOTOS[category.trim().toLowerCase()] ?? null;
}
