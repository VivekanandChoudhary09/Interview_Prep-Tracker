import { useState, useEffect } from 'react';
import { supabase } from './lib/supabase';
import { usePrepData } from './hooks/usePrepData';
import AuthView from './views/AuthView';
import Sidebar from './components/Sidebar';
import DashboardView from './views/DashboardView';
import SqlPracticeView from './views/SqlPracticeView';
import SystemDesignView from './views/SystemDesignView';
import SubmoduleView from './views/SubmoduleView';
import PdfImportView from './views/PdfImportView';
import { Loader2 } from 'lucide-react';

function App() {
  const [session, setSession] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeView, setActiveView] = useState('dashboard');

  // Check auth session
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setAuthLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Hook for Tree CRUD operations
  const prepData = usePrepData(session?.user);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setActiveView('dashboard');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="h-10 w-10 animate-spin text-blue-600 mx-auto" />
          <p className="text-sm font-medium text-slate-500">Checking credentials...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <AuthView
        onAuthSuccess={() => {}}
        onDemoMode={() =>
          setSession({
            user: { id: 'demo-user', email: 'demo@prep-tracker.dev' },
          })
        }
      />
    );
  }

  // Render current view
  const renderActiveView = () => {
    if (activeView === 'dashboard') {
      return (
        <DashboardView
          modules={prepData.modules}
          submodules={prepData.submodules}
          setActiveView={setActiveView}
        />
      );
    }

    if (activeView === 'sql_practice') {
      return <SqlPracticeView />;
    }

    if (activeView === 'system_design') {
      return <SystemDesignView />;
    }

    if (activeView === 'pdf_import') {
      return (
        <PdfImportView
          modules={prepData.modules}
          refreshTree={prepData.refreshTree}
          setActiveView={setActiveView}
        />
      );
    }

    if (activeView.startsWith('submodule:')) {
      const subId = activeView.split(':')[1];
      return (
        <SubmoduleView
          key={subId} // Re-mount component when ID changes
          submoduleId={subId}
          submodules={prepData.submodules}
          modules={prepData.modules}
        />
      );
    }

    return (
      <div className="flex-1 flex items-center justify-center text-slate-400">
        View not found.
      </div>
    );
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 dark:bg-slate-900 transition-colors duration-300">
      {/* Sidebar Tree Navigation */}
      <Sidebar
        modules={prepData.modules}
        submodules={prepData.submodules}
        activeView={activeView}
        setActiveView={setActiveView}
        userEmail={session.user?.email}
        onLogout={handleLogout}
        addModule={prepData.addModule}
        renameModule={prepData.renameModule}
        deleteModule={prepData.deleteModule}
        addSubmodule={prepData.addSubmodule}
        renameSubmodule={prepData.renameSubmodule}
        deleteSubmodule={prepData.deleteSubmodule}
      />

      {/* Main View Area */}
      <main className="flex-1 h-full overflow-hidden flex flex-col">
        {renderActiveView()}
      </main>
    </div>
  );
}

export default App;
