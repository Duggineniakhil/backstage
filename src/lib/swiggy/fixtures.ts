import type { MenuItem, Product, Restaurant } from "../types";

// Sample data used until a real Swiggy account is connected.
// Restaurant names and prices here are invented; the app labels them as sample data.

type Row = [name: string, price: number, veg: 0 | 1, best: 0 | 1, rating: number, category: string, description?: string];

interface Fixture extends Restaurant {
  keywords: string;
  rows: Row[];
}

const R: Fixture[] = [
  {
    id: "smp-nawab",
    name: "Nawab's Dum Biryani",
    cuisines: ["Biryani", "Hyderabadi"],
    rating: 4.4,
    ratings: "5K+",
    etaMin: 28,
    distanceKm: 2.1,
    costForTwo: 350,
    pureVeg: false,
    area: "Kukatpally",
    image: "/media/food/biryani.jpg",
    open: true,
    keywords: "biryani hyderabadi rice mughlai dum",
    rows: [
      ["Chicken Dum Biryani", 229, 0, 1, 4.5, "Biryani", "Long-grain basmati, slow-cooked on dum. With raita and salan."],
      ["Chicken Dum Biryani Jumbo Pack", 599, 0, 1, 4.6, "Party packs", "Serves 6. With raita, salan and onions."],
      ["Mutton Dum Biryani Family Pack", 899, 0, 0, 4.4, "Party packs", "Serves 4."],
      ["Veg Dum Biryani", 179, 1, 0, 4.2, "Biryani", "Seasonal vegetables, saffron rice."],
      ["Veg Dum Biryani Family Pack", 379, 1, 1, 4.3, "Party packs", "Serves 4. With raita and salan."],
      ["Paneer Biryani Family Pack", 459, 1, 0, 4.2, "Party packs", "Serves 4."],
      ["Jain Veg Biryani Family Pack", 399, 1, 0, 4.1, "Party packs", "Serves 4. No onion, no garlic, no root vegetables."],
      ["Chicken 65", 219, 0, 1, 4.4, "Starters", "Serves 2."],
      ["Mirchi ka Salan", 49, 1, 0, 4.0, "Sides"],
      ["Boondi Raita", 35, 1, 0, 4.1, "Sides"],
      ["Double ka Meetha", 69, 1, 1, 4.5, "Desserts"],
      ["Qubani ka Meetha", 79, 1, 0, 4.3, "Desserts"],
      ["Soft Drink 750 ml", 60, 1, 0, 4.0, "Drinks", "Serves 3."],
    ],
  },
  {
    id: "smp-slice",
    name: "Slice Yard Pizza",
    cuisines: ["Pizza", "Italian"],
    rating: 4.2,
    ratings: "2K+",
    etaMin: 32,
    distanceKm: 3.4,
    costForTwo: 400,
    pureVeg: false,
    area: "Miyapur",
    image: "/media/food/pizza.jpg",
    open: true,
    keywords: "pizza italian fast food cheese",
    rows: [
      ["Margherita Medium", 199, 1, 1, 4.3, "Veg pizzas", "Serves 2. Classic cheese and tomato."],
      ["Farmhouse Medium", 259, 1, 0, 4.2, "Veg pizzas", "Serves 2. Capsicum, onion, tomato, mushroom."],
      ["Paneer Tikka Large", 449, 1, 1, 4.4, "Veg pizzas", "Serves 4."],
      ["Jain Margherita Medium", 209, 1, 0, 4.0, "Veg pizzas", "Serves 2. Jain: no onion, no garlic in the sauce."],
      ["Chicken Tikka Large", 499, 0, 1, 4.4, "Chicken pizzas", "Serves 4."],
      ["Pepperoni Medium", 299, 0, 0, 4.1, "Chicken pizzas", "Serves 2."],
      ["Garlic Breadsticks", 109, 1, 1, 4.2, "Sides", "Serves 2."],
      ["Choco Lava Cake", 99, 1, 1, 4.5, "Desserts"],
      ["Cola 1.25 L", 85, 1, 0, 4.0, "Drinks", "Serves 5."],
    ],
  },
  {
    id: "smp-udupi",
    name: "Udupi Sagar Tiffins",
    cuisines: ["South Indian", "Pure Veg"],
    rating: 4.5,
    ratings: "10K+",
    etaMin: 22,
    distanceKm: 1.2,
    costForTwo: 200,
    pureVeg: true,
    area: "JNTU Road",
    image: "/media/food/south-indian.jpg",
    open: true,
    keywords: "south indian dosa idli meals tiffin veg thali",
    rows: [
      ["Mini Meals", 110, 1, 1, 4.5, "Meals", "Rice, sambar, rasam, two curries, curd, papad."],
      ["South Indian Thali", 150, 1, 0, 4.4, "Meals", "Full meals with sweet and chapati."],
      ["Jain Mini Meals", 115, 1, 0, 4.2, "Meals", "Jain: no onion, no garlic, no root vegetables."],
      ["Masala Dosa", 85, 1, 1, 4.6, "Tiffin"],
      ["Idli Vada Combo", 70, 1, 0, 4.4, "Tiffin", "2 idli, 1 vada."],
      ["Veg Pulao", 105, 1, 0, 4.1, "Rice"],
      ["Curd Rice", 75, 1, 0, 4.3, "Rice"],
      ["Medu Vada (2 pcs)", 50, 1, 0, 4.3, "Sides"],
      ["Kesari Bath", 45, 1, 1, 4.4, "Desserts"],
      ["Filter Coffee", 30, 1, 1, 4.6, "Drinks"],
      ["Masala Buttermilk", 25, 1, 0, 4.2, "Drinks"],
    ],
  },
  {
    id: "smp-roll",
    name: "Roll Junction",
    cuisines: ["Rolls", "Fast Food"],
    rating: 4.1,
    ratings: "1K+",
    etaMin: 25,
    distanceKm: 1.8,
    costForTwo: 250,
    pureVeg: false,
    area: "Nizampet",
    image: "/media/food/rolls.jpg",
    open: true,
    keywords: "rolls wraps kathi frankie fast food",
    rows: [
      ["Paneer Tikka Roll", 99, 1, 1, 4.3, "Veg rolls"],
      ["Veg Seekh Roll", 79, 1, 0, 4.0, "Veg rolls"],
      ["Aloo Masala Roll", 65, 1, 0, 3.9, "Veg rolls"],
      ["Chicken Tikka Roll", 109, 0, 1, 4.4, "Chicken rolls"],
      ["Chicken Seekh Roll", 119, 0, 0, 4.2, "Chicken rolls"],
      ["Double Egg Roll", 75, 0, 0, 4.1, "Egg rolls"],
      ["Peri Peri Fries", 89, 1, 1, 4.2, "Sides", "Serves 2."],
      ["Masala Lemonade", 45, 1, 0, 4.0, "Drinks"],
      ["Walnut Brownie", 69, 1, 0, 4.3, "Desserts"],
    ],
  },
  {
    id: "smp-tadka",
    name: "Punjabi Tadka Dhaba",
    cuisines: ["North Indian", "Punjabi"],
    rating: 4.3,
    ratings: "3K+",
    etaMin: 35,
    distanceKm: 4.0,
    costForTwo: 350,
    pureVeg: false,
    area: "Hafeezpet",
    image: "/media/food/north-indian.jpg",
    open: true,
    keywords: "north indian punjabi thali paneer naan curry",
    rows: [
      ["Veg Thali", 139, 1, 1, 4.4, "Thalis", "2 roti, dal, paneer, rice, salad."],
      ["Chicken Thali", 169, 0, 1, 4.4, "Thalis", "2 roti, butter chicken, dal, rice, salad."],
      ["Jain Thali", 145, 1, 0, 4.1, "Thalis", "Jain: no onion, no garlic."],
      ["Chole Kulche (2 pcs)", 99, 1, 1, 4.3, "Combos"],
      ["Rajma Chawal Bowl", 109, 1, 0, 4.2, "Bowls"],
      ["Butter Chicken Rice Bowl", 149, 0, 1, 4.5, "Bowls"],
      ["Butter Naan", 35, 1, 0, 4.1, "Sides"],
      ["Sweet Lassi", 49, 1, 1, 4.4, "Drinks"],
      ["Gulab Jamun (2 pcs)", 45, 1, 1, 4.5, "Desserts"],
    ],
  },
  {
    id: "smp-chaat",
    name: "Tea Time & Chaat Co.",
    cuisines: ["Snacks", "Chaat", "Beverages"],
    rating: 4.4,
    ratings: "4K+",
    etaMin: 18,
    distanceKm: 0.9,
    costForTwo: 150,
    pureVeg: false,
    area: "JNTU Road",
    image: "/media/food/snacks.jpg",
    open: true,
    keywords: "snacks chaat tea chai samosa puff sandwich beverages",
    rows: [
      ["Pav Bhaji", 99, 1, 1, 4.4, "Chaat"],
      ["Jain Pav Bhaji", 105, 1, 0, 4.1, "Chaat", "Jain: no onion, no garlic, raw banana in place of potato."],
      ["Samosa Party Box", 270, 1, 1, 4.5, "Party packs", "20 pieces. Serves 10."],
      ["Samosa (2 pcs)", 30, 1, 1, 4.4, "Snacks"],
      ["Vada Pav", 35, 1, 0, 4.2, "Snacks"],
      ["Veg Grilled Sandwich", 60, 1, 0, 4.1, "Sandwiches"],
      ["Chicken Grilled Sandwich", 85, 0, 1, 4.3, "Sandwiches"],
      ["Chicken Puff", 35, 0, 0, 4.0, "Snacks"],
      ["Masala Chai Flask", 180, 1, 1, 4.6, "Drinks", "Serves 10. Comes with cups."],
      ["Jalebi (100 g)", 40, 1, 0, 4.3, "Desserts"],
    ],
  },
  {
    id: "smp-wok",
    name: "Wok This Way",
    cuisines: ["Chinese", "Momos"],
    rating: 4.0,
    ratings: "1K+",
    etaMin: 30,
    distanceKm: 2.7,
    costForTwo: 300,
    pureVeg: false,
    area: "Kukatpally",
    image: "/media/food/momos.jpg",
    open: true,
    keywords: "chinese momos noodles fried rice indo-chinese",
    rows: [
      ["Veg Hakka Noodles", 129, 1, 0, 4.0, "Noodles"],
      ["Chicken Hakka Noodles", 159, 0, 1, 4.2, "Noodles"],
      ["Veg Fried Rice", 125, 1, 0, 3.9, "Rice"],
      ["Chicken Fried Rice", 155, 0, 0, 4.1, "Rice"],
      ["Veg Momos (8 pcs)", 99, 1, 1, 4.3, "Momos"],
      ["Chicken Momos (8 pcs)", 119, 0, 1, 4.4, "Momos"],
      ["Spring Rolls (4 pcs)", 89, 1, 0, 3.9, "Sides", "Serves 2."],
      ["Lemon Iced Tea", 49, 1, 0, 4.0, "Drinks"],
    ],
  },
  {
    id: "smp-stack",
    name: "Stacked Burger Bar",
    cuisines: ["Burgers", "American"],
    rating: 4.2,
    ratings: "2K+",
    etaMin: 27,
    distanceKm: 3.1,
    costForTwo: 300,
    pureVeg: false,
    area: "Miyapur",
    image: "/media/food/burgers.jpg",
    open: true,
    keywords: "burgers american fries fast food",
    rows: [
      ["Aloo Tikki Burger", 69, 1, 0, 4.0, "Veg burgers"],
      ["Veg Supreme Burger", 119, 1, 1, 4.2, "Veg burgers"],
      ["Crispy Chicken Burger", 129, 0, 1, 4.4, "Chicken burgers"],
      ["Classic Salted Fries", 79, 1, 1, 4.1, "Sides", "Serves 2."],
      ["Cold Coffee", 89, 1, 0, 4.2, "Drinks"],
      ["Chocolate Sundae", 79, 1, 0, 4.1, "Desserts"],
    ],
  },
];

