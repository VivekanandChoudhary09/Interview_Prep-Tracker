import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Module, Submodule } from '../types';

const DEMO_MODULES: Module[] = [
  { id: 'demo-mod-1', name: 'Java Core', user_id: 'demo-user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'demo-mod-2', name: 'Distributed Systems', user_id: 'demo-user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
];

const DEMO_SUBMODULES: Submodule[] = [
  { id: 'demo-sub-1', module_id: 'demo-mod-1', name: 'Multithreading & Concurrency', user_id: 'demo-user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'demo-sub-2', module_id: 'demo-mod-1', name: 'JVM Garbage Collection', user_id: 'demo-user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'demo-sub-3', module_id: 'demo-mod-2', name: 'Consensus & Raft', user_id: 'demo-user', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
];

export function usePrepData(user: any) {
  const [modules, setModules] = useState<Module[]>([]);
  const [submodules, setSubmodules] = useState<Submodule[]>([]);
  const [loading, setLoading] = useState(false);

  const isDemo = user?.id === 'demo-user';

  const fetchTree = async () => {
    if (!user) return;
    if (isDemo) {
      setModules(DEMO_MODULES);
      setSubmodules(DEMO_SUBMODULES);
      return;
    }

    setLoading(true);
    try {
      const { data: modData, error: modErr } = await supabase
        .from('modules')
        .select('*')
        .order('name');
      if (modErr) throw modErr;
      setModules(modData || []);

      const { data: subData, error: subErr } = await supabase
        .from('submodules')
        .select('*')
        .order('name');
      if (subErr) throw subErr;
      setSubmodules(subData || []);
    } catch (err) {
      console.warn('Database offline or credentials unconfigured, using preview fallback:', err);
      setModules(DEMO_MODULES);
      setSubmodules(DEMO_SUBMODULES);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTree();
  }, [user]);

  // CRUD for Modules
  const addModule = async (name: string) => {
    if (isDemo) {
      const newMod: Module = {
        id: 'demo-mod-' + Date.now(),
        name,
        user_id: 'demo-user',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setModules((prev) => [...prev, newMod].sort((a, b) => a.name.localeCompare(b.name)));
      return newMod;
    }

    try {
      const { data, error } = await supabase
        .from('modules')
        .insert([{ name }])
        .select();
      if (error) throw error;
      setModules((prev) => [...prev, data[0]].sort((a, b) => a.name.localeCompare(b.name)));
      return data[0];
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  const renameModule = async (id: string, name: string) => {
    if (isDemo) {
      setModules((prev) =>
        prev.map((m) => (m.id === id ? { ...m, name } : m)).sort((a, b) => a.name.localeCompare(b.name))
      );
      return;
    }

    try {
      const { error } = await supabase
        .from('modules')
        .update({ name })
        .eq('id', id);
      if (error) throw error;
      setModules((prev) =>
        prev.map((m) => (m.id === id ? { ...m, name } : m)).sort((a, b) => a.name.localeCompare(b.name))
      );
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  const deleteModule = async (id: string) => {
    if (isDemo) {
      setModules((prev) => prev.filter((m) => m.id !== id));
      setSubmodules((prev) => prev.filter((s) => s.module_id !== id));
      return;
    }

    try {
      const { error } = await supabase.from('modules').delete().eq('id', id);
      if (error) throw error;
      setModules((prev) => prev.filter((m) => m.id !== id));
      setSubmodules((prev) => prev.filter((s) => s.module_id !== id));
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  // CRUD for Submodules
  const addSubmodule = async (moduleId: string, name: string) => {
    if (isDemo) {
      const newSub: Submodule = {
        id: 'demo-sub-' + Date.now(),
        module_id: moduleId,
        name,
        user_id: 'demo-user',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setSubmodules((prev) => [...prev, newSub].sort((a, b) => a.name.localeCompare(b.name)));
      return newSub;
    }

    try {
      const { data, error } = await supabase
        .from('submodules')
        .insert([{ module_id: moduleId, name }])
        .select();
      if (error) throw error;
      setSubmodules((prev) => [...prev, data[0]].sort((a, b) => a.name.localeCompare(b.name)));
      return data[0];
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  const renameSubmodule = async (id: string, name: string) => {
    if (isDemo) {
      setSubmodules((prev) =>
        prev.map((s) => (s.id === id ? { ...s, name } : s)).sort((a, b) => a.name.localeCompare(b.name))
      );
      return;
    }

    try {
      const { error } = await supabase
        .from('submodules')
        .update({ name })
        .eq('id', id);
      if (error) throw error;
      setSubmodules((prev) =>
        prev.map((s) => (s.id === id ? { ...s, name } : s)).sort((a, b) => a.name.localeCompare(b.name))
      );
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  const deleteSubmodule = async (id: string) => {
    if (isDemo) {
      setSubmodules((prev) => prev.filter((s) => s.id !== id));
      return;
    }

    try {
      const { error } = await supabase.from('submodules').delete().eq('id', id);
      if (error) throw error;
      setSubmodules((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  return {
    modules,
    submodules,
    loading,
    refreshTree: fetchTree,
    addModule,
    renameModule,
    deleteModule,
    addSubmodule,
    renameSubmodule,
    deleteSubmodule,
  };
}
