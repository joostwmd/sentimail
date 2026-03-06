import { Link } from "@tanstack/react-router";

import { ModeToggle } from "./mode-toggle";
import UserMenu from "./user-menu";

export default function Header() {
  const links = [
    { to: "/", label: "Home" },
    { to: "/org/dashboard", label: "Dashboard" },
    { to: "/org/templates", label: "Templates" },
    { to: "/org/send-email", label: "Send test email" },
    { to: "/org/admin/queues", label: "Queues" },
    { to: "/org/settings/organization", label: "Organization" },
    { to: "/org/settings/providers", label: "Providers" },
  ] as const;

  return (
    <div>
      <div className="flex flex-row items-center justify-between px-2 py-1">
        <nav className="flex gap-4 text-lg">
          {links.map(({ to, label }) => {
            return (
              <Link key={to} to={to}>
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-2">
          <ModeToggle />
          <UserMenu />
        </div>
      </div>
      <hr />
    </div>
  );
}
