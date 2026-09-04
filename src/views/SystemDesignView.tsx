import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { SystemDesign, EntryStatus } from '../types';
import { Plus, Edit, Trash2, FileText, Search, Image as ImageIcon } from 'lucide-react';
import ExcalidrawWrapper from '../components/ExcalidrawWrapper';

const DEMO_DESIGNS: SystemDesign[] = [
  {
    id: 'demo-sd-1',
    title: 'Design WhatsApp (1-on-1 & Group Chat)',
    functional_requirements: '• 1-on-1 bidirectional real-time messaging.\n• Delivery and read receipts (Sent, Delivered, Read).\n• Media sharing (images/videos up to 16MB) via Object Storage & CDN.\n• Push notifications for background/offline mobile devices.',
    non_functional_requirements: '• Real-time delivery latency < 100ms globally.\n• High Availability: 99.999% uptime with multi-region failover.\n• End-to-End Encryption (E2EE) with Signal Protocol.\n• Massive Scale: 2 Billion Daily Active Users, 100B messages/day.',
    excalidraw_data: null,
    status: 'in_progress',
    user_id: 'demo-user',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'demo-sd-2',
    title: 'Design Distributed Rate Limiter',
    functional_requirements: '• Limit incoming client requests based on User ID or IP address.\n• Return HTTP 429 Too Many Requests when quota exceeded.\n• Configurable tiered limits (e.g. 100 requests per minute).',
    non_functional_requirements: '• Ultra-low latency overhead (< 2ms per check).\n• Resilient against race conditions and network partitions.\n• Redis Sliding Window Counter / Token Bucket algorithm.',
    excalidraw_data: null,
    status: 'completed',
    user_id: 'demo-user',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export default function SystemDesignView() {
  const [designs, setDesigns] = useState<SystemDesign[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Form Modal State (Create / Edit metadata)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDesign, setEditingDesign] = useState<SystemDesign | null>(null);
  const [title, setTitle] = useState('');
  const [functionalReqs, setFunctionalReqs] = useState('');
  const [nonFunctionalReqs, setNonFunctionalReqs] = useState('');
  const [status, setStatus] = useState<EntryStatus>('not_started');

  const fetchDesigns = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('system_designs')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) throw error;
      const activeList = data && data.length > 0 ? data : DEMO_DESIGNS;
      setDesigns(activeList);
      if (activeList.length > 0 && !activeId) {
        setActiveId(activeList[0].id);
      }
    } catch (err) {
      console.warn('Database offline, using demo System Design templates:', err);
      setDesigns(DEMO_DESIGNS);
      if (!activeId) setActiveId(DEMO_DESIGNS[0].id);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDesigns();
  }, []);

  const handleOpenAddModal = () => {
    setEditingDesign(null);
    setTitle('');
    setFunctionalReqs('');
    setNonFunctionalReqs('');
    setStatus('not_started');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (design: SystemDesign) => {
    setEditingDesign(design);
    setTitle(design.title);
    setFunctionalReqs(design.functional_requirements || '');
    setNonFunctionalReqs(design.non_functional_requirements || '');
    setStatus(design.status);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      if (editingDesign) {
        // Update Metadata
        const { error } = await supabase
          .from('system_designs')
          .update({
            title,
            functional_requirements: functionalReqs,
            non_functional_requirements: nonFunctionalReqs,
            status,
          })
          .eq('id', editingDesign.id);
        if (error) throw error;
        setDesigns(prev =>
          prev.map(d =>
            d.id === editingDesign.id
              ? { ...d, title, functional_requirements: functionalReqs, non_functional_requirements: nonFunctionalReqs, status }
              : d
          )
        );
      } else {
        // Create
        const { data, error } = await supabase
          .from('system_designs')
          .insert([
            {
              title,
              functional_requirements: functionalReqs,
              non_functional_requirements: nonFunctionalReqs,
              status,
            },
          ])
          .select();
        if (error) throw error;
        setDesigns(prev => [...prev, data[0]]);
        setActiveId(data[0].id);
      }
      setIsModalOpen(false);
    } catch (err) {
      alert('Failed to save system design metadata');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this system design entry?')) return;
    try {
      const { error } = await supabase.from('system_designs').delete().eq('id', id);
      if (error) throw error;
      setDesigns(prev => prev.filter(d => d.id !== id));
      if (activeId === id) {
        const remaining = designs.filter(d => d.id !== id);
        setActiveId(remaining.length > 0 ? remaining[0].id : null);
      }
    } catch (err) {
      alert('Failed to delete system design entry');
    }
  };

  const handleStatusChange = async (id: string, newStatus: EntryStatus) => {
    try {
      const { error } = await supabase
        .from('system_designs')
        .update({ status: newStatus })
        .eq('id', id);
      if (error) throw error;
      setDesigns(prev => prev.map(d => (d.id === id ? { ...d, status: newStatus } : d)));
    } catch (err) {
      alert('Failed to update status');
    }
  };

  const handleSaveDiagram = async (id: string, excalidrawJSON: any) => {
    try {
      const { error } = await supabase
        .from('system_designs')
        .update({ excalidraw_data: excalidrawJSON })
        .eq('id', id);
      if (error) throw error;
      setDesigns(prev => prev.map(d => (d.id === id ? { ...d, excalidraw_data: excalidrawJSON } : d)));
      alert('Architecture diagram saved successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to save diagram');
    }
  };

  const activeDesign = designs.find(d => d.id === activeId);

  const filteredDesigns = designs.filter(d => {
    const matchesSearch = d.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (d.functional_requirements && d.functional_requirements.toLowerCase().includes(searchQuery.toLowerCase())) ||
                          (d.non_functional_requirements && d.non_functional_requirements.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || d.status === statusFilter;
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
    <div className="flex-1 flex h-screen bg-slate-50 dark:bg-slate-900 overflow-hidden text-slate-850 dark:text-slate-100">
      {/* Master Left Pane */}
      <div className="w-80 border-r border-slate-200 dark:border-slate-800 flex flex-col bg-white dark:bg-slate-850 flex-shrink-0 h-full">
        {/* Pane Header */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-850 flex items-center justify-between">
          <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-500" />
            System Designs
          </h2>
          <button
            onClick={handleOpenAddModal}
            className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 hover:cursor-pointer text-white shadow-sm"
            title="Create System Design"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {/* Search & Filter */}
        <div className="p-3 border-b border-slate-200 dark:border-slate-850 space-y-2">
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-slate-400">
              <Search className="h-3.5 w-3.5" />
            </span>
            <input
              type="text"
              placeholder="Search design templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-transparent text-slate-950 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          {/* Status filters */}
          <div className="grid grid-cols-4 gap-1">
            {['all', 'not_started', 'in_progress', 'completed'].map((filterOption) => (
              <button
                key={filterOption}
                onClick={() => setStatusFilter(filterOption)}
                className={`py-1 rounded text-[10px] font-semibold border hover:cursor-pointer text-center truncate ${
                  statusFilter === filterOption
                    ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                    : 'bg-slate-50 border-slate-200 text-slate-500 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-700'
                }`}
              >
                {filterOption === 'all' ? 'All' : filterOption === 'not_started' ? '🔴' : filterOption === 'in_progress' ? '🟡' : '🟢'}
              </button>
            ))}
          </div>
        </div>

        {/* Master List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {loading ? (
            <div className="text-center py-8 text-xs text-slate-400">Loading templates...</div>
          ) : filteredDesigns.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-500 italic">No templates match filters.</div>
          ) : (
            filteredDesigns.map(d => {
              const isActive = d.id === activeId;
              return (
                <div
                  key={d.id}
                  onClick={() => setActiveId(d.id)}
                  className={`w-full text-left p-3 rounded-lg cursor-pointer transition-all hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-between items-center gap-2 ${
                    isActive ? 'bg-slate-100 dark:bg-slate-800 border-l-4 border-blue-500' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <p className={`text-xs font-semibold truncate ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-900 dark:text-white'}`}>
                      {d.title}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                      {d.status === 'completed' && '🟢 Completed'}
                      {d.status === 'in_progress' && '🟡 In Progress'}
                      {d.status === 'not_started' && '🔴 Not Started'}
                    </p>
                  </div>
                  {d.excalidraw_data && (
                    <span className="text-blue-500 text-[10px] font-semibold flex items-center gap-0.5 flex-shrink-0" title="Has architecture diagram">
                      <ImageIcon className="h-3 w-3" />
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Detail Right Pane */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-slate-50 dark:bg-slate-900">
        {activeDesign ? (
          <div className="flex-1 flex flex-col h-full overflow-y-auto p-6 sm:p-8 space-y-6">
            {/* Detail Header */}
            <div className="flex flex-wrap justify-between items-center gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
                  {activeDesign.title}
                </h1>
                <p className="text-xs text-slate-450 mt-1 uppercase tracking-wider">System Design Blueprint</p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={activeDesign.status}
                  onChange={(e) => handleStatusChange(activeDesign.id, e.target.value as EntryStatus)}
                  className={`text-xs px-2.5 py-1.5 rounded-full font-medium border-0 focus:ring-2 focus:ring-blue-500 hover:cursor-pointer ${getStatusBadgeClass(
                    activeDesign.status
                  )}`}
                >
                  <option value="not_started">🔴 Not Started</option>
                  <option value="in_progress">🟡 In Progress</option>
                  <option value="completed">🟢 Completed</option>
                </select>
                <button
                  onClick={() => handleOpenEditModal(activeDesign)}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-white border border-slate-250 dark:bg-slate-800 dark:border-slate-700 hover:bg-slate-50 hover:cursor-pointer dark:hover:bg-slate-700 rounded-lg text-slate-700 dark:text-slate-300 transition shadow-sm font-semibold"
                >
                  <Edit className="h-3.5 w-3.5" />
                  Edit Spec
                </button>
                <button
                  onClick={() => handleDelete(activeDesign.id)}
                  className="p-1.5 bg-red-50 hover:bg-red-100 hover:cursor-pointer dark:bg-red-950/20 dark:hover:bg-red-955/30 border border-transparent rounded-lg text-red-650 dark:text-red-400 transition"
                  title="Delete Template"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Twin boxes: Requirements */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Functional Requirements */}
              <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-205 dark:border-slate-705 shadow-sm">
                <h3 className="text-sm font-bold uppercase text-slate-450 dark:text-slate-400 tracking-wider mb-3 pb-2 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-blue-500" />
                  Functional Requirements
                </h3>
                <div className="text-slate-750 dark:text-slate-300 text-sm whitespace-pre-wrap leading-relaxed">
                  {activeDesign.functional_requirements || (
                    <span className="text-slate-400 italic">No functional requirements outlined yet.</span>
                  )}
                </div>
              </div>

              {/* Non-Functional Requirements */}
              <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-205 dark:border-slate-705 shadow-sm">
                <h3 className="text-sm font-bold uppercase text-slate-450 dark:text-slate-400 tracking-wider mb-3 pb-2 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-orange-500" />
                  Non-Functional Requirements
                </h3>
                <div className="text-slate-750 dark:text-slate-300 text-sm whitespace-pre-wrap leading-relaxed">
                  {activeDesign.non_functional_requirements || (
                    <span className="text-slate-400 italic">No non-functional requirements outlined yet.</span>
                  )}
                </div>
              </div>
            </div>

            {/* Architecture Design sketchpad */}
            <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-205 dark:border-slate-705 shadow-sm">
              <h3 className="text-sm font-bold uppercase text-slate-450 dark:text-slate-400 tracking-wider mb-4 flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-blue-500" />
                Architecture Diagram
              </h3>
              <ExcalidrawWrapper
                key={activeDesign.id} // Re-mount when selected template changes
                initialData={activeDesign.excalidraw_data}
                onSave={(data) => handleSaveDiagram(activeDesign.id, data)}
                onClose={() => {}} // Close not strictly needed in sidebar-split page layout
              />
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col justify-center items-center py-20 text-slate-400 p-8">
            <FileText className="h-12 w-12 text-slate-350 mb-4 animate-pulse" />
            <h3 className="font-semibold text-lg text-slate-950 dark:text-white mb-1">
              No design selected
            </h3>
            <p className="text-sm text-slate-450 dark:text-slate-400 text-center max-w-sm">
              Select an architectural challenge on the left, or create a new design template to sketch.
            </p>
          </div>
        )}
      </div>

      {/* Create/Edit Spec Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl max-w-2xl w-full p-6 shadow-2xl overflow-y-auto max-h-[90vh]">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6">
              {editingDesign ? 'Edit System Design Spec' : 'Add System Design Spec'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Design Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Design WhatsApp, Design Rate Limiter..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Functional Requirements
                </label>
                <textarea
                  rows={4}
                  value={functionalReqs}
                  onChange={(e) => setFunctionalReqs(e.target.value)}
                  placeholder="What should the system do? (e.g. users can send messages, create group chats, view delivery status...)"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-950 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Non-Functional Requirements
                </label>
                <textarea
                  rows={4}
                  value={nonFunctionalReqs}
                  onChange={(e) => setNonFunctionalReqs(e.target.value)}
                  placeholder="What constraints should the system meet? (e.g. highly available, latency < 200ms, support 100M daily active users...)"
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
                  Save Spec
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
