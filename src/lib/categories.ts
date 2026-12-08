import { normalize } from "./text";

export type CategoryId =
  | "baby"
  | "car_seats"
  | "toys"
  | "clothing"
  | "electronics"
  | "kitchen"
  | "home"
  | "sports"
  | "tools"
  | "food"
  | "other";

export const CATEGORIES: { id: CategoryId; label: string; hint: string }[] = [
  { id: "baby", label: "Baby & nursery", hint: "cribs, strollers, carriers, high chairs" },
  { id: "car_seats", label: "Car seats & boosters", hint: "recalls from NHTSA" },
  { id: "toys", label: "Toys & games", hint: "toys, dolls, ride-ons" },
  { id: "clothing", label: "Clothing, shoes & jewelry", hint: "incl. kids' sleepwear and hoodies" },
  { id: "electronics", label: "Electronics & batteries", hint: "chargers, power banks, speakers" },
  { id: "kitchen", label: "Kitchen & appliances", hint: "pressure cookers, blenders, kettles" },
  { id: "home", label: "Furniture & home", hint: "dressers, heaters, candles, lamps" },
  { id: "sports", label: "Sports, bikes & outdoor", hint: "helmets, bikes, scooters, fitness" },
  { id: "tools", label: "Tools, garden & DIY", hint: "power tools, mowers, ladders" },
  { id: "food", label: "Food & supplements", hint: "recalls from the FDA" },
];

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id);

export function categoryLabel(id: string): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? "Other";
}

// Order matters: the first category with the most keyword hits wins ties.
const KEYWORDS: [CategoryId, string[]][] = [
  ["car_seats", ["car seat", "car seats", "booster seat", "booster seats", "infant seat"]],
  ["baby", ["crib", "cribs", "bassinet", "stroller", "strollers", "baby", "infant", "infants", "high chair", "highchair", "sleeper", "bouncer", "swing", "play yard", "playard", "pacifier", "teether", "changing table", "baby gate", "nursing", "toddler bed", "carrier", "carriers", "rocker", "walker", "bath seat", "diaper"]],
  ["toys", ["toy", "toys", "doll", "dolls", "game", "games", "puzzle", "rattle", "blocks", "plush", "stuffed", "ride on", "slime", "magnet set", "magnets", "figure", "figures", "playset", "play set", "squishy"]],
  ["clothing", ["clothing", "shirt", "shirts", "jacket", "jackets", "hoodie", "hoodies", "sweatshirt", "sweatshirts", "pajama", "pajamas", "sleepwear", "nightgown", "robe", "robes", "dress", "dresses", "shoe", "shoes", "boots", "sandals", "jewelry", "necklace", "necklaces", "bracelet", "bracelets", "earrings", "drawstring", "drawstrings", "outerwear", "costume"]],
  ["electronics", ["charger", "chargers", "battery", "batteries", "power bank", "power banks", "lithium", "laptop", "phone", "speaker", "speakers", "headphones", "earbuds", "cable", "adapter", "adapters", "power supply", "smartwatch", "tablet", "camera", "console", "controller", "usb", "electronic"]],
  ["kitchen", ["kitchen", "pressure cooker", "cooker", "cookers", "blender", "blenders", "air fryer", "fryer", "kettle", "toaster", "oven", "knife", "knives", "cookware", "pan", "pans", "mug", "mugs", "water bottle", "coffee", "espresso", "mixer", "dishwasher", "refrigerator", "microwave", "grill", "grills"]],
  ["home", ["furniture", "dresser", "dressers", "chest", "chests", "chair", "chairs", "table", "tables", "bed", "beds", "mattress", "heater", "heaters", "lamp", "lamps", "light", "lights", "candle", "candles", "rug", "rugs", "blinds", "shades", "dehumidifier", "dehumidifiers", "fan", "fans", "bunk", "cabinet", "bookcase", "shelf", "shelves", "nightstand", "stool", "stools", "humidifier", "vacuum"]],
  ["sports", ["bicycle", "bicycles", "bike", "bikes", "ebike", "e bike", "helmet", "helmets", "scooter", "scooters", "hoverboard", "treadmill", "treadmills", "exercise", "fitness", "dumbbell", "kayak", "camping", "tent", "atv", "atvs", "snowmobile", "golf", "skateboard", "trampoline", "pool"]],
  ["tools", ["tool", "tools", "saw", "saws", "drill", "drills", "mower", "mowers", "generator", "generators", "ladder", "ladders", "chainsaw", "trimmer", "trimmers", "pressure washer", "blower", "blowers", "snow thrower", "snowblower", "nail gun", "grinder", "garden", "hose"]],
];

/** Guess a recall's category from its text. FDA → food and NHTSA → car seats are set by the importer. */
export function categorize(text: string): CategoryId {
  const n = ` ${normalize(text)} `;
  let best: CategoryId = "other";
  let bestHits = 0;
  for (const [cat, words] of KEYWORDS) {
    let hits = 0;
    for (const w of words) if (n.includes(` ${w} `)) hits++;
    if (hits > bestHits) {
      best = cat;
      bestHits = hits;
    }
  }
  return best;
}

export function sanitizeCategories(input: unknown): CategoryId[] {
  if (!Array.isArray(input)) return [];
  return input.filter((c): c is CategoryId => typeof c === "string" && (CATEGORY_IDS as string[]).includes(c));
}
