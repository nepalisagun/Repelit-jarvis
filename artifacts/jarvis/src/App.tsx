import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import JarvisLayout from "@/components/jarvis-layout";
import SystemPage from "@/pages/system";
import FilesPage from "@/pages/files";
import ControlsPage from "@/pages/controls";
import MarketPage from "@/pages/market";
import DocsPage from "@/pages/docs";
import PrintPage from "@/pages/print";
import ModelsPage from "@/pages/models";
import GpioPage from "@/pages/gpio";
import ScriptsPage from "@/pages/scripts";
import SettingsPage from "@/pages/settings";

const queryClient = new QueryClient();

function Router() {
  return (
    <JarvisLayout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/system" component={SystemPage} />
        <Route path="/files" component={FilesPage} />
        <Route path="/controls" component={ControlsPage} />
        <Route path="/market" component={MarketPage} />
        <Route path="/models" component={ModelsPage} />
        <Route path="/gpio" component={GpioPage} />
        <Route path="/scripts" component={ScriptsPage} />
        <Route path="/settings" component={SettingsPage} />
        <Route path="/print" component={PrintPage} />
        <Route path="/docs" component={DocsPage} />
        <Route component={NotFound} />
      </Switch>
    </JarvisLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
