// Category-appropriate distinct fallback images + guaranteed inline SVG fallback

const CATEGORY_IMAGE_POOLS = {
  Technical: [
    'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=80',
  ],
  Workshop: [
    'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&auto=format&fit=crop&q=80',
  ],
  Hackathon: [
    'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=800&auto=format&fit=crop&q=80',
  ],
  Seminar: [
    'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800&auto=format&fit=crop&q=80',
  ],
  Cultural: [
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&auto=format&fit=crop&q=80',
  ],
  Sports: [
    'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=800&auto=format&fit=crop&q=80',
  ],
  Other: [
    'https://images.unsplash.com/photo-1511578314322-379afb476865?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=800&auto=format&fit=crop&q=80',
  ],
};

const CATEGORY_GRADIENTS = {
  Technical: ['#1e3a8a', '#0284c7'],
  Workshop: ['#92400e', '#d97706'],
  Hackathon: ['#581c87', '#9333ea'],
  Seminar: ['#312e81', '#4f46e5'],
  Cultural: ['#831843', '#db2777'],
  Sports: ['#14532d', '#16a34a'],
  Other: ['#1e293b', '#475569'],
};

const hashString = (str = '') => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
};

export const getCategorySvgFallback = (category = 'Other', title = 'Campus Event') => {
  const [c1, c2] = CATEGORY_GRADIENTS[category] || CATEGORY_GRADIENTS.Other;
  const safeTitle = String(title || 'Campus Event')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .slice(0, 42);
  const safeCategory = String(category || 'Event').toUpperCase();

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="420" viewBox="0 0 800 420">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="800" height="420" fill="url(#g)"/>
    <circle cx="680" cy="80" r="140" fill="rgba(255,255,255,0.08)"/>
    <circle cx="120" cy="360" r="110" fill="rgba(255,255,255,0.06)"/>
    <text x="50%" y="44%" dominant-baseline="middle" text-anchor="middle" fill="rgba(255,255,255,0.85)" font-family="sans-serif" font-size="16" font-weight="700" letter-spacing="3">${safeCategory}</text>
    <text x="50%" y="56%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="26" font-weight="700">${safeTitle}</text>
  </svg>`;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
};

export const getCategoryFallbackImage = (event) => {
  const category = event?.category || 'Other';
  const pool = CATEGORY_IMAGE_POOLS[category] || CATEGORY_IMAGE_POOLS.Other;
  const seed = String(event?._id || event?.title || category);
  const index = hashString(seed) % pool.length;
  return pool[index];
};

export const getEventImageUrl = (event, attempt = 0) => {
  if (attempt === 0 && event?.imageUrl && event.imageUrl.trim()) {
    return event.imageUrl.trim();
  }
  if (attempt <= 1) {
    return getCategoryFallbackImage(event);
  }
  return getCategorySvgFallback(event?.category, event?.title);
};
