import React, { useState } from 'react';
import { 
  ChevronDown, ChevronRight, Folder, FolderPlus, FileText, 
  Database, Layout, Sun, Moon, LogOut, Trash2, Edit2, Plus, 
  UploadCloud, Terminal
} from 'lucide-react';
import type { Module, Submodule } from '../types';

interface SidebarProps {
  modules: Module[];
  submodules: Submodule[];
  activeView: string;
  setActiveView: (view: string) => void;
  userEmail: string | undefined;
  onLogout: () => void;
  addModule: (name: string) => Promise<any>;
  renameModule: (id: string, name: string) => Promise<void>;
  deleteModule: (id: string) => Promise<void>;
  addSubmodule: (moduleId: string, name: string) => Promise<any>;
  renameSubmodule: (id: string, name: string) => Promise<void>;
  deleteSubmodule: (id: string) => Promise<void>;
}

export default function Sidebar({
  modules,
  submodules,
  activeView,
  setActiveView,
  userEmail,
  onLogout,
  addModule,
  renameModule,
  deleteModule,
  addSubmodule,
  renameSubmodule,
  deleteSubmodule,
}: SidebarProps) {
  // Collapse/Expand state for modules (module_id -> boolean)
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});
  
  // Dark mode state
  const [darkMode, setDarkMode] = useState(() => {
    return document.documentElement.classList.contains('dark');
  });

  // Modal States
  const [modalType, setModalType] = useState<'add_mod' | 'rename_mod' | 'add_sub' | 'rename_sub' | null>(null);
  const [selectedModId, setSelectedModId] = useState<string | null>(null);
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');

  const toggleDarkMode = () => {
    if (darkMode) {
      document.documentElement.classList.remove('dark');
      setDarkMode(false);
    } else {
      document.documentElement.classList.add('dark');
      setDarkMode(true);
    }
  };

  const toggleModule = (modId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedModules(prev => ({
      ...prev,
      [modId]: !prev[modId]
    }));
  };

  const handleOpenModal = (
    type: 'add_mod' | 'rename_mod' | 'add_sub' | 'rename_sub',
    modId: string | null = null,
    subId: string | null = null,
    initialVal: string = ''
  ) => {
    setModalType(type);
    setSelectedModId(modId);
    setSelectedSubId(subId);
    setInputValue(initialVal);
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    try {
      if (modalType === 'add_mod') {
        await addModule(inputValue);
      } else if (modalType === 'rename_mod' && selectedModId) {
        await renameModule(selectedModId, inputValue);
      } else if (modalType === 'add_sub' && selectedModId) {
        await addSubmodule(selectedModId, inputValue);
        setExpandedModules(prev => ({ ...prev, [selectedModId]: true }));
      } else if (modalType === 'rename_sub' && selectedSubId) {
        await renameSubmodule(selectedSubId, inputValue);
      }
      setModalType(null);
      setInputValue('');
    } catch (err) {
      alert('Error updating modules/submodules');
    }
  };

  const handleDeleteMod = async (modId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this module and all its submodules?')) {
      try {
        await deleteModule(modId);
        if (activeView.startsWith(`submodule:`) && submodules.filter(s => s.module_id === modId).some(s => `submodule:${s.id}` === activeView)) {
          setActiveView('dashboard');
        }
      } catch (err) {
        alert('Failed to delete module');
      }
    }
  };

  const handleDeleteSub = async (subId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this submodule and all its Q&A entries?')) {
      try {
        await deleteSubmodule(subId);
        if (activeView === `submodule:${subId}`) {
          setActiveView('dashboard');
        }
      } catch (err) {
        alert('Failed to delete submodule');
      }
    }
  };

  return (
    <aside className="w-80 bg-slate-900 text-slate-100 flex flex-col h-screen border-r border-slate-800 flex-shrink-0 select-none">
      {/* Sidebar Header */}
      <div className="p-6 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Terminal className="h-6 w-6 text-blue-500" />
          <span className="font-bold text-lg tracking-wider">PREP TRACKER</span>
        </div>
        <button 
          onClick={toggleDarkMode}
          className="p-1.5 rounded-lg hover:bg-slate-800 hover:cursor-pointer text-slate-400 hover:text-slate-200 transition-colors"
          title="Toggle Dark Mode"
        >
          {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>
      </div>

      {/* Main Navigation */}
      <div className="px-4 py-4 space-y-1">
        <button
          onClick={() => setActiveView('dashboard')}
          className={`w-full hover:cursor-pointer flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
            activeView === 'dashboard'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
          }`}
        >
          <Layout className="h-4 w-4" />
          Dashboard
        </button>
        <button
          onClick={() => setActiveView('sql_practice')}
          className={`w-full hover:cursor-pointer flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
            activeView === 'sql_practice'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
          }`}
        >
          <Database className="h-4 w-4" />
          SQL Practice
        </button>
        <button
          onClick={() => setActiveView('system_design')}
          className={`w-full hover:cursor-pointer flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
            activeView === 'system_design'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
          }`}
        >
          <FileText className="h-4 w-4" />
          System Design
        </button>
        <button
          onClick={() => setActiveView('pdf_import')}
          className={`w-full hover:cursor-pointer flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
            activeView === 'pdf_import'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
          }`}
        >
          <UploadCloud className="h-4 w-4" />
          PDF Auto-Import
        </button>
      </div>

      {/* Module / Submodule Tree Section */}
      <div className="flex-1 overflow-y-auto px-4 py-2 border-t border-slate-800">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 mt-2">
          <span>Modules</span>
          <button 
            onClick={() => handleOpenModal('add_mod')}
            className="p-1 rounded hover:bg-slate-800 hover:cursor-pointer hover:text-slate-200 text-slate-500 transition-colors"
            title="Add Module"
          >
            <FolderPlus className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-1">
          {modules.map(mod => {
            const isExpanded = !!expandedModules[mod.id];
            const modSubs = submodules.filter(sub => sub.module_id === mod.id);

            return (
              <div key={mod.id} className="space-y-1">
                {/* Module Item */}
                <div 
                  className={`group flex items-center justify-between px-2 py-1.5 rounded-lg text-sm hover:bg-slate-800 transition-all cursor-pointer ${
                    activeView.startsWith(`submodule:`) && modSubs.some(s => `submodule:${s.id}` === activeView)
                      ? 'text-blue-400 font-semibold'
                      : 'text-slate-300'
                  }`}
                  onClick={(e) => toggleModule(mod.id, e)}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-slate-500">
                      {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    </span>
                    <Folder className="h-4 w-4 flex-shrink-0 text-slate-400" />
                    <span className="truncate">{mod.name}</span>
                  </div>
                  {/* Module Actions on Hover */}
                  <div className="hidden group-hover:flex items-center gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenModal('add_sub', mod.id);
                      }}
                      className="p-1 rounded hover:bg-slate-700 hover:cursor-pointer text-slate-400 hover:text-slate-200"
                      title="Add Submodule"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenModal('rename_mod', mod.id, null, mod.name);
                      }}
                      className="p-1 rounded hover:bg-slate-700 hover:cursor-pointer text-slate-400 hover:text-slate-200"
                      title="Rename Module"
                    >
                      <Edit2 className="h-3 w-3" />
                    </button>
                    <button
                      onClick={(e) => handleDeleteMod(mod.id, e)}
                      className="p-1 rounded hover:bg-slate-700 hover:cursor-pointer text-red-500 hover:text-red-400"
                      title="Delete Module"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* Submodules List */}
                {isExpanded && (
                  <div className="pl-6 border-l border-slate-800 ml-3.5 space-y-1">
                    {modSubs.length === 0 ? (
                      <span className="text-xs text-slate-600 block py-1">No submodules</span>
                    ) : (
                      modSubs.map(sub => {
                        const isSubActive = activeView === `submodule:${sub.id}`;
                        return (
                          <div
                            key={sub.id}
                            className={`group flex items-center justify-between px-2 py-1 rounded-md text-xs transition-all cursor-pointer ${
                              isSubActive
                                ? 'bg-slate-850 text-blue-400 font-medium'
                                : 'text-slate-400 hover:bg-slate-855 hover:text-slate-200'
                            }`}
                            onClick={() => setActiveView(`submodule:${sub.id}`)}
                          >
                            <span className="truncate">{sub.name}</span>
                            {/* Submodule Actions on Hover */}
                            <div className="hidden group-hover:flex items-center gap-1">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenModal('rename_sub', mod.id, sub.id, sub.name);
                                }}
                                className="p-0.5 rounded hover:bg-slate-750 hover:cursor-pointer text-slate-500 hover:text-slate-300"
                                title="Rename Submodule"
                              >
                                <Edit2 className="h-2.5 w-2.5" />
                              </button>
                              <button
                                onClick={(e) => handleDeleteSub(sub.id, e)}
                                className="p-0.5 rounded hover:bg-slate-750 hover:cursor-pointer text-red-500 hover:text-red-450"
                                title="Delete Submodule"
                              >
                                <Trash2 className="h-2.5 w-2.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {modules.length === 0 && (
            <div className="text-sm text-slate-600 text-center py-4">
              No modules yet. Click the + icon to add.
            </div>
          )}
        </div>
      </div>

      {/* Sidebar Footer */}
      <div className="p-4 border-t border-slate-800 bg-slate-950 flex items-center justify-between text-xs text-slate-400">
        <div className="truncate pr-2">
          <p className="font-semibold text-slate-300 truncate">{userEmail}</p>
          <p className="text-[10px] text-slate-500">Personal Space</p>
        </div>
        <button
          onClick={onLogout}
          className="p-2 rounded-lg hover:bg-slate-800 hover:cursor-pointer text-red-500 hover:text-red-400 transition-colors flex items-center justify-center"
          title="Sign Out"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>

      {/* Modal Dialog */}
      {modalType && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-800 border border-slate-700 rounded-xl max-w-sm w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4">
              {modalType === 'add_mod' && 'Add Module'}
              {modalType === 'rename_mod' && 'Rename Module'}
              {modalType === 'add_sub' && 'Add Submodule'}
              {modalType === 'rename_sub' && 'Rename Submodule'}
            </h3>
            <form onSubmit={handleModalSubmit} className="space-y-4">
              <input
                type="text"
                required
                autoFocus
                placeholder="Enter name..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex justify-end gap-2 text-sm">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 hover:bg-slate-700 hover:cursor-pointer rounded-lg text-slate-300 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 hover:cursor-pointer rounded-lg text-white font-medium transition"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </aside>
  );
}
