"use client";

import { useState, useTransition } from "react";
import { updateSettings } from "@/app/actions/settings";
import { useRouter } from "next/navigation";

interface Props {
  currentThreshold: number;
}

export default function SettingsClient({ currentThreshold }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [threshold, setThreshold] = useState(currentThreshold);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);
    startTransition(async () => {
      const res = await updateSettings({ lowStockThreshold: threshold });
      if (res.error) {
        setError(res.error);
      } else {
        setSuccess(true);
        router.refresh();
        setTimeout(() => setSuccess(false), 3000);
      }
    });
  };

  return (
    <div className="card" style={{ maxWidth: 560 }}>
      <div className="card-header">
        <span className="card-title">Inventory Settings</span>
      </div>
      <div className="card-body">
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {error && <div className="alert alert-error">{error}</div>}
          {success && (
            <div className="alert alert-success">
              ✅ Settings saved successfully!
            </div>
          )}

          <div className="form-group">
            <label htmlFor="lowStockThreshold" className="form-label">
              Default Low Stock Threshold
            </label>
            <input
              id="lowStockThreshold"
              name="lowStockThreshold"
              type="number"
              min={0}
              className="form-input"
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              style={{ maxWidth: 200 }}
            />
            <p className="text-sm" style={{ color: "var(--text-muted)", marginTop: 6 }}>
              Products with quantity at or below this number will be flagged as low stock on the dashboard. Individual products can override this value.
            </p>
          </div>

          <div>
            <button
              id="save-settings-btn"
              type="submit"
              className="btn btn-primary"
              disabled={isPending}
            >
              {isPending ? <span className="spinner" /> : null}
              {isPending ? "Saving…" : "Save Settings"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
