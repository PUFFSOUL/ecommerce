import { Outlet } from 'react-router';
import { CartProvider } from './contexts/CartContext';
import Navigation from './components/Navigation';
import Footer from './components/Footer';
import { AgeVerificationModal } from './components/AgeVerificationModal';

export default function Root() {
  return (
    <CartProvider>
      <div className="min-h-screen flex flex-col">
        <AgeVerificationModal />
        <Navigation />
        <main className="flex-1">
          <Outlet />
        </main>
        <Footer />
      </div>
    </CartProvider>
  );
}