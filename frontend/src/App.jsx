import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import UploadPrescription from './pages/UploadPrescription';

function App() {
  return (
    <Router>
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <main className="flex-grow">
          <Routes>
            <Route path="/" element={<Home />} />

            <Route path="/upload" element={<UploadPrescription />} />

          </Routes>
        </main>
        <footer className="bg-white border-t border-slate-200 py-6 text-center text-slate-500 text-sm">
          <p>&copy; {new Date().getFullYear()} MediScan AI. All rights reserved.</p>
        </footer>
      </div>
    </Router>
  );
}

export default App;
