export const SHIPPING = { flat: 8, express: 18, freeOver: 150 };
export const COUPONS = { WELCOME10: 10, IHSAAN15: 15 };
export const STAGES = ["Order placed", "Packed", "Shipped", "Delivered"];
export const NOTES = {
  top: "Bergamot, Black Pepper, Cardamom",
  heart: "Orris, Jasmine, Cedarwood",
  base: "Amber, Sandalwood, Musk",
};

export const DEFAULT_CONTENT = {
  hero_image: { image: "/assets/images/hero-photo-full.png", alt: "Maison Ihsaan Ali signature fragrance collection", video: "/assets/videos/hero_bg.mp4" },
  lifestyle_image: { image: "/assets/images/woman-used-poster.jpg", alt: "Maison Ihsaan Ali fragrance in a lifestyle setting", video: "/assets/videos/woman_used.mp4" },
  hero_copy: {
    eyebrow: "Fine fragrance for a more meaningful you",
    heading: "A signature begins with a scent.",
    body: "Three signatures — Imperial Blanc, Velvet Smoke and Saffron Noir. Distinct expressions of one house standard.",
    button_text: "Discover the Collection",
    button_href: "/shop",
  },
  collection_copy: {
    eyebrow: "The collection",
    heading: "Three Signatures. One House.",
    body: "Imperial Blanc, Velvet Smoke and Saffron Noir — find the expression that feels like yours.",
    button_text: "Shop all",
    button_href: "/shop",
  },
  lifestyle_copy: {
    eyebrow: "A moment, made yours",
    heading: "Wear a scent that stays with you.",
    body: "Find the fragrance that feels like your own, from the first spray to the last note.",
    button_text: "Find your fragrance",
    button_href: "/shop",
  },
};

export const PRODUCTS = [
  {
    id: "edp",
    type: "fragrance",
    name: "Imperial Blanc Eau de Parfum",
    short: "Eau de Parfum",
    price: 120,
    stock: 24,
    size: "50 ml",
    tag: "Bright. Airy. Effortless.",
    img: "/assets/uploads/product-edp-db4a5710-6b2a-4360-8980-2c15fa34909a.jpg",
    desc: "Imperial Blanc opens with a luminous white-floral accord over clean musk and soft woods — a composed signature for daylight hours.",
  },
  {
    id: "edt",
    type: "fragrance",
    name: "Velvet Smoke Eau de Toilette",
    short: "Eau de Toilette",
    price: 120,
    stock: 3,
    size: "50 ml",
    tag: "Luminous. Elegant. Refined.",
    img: "/assets/uploads/product-edt-c6855cfe-8f47-4cf0-b193-be50950b2e47.png",
    desc: "Velvet Smoke is a warm, spiced heart over smoked birch and amber that settles close to the skin.",
  },
  {
    id: "ext",
    type: "fragrance",
    name: "Saffron Noir Extrait de Parfum",
    short: "Extrait de Parfum",
    price: 140,
    stock: 12,
    size: "50 ml",
    tag: "Opulent. Smouldering. Unforgettable.",
    img: "/assets/uploads/product-ext-6f1ea859-a85f-4ea7-9a8e-2f03a7aa188c.png",
    desc: "Saffron Noir wraps rare saffron and dark resins around ambergris and oud — our deepest, most nocturnal extrait.",
  },
];

export const CURRENCY = {
  code: process.env.NEXT_PUBLIC_STORE_CURRENCY || "PKR",
  symbol: process.env.NEXT_PUBLIC_STORE_CURRENCY_SYMBOL || "Rs. ",
};

export const productById = (id) => PRODUCTS.find((product) => product.id === id);

export const money = (amount) => {
  const num = Number(amount) || 0;
  const isPkr = CURRENCY.code.toUpperCase() === "PKR" || CURRENCY.symbol.includes("Rs");
  if (isPkr) {
    return `${CURRENCY.symbol}${num.toLocaleString("en-PK", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  }
  return `${CURRENCY.symbol}${(Math.round(num * 100) / 100).toFixed(num % 1 ? 2 : 0)}`;
};
