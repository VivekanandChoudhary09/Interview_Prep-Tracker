import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Module, Submodule, EntryStatus } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, PieChart, Pie, Cell 
} from 'recharts';
import { 
  BookOpen, Database, FileText, CheckCircle2, 
  TrendingUp, Clock, ArrowRight, Activity
} from 'lucide-react';

interface DashboardViewProps {
  modules: Module[];
  submodules: Submodule[];
  setActiveView: (view: string) => void;
}

interface RecentActivityItem {
  id: string;
  type: 'qna' | 'sql' | 'system_design';
  title: string;
  subTitle?: string;
  status: EntryStatus;
  updatedAt: string;
  linkId: string; // submodule_id for qna, or entry id for SQL/design
}

export default function DashboardView({
  modules,
  submodules,
  setActiveView,
}: DashboardViewProps) {
  const [stats, setStats] = useState({
    totalQnas: 0,
    completedQnas: 0,
    inProgressQnas: 0,
    totalSql: 0,
    completedSql: 0,
    totalSystemDesign: 0,
    completedSystemDesign: 0,
  });
  
  const [recentActivities, setRecentActivities] = useState<RecentActivityItem[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Q&A statistics
      const { data: qnaData, error: qnaErr } = await supabase
        .from('qna')
        .select('id, status, submodule_id, updated_at, question');
      if (qnaErr) throw qnaErr;

      // 2. Fetch SQL practice statistics
      const { data: sqlData, error: sqlErr } = await supabase
        .from('sql_practice')
        .select('id, status, updated_at, question');
      if (sqlErr) throw sqlErr;

      // 3. Fetch System Design statistics
      const { data: sdData, error: sdErr } = await supabase
        .from('system_designs')
        .select('id, status, updated_at, title');
      if (sdErr) throw sdErr;

      // Calculate counts
      const qnas = qnaData || [];
      const sqls = sqlData || [];
      const sds = sdData || [];

      setStats({
        totalQnas: qnas.length,
        completedQnas: qnas.filter(q => q.status === 'completed').length,
        inProgressQnas: qnas.filter(q => q.status === 'in_progress').length,
        totalSql: sqls.length,
        completedSql: sqls.filter(s => s.status === 'completed').length,
        totalSystemDesign: sds.length,
        completedSystemDesign: sds.filter(d => d.status === 'completed').length,
      });

      // Compute Recent Activities (combine top 3 from each category and sort)
      const formattedQnas: RecentActivityItem[] = qnas
        .map(q => {
          const sub = submodules.find(s => s.id === q.submodule_id);
          const mod = sub ? modules.find(m => m.id === sub.module_id) : null;
          return {
            id: q.id,
            type: 'qna' as const,
            title: q.question,
            subTitle: `${mod?.name || ''} → ${sub?.name || ''}`,
            status: q.status,
            updatedAt: q.updated_at,
            linkId: q.submodule_id,
          };
        });

      const formattedSqls: RecentActivityItem[] = sqls
        .map(s => ({
          id: s.id,
          type: 'sql' as const,
          title: s.question,
          subTitle: 'SQL Practice',
          status: s.status,
          updatedAt: s.updated_at,
          linkId: 'sql_practice',
        }));

      const formattedSds: RecentActivityItem[] = sds
        .map(d => ({
          id: d.id,
          type: 'system_design' as const,
          title: d.title,
          subTitle: 'System Design Architecture',
          status: d.status,
          updatedAt: d.updated_at,
          linkId: 'system_design',
        }));

      const combinedActivities = [...formattedQnas, ...formattedSqls, ...formattedSds]
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 5); // Get top 5

      setRecentActivities(combinedActivities);

    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [modules, submodules]);



  // Let's rewrite the state fetching to support this module progress computation cleanly.
  // We need to keep a list of all Q&As. Let's do that!
  const [allQnas, setAllQnas] = useState<any[]>([]);

  const fetchDashboardDataWithQna = async () => {
    setLoading(true);
    try {
      const { data: qnaData, error: qnaErr } = await supabase
        .from('qna')
        .select('*');
      if (qnaErr) throw qnaErr;
      setAllQnas(qnaData || []);

      const { data: sqlData, error: sqlErr } = await supabase
        .from('sql_practice')
        .select('*');
      if (sqlErr) throw sqlErr;

      const { data: sdData, error: sdErr } = await supabase
        .from('system_designs')
        .select('*');
      if (sdErr) throw sdErr;

      const qnas = qnaData || [];
      const sqls = sqlData || [];
      const sds = sdData || [];

      setStats({
        totalQnas: qnas.length,
        completedQnas: qnas.filter(q => q.status === 'completed').length,
        inProgressQnas: qnas.filter(q => q.status === 'in_progress').length,
        totalSql: sqls.length,
        completedSql: sqls.filter(s => s.status === 'completed').length,
        totalSystemDesign: sds.length,
        completedSystemDesign: sds.filter(d => d.status === 'completed').length,
      });

      const formattedQnas: RecentActivityItem[] = qnas.map(q => {
        const sub = submodules.find(s => s.id === q.submodule_id);
        const mod = sub ? modules.find(m => m.id === sub.module_id) : null;
        return {
          id: q.id,
          type: 'qna' as const,
          title: q.question,
          subTitle: `${mod?.name || ''} → ${sub?.name || ''}`,
          status: q.status,
          updatedAt: q.updated_at,
          linkId: q.submodule_id,
        };
      });

      const formattedSqls: RecentActivityItem[] = sqls.map(s => ({
        id: s.id,
        type: 'sql' as const,
        title: s.question,
        subTitle: 'SQL Practice',
        status: s.status,
        updatedAt: s.updated_at,
        linkId: 'sql_practice',
      }));

      const formattedSds: RecentActivityItem[] = sds.map(d => ({
        id: d.id,
        type: 'system_design' as const,
        title: d.title,
        subTitle: 'System Design Architecture',
        status: d.status,
        updatedAt: d.updated_at,
        linkId: 'system_design',
      }));

      const combinedActivities = [...formattedQnas, ...formattedSqls, ...formattedSds]
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 5);

      setRecentActivities(combinedActivities);

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardDataWithQna();
  }, [modules, submodules]);

  // Compute Module Completion Rate dynamically
  const moduleProgress = modules.map(mod => {
    const modSubs = submodules.filter(s => s.module_id === mod.id);
    const modQnas = allQnas.filter(q => modSubs.some(s => s.id === q.submodule_id));
    const completed = modQnas.filter(q => q.status === 'completed').length;
    const total = modQnas.length;
    return {
      name: mod.name,
      completed,
      total,
      percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  }).filter(m => m.total > 0); // Only show modules that actually have Q&As

  // Compute status pie data
  const statusPieData = [
    { name: 'Completed', value: stats.completedQnas, color: '#10B981' },
    { name: 'In Progress', value: stats.inProgressQnas, color: '#F59E0B' },
    { name: 'Not Started', value: stats.totalQnas - stats.completedQnas - stats.inProgressQnas, color: '#64748B' },
  ].filter(d => d.value > 0); // Only show statuses that have values

  const overallCompletionPercentage = stats.totalQnas > 0 
    ? Math.round((stats.completedQnas / stats.totalQnas) * 100) 
    : 0;

  const handleActivityClick = (act: RecentActivityItem) => {
    if (act.type === 'qna') {
      setActiveView(`submodule:${act.linkId}`);
    } else {
      setActiveView(act.linkId);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-900 p-6 sm:p-8 min-h-screen text-slate-800 dark:text-slate-100">
      {/* Dashboard Header */}
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Welcome to your Dashboard
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Trace your interview-preparation milestones, complete Q&As, and design robust architectures.
        </p>
      </div>

      {loading ? (
        <div className="text-center py-20 text-slate-400">Loading metrics...</div>
      ) : (
        <div className="space-y-8">
          {/* Key Stat Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {/* Stat Card 1 */}
            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
                <TrendingUp className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 dark:text-slate-450 uppercase tracking-wider">Overall Q&A Completion</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">{overallCompletionPercentage}%</p>
              </div>
            </div>

            {/* Stat Card 2 */}
            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <BookOpen className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 dark:text-slate-450 uppercase tracking-wider">Total Q&A Cards</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">{stats.totalQnas}</p>
              </div>
            </div>

            {/* Stat Card 3 */}
            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400">
                <Database className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 dark:text-slate-450 uppercase tracking-wider">SQL Solved</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
                  {stats.completedSql} <span className="text-sm font-normal text-slate-400">/ {stats.totalSql}</span>
                </p>
              </div>
            </div>

            {/* Stat Card 4 */}
            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center text-orange-600 dark:text-orange-400">
                <FileText className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 dark:text-slate-450 uppercase tracking-wider">Systems Designed</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
                  {stats.completedSystemDesign} <span className="text-sm font-normal text-slate-400">/ {stats.totalSystemDesign}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Recharts Graphs Area */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Chart 1: Module-wise progress */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
              <h3 className="text-sm font-bold uppercase text-slate-450 dark:text-slate-400 tracking-wider mb-6 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-blue-500" />
                Completion Rate by Module
              </h3>
              {moduleProgress.length === 0 ? (
                <div className="flex items-center justify-center h-[280px] text-slate-400 text-xs italic">
                  Add Q&A entries inside modules to visualize progress.
                </div>
              ) : (
                <div className="h-[285px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={moduleProgress} margin={{ left: -20, right: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" domain={[0, 100]} unit="%" fontSize={11} />
                      <Tooltip formatter={(value) => [`${value}%`, 'Completion']} />
                      <Bar dataKey="percentage" fill="#3B82F6" radius={[4, 4, 0, 0]}>
                        {moduleProgress.map((_entry, index) => (
                          <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#3B82F6' : '#6366F1'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Chart 2: Status Breakdown Pie Chart */}
            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col">
              <h3 className="text-sm font-bold uppercase text-slate-450 dark:text-slate-400 tracking-wider mb-4 flex items-center gap-2">
                <Activity className="h-4 w-4 text-blue-500" />
                Q&A Status Breakdown
              </h3>
              {statusPieData.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-slate-400 text-xs italic h-[220px]">
                  No status data available.
                </div>
              ) : (
                <div className="flex-1 flex flex-col justify-center items-center">
                  <div className="h-[180px] w-full relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={statusPieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={75}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {statusPieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  {/* Custom Legends */}
                  <div className="flex flex-wrap justify-center gap-4 text-xs mt-3">
                    {statusPieData.map(d => (
                      <span key={d.name} className="flex items-center gap-1.5 font-medium">
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: d.color }} />
                        {d.name} ({d.value})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Row: Recent Activity Feed */}
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <h3 className="text-sm font-bold uppercase text-slate-450 dark:text-slate-400 tracking-wider mb-6 flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-500" />
              What you were last working on
            </h3>
            {recentActivities.length === 0 ? (
              <p className="text-center text-slate-400 py-6 text-sm italic">
                No recent activity recorded yet. Explore items to see them listed here.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-750">
                {recentActivities.map((act) => (
                  <div
                    key={act.id}
                    onClick={() => handleActivityClick(act)}
                    className="py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-850/20 px-3 -mx-3 rounded-lg cursor-pointer transition"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate max-w-lg">
                        {act.title}
                      </p>
                      <span className="text-[10px] text-slate-400 block mt-0.5">{act.subTitle}</span>
                    </div>

                    <div className="flex items-center gap-4 flex-shrink-0">
                      <span className="text-xs text-slate-400">
                        {new Date(act.updatedAt).toLocaleDateString()}
                      </span>
                      <span
                        className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          act.status === 'completed'
                            ? 'bg-green-100 text-green-800 dark:bg-green-950/20 dark:text-green-400'
                            : act.status === 'in_progress'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/20 dark:text-amber-400'
                            : 'bg-slate-100 text-slate-650 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {act.status.replace('_', ' ')}
                      </span>
                      <ArrowRight className="h-4 w-4 text-slate-350" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
