const PACK_IMAGES = [
  "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=1200&q=85",
  "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=1200&q=85",
  "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=1200&q=85",
];

const CATEGORY_IMAGES = {
  Tecnica: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=900&q=85",
  Movilidad: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=900&q=85",
  CORE: "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=900&q=85",
  Running: "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=900&q=85",
  Caminatas: "https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?auto=format&fit=crop&w=900&q=85",
};

export const HERO_IMAGE = "https://images.unsplash.com/photo-1486218119243-13883505764c?auto=format&fit=crop&w=1600&q=90";
export const WALK_IMAGE = "https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?auto=format&fit=crop&w=1200&q=85";
export const PERSONALIZED_IMAGE = "/personalizados-cta.jpg";
export const PROFILE_IMAGE = "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=85";

export function getPackImage(pack = {}, index = 0) {
  if (pack.coverImageUrl) return pack.coverImageUrl;
  const name = `${pack.slug || ""} ${pack.name || ""}`.toLowerCase();
  if (name.includes("run")) return CATEGORY_IMAGES.Running;
  if (name.includes("glute") || name.includes("glút")) return PACK_IMAGES[2];
  return PACK_IMAGES[index % PACK_IMAGES.length];
}

export function getFreeImage(item = {}) {
  return item.thumbnailUrl || CATEGORY_IMAGES[item.category] || PACK_IMAGES[0];
}
