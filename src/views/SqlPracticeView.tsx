import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { SqlPractice, EntryStatus } from '../types';
import { Plus, Edit, Trash2, Database, Search } from 'lucide-react';

const DEMO_SQL: SqlPractice[] = [
  {
    id: 'demo-sql-1',
    question: 'Find the Second Highest Salary from the Employee table. If absent, return null.',
    expected_answer: 'SELECT (\n  SELECT DISTINCT salary \n  FROM Employee \n  ORDER BY salary DESC \n  LIMIT 1 OFFSET 1\n) AS SecondHighestSalary;',
    my_query: 'WITH Ranked AS (\n  SELECT salary, DENSE_RANK() OVER(ORDER BY salary DESC) as rnk \n  FROM Employee\n)\nSELECT MAX(salary) FROM Ranked WHERE rnk = 2;',
    notes: 'DENSE_RANK() handles duplicate top salaries properly. Subquery wrapped in SELECT handles the null edge case when fewer than 2 distinct salaries exist.',
    status: 'completed',
    user_id: 'demo-user',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'demo-sql-2',
    question: 'Consecutive Numbers: Find all numbers that appear at least three times consecutively in the Logs table.',
    expected_answer: 'SELECT DISTINCT l1.num AS ConsecutiveNums\nFROM Logs l1\nJOIN Logs l2 ON l1.id = l2.id - 1\nJOIN Logs l3 ON l1.id = l3.id - 2\nWHERE l1.num = l2.num AND l2.num = l3.num;',
    my_query: 'SELECT DISTINCT num AS ConsecutiveNums\nFROM (\n  SELECT num, \n  LAG(num, 1) OVER(ORDER BY id) as prev,\n  LEAD(num, 1) OVER(ORDER BY id) as next\n  FROM Logs\n) t\nWHERE num = prev AND num = next;',
    notes: 'Can be solved either using 3-way self join on consecutive IDs or window functions LEAD() and LAG().',
    status: 'in_progress',
    user_id: 'demo-user',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export default function SqlPracticeView() {
  const [entries, setEntries] = useState<SqlPractice[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Form Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<SqlPractice | null>(null);
  const [question, setQuestion] = useState('');
  const [expectedAnswer, setExpectedAnswer] = useState('');
  const [myQuery, setMyQuery] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<EntryStatus>('not_started');

  const fetchEntries = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('sql_practice')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) throw error;
      setEntries(data && data.length > 0 ? data : DEMO_SQL);
    } catch (err) {
      console.warn('Database offline, using demo SQL exercises:', err);
      setEntries(DEMO_SQL);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEntries();
  }, []);

  const handleOpenAddModal = () => {
    setEditingEntry(null);
    setQuestion('');
    setExpectedAnswer('');
    setMyQuery('');
    setNotes('');
    setStatus('not_started');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (entry: SqlPractice) => {
    setEditingEntry(entry);
    setQuestion(entry.question);
    setExpectedAnswer(entry.expected_answer || '');
    setMyQuery(entry.my_query || '');
    setNotes(entry.notes || '');
    setStatus(entry.status);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;

    try {
      if (editingEntry) {
        // Update
        const { error } = await supabase
          .from('sql_practice')
          .update({
            question,
            expected_answer: expectedAnswer,
            my_query: myQuery,
            notes,
            status,
          })
          .eq('id', editingEntry.id);
        if (error) throw error;
        setEntries(prev =>
          prev.map(e =>
            e.id === editingEntry.id
              ? { ...e, question, expected_answer: expectedAnswer, my_query: myQuery, notes, status }
              : e
          )
        );
      } else {
        // Create
        const { data, error } = await supabase
          .from('sql_practice')
          .insert([
            {
              question,
              expected_answer: expectedAnswer,
              my_query: myQuery,
              notes,
              status,
            },
          ])
          .select();
        if (error) throw error;
        setEntries(prev => [...prev, data[0]]);
      }
      setIsModalOpen(false);
    } catch (err) {
      alert('Failed to save SQL entry');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this SQL entry?')) return;
    try {
      const { error } = await supabase.from('sql_practice').delete().eq('id', id);
      if (error) throw error;
      setEntries(prev => prev.filter(e => e.id !== id));
    } catch (err) {
      alert('Failed to delete SQL entry');
    }
  };

  const handleStatusChange = async (id: string, newStatus: EntryStatus) => {
    try {
      const { error } = await supabase
        .from('sql_practice')
        .update({ status: newStatus })
        .eq('id', id);
      if (error) throw error;
      setEntries(prev => prev.map(e => (e.id === id ? { ...e, status: newStatus } : e)));
    } catch (err) {
      alert('Failed to update status');
    }
  };

  const filteredEntries = entries.filter(e => {
    const matchesSearch = e.question.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (e.notes && e.notes.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || e.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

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
          <p className="text-xs font-semibold uppercase text-slate-450 dark:text-slate-400 tracking-wider">
            Practice Sandbox
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
            SQL Query Practice
          </h1>
        </div>
        <button
          onClick={handleOpenAddModal}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 hover:cursor-pointer text-white font-medium py-2 px-4 rounded-lg shadow-md transition"
        >
          <Plus className="h-4 w-4" />
          Add SQL Challenge
        </button>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
            <Search className="h-4 w-4" />
          </span>
          <input
            type="text"
            placeholder="Search SQL challenges..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-350 dark:border-slate-600 rounded-lg bg-transparent text-slate-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex gap-2">
          {['all', 'not_started', 'in_progress', 'completed'].map((statusOption) => (
            <button
              key={statusOption}
              onClick={() => setStatusFilter(statusOption)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border hover:cursor-pointer transition ${
                statusFilter === statusOption
                  ? 'bg-blue-600 border-blue-600 text-white shadow'
                  : 'bg-white border-slate-200 text-slate-650 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {statusOption === 'all' && 'All'}
              {statusOption === 'not_started' && '🔴 Not Started'}
              {statusOption === 'in_progress' && '🟡 In Progress'}
              {statusOption === 'completed' && '🟢 Completed'}
            </button>
          ))}
        </div>
      </div>

      {/* Loading state */}
      {loading ? (
        <div className="flex justify-center items-center py-20 text-slate-400">
          Loading SQL exercises...
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-12 text-center max-w-md mx-auto">
          <Database className="h-12 w-12 text-slate-350 mx-auto mb-4" />
          <h3 className="font-semibold text-lg text-slate-950 dark:text-white mb-1">
            No SQL problems found
          </h3>
          <p className="text-sm text-slate-450 dark:text-slate-400 mb-6">
            Write queries, keep templates, and trace your solution code side-by-side.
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
          {filteredEntries.map((entry, idx) => (
            <div
              key={entry.id}
              className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden"
            >
              {/* Card Header */}
              <div className="bg-slate-50 dark:bg-slate-850 px-6 py-4 border-b border-slate-200 dark:border-slate-750 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-sm text-slate-550 dark:text-slate-400">
                    Challenge #{idx + 1}
                  </span>
                  <select
                    value={entry.status}
                    onChange={(e) => handleStatusChange(entry.id, e.target.value as EntryStatus)}
                    className={`text-xs px-2.5 py-1.5 rounded-full font-medium border-0 focus:ring-2 focus:ring-blue-500 hover:cursor-pointer ${getStatusBadgeClass(
                      entry.status
                    )}`}
                  >
                    <option value="not_started">🔴 Not Started</option>
                    <option value="in_progress">🟡 In Progress</option>
                    <option value="completed">🟢 Completed</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenEditModal(entry)}
                    className="p-2 rounded-lg hover:bg-slate-200 hover:cursor-pointer dark:hover:bg-slate-700 text-slate-550 dark:text-slate-400 transition"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(entry.id)}
                    className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 hover:cursor-pointer text-red-500 dark:text-red-400 transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Three Box Layout */}
              <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Box 1: Problem statement */}
                <div className="flex flex-col h-full">
                  <h4 className="text-xs font-semibold uppercase text-slate-450 dark:text-slate-400 tracking-wider mb-2">
                    1. Question / Problem
                  </h4>
                  <div className="flex-1 p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-950 dark:text-white font-medium text-sm whitespace-pre-wrap">
                    {entry.question}
                  </div>
                </div>

                {/* Box 2: Textbook Expected Query */}
                <div className="flex flex-col h-full">
                  <h4 className="text-xs font-semibold uppercase text-slate-450 dark:text-slate-400 tracking-wider mb-2">
                    2. Expected Answer / Solution
                  </h4>
                  <div className="flex-1 p-4 bg-blue-50/20 dark:bg-blue-900/5 border border-slate-200 dark:border-slate-800 rounded-lg text-sm font-mono whitespace-pre-wrap text-blue-800 dark:text-blue-400">
                    {entry.expected_answer || (
                      <span className="text-slate-450 italic font-sans">No expected query added yet.</span>
                    )}
                  </div>
                </div>

                {/* Box 3: My Query & Notes */}
                <div className="flex flex-col h-full">
                  <h4 className="text-xs font-semibold uppercase text-slate-450 dark:text-slate-400 tracking-wider mb-2">
                    3. My Query + Notes
                  </h4>
                  <div className="flex-1 p-4 bg-green-50/20 dark:bg-green-900/5 border border-slate-200 dark:border-slate-800 rounded-lg text-sm flex flex-col gap-3">
                    {entry.my_query ? (
                      <pre className="font-mono text-green-800 dark:text-green-400 whitespace-pre-wrap border-b border-slate-100 dark:border-slate-850 pb-2 mb-2">
                        {entry.my_query}
                      </pre>
                    ) : (
                      <p className="text-slate-450 italic">No query written yet.</p>
                    )}
                    {entry.notes && (
                      <div className="text-slate-650 dark:text-slate-350 text-xs whitespace-pre-wrap bg-white dark:bg-slate-900/40 p-2 rounded border border-slate-100 dark:border-slate-850">
                        <strong className="text-[10px] uppercase tracking-wider text-slate-400 block mb-0.5">Notes:</strong>
                        {entry.notes}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl max-w-2xl w-full p-6 shadow-2xl overflow-y-auto max-h-[90vh]">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6">
              {editingEntry ? 'Edit SQL Exercise' : 'Add SQL Exercise'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Question / Challenge Prompt
                </label>
                <textarea
                  required
                  rows={3}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g. Find the second highest salary from the Employee table..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 font-mono">
                  Expected Query (Standard Solution)
                </label>
                <textarea
                  rows={4}
                  value={expectedAnswer}
                  onChange={(e) => setExpectedAnswer(e.target.value)}
                  placeholder="SELECT MAX(Salary) FROM Employee WHERE..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-355 dark:border-slate-705 rounded-lg text-slate-950 dark:text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 font-mono">
                  My Query
                </label>
                <textarea
                  rows={4}
                  value={myQuery}
                  onChange={(e) => setMyQuery(e.target.value)}
                  placeholder="Write your custom query attempts here..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-355 dark:border-slate-705 rounded-lg text-slate-950 dark:text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Complexity Analysis / Notes
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Index optimizations, performance considerations, edge cases..."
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
