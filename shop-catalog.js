export const gearCategories = [
  { id: "packs", name: "Packs & bags", icon: "backpack" },
  { id: "footwear", name: "Footwear", icon: "signpost-split" },
  { id: "layers", name: "Clothing", icon: "cloud-snow" },
  { id: "camp", name: "Camp & sleep", icon: "tree" },
  { id: "accessories", name: "Trail essentials", icon: "compass" }
];

export const gearDepartments = [
  { id: "men", name: "Men", featured: "mens-pine-fleece" },
  { id: "women", name: "Women", featured: "womens-berry-trail-shell" },
  { id: "kids", name: "Kids", featured: "kids-little-ridge-pack" }
];

const catalog = [
  ["ridgeline-45", "Ridgeline 45 Trek Pack", "packs", 5499, "Forest green", "45 L", "A multi-day pack with an adjustable harness, a padded hip belt, and external lash points for gear you want within reach."],
  ["summit-hiker", "Summit Mid Hiking Boots", "footwear", 6299, "Sand / black", "UK sizing", "A mid-cut hiking boot with a lugged outsole, padded ankle collar, and a reinforced toe for uneven ground."],
  ["cloudbreak-shell", "Cloudbreak Rain Shell", "layers", 4499, "Burnt orange", "Unisex", "A hooded shell with adjustable cuffs, covered zip pockets, and a drop-tail hem for wet-weather layering."],
  ["stride-carbon", "Stride Carbon Trekking Poles", "accessories", 3699, "Black / cork", "Pair", "Collapsible poles with cork grips, adjustable wrist straps, and replaceable tips."],
  ["daybreak-25", "Daybreak 25 Trail Pack", "packs", 2999, "Midnight blue", "25 L", "A day pack with a ventilated back panel, stretch bottle pockets, and a front compartment for small essentials."],
  ["valley-low", "Valley Low Trail Shoes", "footwear", 3799, "Khaki", "UK sizing", "A low-cut trail shoe with breathable panels, cushioning, and a grippy outsole for everyday walks."],
  ["meadow-fleece", "Meadow Grid Fleece", "layers", 2399, "Oat", "Unisex", "A soft, easy-layering fleece with a high collar and a half-zip for adjusting warmth on the move."],
  ["altitude-vest", "Altitude Insulated Vest", "layers", 2899, "Charcoal", "Unisex", "A sleeveless insulated layer with zipped hand pockets and room to move over a fleece."],
  ["expedition-60", "Expedition 60 Trek Pack", "packs", 6899, "Olive", "60 L", "A roomy pack with a floating lid, side compression straps, and a separate lower compartment."],
  ["glacier-mid", "Glacier Mid Trek Boots", "footwear", 7499, "Slate grey", "UK sizing", "A weather-resistant boot with a high-traction sole and supportive mid-height collar."],
  ["ember-puffer", "Ember Insulated Jacket", "layers", 5899, "Mustard", "Unisex", "A quilted insulated jacket with a high collar and a full-length zip for cold mornings and camp evenings."],
  ["switchback-poles", "Switchback Alloy Trekking Poles", "accessories", 2499, "Alpine blue", "Pair", "Adjustable aluminium poles with comfortable grips and quick-lock levers that are easy to reach."],
  ["basecamp-two", "Basecamp 2 Dome Tent", "camp", 9499, "Sage green", "2 person", "A freestanding dome tent with a separate rainfly and mesh ventilation for two sleepers."],
  ["nightfall-bag", "Nightfall Sleeping Bag", "camp", 4699, "Rust", "Regular", "A mummy-shaped sleeping bag with a draft collar, hood drawcord, and a compression sack."],
  ["rest-ridge-mat", "Rest Ridge Foam Mat", "camp", 1599, "Olive", "Single", "A lightweight closed-cell mat with a textured surface that rolls up for easy packing."],
  ["spring-steel-bottle", "Spring Steel Trail Bottle", "accessories", 1099, "Brushed steel", "750 mL", "A refillable stainless-steel bottle with a screw-top lid and a carry loop."],
  ["dusk-headlamp", "Dusk Rechargeable Headlamp", "accessories", 1799, "Charcoal", "USB rechargeable", "A compact lamp with an adjustable headband and multiple brightness settings for camp and early starts."],
  ["ridge-sun-cap", "Ridge Sun Cap", "layers", 899, "Khaki", "Adjustable", "A lightweight cap with a wide bill, adjustable fit, and a neck flap for sunny routes."],
  ["merino-crew", "Merino Trek Crew Socks", "footwear", 799, "Slate", "Pair", "Cushioned crew socks with a merino blend, reinforced heel and toe, and an arch band."],
  ["frostline-gloves", "Frostline Insulated Gloves", "layers", 1399, "Black", "Unisex", "Insulated gloves with a textured palm, soft lining, and an adjustable wrist cuff."],
  ["dryline-set", "Dryline Roll-Top Bag Set", "packs", 1699, "Signal orange", "Set of 3", "Three roll-top bags in graduated sizes to organise spare clothing and keep gear separate."],
  ["campfire-mug", "Campfire Trail Mug", "camp", 699, "Sand", "350 mL", "A compact camp mug with a wide opening and a full-size handle."],
  ["trail-care-pouch", "Trail Care Gear Pouch", "accessories", 599, "Midnight blue", "Pouch only", "A zippered organiser for carrying your own first-aid supplies and other small essentials."],
  ["rapid-dry-towel", "Rapid Dry Trek Towel", "camp", 649, "Tan", "Medium", "A lightweight microfiber towel with a hanging loop for drying at camp."]
];

