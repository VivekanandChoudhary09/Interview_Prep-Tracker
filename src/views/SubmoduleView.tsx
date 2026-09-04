import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Qna, Submodule, Module, EntryStatus } from '../types';
import { 
  Plus, Edit, Trash2, Image as ImageIcon, BookOpen 
} from 'lucide-react';
import ExcalidrawWrapper from '../components/ExcalidrawWrapper';

interface SubmoduleViewProps {
  submoduleId: string;
  submodules: Submodule[];
  modules: Module[];
}

const DEMO_QNAS: Qna[] = [
  {
    id: 'demo-qna-1',
    submodule_id: 'demo-sub-1',
    question: 'What is the difference between synchronized block and ReentrantLock in Java?',
    answer: 'synchronized is built into the JVM language specification with automatic monitor lock acquisition and release on scope exit.\n\nReentrantLock is an explicit locking class from java.util.concurrent.locks offering fairness parameters, interruptible locking, timed tryLock(), and multiple Condition objects.',
    my_explanation: 'Use synchronized as the default because it cannot leak locks. Upgrade to ReentrantLock when timeout fallback (e.g. tryLock with timeout) or fair queuing is required under high contention.',
    excalidraw_data: null,
    status: 'completed',
    user_id: 'demo-user',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'demo-qna-2',
    submodule_id: 'demo-sub-1',
    question: 'How does ThreadPoolExecutor handle tasks when queue capacity is reached?',
    answer: 'When both the core pool and the work queue are full, it creates additional threads up to maxPoolSize. If maxPoolSize is also saturated, it invokes the configured RejectedExecutionHandler (AbortPolicy, CallerRunsPolicy, DiscardPolicy, or DiscardOldestPolicy).',
    my_explanation: 'Core threads first -> then queue -> then max threads -> then rejection handler. In production, CallerRunsPolicy prevents losing critical data by slowing the producer thread.',
    excalidraw_data: null,
    status: 'in_progress',
    user_id: 'demo-user',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export default function SubmoduleView({
  submoduleId,
  submodules,
  modules,
}: SubmoduleViewProps) {
  const [qnas, setQnas] = useState<Qna[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeDrawingId, setActiveDrawingId] = useState<string | null>(null);

  // Form Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingQna, setEditingQna] = useState<Qna | null>(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [myExplanation, setMyExplanation] = useState('');
  const [status, setStatus] = useState<EntryStatus>('not_started');

  const currentSub = submodules.find(s => s.id === submoduleId);
  const parentMod = currentSub ? modules.find(m => m.id === currentSub.module_id) : null;

  const fetchQnas = async () => {
    if (!submoduleId) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('qna')
        .select('*')
        .eq('submodule_id', submoduleId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      setQnas(data && data.length > 0 ? data : DEMO_QNAS);
    } catch (err) {
      console.warn('Database offline, using demo Q&A items:', err);
      setQnas(DEMO_QNAS);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQnas();
    setActiveDrawingId(null);
  }, [submoduleId]);

  const handleOpenAddModal = () => {
    setEditingQna(null);
    setQuestion('');
    setAnswer('');
    setMyExplanation('');
    setStatus('not_started');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (qna: Qna) => {
    setEditingQna(qna);
    setQuestion(qna.question);
    setAnswer(qna.answer || '');
    setMyExplanation(qna.my_explanation || '');
    setStatus(qna.status);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;

    try {
      if (editingQna) {
        // Update
        const { error } = await supabase
          .from('qna')
          .update({
            question,
            answer,
            my_explanation: myExplanation,
            status,
          })
          .eq('id', editingQna.id);
        if (error) throw error;
        setQnas(prev =>
          prev.map(q => (q.id === editingQna.id ? { ...q, question, answer, my_explanation: myExplanation, status } : q))
        );
      } else {
        // Create
        const { data, error } = await supabase
          .from('qna')
          .insert([
            {
              submodule_id: submoduleId,
              question,
              answer,
              my_explanation: myExplanation,
              status,
            },
          ])
          .select();
        if (error) throw error;
        setQnas(prev => [...prev, data[0]]);
      }
      setIsModalOpen(false);
    } catch (err) {
      alert('Failed to save Q&A entry');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this Q&A entry?')) return;
    try {
      const { error } = await supabase.from('qna').delete().eq('id', id);
      if (error) throw error;
      setQnas(prev => prev.filter(q => q.id !== id));
      if (activeDrawingId === id) setActiveDrawingId(null);
    } catch (err) {
      alert('Failed to delete Q&A entry');
    }
  };

  const handleStatusChange = async (id: string, newStatus: EntryStatus) => {
    try {
      const { error } = await supabase
        .from('qna')
        .update({ status: newStatus })
        .eq('id', id);
      if (error) throw error;
      setQnas(prev => prev.map(q => (q.id === id ? { ...q, status: newStatus } : q)));
    } catch (err) {
      alert('Failed to update status');
    }
  };

  const handleSaveDiagram = async (qnaId: string, excalidrawJSON: any) => {
    try {
      const { error } = await supabase
        .from('qna')
        .update({ excalidraw_data: excalidrawJSON })
        .eq('id', qnaId);
      if (error) throw error;
      setQnas(prev => prev.map(q => (q.id === qnaId ? { ...q, excalidraw_data: excalidrawJSON } : q)));
      setActiveDrawingId(null);
      alert('Diagram saved successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to save diagram');
    }
  };

  const getStatusBadgeClass = (s: EntryStatus) => {
    switch (s) {
      case 'completed':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'in_progress':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-400';
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-900 p-6 sm:p-8 min-h-screen text-slate-800 dark:text-slate-100">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <p className="text-xs font-semibold uppercase text-slate-400 tracking-wider">
            {parentMod?.name || 'Loading Module...'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
            {currentSub?.name || 'Loading Submodule...'}
          </h1>
        </div>
        <button
          onClick={handleOpenAddModal}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 hover:cursor-pointer text-white font-medium py-2 px-4 rounded-lg shadow-md transition"
        >
          <Plus className="h-4 w-4" />
          Add Q&A Entry
        </button>
      </div>

      {/* Loading state */}
      {loading ? (
        <div className="flex justify-center items-center py-20 text-slate-400">
          Loading entries...
        </div>
      ) : qnas.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-12 text-center max-w-md mx-auto">
          <BookOpen className="h-12 w-12 text-slate-350 mx-auto mb-4" />
          <h3 className="font-semibold text-lg text-slate-950 dark:text-white mb-1">
            No Q&A entries found
          </h3>
          <p className="text-sm text-slate-450 dark:text-slate-400 mb-6">
            Get started by adding your first question, answer, and explanation to this submodule.
          </p>
          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 hover:cursor-pointer text-white font-semibold py-2 px-4 rounded-lg shadow-md transition"
          >
            <Plus className="h-4 w-4" />
            Add First Entry
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {qnas.map((qna, idx) => {
            const isEditingDrawing = activeDrawingId === qna.id;

            return (
              <div
                key={qna.id}
                className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden"
              >
                {/* Entry Header */}
                <div className="bg-slate-50 dark:bg-slate-850 px-6 py-4 border-b border-slate-200 dark:border-slate-750 flex flex-wrap justify-between items-center gap-3">
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-sm text-slate-550 dark:text-slate-400">
                      #{idx + 1}
                    </span>
                    <select
                      value={qna.status}
                      onChange={(e) => handleStatusChange(qna.id, e.target.value as EntryStatus)}
                      className={`text-xs px-2.5 py-1.5 rounded-full font-medium border-0 focus:ring-2 focus:ring-blue-500 hover:cursor-pointer ${getStatusBadgeClass(
                        qna.status
                      )}`}
                    >
                      <option value="not_started">🔴 Not Started</option>
                      <option value="in_progress">🟡 In Progress</option>
                      <option value="completed">🟢 Completed</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setActiveDrawingId(isEditingDrawing ? null : qna.id)}
                      className={`flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border font-medium transition hover:cursor-pointer ${
                        qna.excalidraw_data
                          ? 'border-blue-300 text-blue-600 bg-blue-50/55 dark:border-blue-800 dark:text-blue-400 dark:bg-blue-900/10'
                          : 'border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-700'
                      }`}
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      {qna.excalidraw_data ? 'View/Edit Diagram' : 'Attach Diagram'}
                    </button>
                    <button
                      onClick={() => handleOpenEditModal(qna)}
                      className="p-2 rounded-lg hover:bg-slate-200 hover:cursor-pointer dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 transition"
                      title="Edit Entry"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(qna.id)}
                      className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 hover:cursor-pointer text-red-500 dark:text-red-400 transition"
                      title="Delete Entry"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Content: 3-Box Layout */}
                <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Box 1: Question */}
                  <div className="flex flex-col h-full">
                    <h4 className="text-xs font-semibold uppercase text-slate-450 dark:text-slate-400 tracking-wider mb-2">
                      1. Question
                    </h4>
                    <div className="flex-1 p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-950 dark:text-white font-medium text-sm whitespace-pre-wrap">
                      {qna.question}
                    </div>
                  </div>

                  {/* Box 2: Textbook Answer */}
                  <div className="flex flex-col h-full">
                    <h4 className="text-xs font-semibold uppercase text-slate-450 dark:text-slate-400 tracking-wider mb-2">
                      2. Textbook Answer
                    </h4>
                    <div className="flex-1 p-4 bg-blue-50/20 dark:bg-blue-900/5 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-300 text-sm whitespace-pre-wrap">
                      {qna.answer || (
                        <span className="text-slate-400 italic">No textbook answer added yet.</span>
                      )}
                    </div>
                  </div>

                  {/* Box 3: My Own Explanation */}
                  <div className="flex flex-col h-full">
                    <h4 className="text-xs font-semibold uppercase text-slate-450 dark:text-slate-400 tracking-wider mb-2">
                      3. My Own Explanation
                    </h4>
                    <div className="flex-1 p-4 bg-green-50/20 dark:bg-green-900/5 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-300 text-sm whitespace-pre-wrap">
                      {qna.my_explanation || (
                        <span className="text-slate-400 italic">No custom explanation added yet. Explain it in your own words!</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Excalidraw Canvas drawing box */}
                {isEditingDrawing && (
                  <div className="px-6 pb-6 border-t border-slate-100 dark:border-slate-700 pt-6 bg-slate-900/10">
                    <h4 className="text-xs font-semibold uppercase text-slate-550 dark:text-slate-400 tracking-wider mb-3 flex items-center gap-1.5">
                      <ImageIcon className="h-4 w-4 text-blue-500" />
                      Visual Architecture / Diagram Sketchpad
                    </h4>
                    <ExcalidrawWrapper
                      initialData={qna.excalidraw_data}
                      onSave={(data) => handleSaveDiagram(qna.id, data)}
                      onClose={() => setActiveDrawingId(null)}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl max-w-2xl w-full p-6 shadow-2xl overflow-y-auto max-h-[90vh]">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6">
              {editingQna ? 'Edit Q&A Entry' : 'Add Q&A Entry'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Question
                </label>
                <textarea
                  required
                  rows={3}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Enter the question..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Textbook Answer
                </label>
                <textarea
                  rows={4}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Paste the standard, structured textbook explanation..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  My Explanation (Own Words)
                </label>
                <textarea
                  rows={4}
                  value={myExplanation}
                  onChange={(e) => setMyExplanation(e.target.value)}
                  placeholder="Write it down as if you are explaining it to an interviewer..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as EntryStatus)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="not_started">🔴 Not Started</option>
                  <option value="in_progress">🟡 In Progress</option>
                  <option value="completed">🟢 Completed</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 hover:bg-slate-100 hover:cursor-pointer dark:hover:bg-slate-700 rounded-lg text-slate-550 dark:text-slate-300 transition text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 hover:cursor-pointer rounded-lg text-white font-medium transition text-sm shadow-md"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