export function sampleRestaurants(query: string): Restaurant[] {
  const q = query.toLowerCase().trim();
  const words = q.split(/\s+/).filter(Boolean);
  const hit = R.filter((r) => {
    const hay = `${r.name} ${r.cuisines.join(" ")} ${r.keywords} ${r.rows.map((x) => x[0]).join(" ")}`.toLowerCase();
    return words.length === 0 || words.some((w) => hay.includes(w));
  });
  return hit.map(({ keywords: _k, rows: _r, ...rest }) => rest);
}

export function sampleMenu(restaurantId: string): MenuItem[] {
  const r = R.find((x) => x.id === restaurantId);
  if (!r) return [];
  return r.rows.map((row, i) => ({
    id: `${r.id}-${i + 1}`,
    name: row[0],
    price: row[1],
    isVeg: row[2] === 1,
    isBestseller: row[3] === 1,
    rating: row[4],
    category: row[5],
    description: row[6],
    inStock: true,
  }));
}

export function sampleRestaurant(id: string): Restaurant | undefined {
  const r = R.find((x) => x.id === id);
  if (!r) return undefined;
  const { keywords: _k, rows: _r, ...rest } = r;
  return rest;
}

export const SAMPLE_COUPONS = [
  { code: "PARTY10", title: "10% off up to ₹300", description: "On orders above ₹2,500", min: 2500, pct: 10, cap: 300, flat: 0 },
  { code: "BULK150", title: "Flat ₹150 off", description: "On orders above ₹4,000", min: 4000, pct: 0, cap: 150, flat: 150 },
  { code: "TRYNEW", title: "₹75 off your first order here", description: "New customers only", min: 199, pct: 0, cap: 75, flat: 75, never: true },
];

