import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { lazy, Suspense } from "react";
import { MainLayout } from "./components/layout/MainLayout";
import { Toaster } from "sonner";
import ProtectedRoute from "./components/shared/ProtectedRoute";
import LoadingScreen from "./components/shared/LoadingScreen";

const LoginPage = lazy(() => import("./pages/login"));
const SignupPage = lazy(() => import("./pages/signup"));
const SettingsPage = lazy(() => import("./pages/settings"));
const DashboardPage = lazy(() => import("./pages/dashboard"));
const UploadPage = lazy(() => import("./pages/upload"));
const VaultPage = lazy(() => import("./pages/vault"));
const MapPage = lazy(() => import("./pages/map").then(({ MapPage }) => ({ default: MapPage })));
const StatsPage = lazy(() => import("./pages/stats"));
const LabPage = lazy(() => import("./pages/lab"));

const AppRouter = () => {
  return (
    <>
      <Toaster position="bottom-left" richColors />
      <BrowserRouter>
        <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage></SignupPage>} />

          <Route
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/stats" element={<StatsPage />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/lab" element={<Navigate to="/vault" replace />} />
            <Route path="/lab/:id" element={<LabPage />} />
            <Route path="/upload" element={<UploadPage />} />
            <Route path="/vault" element={<VaultPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<>404</>} />
        </Routes>
        </Suspense>
      </BrowserRouter>
    </>
  );
};

export default AppRouter;
