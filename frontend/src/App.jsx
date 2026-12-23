import { Navigate, Routes, Route } from "react-router-dom";

import PublicLayout from "./layouts/PublicLayout";
import AccountLayout from "./layouts/AccountLayout";
import AdminLayout from "./layouts/AdminLayout";
import { ProtectedRoute, AdminRoute } from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";
import PageLoader from "./components/PageLoader";

import LoginPage from "./pages/LoginPage";
import SetupAdminPage from "./pages/SetupAdminPage";
import FreeContentListPage from "./pages/FreeContentListPage";
import FreeContentDetailPage from "./pages/FreeContentDetailPage";
import PacksCatalogPage from "./pages/PacksCatalogPage";
import PackDetailPage from "./pages/PackDetailPage";
import SubPackDetailPage from "./pages/SubPackDetailPage";
import RoutineDetailPage from "./pages/RoutineDetailPage";
import CheckoutPage from "./pages/CheckoutPage";
import PersonalizedPage from "./pages/PersonalizedPage";

import ProfilePage from "./pages/account/ProfilePage";
import MyPacksPage from "./pages/account/MyPacksPage";
import CalendarPage from "./pages/account/CalendarPage";
import FavoritesPage from "./pages/account/FavoritesPage";
import HistoryPage from "./pages/account/HistoryPage";
import MyPurchasesPage from "./pages/account/MyPurchasesPage";
import WalksPage from "./pages/account/WalksPage";
import ChecksPage from "./pages/account/ChecksPage";

import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AdminPacksPage from "./pages/admin/AdminPacksPage";
import AdminFreeContentPage from "./pages/admin/AdminFreeContentPage";
import AdminPurchasesPage from "./pages/admin/AdminPurchasesPage";
import AdminCouponsPage from "./pages/admin/AdminCouponsPage";
import AdminUsersPage from "./pages/admin/AdminUsersPage";
import AdminPersonalizedPage from "./pages/admin/AdminPersonalizedPage";

import NotFoundPage from "./pages/NotFoundPage";

// MVP cerrado: sin sesion todo redirige al login; con sesion, cada rol va a su espacio.
function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="section"><PageLoader /></div>;
  if (!user) return <Navigate to="/ingresar" replace />;
  return <Navigate to={user.role === "admin" ? "/admin" : "/cuenta"} replace />;
}

export default function App() {
  return (
    <Routes>
      {/* Unicas pantallas publicas: login y alta inicial de la administradora */}
      <Route path="/ingresar" element={<LoginPage />} />
      <Route path="/setup-admin" element={<SetupAdminPage />} />
      <Route path="/crear-cuenta" element={<Navigate to="/ingresar" replace />} />
      <Route path="/" element={<RootRedirect />} />

      {/* App de clientas: todo requiere sesion, con navbar/footer publicos */}
      <Route element={<ProtectedRoute><PublicLayout /></ProtectedRoute>}>
        <Route path="/gratis" element={<FreeContentListPage />} />
        <Route path="/gratis/:id" element={<FreeContentDetailPage />} />
        <Route path="/packs" element={<PacksCatalogPage />} />
        <Route path="/packs/:slug" element={<PackDetailPage />} />
        <Route path="/sub-packs/:id" element={<SubPackDetailPage />} />
        <Route path="/personalizados" element={<PersonalizedPage />} />
        <Route path="/rutinas/:id" element={<RoutineDetailPage />} />
        <Route path="/checkout/:subPackId" element={<CheckoutPage />} />

        {/* Cuenta de usuaria */}
        <Route path="/cuenta" element={<AccountLayout />}>
          <Route index element={<ProfilePage />} />
          <Route path="packs" element={<MyPacksPage />} />
          <Route path="compras" element={<MyPurchasesPage />} />
          <Route path="calendario" element={<CalendarPage />} />
          <Route path="favoritos" element={<FavoritesPage />} />
          <Route path="historial" element={<HistoryPage />} />
          <Route path="caminatas" element={<WalksPage />} />
          <Route path="checks" element={<ChecksPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Panel admin (solo rol admin) */}
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminLayout />
          </AdminRoute>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="packs" element={<AdminPacksPage />} />
        <Route path="contenido-gratis" element={<AdminFreeContentPage />} />
        <Route path="compras" element={<AdminPurchasesPage />} />
        <Route path="cupones" element={<AdminCouponsPage />} />
        <Route path="usuarios" element={<AdminUsersPage />} />
        <Route path="personalizados" element={<AdminPersonalizedPage />} />
      </Route>
    </Routes>
  );
}
