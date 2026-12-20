import type { Product } from './model';
export const campaigns = [
  ['rajma-rice', '#CF0008', '#FFF9E7'],
  ['deluxe-thali', '#EB588B', '#49001D'],
  ['amritsari-thali', '#005563', '#FFFFFF'],
  ['shahi-paneer-thali', '#C30411', '#FFF7DB'],
  ['special-veg-thali', '#A5D4E3', '#45192A'],
  ['butter-chicken-thali', '#007C27', '#FFFFEF'],
  ['paneer-tikka', '#FF5900', '#331712'],
  ['chicken-biryani', '#680112', '#FFF5DA'],
] as const;
export function getStories(items: Product[]) {
  return campaigns.flatMap(([id, bg, ink]) => {
    const dish = items.find((p) => p.id === id && p.available && !p.archived && p.stock > 0);
    return dish ? [{ id, dish, bg, ink }] : [];
  });
}
export type Story = ReturnType<typeof getStories>[number];
