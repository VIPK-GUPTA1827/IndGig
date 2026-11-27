import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Seo from '../components/Seo';

export default function StartProfile() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate('/signup?role=freelancer&intent=profile', { replace: true });
      return;
    }
    if (user.isSuspended) return;
    if (!user.isEmailVerified) {
      navigate(`/check-email?email=${encodeURIComponent(user.email || '')}&intent=profile`, { replace: true });
      return;
    }
    if (user.role === 'freelancer') {
      navigate(user.isProfileComplete ? '/profile/me' : '/freelancer/setup', { replace: true });
    }
  }, [loading, user, navigate]);

  if (loading || !user || !user.isEmailVerified || user.role === 'freelancer') {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center p-6 text-sm text-[#5A6675]">
        <Seo title="Create Developer Profile — IndGig" path="/start/profile" noindex />
        <Loader2 className="w-6 h-6 animate-spin text-[#2F6FAB] mb-2" />
        <span>Opening developer profile...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-4 text-[#243040]">
      <Seo title="Create Developer Profile — IndGig" path="/start/profile" noindex />
      <div className="max-w-md w-full bg-white border border-[#DDE5ED] rounded-2xl p-6 space-y-4 text-center shadow-xs">
        <AlertCircle className="w-8 h-8 text-[#F2A541] mx-auto" />
        <h1 className="text-lg font-bold">
          {user.isSuspended ? 'Account suspended' : 'Freelancer account required for developer profiles'}
        </h1>
        <p className="text-xs text-[#5A6675] leading-relaxed">
          {user.isSuspended
            ? 'Your account is currently suspended. Please contact support for assistance.'
            : 'You are signed in as a Client. Visit your client dashboard to manage projects or browse developers in the directory.'}
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <Link to="/freelancers" className="px-4 py-2 rounded-xl bg-[#2F6FAB] text-white text-xs font-bold">
            Find Developers
          </Link>
          <Link to="/client/dashboard" className="px-4 py-2 rounded-xl border border-[#DDE5ED] text-xs font-bold text-[#243040]">
            Client Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