const colourChoices = [
  { id: "navy", name: "Navy", swatch: "#344669" },
  { id: "burgundy", name: "Burgundy", swatch: "#713b4d" },
  { id: "pine", name: "Pine green", swatch: "#375843" }
];

const productDetails = [
  ["Multi-day load carrying", "Adjust the harness and use the padded hip belt to keep the load close. Lash bulky items to the external attachment points."],
  ["Uneven hiking trails", "The padded mid-cut collar adds coverage around the ankle. A reinforced toe and lugged outsole are designed for rough ground."],
  ["Wet-weather layering", "Adjust the hood and cuffs as conditions change. The drop-tail hem adds coverage at the back and the zip pockets are covered."],
  ["Steep climbs and descents", "The pair collapses for packing. Cork grips and adjustable wrist straps help you set up a comfortable hold, and the tips are replaceable."],
  ["Day hikes and short outings", "A ventilated back panel sits against your back. Keep bottles in the stretch pockets and small essentials in the front compartment."],
  ["Everyday walks and light trails", "Breathable panels and cushioning suit longer walks. The low collar leaves more room around the ankle than a mid-cut boot."],
  ["Cool mornings and layered trail wear", "Use the half-zip to let heat out and the high collar for extra coverage when you stop."],
  ["Layering in cool conditions", "The sleeveless cut leaves your arms free and fits over a fleece. Zipped hand pockets keep small items close."],
  ["Longer treks with bulky kit", "Use the floating lid and compression straps to adjust the load. The lower compartment gives separate access to packed gear."],
  ["Trekking on rough ground", "The supportive mid-height collar, high-traction sole and weather-resistant upper suit mixed trail conditions."],
  ["Cold starts and evenings at camp", "Quilted insulation and a high collar add warmth during stops. The full-length zip makes the jacket easy to layer."],
  ["Adjusting pole length on the trail", "The aluminium poles come as a pair. Quick-lock levers make adjustments easy to reach."],
  ["Two-person camping", "The dome is freestanding. Use the separate rainfly for coverage and the mesh panels for ventilation."],
  ["Overnight camping", "A drawcord hood and draft collar reduce openings around the head and shoulders. The compression sack is included."],
  ["An extra layer between you and the ground", "The closed-cell foam mat has a textured surface and rolls up for packing."],
  ["Carrying water on the trail", "The stainless-steel bottle holds 750 mL. The screw-top lid has a loop for carrying it by hand."],
  ["Hands-free lighting around camp", "Adjust the headband and choose a brightness setting for the task. The lamp is rechargeable via USB."],
  ["Sunny walks and exposed trails", "The wide bill and neck flap add coverage. Adjust the fit before setting out."],
  ["Cushioning inside hiking footwear", "The merino-blend socks have a reinforced heel and toe and a band around the arch. Sold as a pair."],
  ["Cold mornings and campsite tasks", "Adjust the wrist cuffs for coverage. The soft-lined gloves have textured palms for grip."],
  ["Organising a trekking pack", "Three graduated sizes let you pack spare clothes and small items separately. Each bag closes with a roll top."],
  ["Hot drinks at camp", "The 350 mL mug has a wide opening and a full-size handle for holding it."],
  ["Keeping small essentials together", "Use the zippered pouch to organise your own supplies. The pouch is sold empty."],
  ["Travel and campsite wash-ups", "The lightweight microfiber towel has a loop so it can hang while drying."],
];

