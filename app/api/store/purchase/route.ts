import { queueMail } from "@/lib/mail";
import { siteUrl } from "@/lib/site-content";
import { getUserById, sql } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/session";
import { authOptions } from "@/lib/auth";
import { buyStoreProduct } from "@/lib/db";

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  if (session.user.role !== "STUDENT") {
    return NextResponse.json({ error: "الشراء متاح للطلاب فقط" }, { status: 403 });
  }

  let body: { productId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }
  const productId = String(body.productId ?? "").trim();
  if (!productId) return NextResponse.json({ error: "productId مطلوب" }, { status: 400 });

  try {
    const out = await buyStoreProduct(session.user.id, productId);
    const [user, products] = await Promise.all([getUserById(session.user.id), sql`SELECT title, price FROM "StoreProduct" WHERE id = ${productId}`]);
    if (user && products[0]) await queueMail("purchase", user.email, { name: user.name, item: String(products[0].title), amount: String(products[0].price), url: `${siteUrl()}/store` }, `store-purchase:${user.id}:${productId}`).catch(() => console.error("Store receipt email pending"));
    return NextResponse.json({ success: true, ...out });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "فشل شراء المنتج";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
