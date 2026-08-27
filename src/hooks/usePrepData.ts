import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Module, Submodule } from '../types';

export function usePrepData(user: any) {
  const [modules, setModules] = useState<Module[]>([]);
  const [submodules, setSubmodules] = useState<Submodule[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchTree = async () => {
    if (!user) return;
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
      console.error('Error fetching tree data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTree();
  }, [user]);

  // CRUD for Modules
  const addModule = async (name: string) => {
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
