/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Calculator,
  FileText,
  Wrench,
  Clock,
  DollarSign,
  TrendingUp,
  Loader2,
  AlertCircle,
  Settings,
  ChevronLeft,
  Save,
  Check
} from 'lucide-react';
import { PricingAnalysis, JobDetails } from './types';
import { defaultPriceBook } from './pricebook';

import { CalculatorPopup } from './components/Calculator';
import { HoldButton, MagneticButton, ProgressButton, SwapIcon } from './components/transitions';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function App() {
  const [view, setView] = useState<'dashboard' | 'settings'>('dashboard');
  const [savedSettings, setSavedSettings] = useState(false);

  const [jobDetails, setJobDetails] = useState<JobDetails>(() => {
    const savedPriceBook = localStorage.getItem('customPriceBook');
    return {
      serviceNotes: '',
      customerAddress: '',
      marketContext: 'Standard / Normal Demand',
      jobType: 'Residential',
      priceBook: savedPriceBook || defaultPriceBook
    };
  });
  
  const [analysis, setAnalysis] = useState<PricingAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [calcOpen, setCalcOpen] = useState(false);

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return sessionStorage.getItem('portalAuth') === 'true';
  });
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [pwTouched, setPwTouched] = useState(false);
  const [notesTouched, setNotesTouched] = useState(false);
  
  const [feeAmount, setFeeAmount] = useState<string>('');
  const [feeOpen, setFeeOpen] = useState(false);
  const feeWrap = useRef<HTMLDivElement>(null);
  // popover is w-72 (288px) and right-aligned; scale from the trigger's horizontal centre
  const feeOriginX = 288 - (feeWrap.current?.offsetWidth ?? 0) / 2;

  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://job-pricer-sigma.vercel.app';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwTouched(true);
    if (!passwordInput) return;
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/verify-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput })
      });
      const data = await res.json();
      if (data.success) {
        setIsAuthenticated(true);
        sessionStorage.setItem('portalAuth', 'true');
      } else {
        setAuthError(data.error || 'Invalid password');
      }
    } catch (err) {
      setAuthError('Failed to verify password.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setJobDetails(prev => ({ ...prev, [name]: value }));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setJobDetails(prev => ({ ...prev, priceBook: event.target!.result as string }));
      }
    };
    reader.readAsText(file);
  };

  const handleSaveSettings = () => {
    localStorage.setItem('customPriceBook', jobDetails.priceBook);
    setSavedSettings(true);
    setTimeout(() => setSavedSettings(false), 2000);
  };

  const handleResetSettings = () => {
    localStorage.removeItem('customPriceBook');
    setJobDetails(prev => ({ ...prev, priceBook: defaultPriceBook }));
    setSavedSettings(true);
    setTimeout(() => setSavedSettings(false), 2000);
  };

  const analyzeNotes = async (e?: React.FormEvent, force: boolean = false) => {
    if (e) e.preventDefault();
    if (!jobDetails.serviceNotes.trim()) { setNotesTouched(true); return; }
    setLoading(true);
    setError(null);
    setAnalysis(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/analyze-notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notes: jobDetails.serviceNotes,
          marketContext: jobDetails.marketContext,
          priceBook: jobDetails.priceBook,
          customerAddress: jobDetails.customerAddress,
          jobType: jobDetails.jobType,
          forceOverride: force
        })
      });

      const textResponse = await response.text();
      let data;
      try {
        data = JSON.parse(textResponse);
      } catch (e) {
        throw new Error(`Server returned an invalid response. If deploying on Vercel, check the deployment logs. Response snippet: ${textResponse.substring(0, 50)}...`);
      }

      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze notes');
      }

      if (data.error) {
        throw new Error(data.error);
      }

      setAnalysis(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-xl max-w-md w-full p-8 border border-slate-100"
        >
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center text-white font-bold text-2xl shadow-lg shadow-indigo-200">
              <Calculator className="w-8 h-8" />
            </div>
          </div>
          <h1 className="text-2xl font-black text-center mb-2">HVAC Pricing AI</h1>
          <p className="text-slate-500 text-center text-sm mb-8">Please enter the portal password to continue.</p>
          
          <form onSubmit={handleLogin} className="space-y-4" noValidate>
            <div>
              <div className={`fl ${pwTouched && !passwordInput ? 'invalid' : ''}`}>
                <input
                  id="portal-password"
                  type="password"
                  autoComplete="current-password"
                  value={passwordInput}
                  onChange={(e) => { setPasswordInput(e.target.value); if (authError) setAuthError(null); }}
                  onBlur={() => setPwTouched(true)}
                  placeholder=" "
                  aria-invalid={pwTouched && !passwordInput}
                  aria-describedby={pwTouched && !passwordInput ? 'portal-password-err' : undefined}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all"
                  required
                />
                <label htmlFor="portal-password">Password</label>
              </div>
              {pwTouched && !passwordInput && (
                <p id="portal-password-err" className="fl-err"><AlertCircle className="w-4 h-4" /> Enter the portal password to continue.</p>
              )}
            </div>
            {authError && (
              <div className="text-red-500 text-sm font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4" /> {authError}
              </div>
            )}
            <MagneticButton
              type="submit"
              disabled={authLoading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-lg flex justify-center items-center h-12"
            >
              {authLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Enter Portal'}
            </MagneticButton>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 font-sans text-slate-900 overflow-auto">
      <div className="flex flex-col flex-1">
        
        {/* Header */}
        <header className="flex items-center justify-between px-4 sm:px-8 py-4 bg-white border-b border-slate-200 shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-sm">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight uppercase">HVAC Pricing AI</h1>
              <p className="text-xs text-slate-500 font-medium">Office Manager Dashboard</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative" ref={feeWrap}>
              <button 
                onClick={() => setFeeOpen(!feeOpen)}
                className={`flex items-center gap-2 px-4 py-2 ${feeOpen ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'} font-bold text-sm rounded-lg transition-colors min-h-11 active:scale-95`}
              >
                <DollarSign className="w-4 h-4" />
                <span className="hidden sm:inline">Fee Calc</span>
              </button>
              
              <AnimatePresence>
              {feeOpen && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  style={{ transformOrigin: `${feeOriginX}px 0px` }}
                  className="absolute right-0 top-full mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 p-5 z-50"
                >
                  <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-indigo-600"/> 
                    Processing Fee (3.5%)
                  </h3>
                  <div className="fl has-prefix">
                    <span className="fl-prefix" aria-hidden="true">$</span>
                    <input
                      id="fee-amount"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={feeAmount}
                      onChange={(e) => setFeeAmount(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg py-3 pr-3 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all"
                      placeholder=" "
                      autoFocus
                    />
                    <label htmlFor="fee-amount">Base amount</label>
                  </div>
                  {feeAmount && !isNaN(Number(feeAmount)) && (
                    <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-slate-500 uppercase">3.5% Fee</span>
                        <span className="text-sm font-bold text-rose-500">${(Number(feeAmount) * 0.035).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-slate-500 uppercase">Total to Charge</span>
                        <span className="text-lg font-black text-emerald-600">${(Number(feeAmount) * 1.035).toFixed(2)}</span>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
              </AnimatePresence>
            </div>
            
            <button 
              onClick={() => setCalcOpen(!calcOpen)}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm rounded-lg transition-colors min-h-11 active:scale-95"
            >
              <Calculator className="w-4 h-4" />
              <span className="hidden sm:inline">Calculator</span>
            </button>
            <button 
              onClick={() => setView(view === 'dashboard' ? 'settings' : 'dashboard')}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm rounded-lg transition-colors min-h-11 active:scale-95"
            >
              {view === 'dashboard' ? <Settings className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              <span className="hidden sm:inline">{view === 'dashboard' ? 'Settings' : 'Back'}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 flex flex-col items-center">
          {view === 'settings' ? (
            <div className="w-full max-w-3xl space-y-6">
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-6">
                  <div className="bg-slate-100 p-2 rounded-xl text-slate-600">
                    <Settings className="w-5 h-5" />
                  </div>
                  <h2 className="text-2xl font-bold">Account Settings</h2>
                </div>
                
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">
                      Custom Price Book
                    </label>
                    <p className="text-sm text-slate-500 mb-4">
                      Upload or paste your company's price book below. This will be linked to your account and used for all future AI estimates. If left blank or reset, the standard industry averages will be used.
                    </p>
                    <div className="flex flex-col gap-4">
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 font-bold text-sm rounded-lg hover:bg-indigo-100 cursor-pointer transition-colors">
                          <FileText className="w-4 h-4" />
                          <span>Upload File (CSV, TXT)</span>
                          <input
                            type="file"
                            accept=".txt,.csv,.json"
                            onChange={handleFileUpload}
                            className="hidden"
                          />
                        </label>
                      </div>
                      <textarea
                        name="priceBook"
                        value={jobDetails.priceBook}
                        onChange={handleInputChange}
                        placeholder="e.g. Technician labor: $150/hr, Helper: $75/hr..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-4 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all h-64 resize-none font-mono"
                      />
                    </div>
                  </div>
                  
                  <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
                    <HoldButton
                      onConfirm={handleResetSettings}
                      fillClassName="bg-red-100"
                      className="px-4 py-2 rounded-lg text-slate-500 font-bold text-sm hover:text-slate-700 transition-colors"
                    >
                      Hold to Reset
                    </HoldButton>
                    <button
                      type="button"
                      onClick={handleSaveSettings}
                      className={`bg-indigo-600 text-white px-6 py-2 rounded-lg font-bold text-sm shadow-md hover:bg-indigo-700 transition-colors flex items-center gap-2 active:scale-95 ${savedSettings ? 'jp-confirm' : ''}`}
                    >
                      <SwapIcon id={savedSettings ? 'done' : 'save'}>{savedSettings ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}</SwapIcon>
                      {savedSettings ? 'Saved!' : 'Save Settings'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full max-w-7xl grid lg:grid-cols-3 gap-8">
              {/* Left Column: Form */}
              <div className="lg:col-span-2 space-y-6 min-w-0">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
              <form onSubmit={analyzeNotes} className="space-y-6" noValidate>
                
                {/* Service Notes Input */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold">Service Call Estimation</h2>
                  </div>
                  <div>
                    <div className={`fl ${notesTouched && !jobDetails.serviceNotes.trim() ? 'invalid' : ''}`}>
                      <textarea
                        id="service-notes"
                        name="serviceNotes"
                        value={jobDetails.serviceNotes}
                        onChange={handleInputChange}
                        onBlur={() => setNotesTouched(true)}
                        required
                        placeholder=" "
                        aria-invalid={notesTouched && !jobDetails.serviceNotes.trim()}
                        aria-describedby="service-notes-help"
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-4 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all h-40 resize-none"
                      />
                      <label htmlFor="service-notes">Technician notes</label>
                    </div>
                    {notesTouched && !jobDetails.serviceNotes.trim() ? (
                      <p id="service-notes-help" className="fl-err"><AlertCircle className="w-4 h-4" /> Add the technician's notes so there's something to price.</p>
                    ) : (
                      <p id="service-notes-help" className="fl-hint">e.g. "Found bad compressor on 3-ton unit, need to replace with new Carrier outside unit. Took about 4 hrs labor last time."</p>
                    )}
                  </div>
                  <div>
                    <div className="fl">
                      <input
                        id="customer-address"
                        type="text"
                        name="customerAddress"
                        autoComplete="street-address"
                        value={jobDetails.customerAddress}
                        onChange={handleInputChange}
                        placeholder=" "
                        aria-describedby="customer-address-help"
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all"
                      />
                      <label htmlFor="customer-address">Customer address (optional)</label>
                    </div>
                    <p id="customer-address-help" className="fl-hint">Used to estimate travel time and trip charge.</p>
                  </div>
                </div>

                {/* Market Context */}
                <div className="space-y-6 pt-4 border-t border-slate-100">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <fieldset>
                      <legend className="block text-xs font-bold text-slate-500 uppercase tracking-tighter mb-2">Job type</legend>
                      <div className="seg">
                        {['Residential', 'Commercial'].map((t) => (
                          <label key={t}>
                            <input type="radio" name="jobType" value={t} checked={jobDetails.jobType === t} onChange={handleInputChange} />
                            {t}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <div className="fl">
                      <select
                        id="market-context"
                        name="marketContext"
                        value={jobDetails.marketContext}
                        onChange={handleInputChange}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all"
                      >
                        <option value="Low Demand / Slow Season">Low Demand / Slow Season</option>
                        <option value="Standard / Normal Demand">Standard / Normal Demand</option>
                        <option value="High Demand / Peak Season">High Demand / Peak Season</option>
                        <option value="Emergency / After Hours">Emergency / After Hours</option>
                      </select>
                      <label htmlFor="market-context">Current demand</label>
                    </div>
                  </div>
                </div>
                  
                <div className="mt-8 p-4 bg-slate-50 rounded-xl border border-dashed border-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center space-x-4">
                    <div className="bg-white p-2 rounded-lg shadow-sm font-mono text-sm text-slate-600 font-bold flex items-center gap-2">
                      <Calculator className="w-4 h-4" /> AI Estimate
                    </div>
                    <div className="text-sm text-slate-600 font-medium">Ready to estimate price from notes.</div>
                  </div>
                  <ProgressButton
                    type="submit"
                    loading={loading}
                    className="bg-slate-900 text-white px-6 rounded-lg font-bold text-sm shadow-md disabled:opacity-50 w-full sm:w-auto"
                  >
                    Generate Quote
                  </ProgressButton>
                </div>

              </form>
            </div>
          </div>

          {/* Right Column: Analysis Result */}
          <div className="lg:col-span-1 space-y-6">
            
            {error && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl flex gap-3 items-start justify-between">
                <div className="flex gap-3 items-start">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <p className="text-sm">{error}</p>
                </div>
                {error.toLowerCase().includes('insufficient details') && (
                  <button 
                    onClick={() => analyzeNotes(undefined, true)}
                    className="shrink-0 bg-red-100 hover:bg-red-200 text-red-700 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
                  >
                    Force Estimate
                  </button>
                )}
              </motion.div>
            )}

            {!analysis && !loading && !error && (
              <div className="bg-indigo-600 rounded-3xl p-8 text-white shadow-xl shadow-indigo-200 flex flex-col h-full min-h-[400px]">
                <div className="mb-8 flex-1 flex flex-col justify-center text-center">
                  <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Calculator className="w-8 h-8 text-indigo-200" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">Ready to Price</h3>
                  <p className="text-indigo-200 text-sm max-w-xs mx-auto">
                    Paste your technician's notes on the left. We'll analyze the requirements and generate an optimal estimate.
                  </p>
                </div>
              </div>
            )}

            {loading && (
              <div className="bg-indigo-600 rounded-3xl p-8 text-white shadow-xl shadow-indigo-200 flex flex-col h-full min-h-[400px] justify-center items-center">
                <Loader2 className="w-10 h-10 text-indigo-200 animate-spin mb-4" />
                <p className="text-white font-bold text-lg">Crunching the numbers...</p>
                <p className="text-sm text-indigo-200 mt-1">Analyzing notes and pricing...</p>
              </div>
            )}

            {analysis && (
              <motion.div
                initial={reducedMotion() ? false : { clipPath: 'inset(0 0 100% 0 round 24px)' }}
                animate={{ clipPath: 'inset(-48px -48px -48px -48px round 24px)' }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="bg-indigo-600 rounded-3xl p-8 text-white shadow-xl shadow-indigo-200 flex flex-col h-full"
              >
                <div className="mb-6">
                  <p className="text-indigo-100 text-xs font-bold uppercase tracking-widest">Recommended Price</p>
                  <h4 className="text-5xl font-black mt-2">
                    ${analysis.recommendedPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </h4>
                  <p className="text-indigo-200 text-sm mt-4">Based on competitive market rates + market conditions.</p>
                </div>

                <div className="space-y-4 flex-1">
                  <div className="bg-white/10 rounded-2xl p-4">
                    <div className="text-xs font-bold text-indigo-200 uppercase mb-2 border-b border-indigo-400/30 pb-2">AI Extracted Summary</div>
                    <p className="text-sm font-medium text-white mb-2">{analysis.extractedJobDescription}</p>
                    <div className="flex gap-4 text-indigo-100 text-xs">
                      <span>Est. Labor: <strong className="text-white">{analysis.estimatedLaborHours} hrs</strong></span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white/10 rounded-2xl p-4">
                      <div className="text-xs font-bold text-indigo-200 uppercase mb-1">Equipment Total</div>
                      <div className="text-lg font-bold">${(analysis.estimatedEquipmentCost + analysis.equipmentMarkup).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                    </div>
                    <div className="bg-white/10 rounded-2xl p-4">
                      <div className="text-xs font-bold text-indigo-200 uppercase mb-1">Labor Total</div>
                      <div className="text-lg font-bold">${analysis.laborTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                    </div>
                  </div>

                  <div className="bg-white/10 rounded-2xl p-4">
                    <div className="text-xs font-bold text-indigo-200 uppercase mb-1">Market Insights</div>
                    <p className="text-xs text-indigo-100 leading-relaxed">{analysis.marketAnalysis}</p>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-indigo-500/30">
                  <h3 className="text-xs font-bold text-indigo-200 uppercase tracking-widest mb-3">Calculation Reasoning</h3>
                  <ul className="space-y-3">
                    {analysis.breakdown.map((step, idx) => (
                      <li key={idx} className="flex gap-3 text-sm text-indigo-100">
                        <span className="shrink-0 font-bold opacity-50">{idx + 1}.</span>
                        <span className="leading-relaxed text-xs">{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            )}
               
          </div>
            </div>
          )}
        </main>
      </div>
      <CalculatorPopup isOpen={calcOpen} onClose={() => setCalcOpen(false)} />
    </div>
  );
}
