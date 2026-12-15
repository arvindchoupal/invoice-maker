import { API_URL } from "@/lib/api";

/** One shop as the Dukaan API returns it. */
export type DukaanShop = {
  logo?: string; cover?: string;
  slug: string; name: string; whatsapp: string; address: string; openTime: string; closeTime: string;
  deliveryTime: string; deliveryFee: number; freeDeliveryFrom: number; minOrder: number; upiId: string; published: boolean;
};
export type DukaanItem = {
  id: number; name: string; nameHi: string; category: string; unit: string; price: number; mrp: number | null;
  photo: string; emoji: string; inStock: boolean; sortOrder: number; tag?: string;
};
export type DukaanItemInput = Omit<DukaanItem, "id">;
export type DukaanSubscription = {
  planKey: "monthly" | "yearly" | null; status: string; trialEndsAt: string; subscriptionId: string | null;
  paidUntil: string | null; hasAccess: boolean; trialDaysLeft: number;
};
export type DukaanOrder = {
  id: number; orderNo: number; name: string; phone: string; address: string; subtotal: number; deliveryFee: number; total: number;
  payment: "cod" | "upi"; status: "new" | "accepted" | "delivered" | "cancelled"; createdAt: string;
  items: Array<{ id: number; name: string; unit: string; price: number; qty: number; amount: number }>;
};

export const DUKAAN_PRICE = { monthly: 49, yearly: 499, trialDays: 15 };

export const CATEGORIES = [
  { label: "Atta-Chawal", emoji: "🌾" },
  { label: "Dal", emoji: "🫘" },
  { label: "Tel-Ghee", emoji: "🛢️" },
  { label: "Masale", emoji: "🌶️" },
  { label: "Doodh-Bread", emoji: "🥛" },
  { label: "Namkeen-Biscuit", emoji: "🍪" },
  { label: "Saaf-Safai", emoji: "🧼" },
  { label: "Sabzi-Fal", emoji: "🥬" },
  { label: "Other", emoji: "🛍️" },
];
export const categoryEmoji = (label: string) => CATEGORIES.find(item => item.label === label)?.emoji ?? "🛍️";

const starter = (name: string, nameHi: string, category: string, unit: string, price: number, emoji: string, mrp: number | null = null): DukaanItemInput =>
  ({ name, nameHi, category, unit, price, mrp, emoji, photo: "", inStock: true, sortOrder: 0 });

