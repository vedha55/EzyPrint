import { useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, MessageSquare } from 'lucide-react';
import { api } from '../lib/api';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.submitContact({ name, email, message });
      setSubmitted(true);
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="py-14 md:py-18">
      <div className="max-w-[1200px] mx-auto px-5 md:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#0D7377] mb-2">Support &amp; Onboarding</p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F1F26]">
            We&apos;re Here to Help You
          </h1>
          <p className="mt-2.5 text-slate-600">
            Questions about Windows agent pairing, Razorpay / Cashfree / UPI setup, or multi-printer routing? Send us a direct note.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-start gap-3">
                <MessageSquare className="w-5 h-5 text-[#0D7377] shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display text-base font-bold text-[#0F1F26]">Direct Support Desk</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Fast remote help for printer driver sync, QR standee customization, and payment webhook checks.
                  </p>
                </div>
              </div>
              <div className="mt-5 pt-5 border-t border-slate-100 space-y-3 text-sm text-slate-700">
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>support@ezyprint.in</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>Raxaul &amp; Patna, Bihar, India (845305)</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>Mon – Sun · 9:00 AM – 9:00 PM IST</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-[#F6F8F9] p-6">
              <h3 className="font-display text-sm font-bold text-[#0F1F26]">Same-Day Setup Guarantee</h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                95% of cyber cafe printer setup and payment gateway inquiries are resolved on the same day.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 md:p-8">
            <h2 className="font-display text-xl font-bold text-[#0F1F26]">Send Us a Direct Message</h2>
            <p className="mt-1 text-sm text-slate-600">
              Messages are stored directly in our support queue for rapid follow-up.
            </p>

            {submitted ? (
              <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
                <div>
                  <div className="font-display font-bold text-sm text-emerald-900">Message received</div>
                  <p className="mt-1 text-sm text-emerald-800">
                    Thank you! Our onboarding team has logged your inquiry and will reply shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="mt-3 text-xs font-semibold text-emerald-900 underline cursor-pointer"
                  >
                    Send another message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="contact-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Your Name / Shop Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Sharma Cyber Cafe"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0D7377]/30 focus:border-[#0D7377]"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Email Address (Optional)
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0D7377]/30 focus:border-[#0D7377]"
                  />
                </div>
                <div>
                  <label htmlFor="contact-message" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Your Message / Inquiry
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us what you need help with (desktop agent sync, printer driver, UPI/Razorpay setup)..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0D7377]/30 focus:border-[#0D7377]"
                  />
                </div>
                {error && <p className="text-sm text-rose-600 font-medium">{error}</p>}
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0D7377] hover:bg-[#095659] disabled:opacity-60 rounded-xl cursor-pointer"
                >
                  {submitting ? 'Sending…' : 'Send Support Message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
