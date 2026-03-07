'use client';

import { LoginLink, RegisterLink } from '@kinde-oss/kinde-auth-nextjs';
import { Truck, Package, ArrowRight } from 'lucide-react';

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      
      {/* Brand / Logo Area */}
      <div className="mb-8 text-center animate-fadeIn">
        <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-green-100 to-emerald-100 rounded-full shadow-lg mb-6 border-2 border-white">
          <Truck className="w-10 h-10 text-emerald-600" />
        </div>
        <h1 className="text-4xl font-extrabold mb-2 font-poppins tracking-tight gradient-text">
          AuraLogistics
        </h1>
        <p className="text-gray-600 font-medium">Delivery Partner Portal</p>
      </div>

      {/* Login Card */}
      <div className="w-full max-w-md glass-card rounded-3xl overflow-hidden">
        <div className="p-8 md:p-10">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome Back</h2>
            <p className="text-gray-500 text-sm">Sign in to manage your deliveries</p>
          </div>

          <div className="space-y-4">
            <LoginLink 
              className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl font-bold transition-all transform hover:scale-[1.02] shadow-lg shadow-green-200 group hover:from-green-600 hover:to-emerald-600"
            >
              <span>Sign In with ID</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </LoginLink>
            
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-400 font-medium">Restricted Access</span>
              </div>
            </div>

            <div className="bg-green-50 rounded-xl p-4 flex items-start gap-3 border border-green-100">
              <Package className="w-5 h-5 text-green-600 mt-0.5" />
              <p className="text-xs text-green-800 leading-relaxed font-medium">
                This portal is exclusively for registered delivery partners. If you are a patient, please use the main AuraSutra app.
              </p>
            </div>
          </div>
        </div>
        
        {/* Footer of Card */}
        <div className="bg-gray-50 px-8 py-4 border-t border-gray-100 text-center">
          <p className="text-xs text-gray-400 font-medium">© 2026 AuraSutra Logistics</p>
        </div>
      </div>
    </div>
  );
}
