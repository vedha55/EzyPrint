import { useState } from 'react';
import { Printer } from 'lucide-react';

interface ResumeBuilderProps {
  template: string;
  onTemplateChange: (tpl: string) => void;
}

const TEMPLATES = ['Classic', 'Modern Split', 'Executive', 'Minimal', 'Compact'];

export function ResumeBuilder({ template, onTemplateChange }: ResumeBuilderProps) {
  const [fullName, setFullName] = useState('Aarav Mehta');
  const [role, setRole] = useState('Junior Accountant · Tally & GST');
  const [contact, setContact] = useState('+91 98765 00112 · aarav.mehta@example.com · Patna');
  const [summary, setSummary] = useState(
    'Detail-oriented B.Com graduate with 2 years of experience managing GST filings, bank reconciliation, and daily billing ledgers.'
  );
  const [skills, setSkills] = useState('TallyPrime, GST Returns, Excel Pivot Tables, Invoice Auditing, Hindi & English');
  const [education, setEducation] = useState('B.Com (Hons), Patna University — 2024 (First Class)');

  const accentBar =
    template === 'Modern Split'
      ? 'border-l-4 border-[#0D7377] pl-4'
      : template === 'Executive'
        ? 'bg-[#0F1F26] text-white p-4 rounded-t-lg'
        : template === 'Compact'
          ? 'border-b border-slate-300 pb-2'
          : 'border-b-2 border-[#0F1F26] pb-3';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F1F26]">ATS Resume &amp; Bio-Data Maker</h2>
          <p className="text-xs text-slate-600">Pick from 5 recruiter-friendly layouts and send straight to the counter printer.</p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-xl hover:border-slate-400 cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          Print Preview PDF
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {TEMPLATES.map((tpl) => (
          <button
            key={tpl}
            type="button"
            onClick={() => onTemplateChange(tpl)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl border cursor-pointer ${
              template === tpl
                ? 'bg-[#0D7377] text-white border-[#0D7377]'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
            }`}
          >
            {tpl}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 space-y-3">
          <div>
            <label htmlFor="res-name" className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
            <input
              id="res-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#0D7377]"
            />
          </div>
          <div>
            <label htmlFor="res-role" className="block text-xs font-medium text-slate-700 mb-1">Headline / Target Role</label>
            <input
              id="res-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#0D7377]"
            />
          </div>
          <div>
            <label htmlFor="res-contact" className="block text-xs font-medium text-slate-700 mb-1">Contact Line</label>
            <input
              id="res-contact"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#0D7377]"
            />
          </div>
          <div>
            <label htmlFor="res-summary" className="block text-xs font-medium text-slate-700 mb-1">Career Summary</label>
            <textarea
              id="res-summary"
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#0D7377]"
            />
          </div>
          <div>
            <label htmlFor="res-skills" className="block text-xs font-medium text-slate-700 mb-1">Skills</label>
            <input
              id="res-skills"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#0D7377]"
            />
          </div>
          <div>
            <label htmlFor="res-edu" className="block text-xs font-medium text-slate-700 mb-1">Education</label>
            <input
              id="res-edu"
              value={education}
              onChange={(e) => setEducation(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#0D7377]"
            />
          </div>
        </div>

        {/* Live A4 Sheet Preview */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white shadow-xs print-only-sheet overflow-hidden">
          <div className={template === 'Executive' ? accentBar : 'p-5 pb-0'}>
            <div className={template === 'Executive' ? '' : accentBar}>
              <h3 className={`font-display text-xl font-extrabold ${template === 'Executive' ? 'text-white' : 'text-[#0F1F26]'}`}>
                {fullName || 'Your Name'}
              </h3>
              <div className={`text-xs font-semibold ${template === 'Executive' ? 'text-rose-200' : 'text-[#0D7377]'}`}>
                {role}
              </div>
              <div className={`mt-1 text-[11px] ${template === 'Executive' ? 'text-slate-300' : 'text-slate-500'}`}>
                {contact}
              </div>
            </div>
          </div>

          <div className="p-5 space-y-4 text-xs text-slate-700">
            <div>
              <div className="font-display font-bold text-[#0F1F26] uppercase tracking-wider text-[10px] mb-1">Summary</div>
              <p className="leading-relaxed">{summary}</p>
            </div>
            <div>
              <div className="font-display font-bold text-[#0F1F26] uppercase tracking-wider text-[10px] mb-1">Key Skills</div>
              <p className="leading-relaxed">{skills}</p>
            </div>
            <div>
              <div className="font-display font-bold text-[#0F1F26] uppercase tracking-wider text-[10px] mb-1">Education</div>
              <p className="font-medium text-[#0F1F26]">{education}</p>
            </div>
            <div className="pt-3 border-t border-slate-100 text-[10px] text-slate-400 font-mono">
              Template: {template} · Ready for A4 Laser Print
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
