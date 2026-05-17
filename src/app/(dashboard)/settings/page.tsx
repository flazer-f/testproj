import { getSettings } from "@/app/actions/settings";
import SettingsClient from "@/components/SettingsClient";

export const metadata = { title: "Settings — StockFlow" };

export default async function SettingsPage() {
  const settings = await getSettings();

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">
          Configure your organization&apos;s inventory preferences.
        </p>
      </div>
      <div className="page-body">
        <SettingsClient currentThreshold={settings?.lowStockThreshold ?? 10} />
      </div>
    </>
  );
}
