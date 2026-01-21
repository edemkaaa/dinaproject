import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/Layout/MainLayout';
import Dashboard from './pages/Dashboard';
import Shipments from './pages/Shipments';
import Movement from './pages/Movement';
import Documents from './pages/Documents';
import Statistics from './pages/Statistics';
import AutoPickup from './pages/AutoPickup';
import PrivacyPolicy from './pages/PrivacyPolicy';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="shipments" element={<Shipments />} />
          <Route path="movement" element={<Movement />} />
          <Route path="documents" element={<Documents />} />
          <Route path="statistics" element={<Statistics />} />
          <Route path="auto-pickup" element={<AutoPickup />} />
          <Route path="privacy-policy" element={<PrivacyPolicy />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
