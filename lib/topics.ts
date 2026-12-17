// TODO: replace emoji with real topic thumbnails.
export const TOPICS: { name: string; emoji: string }[] = [
  { name: "Technology", emoji: "💻" },
  { name: "Entertainment", emoji: "🎬" },
  { name: "Sports", emoji: "⚽" },
  { name: "News and Politics", emoji: "📰" },
  { name: "Gaming", emoji: "🎮" },
  { name: "Fashion", emoji: "👗" },
  { name: "Animals and Nature", emoji: "🐾" },
  { name: "Travel and Geography", emoji: "✈️" },
  { name: "Health and Wellness", emoji: "🧘" },
  { name: "Science and Education", emoji: "🔬" },
  { name: "Community", emoji: "🤝" },
  { name: "Lifestyle", emoji: "🌿" },
  { name: "Art & Design", emoji: "🎨" },
  { name: "Food and Drink", emoji: "🍔" },
  { name: "Business", emoji: "💼" },
  { name: "Humor", emoji: "😂" },
];

/** Emoji for a topic title from the API (keyword match; topics have no images yet). */
const TOPIC_EMOJI: [RegExp, string][] = [
  [/tech/i, "💻"], [/entertain/i, "🎬"], [/movie|film/i, "🎥"], [/music/i, "🎵"], [/sport/i, "⚽"],
  [/politic|news/i, "📰"], [/gam/i, "🎮"], [/fashion/i, "👗"], [/animal|nature/i, "🐾"], [/travel|geograph/i, "✈️"],
  [/health|wellness/i, "🧘"], [/science|educat/i, "🔬"], [/community/i, "🤝"], [/lifestyle/i, "🌿"], [/art|design/i, "🎨"],
  [/food|drink/i, "🍔"], [/business/i, "💼"], [/humor|fun/i, "😂"],
];
export const topicEmoji = (title: string) => TOPIC_EMOJI.find(([re]) => re.test(title))?.[1] ?? "🏷️";
