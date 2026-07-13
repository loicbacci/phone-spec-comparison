import { LocationProvider, Route, Router } from "preact-iso";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Layout } from "./components/Layout";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { PhonesPage } from "./pages/PhonesPage";
import { PhoneFormPage } from "./pages/PhoneFormPage";
import { ProcessorsPage } from "./pages/ProcessorsPage";
import { ProcessorFormPage } from "./pages/ProcessorFormPage";
import { ProcessorDetailPage } from "./pages/ProcessorDetailPage";
import { ComparePage } from "./pages/ComparePage";
import { FamiliesPage } from "./pages/FamiliesPage";
import { SettingsPage } from "./pages/SettingsPage";

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LocationProvider>
        <Layout>
          <Router>
            <Route path="/login" component={LoginPage} />
            <Route path="/register" component={RegisterPage} />
            <Route path="/" component={PhonesPage} />
            <Route path="/phones/new" component={PhoneFormPage} />
            <Route path="/phones/:id/edit" component={PhoneFormPage} />
            <Route path="/processors" component={ProcessorsPage} />
            <Route path="/processors/new" component={ProcessorFormPage} />
            <Route path="/processors/:id" component={ProcessorDetailPage} />
            <Route path="/processors/:id/edit" component={ProcessorFormPage} />
            <Route path="/compare" component={ComparePage} />
            <Route path="/families" component={FamiliesPage} />
            <Route path="/settings" component={SettingsPage} />
          </Router>
        </Layout>
      </LocationProvider>
    </QueryClientProvider>
  );
}
