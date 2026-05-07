import React, { useState, useCallback, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import Webcam from 'react-webcam';
import {
  Upload, Camera, CheckCircle, AlertTriangle, Clock, Zap,
  Activity, Loader, RefreshCw, Download, Globe, Pill,
  ShieldAlert, ArrowLeft
} from 'lucide-react';
import axios from 'axios';
import { ReminderButton } from '../components/MedicineReminder';

const BACKEND_URL = 'http://localhost:5000';

const LANGUAGES = [
  'English', 'Hindi', 'Spanish', 'French', 'German',
  'Tamil', 'Telugu', 'Bengali', 'Marathi', 'Gujarati', 'Kannada',
];

// ── Reusable Info Row ──────────────────────────────────────────────────────────
const InfoRow = ({ icon, label, value, iconClass = 'text-slate-400' }) => {
  if (!value || typeof value !== 'string') return null;
  const lowerValue = value.toLowerCase().trim();
  if (['—', 'none known', 'none', 'n/a', 'invalid', 'unknown', 'unclear', 'not specified'].includes(lowerValue)) return null;
  
  return (
    <div className="flex items-start gap-2.5">
      <span className={`mt-0.5 flex-shrink-0 ${iconClass}`}>{icon}</span>
      <div>
        <span className="block text-slate-400 text-xs uppercase font-semibold tracking-wider mb-0.5">{label}</span>
        <span className="text-slate-700 text-sm">{value}</span>
      </div>
    </div>
  );
};

// ── Medicine Card ──────────────────────────────────────────────────────────────
const MedicineCard = ({ med, index }) => {
  const colors = [
    'from-teal-500 to-teal-600',
    'from-blue-500 to-blue-600',
    'from-violet-500 to-violet-600',
    'from-emerald-500 to-emerald-600',
    'from-cyan-500 to-cyan-600',
  ];
  const gradient = colors[index % colors.length];

  return (
    <div className="bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      {/* Card header */}
      <div className={`bg-gradient-to-r ${gradient} px-6 py-4`}>
        <div className="flex items-center gap-3">
          <div className="bg-white/20 p-2 rounded-lg">
            <Pill size={18} className="text-white" />
          </div>
          <div>
            <h4 className="text-white font-bold text-base leading-tight">{med.name}</h4>
            {med.purpose && <p className="text-white/80 text-xs mt-0.5">{med.purpose}</p>}
          </div>
        </div>
      </div>

      {/* Card body */}
      <div className="px-6 py-5 space-y-3.5">
        <InfoRow icon={<Activity size={14} />} label="Dosage" value={med.dosage} />
        <InfoRow icon={<Clock size={14} />} label="Timing & Duration" value={[med.timing, med.duration].filter(Boolean).join(' • ')} />
        <InfoRow icon={<AlertTriangle size={14} />} label="Side Effects" value={med.sideEffects} iconClass="text-amber-400" />
        <InfoRow icon={<ShieldAlert size={14} />} label="Precautions" value={med.precautions} iconClass="text-orange-400" />
      </div>

      {/* Interaction warning */}
      {med.interactionWarning && !['none', 'none known', 'n/a'].includes(med.interactionWarning.toLowerCase()) && (
        <div className="mx-6 mb-5 p-3 bg-red-50 rounded-xl border border-red-100 flex items-start gap-2">
          <AlertTriangle size={14} className="text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-red-700 text-xs font-medium">{med.interactionWarning}</p>
        </div>
      )}

      {/* ── Reminder feature (additive only) ── */}
      <ReminderButton med={med} />
    </div>
  );
};

// ── Main Component ─────────────────────────────────────────────────────────────
const UploadPrescription = () => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [useCamera, setUseCamera] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [language, setLanguage] = useState('English');

  const webcamRef = useRef(null);
  const resultRef = useRef(null);

  // ── Drop handler ─────────────────────────────────────────────────────────
  const onDrop = useCallback(acceptedFiles => {
    if (!acceptedFiles.length) {
      setError('Invalid file. Please upload a JPG, PNG, or WEBP image.');
      return;
    }
    const f = acceptedFiles[0];
    if (f.size > 15 * 1024 * 1024) { setError('File too large. Maximum size is 15MB.'); return; }
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setUseCamera(false);
    setError(null);
    setResult(null);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpeg', '.jpg', '.png', '.webp', '.bmp'] },
    maxFiles: 1,
  });

  // ── Camera capture ────────────────────────────────────────────────────────
  const capture = useCallback(() => {
    const src = webcamRef.current?.getScreenshot();
    if (!src) { setError('Camera capture failed. Please allow camera access.'); return; }
    fetch(src).then(r => r.blob()).then(blob => {
      const f = new File([blob], 'capture.jpg', { type: 'image/jpeg' });
      setFile(f); setPreview(src); setUseCamera(false); setError(null); setResult(null);
    }).catch(() => setError('Error processing captured image.'));
  }, []);

  // ── Analyze ───────────────────────────────────────────────────────────────
  const handleUpload = async () => {
    if (!file) { setError('Please select or capture an image first.'); return; }
    setLoading(true); setError(null); setResult(null);
    setLoadingStatus('Uploading image...');

    const formData = new FormData();
    formData.append('image', file);
    formData.append('language', language);

    try {
      setLoadingStatus('Extracting prescription text (OCR)...');
      const res = await axios.post(`${BACKEND_URL}/api/prescription/analyze`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 180000,
        onUploadProgress: () => setLoadingStatus('Processing with AI...'),
      });
      setResult(res.data);
    } catch (err) {
      let msg = 'Failed to process prescription. Please try again.';
      if (err.code === 'ECONNABORTED') {
        msg = 'Request timed out. Try a smaller or clearer image.';
      } else if (err.message === 'Network Error' || err.code === 'ERR_NETWORK') {
        msg = 'Cannot connect to backend.\n\nRun in a new terminal:\n  cd Backend\n  npm run dev';
      } else if (err.response?.data) {
        const d = err.response.data;
        msg = d.error || d.detail || `Server error ${err.response.status}`;
        // If OCR worked but Gemini failed, still show fallback UI
        if (d.rawText) {
          setResult({ isFallback: true, simplifiedExplanation: msg, medicines: [] });
          setError(null); setLoading(false); setLoadingStatus(''); return;
        }
      }
      setError(msg);
    } finally {
      setLoading(false); setLoadingStatus('');
    }
  };

  // ── PDF download ──────────────────────────────────────────────────────────
  const downloadPDF = async () => {
    if (!resultRef.current) return;
    try {
      const html2pdf = (await import('html2pdf.js')).default;
      const bar = document.getElementById('result-action-bar');
      if (bar) bar.style.display = 'none';
      await html2pdf().set({
        margin: 0.5,
        filename: `MediScan_${new Date().toISOString().slice(0, 10)}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
        jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' },
      }).from(resultRef.current).save();
      if (bar) bar.style.display = 'flex';
    } catch (e) { alert('PDF generation failed: ' + e.message); }
  };

  const clearAll = () => {
    setFile(null); setPreview(null); setResult(null); setError(null);
  };

  // ── UPLOAD VIEW ───────────────────────────────────────────────────────────
  if (!result) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/30 py-12 px-4">
        <div className="max-w-2xl mx-auto">

          {/* Header */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 bg-teal-50 text-teal-700 text-sm font-medium px-4 py-2 rounded-full border border-teal-100 mb-5">
              <Pill size={14} /> AI Prescription Analysis
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900">Scan Your Prescription</h1>
            <p className="text-slate-500 mt-2">Upload a photo and get a simplified medical explanation.</p>
          </div>

          {/* Card */}
          <div className="bg-white rounded-3xl shadow-lg border border-slate-100 overflow-hidden">
            <div className="p-8 space-y-6">

              {/* Language selector */}
              <div className="flex items-center gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <Globe size={18} className="text-teal-500 flex-shrink-0" />
                <span className="text-sm font-medium text-slate-600">Output Language</span>
                <select
                  value={language}
                  onChange={e => setLanguage(e.target.value)}
                  className="ml-auto bg-white border border-slate-200 text-slate-700 rounded-lg py-1.5 px-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-400"
                >
                  {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>

              {/* Mode tabs */}
              <div className="flex bg-slate-100 p-1 rounded-xl">
                <button
                  onClick={() => { setUseCamera(false); setError(null); }}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all ${!useCamera ? 'bg-white shadow text-teal-600' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  <Upload size={15} /> Upload Image
                </button>
                <button
                  onClick={() => { setUseCamera(true); setError(null); }}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all ${useCamera ? 'bg-white shadow text-teal-600' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  <Camera size={15} /> Use Camera
                </button>
              </div>

              {/* Content area */}
              <div className="min-h-64 flex flex-col items-center justify-center">
                {useCamera ? (
                  <div className="w-full flex flex-col items-center gap-4">
                    <div className="rounded-2xl overflow-hidden bg-slate-900 w-full shadow-inner border-4 border-slate-200">
                      <Webcam audio={false} ref={webcamRef} screenshotFormat="image/jpeg" className="w-full h-auto" />
                    </div>
                    <button
                      onClick={capture}
                      className="flex items-center gap-2 bg-teal-500 text-white px-8 py-3 rounded-full font-semibold hover:bg-teal-600 transition-colors shadow-md"
                    >
                      <Camera size={17} /> Capture Photo
                    </button>
                  </div>
                ) : preview ? (
                  <div className="w-full flex flex-col items-center gap-6">
                    <div className="w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 p-2 shadow-sm">
                      <img src={preview} alt="Prescription preview" className="w-full h-auto object-contain rounded-xl max-h-72" />
                    </div>
                    <div className="flex gap-3 w-full">
                      <button onClick={clearAll} className="flex-1 py-3 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl font-medium text-sm transition-colors">
                        Clear
                      </button>
                      <button
                        onClick={handleUpload}
                        disabled={loading}
                        className="flex-1 flex items-center justify-center gap-2 py-3 text-white bg-gradient-to-r from-teal-500 to-blue-500 hover:from-teal-600 hover:to-blue-600 rounded-xl font-semibold transition-all shadow disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {loading
                          ? <><Loader className="animate-spin" size={17} /> {loadingStatus || 'Processing...'}</>
                          : <><Zap size={17} /> Analyze Now</>}
                      </button>
                    </div>
                    {loading && (
                      <div className="flex items-center gap-2 text-teal-600 text-sm">
                        <Loader size={13} className="animate-spin" />
                        <span className="animate-pulse">{loadingStatus}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div
                    {...getRootProps()}
                    className={`w-full h-56 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all ${isDragActive ? 'border-teal-400 bg-teal-50' : 'border-slate-200 bg-slate-50 hover:border-teal-300 hover:bg-teal-50/40'}`}
                  >
                    <input {...getInputProps()} />
                    <div className="bg-white p-4 rounded-2xl shadow-sm mb-3 text-teal-500 border border-slate-100">
                      <Upload size={26} />
                    </div>
                    <p className="font-semibold text-slate-700">{isDragActive ? 'Drop it here!' : 'Drag & drop your prescription'}</p>
                    <p className="text-slate-400 text-sm mt-1">JPG, PNG, WEBP, BMP — up to 15MB</p>
                  </div>
                )}
              </div>

              {/* Error */}
              {error && (
                <div className="p-4 bg-red-50 text-red-700 rounded-xl flex items-start gap-3 border border-red-200">
                  <AlertTriangle size={17} className="flex-shrink-0 mt-0.5" />
                  <pre className="text-sm font-sans whitespace-pre-wrap">{error}</pre>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── RESULTS VIEW ──────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50/20 py-12 px-4">
      <div className="max-w-5xl mx-auto" ref={resultRef}>

        {/* Action bar */}
        <div className="flex flex-wrap justify-between items-center gap-3 mb-8" id="result-action-bar">
          <div>
            <button onClick={clearAll} className="flex items-center gap-1.5 text-slate-500 hover:text-slate-700 text-sm mb-1 transition-colors">
              <ArrowLeft size={14} /> Back
            </button>
            <h2 className="text-2xl font-extrabold text-slate-900">Prescription Analysis</h2>
            <p className="text-slate-500 text-sm mt-0.5">Language: {language}</p>
          </div>
          <div className="flex gap-2.5">
            <button
              onClick={downloadPDF}
              className="flex items-center gap-2 bg-white border border-slate-200 hover:border-teal-300 hover:bg-teal-50 text-slate-700 font-medium px-4 py-2.5 rounded-xl transition-all text-sm shadow-sm"
            >
              <Download size={15} /> PDF
            </button>
            <button
              onClick={handleUpload}
              disabled={loading}
              className="flex items-center gap-2 bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50 text-slate-700 font-medium px-4 py-2.5 rounded-xl transition-all text-sm shadow-sm"
            >
              {loading ? <Loader size={15} className="animate-spin" /> : <RefreshCw size={15} />} Retry
            </button>
            <button
              onClick={clearAll}
              className="flex items-center gap-2 bg-gradient-to-r from-teal-500 to-blue-500 hover:from-teal-600 hover:to-blue-600 text-white font-semibold px-4 py-2.5 rounded-xl transition-all text-sm shadow"
            >
              <Upload size={15} /> New Scan
            </button>
          </div>
        </div>

        {/* AI Summary card */}
        {result.simplifiedExplanation && (
          <div className={`rounded-2xl p-6 mb-6 border ${result.isFallback ? 'bg-amber-50 border-amber-200' : 'bg-gradient-to-r from-teal-500 to-blue-500'}`}>
            <div className="flex items-start gap-4">
              <div className={`p-3 rounded-xl flex-shrink-0 ${result.isFallback ? 'bg-amber-100' : 'bg-white/20'}`}>
                {result.isFallback
                  ? <AlertTriangle size={22} className="text-amber-600" />
                  : <CheckCircle size={22} className="text-white" />}
              </div>
              <div>
                <h3 className={`font-bold text-lg mb-1 ${result.isFallback ? 'text-amber-900' : 'text-white'}`}>
                  {result.isFallback ? 'Partial Analysis' : 'Prescription Summary'}
                </h3>
                <p className={`leading-relaxed ${result.isFallback ? 'text-amber-800' : 'text-white/90'}`}>
                  {result.simplifiedExplanation}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Medicine cards */}
        {result.medicines && result.medicines.length > 0 ? (
          <div>
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Pill size={18} className="text-teal-500" />
              Prescribed Medications
              <span className="ml-1 bg-teal-100 text-teal-700 text-xs font-semibold px-2 py-0.5 rounded-full">
                {result.medicines.length}
              </span>
            </h3>
            <div className="grid md:grid-cols-2 gap-5">
              {result.medicines.map((med, i) => <MedicineCard key={i} med={med} index={i} />)}
            </div>
          </div>
        ) : (
          !result.isFallback && (
            <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center shadow-sm">
              <Pill size={36} className="text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 font-medium">No individual medicines were identified.</p>
              <p className="text-slate-400 text-sm mt-1">Try a clearer image or a closer photo of the prescription.</p>
            </div>
          )
        )}
      </div>
    </div>
  );
};

export default UploadPrescription;
