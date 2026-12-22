import React from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AppProvider } from './stores/appStore';
import { MobileFrame } from './components/shared/MobileFrame';
import { BottomNav } from './components/navigation/BottomNav';
import { CustomisationModal } from './components/shared/CustomisationModal';
import { RestaurantConflictModal } from './components/shared/RestaurantConflictModal';
import { HomePage } from './pages/HomePage';
import { FoodPage } from './pages/FoodPage';
import { BitesPage } from './pages/BitesPage';
import { RestaurantPage } from './pages/RestaurantPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { DineoutPage } from './pages/DineoutPage';
import { GroupBitesPage } from './pages/GroupBitesPage';
import { AccountPage } from './pages/AccountPage';
import { JudgeDashboard } from './pages/JudgeDashboard';
import { DataControlCentre } from './pages/DataControlCentre';

const AppShell: React.FC = () => {
  const location = useLocation();
  const hideBottomNav =
    location.pathname.startsWith('/judge') ||
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/checkout');

  return (
    <MobileFrame>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/food" element={<FoodPage />} />
        <Route path="/bites" element={<BitesPage />} />
        <Route path="/restaurant/:id" element={<RestaurantPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/dineout" element={<DineoutPage />} />
        <Route path="/groups" element={<GroupBitesPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/judge" element={<JudgeDashboard />} />
        <Route path="/admin/data" element={<DataControlCentre />} />
      </Routes>
      {!hideBottomNav && <BottomNav />}
      <CustomisationModal />
      <RestaurantConflictModal />
    </MobileFrame>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </BrowserRouter>
  );
};

export default App;
