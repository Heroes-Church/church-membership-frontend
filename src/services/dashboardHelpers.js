const manilaDayParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Manila',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export const DAILY_VERSES = [
  { text: 'I rejoiced with those who said to me, “Let us go to the house of the Lord.”', reference: 'Psalm 122:1' },
  { text: 'Whatever you do, work at it with all your heart, as working for the Lord.', reference: 'Colossians 3:23' },
  { text: 'Let us consider how we may spur one another on toward love and good deeds, not giving up meeting together.', reference: 'Hebrews 10:24–25' },
  { text: '“For I know the plans I have for you,” declares the Lord, “plans to prosper you and not to harm you, plans to give you hope and a future.”', reference: 'Jeremiah 29:11' },
  { text: 'Do not be anxious about anything, but in every situation, by prayer and petition, with thanksgiving, present your requests to God.', reference: 'Philippians 4:6' },
  { text: 'The Lord is my shepherd, I lack nothing.', reference: 'Psalm 23:1' },
  { text: 'Trust in the Lord with all your heart and lean not on your own understanding.', reference: 'Proverbs 3:5' },
  { text: 'Be strong and courageous. Do not be afraid; do not be discouraged, for the Lord your God will be with you wherever you go.', reference: 'Joshua 1:9' },
  { text: 'Let your light shine before others, that they may see your good deeds and glorify your Father in heaven.', reference: 'Matthew 5:16' },
  { text: 'The steadfast love of the Lord never ceases; his mercies never come to an end; they are new every morning.', reference: 'Lamentations 3:22–23' },
  { text: 'Cast all your anxiety on him because he cares for you.', reference: '1 Peter 5:7' },
  { text: 'Be kind and compassionate to one another, forgiving each other, just as in Christ God forgave you.', reference: 'Ephesians 4:32' },
  { text: 'But those who hope in the Lord will renew their strength. They will soar on wings like eagles.', reference: 'Isaiah 40:31' },
  { text: 'This is the day the Lord has made; let us rejoice and be glad in it.', reference: 'Psalm 118:24' },
  { text: 'And now these three remain: faith, hope and love. But the greatest of these is love.', reference: '1 Corinthians 13:13' },
  { text: 'For where two or three gather in my name, there am I with them.', reference: 'Matthew 18:20' },
  { text: 'The Lord bless you and keep you; the Lord make his face shine on you and be gracious to you.', reference: 'Numbers 6:24–25' },
  { text: 'Serve one another humbly in love.', reference: 'Galatians 5:13' },
  { text: 'Let the peace of Christ rule in your hearts, since as members of one body you were called to peace.', reference: 'Colossians 3:15' },
  { text: 'Give thanks to the Lord, for he is good; his love endures forever.', reference: 'Psalm 107:1' },
  { text: 'I can do all this through him who gives me strength.', reference: 'Philippians 4:13' },
];

export function manilaDayOfYear(now = new Date()) {
  const ref = now instanceof Date ? now : new Date(now);
  const valid = Number.isFinite(ref.getTime()) ? ref : new Date();
  const [year, month, day] = manilaDayParts.format(valid).split('-').map(Number);
  const startOfYear = Date.UTC(year, 0, 1);
  const current = Date.UTC(year, month - 1, day);
  return Math.floor((current - startOfYear) / 86_400_000) + 1;
}

export function getDailyVerse(now = new Date()) {
  const day = manilaDayOfYear(now);
  const index = Math.abs(day - 1) % DAILY_VERSES.length;
  return DAILY_VERSES[index];
}

export function announcementCategory(announcement) {
  const text = `${announcement?.title || ''} ${announcement?.body || ''}`.toLowerCase();
  if (text.includes('lighthouse') || text.includes('small group') || text.includes('cell')) {
    return { label: 'Lighthouse', tone: 'bg-teal-50 text-teal-800 border-teal-200' };
  }
  if (text.includes('sunday') || text.includes('worship') || text.includes('service')) {
    return { label: 'Sunday Service', tone: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
  }
  return { label: 'General', tone: 'bg-slate-100 text-slate-700 border-slate-200' };
}

export function relativeAnnouncementDate(value, now = new Date()) {
  if (!value) return '';
  const date = new Date(value);
  const ref = now instanceof Date ? now : new Date(now);
  if (!Number.isFinite(date.getTime()) || !Number.isFinite(ref.getTime())) return '';
  const [y1, m1, d1] = manilaDayParts.format(date).split('-').map(Number);
  const [y2, m2, d2] = manilaDayParts.format(ref).split('-').map(Number);
  const days = Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} wk ago`;
  return new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric' }).format(date);
}

export function greetingFirstName(user, fallbackName = '') {
  const raw = (user?.first_name || user?.name || fallbackName || '').trim();
  if (!raw || /^heroescims\b/i.test(raw)) {
    return 'Admin';
  }
  return raw.split(/\s+/)[0] || 'there';
}
