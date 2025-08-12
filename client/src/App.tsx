import { Switch, Route, useLocation } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Sidebar } from "./components/layout/sidebar";
import { Header } from "./components/layout/header";
import Dashboard from "./pages/dashboard";
import Contacts from "./pages/contacts";
import Inbox from "./pages/inbox";
import Campaigns from "./pages/campaigns";
import Settings from "./pages/settings";
import Logs from "./pages/logs";
import NotFound from "./pages/not-found";

function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-neutral">
      <Sidebar />
      <main className="flex-1 overflow-hidden">
        <Header />
        <div className="h-full overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={() => <AppLayout><Dashboard /></AppLayout>} />
      <Route path="/dashboard" component={() => <AppLayout><Dashboard /></AppLayout>} />
      <Route path="/contacts" component={() => <AppLayout><Contacts /></AppLayout>} />
      <Route path="/inbox" component={() => <AppLayout><Inbox /></AppLayout>} />
      <Route path="/campaigns" component={() => <AppLayout><Campaigns /></AppLayout>} />
      <Route path="/logs" component={() => <AppLayout><Logs /></AppLayout>} />
      <Route path="/settings" component={() => <AppLayout><Settings /></AppLayout>} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
