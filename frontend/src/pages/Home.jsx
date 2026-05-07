import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, Shield, Zap, ArrowRight, CheckCircle } from 'lucide-react';

const Home = () => {
  return (
    <div className="bg-slate-50">

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-36 overflow-hidden">
        {/* Background blobs */}
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -top-[20%] -left-[10%] w-[55%] h-[55%] rounded-full bg-medical-200/30 blur-3xl" />
          <div className="absolute top-[15%] -right-[10%] w-[45%] h-[45%] rounded-full bg-blue-100/40 blur-3xl" />
        </div>

        <div className="text-center max-w-4xl mx-auto">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-medical-50 text-medical-700 font-medium mb-8 border border-medical-100 shadow-sm">
            <Zap size={15} className="text-medical-500" />
            <span className="text-sm">AI-Powered Prescription Translator</span>
          </div>

          {/* Headline */}
          <h1 className="text-5xl md:text-7xl font-extrabold text-slate-900 tracking-tight mb-6 leading-tight">
            Understand Your <br className="hidden md:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-medical-500 via-teal-500 to-blue-500">
              Prescriptions Instantly
            </span>
          </h1>

          {/* Subheadline */}
          <p className="text-xl text-slate-500 mb-12 max-w-2xl mx-auto leading-relaxed">
            Upload a photo of any handwritten or printed prescription.
            Our AI extracts the text and explains every medicine in simple, patient-friendly language.
          </p>

          {/* CTA - single button */}
          <Link
            to="/upload"
            className="inline-flex items-center gap-3 px-10 py-5 text-lg font-semibold rounded-full text-white bg-gradient-to-r from-medical-500 to-teal-500 hover:from-medical-600 hover:to-teal-600 shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all duration-200"
          >
            Scan Prescription Now
            <ArrowRight size={20} />
          </Link>

          {/* Trust badges */}
          <div className="flex flex-wrap justify-center gap-6 mt-10 text-slate-500 text-sm">
            {['No sign-up required', 'Results in seconds', 'Supports 10+ languages'].map(t => (
              <span key={t} className="flex items-center gap-1.5">
                <CheckCircle size={15} className="text-medical-500" />
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ─────────────────────────────────────────────────── */}
      <section className="bg-white py-20 border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-slate-900">How MediScan AI Works</h2>
            <p className="text-slate-500 mt-3 max-w-xl mx-auto">
              Three simple steps from prescription image to clear medical guidance.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: <FileText size={26} />,
                color: 'text-medical-500',
                bg: 'bg-medical-50',
                step: '01',
                title: 'Upload or Capture',
                desc: 'Take a photo of your prescription or drag-and-drop an existing image. Supports handwritten and printed text.',
              },
              {
                icon: <Zap size={26} />,
                color: 'text-blue-500',
                bg: 'bg-blue-50',
                step: '02',
                title: 'AI Processing',
                desc: 'OCR extracts the text invisibly in the background, then our medical AI translates every medicine into plain language.',
              },
              {
                icon: <Shield size={26} />,
                color: 'text-teal-500',
                bg: 'bg-teal-50',
                step: '03',
                title: 'Understand Safely',
                desc: 'Read a clear medication schedule, understand side effects, and get warnings for harmful drug interactions.',
              },
            ].map(({ icon, color, bg, step, title, desc }) => (
              <div
                key={step}
                className="relative bg-slate-50 p-8 rounded-2xl border border-slate-100 hover:shadow-lg hover:-translate-y-1 transition-all duration-200 group"
              >
                <span className="absolute top-6 right-6 text-4xl font-black text-slate-100 group-hover:text-slate-200 transition-colors select-none">
                  {step}
                </span>
                <div className={`${bg} w-14 h-14 rounded-xl flex items-center justify-center mb-5 ${color}`}>
                  {icon}
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-2">{title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>

          {/* Bottom CTA */}
          <div className="text-center mt-14">
            <Link
              to="/upload"
              className="inline-flex items-center gap-2 px-8 py-4 font-semibold rounded-full text-medical-600 border-2 border-medical-300 hover:bg-medical-50 hover:border-medical-400 transition-all"
            >
              Try It Now — It's Free
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
