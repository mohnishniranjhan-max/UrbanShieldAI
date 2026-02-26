import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import useAuthStore from './store/authStore';
import useThemeStore from './store/themeStore';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Assets from './pages/Assets';
import AssetDetail from './pages/AssetDetail';
import Alerts from './pages/Alerts';
import BudgetSimulator from './pages/BudgetSimulator';
import Rules from './pages/Rules';
import Reports from './pages/Reports';
import Priority from './pages/Priority';

function ProtectedRoute({ children }) {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    return isAuthenticated ? children : <Navigate to="/login" replace />;
}

export default function App() {
    const initialize = useThemeStore((s) => s.initialize);
    useEffect(() => { initialize(); }, []);

    return (
        <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
                <Route index element={<Dashboard />} />
                <Route path="assets" element={<Assets />} />
                <Route path="assets/:id" element={<AssetDetail />} />
                <Route path="alerts" element={<Alerts />} />
                <Route path="priority" element={<Priority />} />
                <Route path="budget" element={<BudgetSimulator />} />
                <Route path="rules" element={<Rules />} />
                <Route path="reports" element={<Reports />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}
