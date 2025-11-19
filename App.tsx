import React, { useState, useRef } from 'react';
import { analyzeText } from './services/geminiService';
import { AnalysisResult, AnalysisStatus } from './types';
import AnalysisView from './components/AnalysisView';
import { FileText, ShieldCheck, AlertCircle, Eraser, Loader2, UploadCloud, FileType, X } from 'lucide-react';

// Define mammoth type roughly since it's loaded from CDN
declare const mammoth: any;

function App() {
  const [text, setText] = useState('');
  const [status, setStatus] = useState<AnalysisStatus>(AnalysisStatus.IDLE);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const wordCount = text.trim().split(/\s+/).filter(w => w.length > 0).length;
  const charCount = text.length;

  const handleAnalyze = async () => {
    if (wordCount < 10) {
      setErrorMsg("Please enter meaningful text (at least 10 words) to analyze.");
      return;
    }

    setStatus(AnalysisStatus.ANALYZING);
    setErrorMsg(null);

    try {
      const analysisData = await analyzeText(text);
      setResult(analysisData);
      setStatus(AnalysisStatus.COMPLETE);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "An unexpected error occurred during analysis. Please check your API key or try again.");
      setStatus(AnalysisStatus.ERROR);
    }
  };

  const handleReset = () => {
    setStatus(AnalysisStatus.IDLE);
    setResult(null);
    setErrorMsg(null);
    setFileName(null);
    // We optionally keep the text or clear it. Let's keep it for editing.
  };

  const handleClear = () => {
    setText('');
    setFileName(null);
    handleReset();
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.name.endsWith('.docx')) {
      // Handle Word Doc
      try {
        if (typeof mammoth === 'undefined') {
           setErrorMsg("Word document parser is initializing. Please try again in a moment.");
           return;
        }

        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer: arrayBuffer });
        
        if (result.value) {
          setText(result.value);
          setFileName(file.name);
          setErrorMsg(null);
        }
        
        if (result.messages && result.messages.length > 0) {
          console.log("Mammoth messages:", result.messages);
        }
      } catch (e) {
        console.error(e);
        setErrorMsg("Failed to read Word document.");
      }
    } else if (file.type === 'text/plain') {
       // Handle txt
       const reader = new FileReader();
       reader.onload = (e) => {
         setText(e.target?.result as string);
         setFileName(file.name);
       };
       reader.readAsText(file);
    } else {
      setErrorMsg("Unsupported file type. Please upload .docx or .txt files.");
    }
    
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Navigation / Header */}
      <header className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={handleReset}>
            <div className="bg-indigo-600 p-2 rounded-lg text-white shadow-sm">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <span className="font-bold text-xl tracking-tight text-slate-800">Veritas</span>
            <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium border border-indigo-100">Beta</span>
          </div>
          <div className="text-sm text-slate-500 font-medium">
            Powered by Gemini 2.5
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Input State */}
        {status === AnalysisStatus.IDLE || status === AnalysisStatus.ERROR || status === AnalysisStatus.ANALYZING ? (
          <div className="max-w-4xl mx-auto animate-fade-in">
            
            <div className="text-center mb-10">
              <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 mb-4 tracking-tight">
                Check for Plagiarism with AI
              </h1>
              <p className="text-lg text-slate-600 max-w-2xl mx-auto">
                Paste your text or upload a Word document. We'll scan web sources to verify originality and highlight exact matches.
              </p>
            </div>

            <div className="bg-white rounded-2xl shadow-xl shadow-indigo-100/50 border border-slate-200 overflow-hidden transition-all">
              {/* Editor Toolbar */}
              <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex justify-between items-center flex-wrap gap-2">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 text-slate-500 text-sm font-medium">
                    <FileText className="w-4 h-4" />
                    <span>Document Editor</span>
                  </div>
                  
                  {fileName && (
                    <div className="flex items-center gap-2 bg-indigo-50 text-indigo-700 px-3 py-1 rounded-md text-xs font-medium border border-indigo-100 animate-fade-in">
                      <FileType className="w-3 h-3" />
                      <span className="max-w-[150px] truncate">{fileName}</span>
                      <button onClick={() => { setFileName(null); setText(''); }} className="hover:bg-indigo-100 rounded-full p-0.5 transition-colors">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
                
                <div className="flex items-center gap-3">
                  <input 
                    type="file" 
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    accept=".docx,.txt"
                    className="hidden"
                  />
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 text-xs font-medium bg-white border border-slate-200 px-3 py-1.5 rounded-md hover:bg-slate-50 hover:text-indigo-600 hover:border-indigo-200 transition-all shadow-sm text-slate-700"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    Upload Word Doc
                  </button>
                  <div className="h-4 w-px bg-slate-300 mx-1 hidden sm:block"></div>
                  <div className="flex items-center gap-4 text-xs font-mono text-slate-400 hidden sm:flex">
                    <span>{wordCount} Words</span>
                    <span>{charCount} Chars</span>
                  </div>
                </div>
              </div>

              <div className="relative">
                <textarea
                  className="w-full h-96 p-6 resize-none outline-none text-slate-700 text-lg leading-relaxed bg-transparent focus:bg-slate-50/50 transition-colors font-serif"
                  placeholder="Paste your text here or upload a .docx file..."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  disabled={status === AnalysisStatus.ANALYZING}
                  spellCheck={false}
                />
                
                {/* Floating Actions */}
                {text.length > 0 && status !== AnalysisStatus.ANALYZING && (
                  <div className="absolute bottom-6 right-6 flex gap-3">
                     <button
                      onClick={handleClear}
                      className="p-3 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition-all"
                      title="Clear Text"
                    >
                      <Eraser className="w-5 h-5" />
                    </button>
                    <button
                      onClick={handleAnalyze}
                      className="px-6 py-3 rounded-full bg-indigo-600 text-white font-semibold shadow-lg shadow-indigo-500/30 hover:bg-indigo-700 hover:shadow-indigo-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center gap-2"
                    >
                      <ShieldCheck className="w-5 h-5" />
                      Scan for Plagiarism
                    </button>
                  </div>
                )}
              </div>

              {/* Loading Overlay */}
              {status === AnalysisStatus.ANALYZING && (
                 <div className="absolute inset-0 bg-white/90 backdrop-blur-sm flex flex-col items-center justify-center z-10">
                    <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mb-4" />
                    <h3 className="text-xl font-semibold text-slate-800">Analyzing Content</h3>
                    <p className="text-slate-500 mt-2">Checking against web sources and analyzing structure...</p>
                 </div>
              )}
            </div>

            {status === AnalysisStatus.ERROR && errorMsg && (
              <div className="mt-6 p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3 animate-fade-in">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <p className="text-red-700 text-sm">{errorMsg}</p>
              </div>
            )}

            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
                <div className="p-6 bg-white rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <h3 className="font-semibold text-slate-900 mb-2">Advanced Detection</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">Distinguishes between exact matches and paraphrased content using AI.</p>
                </div>
                <div className="p-6 bg-white rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                    <FileType className="w-6 h-6" />
                  </div>
                  <h3 className="font-semibold text-slate-900 mb-2">Word Upload</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">Upload .docx files directly. We extract and analyze the text instantly.</p>
                </div>
                <div className="p-6 bg-white rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                  <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                    <AlertCircle className="w-6 h-6" />
                  </div>
                  <h3 className="font-semibold text-slate-900 mb-2">Detailed Reports</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">See color-coded highlights distinguishing paraphrased vs exact copies.</p>
                </div>
            </div>
          </div>
        ) : (
          /* Result View */
          result && <AnalysisView result={result} originalText={text} onReset={handleReset} />
        )}
      </main>
    </div>
  );
}

export default App;