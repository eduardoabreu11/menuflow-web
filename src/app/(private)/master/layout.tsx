import type { ReactNode } from "react";
import RoleGuard from "@/guards/RoleGuard";
import { MasterEmailAccess } from "./_components/masterEmailAccess";
import { MasterSidebar } from "./_components/masterSidebar";
import { MasterTopbar } from "./_components/masterTopbar";

export default function MasterLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard allowedRoles={["MASTER"]}>
      <MasterEmailAccess>
        <div className="sv-panel sv-master">
          <MasterSidebar />
          <div className="sv-master-area">
            <MasterTopbar />
            <main id="master-content" className="sv-master-page">{children}</main>
          </div>
        </div>
      </MasterEmailAccess>
    </RoleGuard>
  );
}
