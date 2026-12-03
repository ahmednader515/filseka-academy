export function storeContentError(title: string, description: string, imageUrl: string) {
  if (!title.trim()) return "اسم المنتج مطلوب";
  if (description.trim().length < 20 || description.trim() === title.trim()) return "اكتب وصفًا واضحًا للمنتج من 20 حرفًا على الأقل، مختلفًا عن عنوانه";
  const image = imageUrl.trim();
  if (!image || image.length > 2048) return "صورة المنتج مطلوبة";
  if (image.startsWith("/") && !image.startsWith("//") && !/[\\\s\u0000-\u001f]/.test(image)) return null;
  try { const url = new URL(image); if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password) return null; } catch { /* Invalid URL */ }
  return "رابط صورة المنتج غير صالح";
}
