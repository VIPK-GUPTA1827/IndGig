import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Loader2, Send } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import Seo from '../components/Seo';
import SiteFooter from '../components/layout/SiteFooter';

const INITIAL_FORM = {
  name: '',
  email: '',
  category: 'general',
  subject: '',
  message: ''
};

export default function Contact() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    ...INITIAL_FORM,
    name: user?.name || '',
    email: user?.email || ''
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ticketReceipt, setTicketReceipt] = useState(null);

  const requestKey = useRef(
    typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `req-${Date.now()}`
  );
  const inFlight = useRef(false);

  const nextKey = () =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `req-${Date.now()}-${Math.random().toString(36).slice(2)}`;

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    // Same payload retry keeps requestKey; editing payload generates a fresh key
    requestKey.current = nextKey();
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (inFlight.current) return;

    if (!form.name.trim() || !form.email.trim() || !form.subject.trim() || form.message.trim().length < 10) {
      setError('Please fill in your name, valid email, subject, and a message (at least 10 characters).');
      return;
    }

    inFlight.current = true;
    setBusy(true);
    setError('');

    try {
      const result = await api.post('/api/support/tickets', {
        name: form.name.trim(),
        email: form.email.trim(),
        category: form.category,
        subject: form.subject.trim(),
        message: form.message.trim(),
        requestId: requestKey.current
      });
      if (!result?.success || !result.data?.ticketId) {
        throw new Error('Ticket could not be saved. Please retry.');
      }
      setTicketReceipt(result.data);
      requestKey.current = nextKey();
    } catch (err) {
      setError(err.message || 'Unable to send support request. Please retry.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  const handleNewRequest = () => {
    setTicketReceipt(null);
    setForm({
      ...INITIAL_FORM,
      name: user?.name || '',
      email: user?.email || ''
    });
    setError('');
    requestKey.current = nextKey();
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#243040] flex flex-col">
      <Seo
        title="Contact Support — IndGig"
        description="Submit a support request to the IndGig team and receive a tracked ticket reference."
        path="/contact"
      />

      <header className="sticky top-0 z-30 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#DDE5ED]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-bold text-[#5A6675] hover:text-[#2F6FAB]">
            <ArrowLeft className="w-4 h-4" /> Back to IndGig
          </Link>
          <Link to="/payment-info" className="text-xs font-semibold text-[#5A6675] hover:text-[#2F6FAB]">
            Payment / Demo Info
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-12">
        <div className="mb-6 space-y-2">
          <h1 className="text-3xl font-bold text-[#243040]">Contact Support</h1>
          <p className="text-sm text-[#5A6675]">
            Report an issue, ask about demo escrow workflows, or request account assistance. Every request receives a tracked ticket ID.
          </p>
        </div>

        <div aria-live="polite">
          {ticketReceipt ? (
            <div className="bg-white border border-emerald-200 rounded-3xl p-6 sm:p-8 space-y-4 shadow-xs">
              <div className="flex items-center gap-2.5 text-emerald-700 font-bold text-base">
                <CheckCircle2 className="w-5 h-5" />
                <span>Support ticket created</span>
              </div>
              <p className="text-sm text-[#5A6675]">
                Your request has been logged with status <strong className="uppercase">{ticketReceipt.status}</strong>. Save this reference ID:
              </p>
              <div className="px-4 py-3 rounded-xl bg-[#EAF1F7] border border-[#DDE5ED] font-mono text-sm font-bold text-[#243040]">
                {ticketReceipt.ticketId}
              </div>
              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleNewRequest}
                  className="px-4 py-2 rounded-xl bg-[#2F6FAB] text-white text-xs font-bold cursor-pointer"
                >
                  Submit another request
                </button>
                <Link to="/" className="px-4 py-2 rounded-xl border border-[#DDE5ED] text-xs font-bold text-[#243040]">
                  Return Home
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="bg-white border border-[#DDE5ED] rounded-3xl p-6 sm:p-8 space-y-4 shadow-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold text-[#5A6675] mb-1.5">
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    maxLength={100}
                    value={form.name}
                    onChange={(e) => handleFieldChange('name', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDE5ED] text-sm focus:outline-hidden focus:border-[#2F6FAB]"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold text-[#5A6675] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    maxLength={160}
                    value={form.email}
                    onChange={(e) => handleFieldChange('email', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDE5ED] text-sm focus:outline-hidden focus:border-[#2F6FAB]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-category" className="block text-xs font-semibold text-[#5A6675] mb-1.5">
                  Category
                </label>
                <select
                  id="contact-category"
                  value={form.category}
                  onChange={(e) => handleFieldChange('category', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDE5ED] text-sm bg-white focus:outline-hidden focus:border-[#2F6FAB]"
                >
                  <option value="general">General Question</option>
                  <option value="account">Account &amp; Verification</option>
                  <option value="project">Projects &amp; Invitations</option>
                  <option value="payment-demo">Milestones &amp; Demo Escrow</option>
                  <option value="bug">Report a Bug</option>
                  <option value="abuse">Report Abuse</option>
                </select>
              </div>

              <div>
                <label htmlFor="contact-subject" className="block text-xs font-semibold text-[#5A6675] mb-1.5">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  maxLength={150}
                  value={form.subject}
                  onChange={(e) => handleFieldChange('subject', e.target.value)}
                  placeholder="Brief summary of your question or issue"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDE5ED] text-sm focus:outline-hidden focus:border-[#2F6FAB]"
                />
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs font-semibold text-[#5A6675] mb-1.5">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  minLength={10}
                  maxLength={5000}
                  value={form.message}
                  onChange={(e) => handleFieldChange('message', e.target.value)}
                  placeholder="Share relevant details (min 10 characters)..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDE5ED] text-sm focus:outline-hidden focus:border-[#2F6FAB]"
                />
              </div>

              {error && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#2F6FAB] hover:bg-[#25598A] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>{busy ? 'Sending...' : error ? 'Retry Submit' : 'Send Support Request'}</span>
              </button>
            </form>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
