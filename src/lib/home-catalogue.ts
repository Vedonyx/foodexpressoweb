import type { Category, Product } from './model';

export const homeCategories: { category: Category; label: string; coverId: string }[] = [
  { category: 'Thalis', label: 'Thalis', coverId: 'deluxe-thali' },
  { category: 'Rice bowls', label: 'Rice bowls', coverId: 'rajma-rice' },
  { category: 'Curries', label: 'Curries', coverId: 'kadhai-paneer' },
  { category: 'Tandoori', label: 'Tandoori', coverId: 'paneer-tikka' },
  { category: 'Chinese', label: 'Chinese', coverId: 'veg-noodles' },
  { category: 'Rice & biryani', label: 'Biryani & rice', coverId: 'chicken-biryani' },
  { category: 'Breads', label: 'Breads', coverId: 'garlic-naan' },
  { category: 'Sides', label: 'Sides', coverId: 'honey-chilli-potato' },
];

export type HomeCollection = {
  key: string;
  title: string;
  category: Category | 'All';
  items: Product[];
  under?: number;
};

export const isInStock = (p: Product) => p.available && !p.archived && p.stock > 0;

export function categoryPreviews(products: Product[]) {
  return homeCategories.flatMap(category => {
    const matching = products.filter(p => p.category === category.category && !p.archived);
    const cover = matching.find(p => p.id === category.coverId && isInStock(p))
      ?? matching.find(isInStock) ?? matching[0];
    return cover ? [{ ...category, product: cover }] : [];
  });
}

export function homeCollections(products: Product[]): HomeCollection[] {
  const available = products.filter(isInStock);
  const choose = (category: Category, preferred: string[]) => {
    const matches = available.filter(p => p.category === category);
    return [
      ...preferred.flatMap(id => matches.filter(p => p.id === id)),
      ...matches.filter(p => !preferred.includes(p.id)),
    ].slice(0, 6);
  };
  const sections: HomeCollection[] = [
    { key: 'thalis', title: 'Thali favourites', category: 'Thalis',
      items: choose('Thalis', ['veg-thali', 'special-veg-thali', 'butter-chicken-thali', 'amritsari-thali']) },
    { key: 'bowls', title: 'Rice bowls & quick lunches', category: 'Rice bowls',
      items: choose('Rice bowls', ['rajma-rice', 'chole-rice', 'dal-makhani-with-rice', 'kadhi-rice', 'egg-rice-combo']) },
    { key: 'curries', title: 'Curries for every craving', category: 'Curries',
      items: choose('Curries', ['kadhai-paneer', 'dal-makhani', 'shahi-paneer', 'butter-chicken', 'chicken-curry']) },
    { key: 'tandoor', title: 'Fresh from the tandoor', category: 'Tandoori',
      items: choose('Tandoori', ['paneer-tikka', 'malai-chaap']) },
    { key: 'chinese', title: 'Wok-tossed favourites', category: 'Chinese',
      items: choose('Chinese', ['veg-noodles', 'chilli-paneer-dry', 'chicken-noodles', 'veg-fried-rice']) },
    { key: 'biryani', title: 'Biryani & aromatic rice', category: 'Rice & biryani',
      items: choose('Rice & biryani', ['chicken-biryani', 'jeera-rice', 'plain-rice']) },
    { key: 'breads', title: 'Complete your meal', category: 'Breads',
      items: choose('Breads', ['garlic-naan', 'tawa-roti', 'butter-naan', 'lachha-paratha']) },
  ];
  const additions = available.filter(p => p.sortOrder == null);
  const discounted = available.filter(p => (p.discountPercent ?? 0) > 0);
  const mealCategories: Category[] = ['Thalis', 'Rice bowls', 'Curries', 'Tandoori', 'Chinese', 'Rice & biryani'];
  const value = available.filter(p => p.price < 200 && mealCategories.includes(p.category)).sort((a,b) => a.price-b.price);
  if (value.length) sections.splice(2,0,{key:'value',title:'Good food under ₹200',category:'All',under:200,items:value.slice(0,6)});
  if (discounted.length) sections.unshift({key:'discounts',title:'Special prices on the menu',category:'All',items:discounted.slice(0,6)});
  if (additions.length) sections.unshift({key:'additions',title:'More to discover',category:'All',items:additions.slice(0,6)});
  return sections.filter(s => s.items.length);
}