export const SAMPLE_PRODUCTS: (Product & { keywords: string })[] = [
  { id: "im-plates", name: "Paper Plates 9 inch", brand: "PaperLeaf", pack: "Pack of 25", price: 89, mrp: 110, inStock: true, keywords: "paper plates disposable plate" },
  { id: "im-spoons", name: "Wooden Spoons", brand: "PaperLeaf", pack: "Pack of 25", price: 75, mrp: 90, inStock: true, keywords: "spoons cutlery wooden spoon" },
  { id: "im-tissue", name: "Paper Napkins", brand: "Softly", pack: "100 pulls", price: 49, mrp: 60, inStock: true, keywords: "tissue napkins paper napkin" },
  { id: "im-water", name: "Packaged Drinking Water 1 L", brand: "Aquora", pack: "Pack of 12", price: 216, mrp: 240, inStock: true, keywords: "water bottle drinking water" },
  { id: "im-cups", name: "Paper Cups 150 ml", brand: "PaperLeaf", pack: "Pack of 50", price: 79, mrp: 95, inStock: true, keywords: "paper cups cup glass" },
  { id: "im-bags", name: "Garbage Bags Large", brand: "CleanUp", pack: "Pack of 30", price: 99, mrp: 120, inStock: true, keywords: "garbage bags trash bin bag" },
  { id: "im-fizzo", name: "Fizzo Zero Lime 250 ml", brand: "Fizzo", pack: "Can", price: 0, mrp: 40, inStock: true, keywords: "fizzo sample" },
  { id: "im-crunch", name: "CrunchBox Masala Mix 30 g", brand: "CrunchBox", pack: "Sachet", price: 0, mrp: 20, inStock: true, keywords: "crunchbox sample" },
];