/** Common kirana items with a suggested rate: the shopkeeper ticks them, sets his own rate and is live in minutes. */
export const STARTER_ITEMS: DukaanItemInput[] = [
  starter("Chakki Atta", "चक्की आटा", "Atta-Chawal", "5 kg", 245, "🌾", 275),
  starter("Basmati Chawal", "बासमती चावल", "Atta-Chawal", "1 kg", 110, "🍚", 130),
  starter("Chawal", "चावल", "Atta-Chawal", "5 kg", 299, "🍚"),
  starter("Besan", "बेसन", "Atta-Chawal", "500 g", 55, "🟡"),
  starter("Maida", "मैदा", "Atta-Chawal", "1 kg", 45, "⚪"),
  starter("Suji", "सूजी", "Atta-Chawal", "500 g", 30, "🟡"),
  starter("Cheeni", "चीनी", "Atta-Chawal", "1 kg", 46, "🧂"),
  starter("Namak", "नमक", "Atta-Chawal", "1 kg", 25, "🧂"),
  starter("Arhar Dal", "अरहर दाल", "Dal", "1 kg", 165, "🫘", 180),
  starter("Moong Dal", "मूंग दाल", "Dal", "1 kg", 128, "🫛"),
  starter("Masoor Dal", "मसूर दाल", "Dal", "1 kg", 110, "🟠"),
  starter("Chana Dal", "चना दाल", "Dal", "1 kg", 95, "🟡"),
  starter("Kala Chana", "काला चना", "Dal", "1 kg", 95, "🟤"),
  starter("Rajma", "राजमा", "Dal", "500 g", 85, "🫘"),
  starter("Sarson Tel", "सरसों तेल", "Tel-Ghee", "1 L", 165, "🛢️", 185),
  starter("Refined Tel", "रिफाइंड तेल", "Tel-Ghee", "1 L", 142, "🫗"),
  starter("Desi Ghee", "देसी घी", "Tel-Ghee", "500 ml", 315, "🧈"),
  starter("Haldi Powder", "हल्दी", "Masale", "200 g", 48, "🟨"),
  starter("Lal Mirch Powder", "लाल मिर्च", "Masale", "200 g", 62, "🌶️"),
  starter("Dhaniya Powder", "धनिया", "Masale", "200 g", 40, "🌿"),
  starter("Garam Masala", "गरम मसाला", "Masale", "100 g", 58, "🧂"),
  starter("Jeera", "जीरा", "Masale", "100 g", 45, "🌿"),
  starter("Rai", "राई", "Masale", "100 g", 20, "⚫"),
  starter("Toned Doodh", "दूध", "Doodh-Bread", "1 L", 56, "🥛"),
  starter("Bread", "ब्रेड", "Doodh-Bread", "400 g", 45, "🍞"),
  starter("Dahi", "दही", "Doodh-Bread", "400 g", 40, "🥣"),
  starter("Paneer", "पनीर", "Doodh-Bread", "200 g", 90, "🧀"),
  starter("Makkhan", "मक्खन", "Doodh-Bread", "100 g", 58, "🧈"),
  starter("Ande", "अंडे", "Doodh-Bread", "6 pc", 42, "🥚"),
  starter("Aloo Bhujia", "आलू भुजिया", "Namkeen-Biscuit", "400 g", 99, "🥨"),
  starter("Glucose Biscuit", "बिस्कुट", "Namkeen-Biscuit", "pack of 4", 40, "🍪"),
  starter("Noodles", "नूडल्स", "Namkeen-Biscuit", "pack of 4", 56, "🍜"),
  starter("Chai Patti", "चाय पत्ती", "Namkeen-Biscuit", "250 g", 135, "🍵", 150),
  starter("Chips", "चिप्स", "Namkeen-Biscuit", "1 pack", 20, "🥔"),
  starter("Nahane ka Sabun", "साबुन", "Saaf-Safai", "pack of 4", 120, "🧼"),
  starter("Kapde ka Powder", "डिटर्जेंट", "Saaf-Safai", "1 kg", 110, "🫧"),
  starter("Bartan Bar", "बर्तन साबुन", "Saaf-Safai", "pack of 3", 30, "🧽"),
  starter("Floor Cleaner", "फ़र्श क्लीनर", "Saaf-Safai", "1 L", 99, "🧴"),
  starter("Toothpaste", "टूथपेस्ट", "Saaf-Safai", "150 g", 95, "🪥"),
  starter("Aloo", "आलू", "Sabzi-Fal", "1 kg", 30, "🥔"),
  starter("Pyaz", "प्याज़", "Sabzi-Fal", "1 kg", 40, "🧅"),
  starter("Tamatar", "टमाटर", "Sabzi-Fal", "1 kg", 35, "🍅"),
];

/** Item photos are served by the API host (api.invoicewala.shop/uploads/...). */
export function photoUrl(photo: string) {
  if (!photo) return "";
  return `${API_URL.replace(/\/api\/?$/, "")}${photo}`;
}

export const rupee = (n: number) => `₹${Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
export const shopLink = (slug: string) => `https://invoicewala.shop/shop/${slug}`;

/** "07:00" → "7am", "21:30" → "9:30pm". */
export function clock(value: string) {
  const [h, m] = value.split(":").map(Number);
  if (!Number.isFinite(h)) return value;
  const suffix = h >= 12 ? "pm" : "am", hour = h % 12 || 12;
  return m ? `${hour}:${String(m).padStart(2, "0")}${suffix}` : `${hour}${suffix}`;
}

/** Open now, by the shop's own opening hours, in India time. */
export function isOpenNow(open: string, close: string, now = new Date()) {
  const ist = new Date(now.getTime() + (now.getTimezoneOffset() + 330) * 60_000);
  const minutes = ist.getHours() * 60 + ist.getMinutes();
  const toMin = (v: string) => { const [h, m] = v.split(":").map(Number); return h * 60 + (m || 0); };
  const a = toMin(open), b = toMin(close);
  return a <= b ? minutes >= a && minutes < b : minutes >= a || minutes < b;
}
