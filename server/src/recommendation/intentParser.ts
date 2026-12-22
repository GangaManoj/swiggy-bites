export interface ParsedIntent {
  rawQuery: string;
  parserType: 'DETERMINISTIC_RULE_BASED';
  maxBudget: number | null;
  maxEta: number | null;
  dietary: 'veg' | 'non-veg' | 'egg' | null;
  spiceLevel: 'hot' | 'medium' | 'mild' | null;
  proteinMode: boolean;
  lateNight: boolean;
  sweetMode: boolean;
  groupSize: number | null;
  cuisines: string[];
  keywords: string[];
  appliedRules: string[];
}

const CUISINE_KEYWORDS: Array<{ term: RegExp; cuisine: string }> = [
  { term: /\bbiryani\b/i, cuisine: 'Biryani' },
  { term: /\b(roll|rolls|kathi|wrap|wraps)\b/i, cuisine: 'Rolls' },
  { term: /\b(noodle|noodles|hakka|chinese|chilli paneer|fried rice)\b/i, cuisine: 'Indo-Chinese' },
  { term: /\b(momo|momos|dumpling)\b/i, cuisine: 'Momos' },
  { term: /\b(pizza|crust)\b/i, cuisine: 'Pizza' },
  { term: /\b(burger|burgers|fries)\b/i, cuisine: 'Burgers' },
  { term: /\b(maggi|snack|snacks|chai|chaat|samosa)\b/i, cuisine: 'Snacks' },
  { term: /\b(dosa|idli|vada|south indian)\b/i, cuisine: 'South Indian' },
  { term: /\b(dal|rajma|rice bowl|thali|ghar)\b/i, cuisine: 'Rice Bowls' },
  { term: /\b(waffle|brownie|sweet|dessert|gulab jamun|chocolate)\b/i, cuisine: 'Desserts' },
  { term: /\b(coffee|cold coffee|shake)\b/i, cuisine: 'Beverages' },
];

const NUMBER_WORDS: Record<string, number> = {
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  eight: 8,
};

export function parseFoodIntent(query: string): ParsedIntent {
  const q = query.trim();
  const appliedRules: string[] = [];

  // Budget extraction: "under 150", "under ₹150", "below 200", "< 100", "rs 150"
  let maxBudget: number | null = null;
  const budgetMatch = q.match(/(?:under|below|max|within|budget|less than|<)\s*(?:₹|rs\.?|inr)?\s*(\d{2,4})/i);
  if (budgetMatch) {
    maxBudget = parseInt(budgetMatch[1], 10);
    appliedRules.push(`Budget <= ₹${maxBudget} (matched "${budgetMatch[0]}")`);
  }

  // ETA extraction: "in 20 minutes", "under 25 min", "20 mins", "quick"
  let maxEta: number | null = null;
  const etaMatch = q.match(/(?:in|under|within|<)?\s*(\d{1,2})\s*(?:min|mins|minutes)\b/i);
  if (etaMatch) {
    maxEta = parseInt(etaMatch[1], 10);
    appliedRules.push(`ETA <= ${maxEta} min (matched "${etaMatch[0]}")`);
  } else if (/\b(fast|quick|urgent|asap)\b/i.test(q)) {
    maxEta = 20;
    appliedRules.push('ETA <= 20 min (matched quick/fast keyword)');
  }

  // Dietary extraction
  let dietary: 'veg' | 'non-veg' | 'egg' | null = null;
  if (/\b(veg|vegetarian|pure veg)\b/i.test(q) && !/\bnon[-\s]?veg\b/i.test(q)) {
    dietary = 'veg';
    appliedRules.push('Dietary = Vegetarian');
  } else if (/\b(non[-\s]?veg|chicken|mutton)\b/i.test(q)) {
    dietary = 'non-veg';
    appliedRules.push('Dietary = Non-Veg');
  } else if (/\begg\b/i.test(q)) {
    dietary = 'egg';
    appliedRules.push('Dietary = Egg');
  }

  // Spice
  let spiceLevel: 'hot' | 'medium' | 'mild' | null = null;
  if (/\b(spicy|hot|fiery|mirchi|tikha)\b/i.test(q)) {
    spiceLevel = 'hot';
    appliedRules.push('Taste = Spicy');
  } else if (/\bmild\b/i.test(q)) {
    spiceLevel = 'mild';
    appliedRules.push('Taste = Mild');
  }

  // Protein mode
  const proteinMode = /\b(protein|high[-\s]?protein|gym|macro|healthy|fitness)\b/i.test(q);
  if (proteinMode) appliedRules.push('Protein Mode (>= 18g protein)');

  // Late night / Exam night
  const lateNight = /\b(late[-\s]?night|midnight|night|exam|study|hostel)\b/i.test(q);
  if (lateNight) appliedRules.push('Occasion = Late Night / Exam');

  // Sweet
  const sweetMode = /\b(sweet|dessert|chocolate|waffle|brownie|craving something sweet|after dinner)\b/i.test(q);
  if (sweetMode) appliedRules.push('Craving = Sweet / Dessert');

  // Group size: "for four people", "for 5", "squad", "match night"
  let groupSize: number | null = null;
  const groupNumMatch = q.match(/\b(?:for|serves)\s+(\d+|two|three|four|five|six|eight)\s*(?:people|friends|persons|pax)?/i);
  if (groupNumMatch) {
    const rawVal = groupNumMatch[1].toLowerCase();
    groupSize = NUMBER_WORDS[rawVal] ?? parseInt(rawVal, 10);
    if (!Number.isNaN(groupSize)) {
      appliedRules.push(`Group Size >= ${groupSize} people`);
    }
  } else if (/\b(group|party|match night|squad|sharing|combo)\b/i.test(q)) {
    groupSize = 3;
    appliedRules.push('Group Meal Mode (serves >= 3)');
  }

  // Cuisines
  const cuisines: string[] = [];
  for (const ck of CUISINE_KEYWORDS) {
    if (ck.term.test(q) && !cuisines.includes(ck.cuisine)) {
      cuisines.push(ck.cuisine);
    }
  }
  if (cuisines.length > 0) {
    appliedRules.push(`Cuisine match: ${cuisines.join(', ')}`);
  }

  const stopWords = new Set([
    'something', 'with', 'under', 'below', 'for', 'people', 'minutes', 'min', 'mins',
    'want', 'craving', 'food', 'dinner', 'lunch', 'eat', 'the', 'and', 'near', 'me',
  ]);
  const keywords = q
    .toLowerCase()
    .replace(/[₹,?!.]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w) && !/^\d+$/.test(w));

  return {
    rawQuery: q,
    parserType: 'DETERMINISTIC_RULE_BASED',
    maxBudget,
    maxEta,
    dietary,
    spiceLevel,
    proteinMode,
    lateNight,
    sweetMode,
    groupSize,
    cuisines,
    keywords,
    appliedRules,
  };
}
