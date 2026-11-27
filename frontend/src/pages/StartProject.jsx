import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Seo from '../components/Seo';

export default function StartProject() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate('/login?intent=project', { replace: true });
      return;
    }
    if (user.isSuspended) return;
    if (!user.isEmailVerified) {
      navigate(`/check-email?email=${encodeURIComponent(user.email || '')}&intent=project`, { replace: true });
      return;
    }
    if (user.role === 'client' || user.role === 'admin') {
      navigate('/client/dashboard?create=project', { replace: true });
    }
  }, [loading, user, navigate]);

  if (loading || !user || !user.isEmailVerified || user.role === 'client' || user.role === 'admin') {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center p-6 text-sm text-[#5A6675]">
        <Seo title="Post a Project — IndGig" path="/start/project" noindex />
        <Loader2 className="w-6 h-6 animate-spin text-[#2F6FAB] mb-2" />
        <span>Preparing project workspace...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-4 text-[#243040]">
      <Seo title="Post a Project — IndGig" path="/start/project" noindex />
      <div className="max-w-md w-full bg-white border border-[#DDE5ED] rounded-2xl p-6 space-y-4 text-center shadow-xs">
        <AlertCircle className="w-8 h-8 text-[#F2A541] mx-auto" />
        <h1 className="text-lg font-bold">
          {user.isSuspended ? 'Account suspended' : 'Client account required to post a project'}
        </h1>
        <p className="text-xs text-[#5A6675] leading-relaxed">
          {user.isSuspended
            ? 'Your account is currently suspended. Please contact support for assistance.'
            : 'You are signed in as a Freelancer. Only Client accounts post projects, so your role is not switched automatically.'}
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <Link to="/marketplace" className="px-4 py-2 rounded-xl bg-[#2F6FAB] text-white text-xs font-bold">
            Browse Projects
          </Link>
          <Link to="/freelancer/dashboard" className="px-4 py-2 rounded-xl border border-[#DDE5ED] text-xs font-bold text-[#243040]">
            Go to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
