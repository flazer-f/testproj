import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

export const metadata = {
  title: "Dashboard — StockFlow",
};

async function getDashboardData(organizationId: string) {
  const [products, settings] = await Promise.all([
    prisma.product.findMany({ where: { organizationId } }),
    prisma.settings.findUnique({ where: { organizationId } }),
  ]);

  const threshold = settings?.lowStockThreshold ?? 10;
  const lowStockItems = products.filter(
    (p) => p.quantity <= (p.lowStockThreshold ?? threshold)
  );
  const totalUnits = products.reduce((sum, p) => sum + p.quantity, 0);
  const totalValue = products.reduce(
    (sum, p) => sum + p.quantity * p.sellingPrice,
    0
  );

  return { products, lowStockItems, totalUnits, totalValue, threshold };
}

export default async function DashboardPage() {
  const session = await auth();
  const organizationId = (session!.user as any).organizationId as string;
  const { products, lowStockItems, totalUnits, totalValue } =
    await getDashboardData(organizationId);

  const outOfStock = products.filter((p) => p.quantity === 0).length;

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">
          Your inventory overview at a glance.
        </p>
      </div>

      <div className="page-body">
        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon indigo">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              </svg>
            </div>
            <div className="stat-value">{products.length}</div>
            <div className="stat-label">Total Products</div>
          </div>

          <div className="stat-card">
            <div className="stat-icon green">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="1" x2="12" y2="23" />
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            </div>
            <div className="stat-value">${totalValue.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</div>
            <div className="stat-label">Inventory Value</div>
          </div>

          <div className="stat-card">
            <div className="stat-icon indigo">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            </div>
            <div className="stat-value">{totalUnits.toLocaleString()}</div>
            <div className="stat-label">Total Units in Stock</div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ background: "var(--warning-bg)", color: "var(--warning)" }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </div>
            <div className="stat-value" style={{ color: lowStockItems.length > 0 ? "var(--warning)" : "var(--text-primary)" }}>
              {lowStockItems.length}
            </div>
            <div className="stat-label">Low Stock Alerts</div>
          </div>

          {outOfStock > 0 && (
            <div className="stat-card">
              <div className="stat-icon red">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                </svg>
              </div>
              <div className="stat-value" style={{ color: "var(--danger)" }}>{outOfStock}</div>
              <div className="stat-label">Out of Stock</div>
            </div>
          )}
        </div>

        {/* Low Stock Table */}
        {lowStockItems.length > 0 ? (
          <div className="card">
            <div className="card-header">
              <span className="card-title">⚠️ Low Stock Items</span>
              <Link href="/products" className="btn btn-secondary btn-sm">
                Manage Products
              </Link>
            </div>
            <div className="table-wrapper" style={{ border: "none", borderRadius: 0 }}>
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Current Stock</th>
                    <th>Threshold</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStockItems.map((item) => (
                    <tr key={item.id}>
                      <td style={{ fontWeight: 600 }}>{item.name}</td>
                      <td><span className="font-mono">{item.sku}</span></td>
                      <td style={{ fontWeight: 700, color: item.quantity === 0 ? "var(--danger)" : "var(--warning)" }}>
                        {item.quantity}
                      </td>
                      <td className="text-muted">{item.lowStockThreshold ?? "Org default"}</td>
                      <td>
                        {item.quantity === 0 ? (
                          <span className="badge badge-red">Out of Stock</span>
                        ) : (
                          <span className="badge badge-yellow">Low Stock</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="card">
            <div className="card-body">
              <div className="empty-state">
                <div className="empty-state-icon">✅</div>
                <div className="empty-state-title">All stocked up!</div>
                <p className="text-muted">No products are below their low stock threshold.</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
