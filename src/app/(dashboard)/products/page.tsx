import { auth } from "@/lib/auth";
import { getProducts } from "@/app/actions/products";
import { getSettings } from "@/app/actions/settings";
import ProductsClient from "@/components/ProductsClient";

export const metadata = { title: "Products — StockFlow" };

export default async function ProductsPage() {
  const session = await auth();
  const organizationId = (session!.user as any).organizationId as string;
  const [products, settings] = await Promise.all([
    getProducts(),
    getSettings(),
  ]);
  const threshold = settings?.lowStockThreshold ?? 10;

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Products</h1>
        <p className="page-subtitle">
          Manage your product catalog and inventory levels.
        </p>
      </div>
      <div className="page-body">
        <ProductsClient
          products={products}
          defaultThreshold={threshold}
          organizationId={organizationId}
        />
      </div>
    </>
  );
}