const departmentProducts = [
  {
    id: "mens-pine-fleece", department: "men", name: "Men’s Pine Ridge Fleece", category: "layers",
    price: 249_900, color: "Pine green", spec: "Quarter zip", sizes: ["S", "M", "L", "XL", "XXL"],
    description: "A pine-green grid fleece with a high collar and a TREKKING chest mark.",
    details: ["Cool mornings and mid-layer hiking", "The quarter zip lets you open the collar as you warm up on the trail."]
  },
  {
    id: "mens-slate-trek-pants", department: "men", name: "Men’s Slate Trek Pants", category: "layers",
    price: 289_900, color: "Slate blue", spec: "Waist sizing", sizes: ["30 in", "32 in", "34 in", "36 in", "38 in"],
    description: "Straight-leg trekking trousers with zip pockets and a TREKKING mark on the thigh.",
    details: ["Day hikes and travel days", "The thigh pocket keeps small essentials within reach without opening your pack."]
  },
  {
    id: "womens-berry-trail-shell", department: "women", name: "Women’s Berry Trail Shell", category: "layers",
    price: 349_900, color: "Deep berry", spec: "Hooded shell", sizes: ["XS", "S", "M", "L", "XL"],
    description: "A lightweight hooded outer layer with a full zip, discreet pockets, and a TREKKING chest mark.",
    details: ["Layering on breezy trails", "A shaped hem and adjustable hood make the shell easy to wear over a light base layer."]
  },
  {
    id: "womens-sage-trail-top", department: "women", name: "Women’s Sage Trail Top", category: "layers",
    price: 129_900, color: "Sage green", spec: "Long sleeve", sizes: ["XS", "S", "M", "L", "XL"],
    description: "A light long-sleeve jersey top with a crew neck, a curved hem, and a TREKKING chest mark.",
    details: ["Day walks and everyday layering", "The low-profile crew neck sits comfortably under an open fleece or shell."]
  },
  {
    id: "kids-summit-fleece", department: "kids", name: "Kids’ Summit Fleece", category: "layers",
    price: 159_900, color: "Ochre", spec: "Full zip", sizes: ["5–6 years", "7–8 years", "9–10 years", "11–12 years"],
    description: "A soft ochre fleece with a stand collar, two pockets, and a TREKKING chest mark.",
    details: ["Family walks and cool mornings", "The full-length zip makes it easy to take off or put on during stops."]
  },
  {
    id: "kids-little-ridge-pack", department: "kids", name: "Kids’ Little Ridge Pack", category: "packs",
    price: 139_900, color: "Teal / navy", spec: "8 L", sizes: [],
    description: "A compact teal-and-navy daypack with mesh bottle pockets and a TREKKING front pocket mark.",
    details: ["Family outings and short walks", "The front pocket separates small items from the main compartment, and the side pockets keep bottles handy."]
  }
];

const catalogProducts = catalog.map(([id, name, category, rupees, color, spec, description], index) => ({
  id, name, category, price: rupees * 100, color, spec, description, image: `/images/gear-${id}.webp`,
  details: productDetails[index],
  colours: [{ id: "", name: color }, ...colourChoices.filter(choice =>
    !((choice.id === "navy" && /blue/i.test(color)) || (choice.id === "pine" && /green|olive/i.test(color)))
  ).slice(0, 2)],
  sizes: category === "footwear" && spec === "UK sizing" ? ["UK 5", "UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11"] :
    spec === "Unisex" ? ["XS", "S", "M", "L", "XL"] : []
}));

export const gearProducts = [...catalogProducts, ...departmentProducts.map(product => ({
  ...product, image: `/images/gear-${product.id}.webp`, colours: [{ id: "", name: product.color }]
}))];

const byId = new Map(gearProducts.map(product => [product.id, product]));
export const gearProduct = id => byId.get(id);
export const gearColour = (product, id = "") => product?.colours.find(option => option.id === id);
export const gearLineKey = line => [line.productId, line.size, ...(line.colour ? [line.colour] : [])].join(":");
export const gearFreeShipping = 300_000;
const gearShipping = 14_900;

export const gearPaymentTestProduct = "payment-test";
export const gearPaymentTestCart = {
  lines: [{ productId: gearPaymentTestProduct, size: "", quantity: 1, price: 100, name: "₹1 payment test" }],
  quantity: 1,
  subtotal: 100,
  shipping: 0,
  total: 100
};

export function calculateGearCart(items) {
  if (!Array.isArray(items) || items.length > 24) throw new Error("A cart can have up to 24 different items.");
  const lines = new Map();
  for (const item of items) {
    const product = gearProduct(item?.productId);
    const size = item?.size ?? "";
    const colour = gearColour(product, item?.colour ?? "");
    const quantity = item?.quantity;
    if (!product || !colour || (product.sizes.length ? !product.sizes.includes(size) : size !== "") ||
        !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10) {
      throw new Error("Check the colour, size, and quantity of each item in your cart.");
    }
    const line = { productId: product.id, size, quantity, price: product.price, name: product.name,
      ...(colour.id ? { colour: colour.id, colourName: colour.name } : {}) };
    const key = gearLineKey(line);
    if (lines.has(key)) throw new Error("Combine matching items into one cart line.");
    lines.set(key, line);
  }
  const cart = [...lines.values()];
  const subtotal = cart.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const shipping = subtotal && subtotal < gearFreeShipping ? gearShipping : 0;
  return { lines: cart, quantity: cart.reduce((sum, line) => sum + line.quantity, 0), subtotal, shipping, total: subtotal + shipping };
}
