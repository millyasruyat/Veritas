import React, { useMemo, useState } from 'react';
import { AnalysisResult } from '../types';
import DonutChart from './DonutChart';
import { ExternalLink, AlertTriangle, CheckCircle, Search, FileText, AlignLeft } from 'lucide-react';

interface AnalysisViewProps {
  result: AnalysisResult;
  originalText: string;
  onReset: () => void;
}

const AnalysisView: React.FC<AnalysisViewProps> = ({ result, originalText, onReset }) => {
  const [activeTab, setActiveTab] = useState<'report' | 'document'>('report');

  // Helper function to render the text with highlights
  const highlightedContent = useMemo(() => {
    if (!originalText) return null;

    let contentNodes: React.ReactNode[] = [];
    let lastIndex = 0;

    const matches: {start: number, end: number, type: string, explanation: string}[] = [];
    
    result.flaggedSegments.forEach(segment => {
      let searchPos = 0;
      while (searchPos < originalText.length) {
        const idx = originalText.indexOf(segment.text, searchPos);
        if (idx === -1) break;
        
        // Check if this range overlaps significantly with existing matches
        const isOverlapping = matches.some(m => 
          (idx >= m.start && idx < m.end) || (idx + segment.text.length > m.start && idx + segment.text.length <= m.end)
        );

        if (!isOverlapping) {
           matches.push({
             start: idx,
             end: idx + segment.text.length,
             type: segment.type,
             explanation: segment.explanation
           });
        }
        searchPos = idx + 1;
      }
    });

    matches.sort((a, b) => a.start - b.start);

    matches.forEach((match, i) => {
      // Text before the match
      if (match.start > lastIndex) {
        contentNodes.push(<span key={`text-${i}`}>{originalText.substring(lastIndex, match.start)}</span>);
      }

      // The match itself
      // Visual distinction: Exact = Solid Red, Paraphrased = Dashed Orange
      const isExact = match.type === 'exact';
      const className = isExact 
        ? 'bg-red-100 text-red-900 border-b-2 border-red-500' 
        : 'bg-orange-100 text-orange-900 border-b-2 border-orange-500 border-dashed';

      contentNodes.push(
        <span 
          key={`match-${i}`} 
          className={`${className} cursor-help px-0.5 rounded mx-0.5 transition-colors hover:bg-opacity-80`}
          title={`${match.type.toUpperCase()}: ${match.explanation}`}
        >
          {originalText.substring(match.start, match.end)}
        </span>
      );

      lastIndex = match.end;
    });

    // Remaining text
    if (lastIndex < originalText.length) {
      contentNodes.push(<span key="text-end">{originalText.substring(lastIndex)}</span>);
    }

    return contentNodes;
  }, [originalText, result.flaggedSegments]);

  return (
    <div className="w-full max-w-6xl mx-auto animate-fade-in pb-12">
      
      {/* Tab Navigation */}
      <div className="flex justify-center mb-8">
        <div className="bg-white p-1 rounded-xl border border-slate-200 shadow-sm inline-flex">
          <button
            onClick={() => setActiveTab('report')}
            className={`px-6 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'report' ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <AlignLeft className="w-4 h-4" />
            Analysis Report
          </button>
          <button
            onClick={() => setActiveTab('document')}
            className={`px-6 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'document' ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <FileText className="w-4 h-4" />
            Document View
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT COLUMN: Stats & Summary */}
        <div className="lg:col-span-1 space-y-6">
           <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
              <div className="flex flex-col items-center">
                <DonutChart score={result.originalityScore} />
                <h2 className="text-2xl font-bold text-slate-800 mt-4 flex items-center gap-2">
                  {result.originalityScore >= 80 ? (
                    <span className="text-green-600">Original</span>
                  ) : result.originalityScore >= 50 ? (
                     <span className="text-yellow-600">Suspicious</span>
                  ) : (
                     <span className="text-red-600">Plagiarized</span>
                  )}
                </h2>
              </div>
              
              <div className="mt-8 space-y-4">
                <div className="bg-slate-50 rounded-lg p-4 border border-slate-100">
                   <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Plagiarism Breakdown</p>
                   
                   <div className="space-y-4">
                      {/* Original */}
                      <div>
                        <div className="flex justify-between text-sm mb-1.5">
                          <span className="text-slate-700 flex items-center gap-2 font-medium">
                            <span className="w-2.5 h-2.5 rounded-sm bg-green-500"></span>
                            Original
                          </span>
                          <span className="font-bold text-slate-900">{result.scoreBreakdown.original}%</span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-2">
                          <div className="bg-green-500 h-2 rounded-full" style={{ width: `${result.scoreBreakdown.original}%` }}></div>
                        </div>
                      </div>

                      {/* Paraphrased */}
                      <div>
                        <div className="flex justify-between text-sm mb-1.5">
                          <span className="text-slate-700 flex items-center gap-2 font-medium">
                            <span className="w-2.5 h-2.5 rounded-sm bg-orange-400"></span>
                            Paraphrased
                          </span>
                          <span className="font-bold text-slate-900">{result.scoreBreakdown.paraphrased}%</span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-2">
                          <div className="bg-orange-400 h-2 rounded-full" style={{ width: `${result.scoreBreakdown.paraphrased}%` }}></div>
                        </div>
                        <p className="text-xs text-slate-500 mt-1 pl-4">Structurally similar but reworded</p>
                      </div>

                      {/* Exact Match */}
                      <div>
                        <div className="flex justify-between text-sm mb-1.5">
                          <span className="text-slate-700 flex items-center gap-2 font-medium">
                            <span className="w-2.5 h-2.5 rounded-sm bg-red-500"></span>
                            Exact Match
                          </span>
                          <span className="font-bold text-slate-900">{result.scoreBreakdown.exactMatch}%</span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-2">
                          <div className="bg-red-500 h-2 rounded-full" style={{ width: `${result.scoreBreakdown.exactMatch}%` }}></div>
                        </div>
                        <p className="text-xs text-slate-500 mt-1 pl-4">Verbatim copy from sources</p>
                      </div>
                   </div>
                </div>

                <button 
                  onClick={onReset}
                  className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg transition-colors"
                >
                  Analyze New Document
                </button>
              </div>
           </div>

           {/* Sources Widget */}
           <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
             <div className="bg-slate-50 px-6 py-4 border-b border-slate-200">
                <h3 className="font-semibold text-slate-800">Matched Sources</h3>
              </div>
              <div className="p-4 max-h-80 overflow-y-auto">
                {result.sources.length > 0 ? (
                  <ul className="space-y-3">
                    {result.sources.map((source, idx) => (
                      <li key={idx} className="group">
                        <a 
                          href={source.uri} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="block p-3 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-indigo-600 truncate group-hover:underline">
                                {source.title}
                              </p>
                              <p className="text-xs text-slate-400 truncate mt-1">
                                {source.uri}
                              </p>
                            </div>
                            <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 ml-2 flex-shrink-0" />
                          </div>
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-center py-6 px-4 text-slate-500 text-sm">
                    <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-2" />
                    <p>No direct sources found.</p>
                  </div>
                )}
              </div>
           </div>
        </div>

        {/* RIGHT COLUMN: Content */}
        <div className="lg:col-span-2">
          
          {activeTab === 'report' && (
            <div className="space-y-6">
              {/* Executive Summary */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <h3 className="text-lg font-semibold text-slate-800 mb-4">Analysis Summary</h3>
                <p className="text-slate-600 leading-relaxed text-lg">
                  {result.summary}
                </p>
              </div>

              {/* Detailed Segments */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="bg-slate-50 px-6 py-4 border-b border-slate-200">
                  <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                    <Search className="w-4 h-4 text-indigo-500" />
                    Flagged Segments Details
                  </h3>
                </div>
                <div className="p-6 space-y-4">
                  {result.flaggedSegments.length > 0 ? (
                    result.flaggedSegments.map((segment, idx) => (
                      <div 
                        key={idx} 
                        className={`p-4 border rounded-lg ${
                          segment.type === 'exact' 
                            ? 'bg-red-50 border-red-100' 
                            : 'bg-orange-50 border-orange-100'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-2">
                           <span className={`text-xs font-bold uppercase px-2 py-0.5 rounded ${
                             segment.type === 'exact' ? 'bg-red-200 text-red-900' : 'bg-orange-200 text-orange-900'
                           }`}>
                             {segment.type === 'exact' ? 'Exact Match' : 'Paraphrased'}
                           </span>
                        </div>
                        <p className="text-slate-800 font-medium italic mb-2 font-serif">"{segment.text}"</p>
                        <p className={`text-sm ${segment.type === 'exact' ? 'text-red-700' : 'text-orange-700'}`}>
                          {segment.explanation}
                        </p>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-slate-500">
                        No specific suspicious segments were flagged.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'document' && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[800px]">
              <div className="bg-slate-50 px-6 py-3 border-b border-slate-200 flex justify-between items-center">
                  <h3 className="font-semibold text-slate-800">Full Document View</h3>
                  <div className="flex gap-4 text-xs font-medium">
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-3 bg-red-100 border-b-2 border-red-500 rounded-sm"></span>
                      <span className="text-slate-700">Exact Match</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-3 bg-orange-100 border-b-2 border-dashed border-orange-500 rounded-sm"></span>
                      <span className="text-slate-700">Paraphrased</span>
                    </div>
                  </div>
              </div>
              <div className="p-8 overflow-y-auto bg-white flex-1">
                 <div className="prose max-w-none font-serif text-lg leading-8 text-slate-800 whitespace-pre-wrap">
                    {highlightedContent}
                 </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default AnalysisView;