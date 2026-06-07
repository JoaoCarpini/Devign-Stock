import { NavLink, Outlet } from "react-router-dom";
import { Package, History, Database, BarChart3 } from "lucide-react";
import logo from "@/assets/verallia-logo.png";

const navItems = [
  { to: "/", label: "Notas fiscais", icon: Package, end: true },
  { to: "/mensal", label: "Resumo mensal", icon: BarChart3 },
  { to: "/historico", label: "Historico", icon: History },
  { to: "/backup", label: "Backup", icon: Database },
];

export default function AppLayout() {
  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside className="w-60 shrink-0 border-r bg-sidebar flex flex-col">
        <div className="px-5 py-6 border-b">
          <div className="space-y-3">
            <img
              src={logo}
              alt="Verallia"
              className="h-14 w-full object-contain object-left"
            />
            <div className="pl-1">
              <p className="text-sm font-semibold leading-tight">Controle de NF</p>
              <p className="text-xs text-muted-foreground">Notas fiscais e valores mensais</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-sidebar-foreground hover:bg-primary-soft hover:text-primary"
                }`
              }
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 text-xs text-muted-foreground border-t">
          Dados salvos neste computador
        </div>
      </aside>
      <main className="flex-1 overflow-auto">
        <div className="max-w-6xl mx-auto p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
