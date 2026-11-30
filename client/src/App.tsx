import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { DataProvider } from "./context/DataContext";
import DashboardLayout from "./layouts/DashboardLayout";
import Home from "./pages/Home";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import Signup from "./pages/Signup";
import Activity from "./pages/dashboard/Activity";
import Expenses from "./pages/dashboard/Expenses";
import GroupDetail from "./pages/dashboard/GroupDetail";
import Groups from "./pages/dashboard/Groups";
import Overview from "./pages/dashboard/Overview";
import Payments from "./pages/dashboard/Payments";
import Reports from "./pages/dashboard/Reports";
import SplitBill from "./pages/dashboard/SplitBill";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DataProvider>
                  <DashboardLayout />
                </DataProvider>
              </ProtectedRoute>
            }
          >
            <Route index element={<Overview />} />
            <Route path="expenses" element={<Expenses />} />
            <Route path="groups" element={<Groups />} />
            <Route path="groups/:groupId" element={<GroupDetail />} />
            <Route path="split" element={<SplitBill />} />
            <Route path="payments" element={<Payments />} />
            <Route path="activity" element={<Activity />} />
            <Route path="reports" element={<Reports />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
