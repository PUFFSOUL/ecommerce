import { Link } from 'react-router';
import { Facebook, Instagram, Twitter, Mail, Phone, MapPin, Clock, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#1E3A34] text-[#F2EFEA] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <h3 className="text-2xl font-bold text-[#C8A97E] mb-4">Puff Soul</h3>
            <p className="text-sm text-[#7C9A87]">
              Your trusted source for premium smoking accessories and wellness products.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-semibold mb-4">Quick Links</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/shop" className="hover:text-[#C8A97E] transition">Shop</Link></li>
              <li><Link to="/about" className="hover:text-[#C8A97E] transition">About Us</Link></li>
              <li><Link to="/blogs" className="hover:text-[#C8A97E] transition">Chronicle</Link></li>
              <li><Link to="/contact" className="hover:text-[#C8A97E] transition">Contact</Link></li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h4 className="font-semibold mb-4">Contact Us</h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2">
                <Phone className="w-4 h-4 text-[#C8A97E] flex-shrink-0 mt-0.5" />
                <a href="tel:+254795017986" className="hover:text-[#C8A97E] transition">
                  +254 795 017 986
                </a>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="w-4 h-4 text-[#C8A97E] flex-shrink-0 mt-0.5" />
                <a href="mailto:rollingcloud03@gmail.com" className="hover:text-[#C8A97E] transition break-all">
                  rollingcloud03@gmail.com
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#C8A97E] flex-shrink-0 mt-0.5" />
                <span className="text-[#7C9A87]">Nairobi, Kenya</span>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-[#C8A97E] flex-shrink-0 mt-0.5" />
                <span className="text-[#7C9A87]">Mon-Sat: 9AM-8PM</span>
              </li>
            </ul>
          </div>

          {/* Social Media */}
          <div>
            <h4 className="font-semibold mb-4">Follow Us</h4>
            <div className="flex space-x-4">
              <a href="#" className="hover:text-[#C8A97E] transition">
                <Facebook className="w-6 h-6" />
              </a>
              <a href="#" className="hover:text-[#C8A97E] transition">
                <Instagram className="w-6 h-6" />
              </a>
              <a href="#" className="hover:text-[#C8A97E] transition">
                <Twitter className="w-6 h-6" />
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-[#7C9A87] mt-8 pt-8 text-center text-sm text-[#7C9A87] relative">
          <p>&copy; {new Date().getFullYear()} Puff Soul. All rights reserved.</p>
          
          {/* Admin Access Link */}
          <Link
            to="/ps-secure-admin-2026"
            className="absolute bottom-2 right-4 flex items-center gap-1 text-[#7C9A87] hover:text-[#C8A97E] transition-all duration-300 opacity-50 hover:opacity-100"
            title="Admin Access"
          >
            <ShieldCheck className="w-4 h-4" />
            <span className="text-xs">Admin</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}