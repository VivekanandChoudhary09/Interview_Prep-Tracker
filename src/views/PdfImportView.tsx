import { useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Module } from '../types';
import { UploadCloud, CheckCircle2, AlertCircle, Loader2, Eye, Trash2 } from 'lucide-react';
import * as pdfjs from 'pdfjs-dist';

// Set up CDN worker link for pdfjs-dist
pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;

interface PdfImportViewProps {
  modules: Module[];
  refreshTree: () => Promise<void>;
  setActiveView: (view: string) => void;
}

interface ParsedQna {
  question: string;
  answer: string;
  myExplanation: string;
}

interface ParsedSubmodule {
  name: string;
  qnas: ParsedQna[];
}

export default function PdfImportView({
  modules,
  refreshTree,
  setActiveView,
}: PdfImportViewProps) {
  const [selectedModuleId, setSelectedModuleId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [parsedData, setParsedData] = useState<ParsedSubmodule[]>([]);
  const [previewMode, setPreviewMode] = useState(false);

  // Parsing Heuristics Configuration
  const [headingSeparator, setHeadingSeparator] = useState('ALL_CAPS'); // OR 'NUMBERED' OR 'NONE'

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setParsedData([]);
      setPreviewMode(false);
    }
  };

  const handleParsePdf = async () => {
    if (!file || !selectedModuleId) {
      alert('Please select a parent module and upload a PDF file.');
      return;
    }

    setParsing(true);
    try {
      const fileReader = new FileReader();
      fileReader.readAsArrayBuffer(file);
      
      fileReader.onload = async (e) => {
        try {
          const typedarray = new Uint8Array(e.target?.result as ArrayBuffer);
          const pdf = await pdfjs.getDocument({ data: typedarray }).promise;
          
          let parsedLines: string[] = [];

          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            
            // Reconstruct lines based on y-coordinate sorting
            const items = textContent.items as any[];
            items.sort((a, b) => b.transform[5] - a.transform[5] || a.transform[4] - b.transform[4]);
            
            let lastY = -1;
            let currentLine = '';
            
            for (const item of items) {
              const currentY = item.transform[5];
              if (lastY === -1 || Math.abs(currentY - lastY) < 5) {
                currentLine += ' ' + item.str;
              } else {
                if (currentLine.trim()) parsedLines.push(currentLine.trim());
                currentLine = item.str;
              }
              lastY = currentY;
            }
            if (currentLine.trim()) parsedLines.push(currentLine.trim());
          }

          // Apply parsing heuristics to build submodules & Q&A cards
          processExtractedLines(parsedLines);
        } catch (err) {
          console.error(err);
          alert('Failed to parse PDF document structure.');
        } finally {
          setParsing(false);
        }
      };
    } catch (err) {
      console.error(err);
      alert('Error reading PDF file.');
      setParsing(false);
    }
  };

  const processExtractedLines = (lines: string[]) => {
    const submodulesList: ParsedSubmodule[] = [];
    let currentSub: ParsedSubmodule = { name: 'General Imported Questions', qnas: [] };
    
    let activeQuestion = '';
    let activeAnswer = '';
    let readingType: 'none' | 'question' | 'answer' = 'none';

    const commitActiveQna = () => {
      if (activeQuestion.trim()) {
        currentSub.qnas.push({
          question: activeQuestion.trim(),
          answer: activeAnswer.trim(),
          myExplanation: '',
        });
      }
      activeQuestion = '';
      activeAnswer = '';
      readingType = 'none';
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // 1. Detect Submodule Headings
      let isHeading = false;
      if (headingSeparator === 'ALL_CAPS') {
        isHeading = line.length > 3 && line.length < 50 && line === line.toUpperCase() && !line.includes('?') && !line.startsWith('Q:') && !line.startsWith('QUESTION');
      } else if (headingSeparator === 'NUMBERED') {
        isHeading = /^(CHAPTER|SECTION|PART|TOPIC)\s+\d+/i.test(line);
      }

      if (isHeading) {
        commitActiveQna();
        if (currentSub.qnas.length > 0) {
          submodulesList.push(currentSub);
        }
        currentSub = { name: line, qnas: [] };
        continue;
      }

      // 2. Detect Question blocks
      const questionMatch = line.match(/^(?:Q\d*:?|Question\s*\d*:?|^\d+[\.\)]\s+)(.*)/i);
      if (questionMatch) {
        commitActiveQna();
        activeQuestion = questionMatch[1] || line;
        readingType = 'question';
        continue;
      }

      // 3. Detect Answer blocks
      const answerMatch = line.match(/^(?:A\d*:?|Answer\s*\d*:?|Explanation\s*:?)(.*)/i);
      if (answerMatch) {
        activeAnswer = answerMatch[1] || '';
        readingType = 'answer';
        continue;
      }

      // 4. Append text to active blocks
      if (readingType === 'question') {
        activeQuestion += ' ' + line;
      } else if (readingType === 'answer') {
        activeAnswer += ' ' + line;
      }
    }

    commitActiveQna();
    if (currentSub.qnas.length > 0) {
      submodulesList.push(currentSub);
    }

    // Fallback: If no submodules detected, group everything under one generic title
    if (submodulesList.length === 0 && currentSub.qnas.length > 0) {
      submodulesList.push(currentSub);
    }

    setParsedData(submodulesList);
    setPreviewMode(true);
  };

  const handleEditPreview = (subIdx: number, qnaIdx: number, field: 'question' | 'answer', val: string) => {
    setParsedData(prev => {
      const copy = [...prev];
      if (field === 'question') {
        copy[subIdx].qnas[qnaIdx].question = val;
      } else {
        copy[subIdx].qnas[qnaIdx].answer = val;
      }
      return copy;
    });
  };

  const handleDeletePreviewQna = (subIdx: number, qnaIdx: number) => {
    setParsedData(prev => {
      const copy = [...prev];
      copy[subIdx].qnas.splice(qnaIdx, 1);
      if (copy[subIdx].qnas.length === 0) {
        copy.splice(subIdx, 1);
      }
      return copy;
    });
  };

  const handleCommitImport = async () => {
    if (parsedData.length === 0) return;
    setImporting(true);

    try {
      for (const sub of parsedData) {
        // 1. Create or Find Submodule
        let subId = '';
        
        // Find existing submodule by name under this module
        const { data: existingSub, error: findErr } = await supabase
          .from('submodules')
          .select('id')
          .eq('module_id', selectedModuleId)
          .eq('name', sub.name)
          .maybeSingle();
        
        if (findErr) throw findErr;

        if (existingSub) {
          subId = existingSub.id;
        } else {
          // Create submodule
          const { data: newSub, error: createErr } = await supabase
            .from('submodules')
            .insert([{ module_id: selectedModuleId, name: sub.name }])
            .select()
            .single();
          if (createErr) throw createErr;
          subId = newSub.id;
        }

        // 2. Bulk Insert Q&As under the submodule
        if (sub.qnas.length > 0) {
          const insertPayload = sub.qnas.map(q => ({
            submodule_id: subId,
            question: q.question,
            answer: q.answer,
            my_explanation: '',
            status: 'not_started' as const,
          }));

          const { error: bulkErr } = await supabase
            .from('qna')
            .insert(insertPayload);
          if (bulkErr) throw bulkErr;
        }
      }

      await refreshTree();
      alert('PDF content imported successfully!');
      
      // Navigate to the first imported submodule if available
      if (parsedData.length > 0) {
        const { data: targetSub } = await supabase
          .from('submodules')
          .select('id')
          .eq('module_id', selectedModuleId)
          .eq('name', parsedData[0].name)
          .maybeSingle();
        if (targetSub) {
          setActiveView(`submodule:${targetSub.id}`);
        } else {
          setActiveView('dashboard');
        }
      }
    } catch (err) {
      console.error(err);
      alert('Failed to complete database import pipeline.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-900 p-6 sm:p-8 min-h-screen text-slate-800 dark:text-slate-100">
      {/* View Header */}
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase text-slate-450 dark:text-slate-400 tracking-wider">
          AI Automations
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
          PDF Q&A Importer
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Upload any lecture note, cheat sheet, or textbook PDF to automatically extract submodules and populate study cards.
        </p>
      </div>

      {!previewMode ? (
        /* Configuration Stage */
        <div className="max-w-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-350">
              Step 1: Pick Target Module
            </label>
            <select
              value={selectedModuleId}
              onChange={(e) => setSelectedModuleId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">-- Choose Module --</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  📁 {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-355">
              Step 2: Choose Heading Identifier Heuristics
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'ALL_CAPS', label: 'ALL CAPS LINES', desc: 'Short uppercase lines (V1 defaults)' },
                { id: 'NUMBERED', label: 'Numbered Topics', desc: 'Prefixes like Topic 1, Chapter 2' },
                { id: 'NONE', label: 'Single Submodule', desc: 'Group all items into one submodule' },
              ].map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setHeadingSeparator(h.id)}
                  className={`p-3 rounded-lg border text-left hover:cursor-pointer transition ${
                    headingSeparator === h.id
                      ? 'border-blue-500 bg-blue-50/20 text-blue-600 dark:border-blue-800 dark:bg-blue-900/10 dark:text-blue-400'
                      : 'border-slate-200 bg-slate-50 text-slate-550 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-450 hover:bg-slate-100 dark:hover:bg-slate-850'
                  }`}
                >
                  <p className="text-xs font-bold">{h.label}</p>
                  <p className="text-[10px] text-slate-400 mt-1">{h.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-355">
              Step 3: Upload Document
            </label>
            <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-8 text-center bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-900 transition relative">
              <input
                type="file"
                accept=".pdf"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <UploadCloud className="h-10 w-12 text-slate-400 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {file ? file.name : 'Select or drop your PDF here'}
              </p>
              <p className="text-xs text-slate-450 mt-1">Accepts PDF files up to 25MB</p>
            </div>
          </div>

          <button
            onClick={handleParsePdf}
            disabled={parsing || !file || !selectedModuleId}
            className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 hover:cursor-pointer text-white font-semibold rounded-lg flex items-center justify-center gap-2 transition disabled:opacity-55 disabled:cursor-not-allowed"
          >
            {parsing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Parsing document structure...
              </>
            ) : (
              <>
                <Eye className="h-4 w-4" />
                Parse & Preview
              </>
            )}
          </button>
        </div>
      ) : (
        /* Preview Stage */
        <div className="space-y-6">
          <div className="bg-amber-50 border border-amber-200 text-amber-850 p-4 rounded-lg flex gap-3 text-xs sm:text-sm dark:bg-amber-950/20 dark:border-amber-900 dark:text-amber-400">
            <AlertCircle className="h-5 w-5 flex-shrink-0 text-amber-500" />
            <div>
              <p className="font-semibold">Review Extracted Content</p>
              <p className="mt-0.5">Please check detected headings and questions. You can edit textboxes inline or delete incorrect extractions before committing to your library.</p>
            </div>
          </div>

          <div className="flex justify-between items-center gap-4">
            <button
              onClick={() => setPreviewMode(false)}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-250 hover:cursor-pointer rounded-lg text-slate-700 font-semibold text-sm transition"
            >
              Back to Upload
            </button>
            <button
              onClick={handleCommitImport}
              disabled={importing}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 hover:cursor-pointer text-white font-semibold rounded-lg flex items-center gap-2 text-sm shadow-md transition disabled:opacity-50"
            >
              {importing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving to Database...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm & Import ({parsedData.reduce((acc, curr) => acc + curr.qnas.length, 0)} cards)
                </>
              )}
            </button>
          </div>

          {/* Grouped Preview Cards */}
          <div className="space-y-8">
            {parsedData.map((sub, subIdx) => (
              <div key={subIdx} className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                <div className="bg-slate-100 dark:bg-slate-850 px-6 py-3 border-b border-slate-200 dark:border-slate-750 flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Submodule Name:</span>
                  <input
                    type="text"
                    value={sub.name}
                    onChange={(e) => {
                      const updated = [...parsedData];
                      updated[subIdx].name = e.target.value;
                      setParsedData(updated);
                    }}
                    className="flex-1 bg-transparent font-bold text-slate-900 dark:text-white border-b border-transparent focus:border-blue-500 focus:outline-none text-sm"
                  />
                </div>

                <div className="p-6 divide-y divide-slate-100 dark:divide-slate-750 space-y-6">
                  {sub.qnas.map((qna, qnaIdx) => (
                    <div key={qnaIdx} className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-6 first:pt-0 border-t first:border-t-0 border-slate-100 dark:border-slate-700 items-start">
                      <div className="lg:col-span-5 space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Question</label>
                        <textarea
                          rows={2}
                          value={qna.question}
                          onChange={(e) => handleEditPreview(subIdx, qnaIdx, 'question', e.target.value)}
                          className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-sm text-slate-950 dark:text-white focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div className="lg:col-span-6 space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Textbook Answer</label>
                        <textarea
                          rows={2}
                          value={qna.answer}
                          onChange={(e) => handleEditPreview(subIdx, qnaIdx, 'answer', e.target.value)}
                          className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-sm text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div className="lg:col-span-1 pt-6 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleDeletePreviewQna(subIdx, qnaIdx)}
                          className="p-2 bg-red-50 hover:bg-red-100 hover:cursor-pointer dark:bg-red-950/20 dark:hover:bg-red-955/30 rounded text-red-500 transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
