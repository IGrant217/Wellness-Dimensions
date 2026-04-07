import { useEffect } from "react";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setAuthTokenGetter, ApiError } from "@workspace/api-client-react";
import { getToken, removeToken, removeUser } from "@/lib/auth";
import { AppThemeProvider } from "@/context/AppThemeContext";

import Layout from "@/components/layout";
import Login from "@/pages/login";
import Feed from "@/pages/feed";
import Journal from "@/pages/journal";
import Academic from "@/pages/academic";
import Community from "@/pages/community";
import Rewards from "@/pages/rewards";
import Room from "@/pages/room";
import Events from "@/pages/events";
import Insights from "@/pages/insights";
import Profile from "@/pages/profile";
import NotFound from "@/pages/not-found";
import DimensionPage from "@/pages/dimension";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status === 401) return false;
        return failureCount < 2;
      },
    },
    mutations: {
      onError: (error) => {
        if (error instanceof ApiError && error.status === 401) {
          removeToken();
          removeUser();
          queryClient.clear();
          window.location.replace("/login");
        }
      },
    },
  },
});

queryClient.getQueryCache().subscribe((event) => {
  if (
    event.type === "updated" &&
    event.action.type === "error" &&
    event.action.error instanceof ApiError &&
    event.action.error.status === 401
  ) {
    removeToken();
    removeUser();
    queryClient.clear();
    window.location.replace("/login");
  }
});

setAuthTokenGetter(() => {
  return getToken();
});

function AuthGuard({ children }: { children: React.ReactNode }) {
  const [, setLocation] = useLocation();
  const token = getToken();

  useEffect(() => {
    if (!token) {
      setLocation("/login");
    }
  }, [token, setLocation]);

  if (!token) return null;

  return <>{children}</>;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route>
        <Layout>
          <AuthGuard>
            <Switch>
              <Route path="/" component={Feed} />
              <Route path="/journal" component={Journal} />
              <Route path="/academic" component={Academic} />
              <Route path="/community" component={Community} />
              <Route path="/rewards" component={Rewards} />
              <Route path="/room" component={Room} />
              <Route path="/events" component={Events} />
              <Route path="/insights" component={Insights} />
              <Route path="/profile" component={Profile} />
              <Route path="/physical" component={DimensionPage} />
              <Route path="/emotional" component={DimensionPage} />
              <Route path="/social" component={DimensionPage} />
              <Route path="/spiritual" component={DimensionPage} />
              <Route path="/environmental" component={DimensionPage} />
              <Route path="/financial" component={DimensionPage} />
              <Route path="/occupational" component={DimensionPage} />
              <Route path="/belonging" component={DimensionPage} />
              <Route path="/purpose" component={DimensionPage} />
              <Route component={NotFound} />
            </Switch>
          </AuthGuard>
        </Layout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <AppThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </AppThemeProvider>
  );
}

export default App;
