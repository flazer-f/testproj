import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import SidebarClient from "@/components/SidebarClient";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const user = session.user as any;

  return (
    <div className="app-shell">
      <SidebarClient
        userName={user.name || user.email}
        orgName={user.organizationName}
        userEmail={user.email}
      />
      <div className="main-content">{children}</div>
    </div>
  );
}
