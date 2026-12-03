import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/session";
import { authOptions } from "@/lib/auth";
import { deleteStoreProduct, updateStoreProduct, listStoreProductsAll } from "@/lib/db";
import { storeContentError } from "@/lib/store-content";
import { isAllowedRequestOrigin } from "@/lib/request-origin";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }
  const { id } = await params;
  if (!isAllowedRequestOrigin(request)) return NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 403 });
  let body: {
    title?: string;
    description?: string;
    price?: number;
    costPrice?: number;
    imageUrl?: string | null;
    pdfUrl?: string | null;
    isActive?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }
  try {
    const product = (await listStoreProductsAll()).find(product => product.id === id);
    if (!product) return NextResponse.json({ error: "المنتج غير موجود" }, { status: 404 });
    const contentError = storeContentError(String(body.title ?? product.title), String(body.description ?? product.description), body.imageUrl === undefined ? product.imageUrl || "" : String(body.imageUrl ?? ""));
    if (contentError) return NextResponse.json({ error: contentError }, { status: 400 });
    let cost_price: number | undefined;
    if (body.costPrice !== undefined) {
      const c = Number(body.costPrice);
      if (!Number.isFinite(c) || c < 0) {
        return NextResponse.json({ error: "تكلفة الوحدة غير صالحة" }, { status: 400 });
      }
      cost_price = c;
    }
    await updateStoreProduct(id, {
      title: body.title,
      description: body.description,
      price: body.price,
      cost_price,
      image_url: body.imageUrl,
      pdf_url: body.pdfUrl,
      is_active: body.isActive,
    });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "فشل تحديث المنتج" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }
  const { id } = await params;
  try {
    await deleteStoreProduct(id);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "فشل حذف المنتج" }, { status: 500 });
  }
}
