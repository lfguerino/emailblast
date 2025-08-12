import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

const pageTitle = {
  "/": "Dashboard",
  "/dashboard": "Dashboard",
  "/contacts": "Contatos",
  "/inbox": "Inbox",
  "/campaigns": "Campanhas",
  "/logs": "Logs",
  "/settings": "Configurações",
};

const pageDescription = {
  "/": "Visão geral da sua campanha de email marketing",
  "/dashboard": "Visão geral da sua campanha de email marketing",
  "/contacts": "Gerencie sua lista de contatos",
  "/inbox": "Mensagens recebidas e conversas",
  "/campaigns": "Crie e gerencie suas campanhas de email",
  "/logs": "Histórico de operações e erros do sistema",
  "/settings": "Configurações de SMTP/IMAP e sistema",
};

export function Header() {
  const [location] = useLocation();
  const title = pageTitle[location as keyof typeof pageTitle] || "BulkMail Pro";
  const description = pageDescription[location as keyof typeof pageDescription] || "";

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 px-6 py-4" data-testid="header">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900" data-testid="page-title">
            {title}
          </h2>
          {description && (
            <p className="text-gray-600 mt-1" data-testid="page-description">
              {description}
            </p>
          )}
        </div>
        <div className="flex items-center space-x-4">
          {(location === "/campaigns" || location === "/") && (
            <Button 
              className="bg-primary text-white hover:bg-primary/90"
              data-testid="button-new-campaign"
            >
              <Plus className="w-4 h-4 mr-2" />
              Nova Campanha
            </Button>
          )}
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gray-300 rounded-full"></div>
            <span className="text-gray-700 font-medium" data-testid="user-name">
              João Silva
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
