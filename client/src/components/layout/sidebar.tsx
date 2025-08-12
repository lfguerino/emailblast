import { Link, useLocation } from "wouter";
import { 
  Speedometer, 
  AddressBook, 
  Mailbox, 
  PaperPlaneTilt, 
  ListChecks, 
  Gear,
  Envelope
} from "@phosphor-icons/react";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: Speedometer },
  { name: "Contatos", href: "/contacts", icon: AddressBook },
  { name: "Inbox", href: "/inbox", icon: Mailbox, badge: 3 },
  { name: "Campanhas", href: "/campaigns", icon: PaperPlaneTilt },
  { name: "Logs", href: "/logs", icon: ListChecks },
  { name: "Configurações", href: "/settings", icon: Gear },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <aside className="w-64 bg-white shadow-lg border-r border-gray-200" data-testid="sidebar">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
            <Envelope className="text-white" size={20} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">BulkMail Pro</h1>
            <p className="text-sm text-gray-500">Email Marketing Platform</p>
          </div>
        </div>
      </div>
      
      <nav className="p-4">
        <ul className="space-y-2">
          {navigation.map((item) => {
            const isActive = location === item.href || (item.href === "/dashboard" && location === "/");
            return (
              <li key={item.name}>
                <Link href={item.href}>
                  <div 
                    className={`flex items-center justify-between p-3 rounded-lg transition-colors cursor-pointer ${
                      isActive 
                        ? "bg-primary text-white" 
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                    data-testid={`nav-${item.name.toLowerCase().replace(' ', '-')}`}
                  >
                    <div className="flex items-center space-x-3">
                      <item.icon size={20} />
                      <span>{item.name}</span>
                    </div>
                    {item.badge && (
                      <span className="bg-info text-white text-xs px-2 py-1 rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
