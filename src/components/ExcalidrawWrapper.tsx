import { useState, useEffect } from 'react';
import { Excalidraw } from '@excalidraw/excalidraw';
import { Save, X, RotateCcw } from 'lucide-react';

interface ExcalidrawWrapperProps {
  initialData: any;
  onSave: (data: any) => void;
  onClose: () => void;
}

export default function ExcalidrawWrapper({
  initialData,
  onSave,
  onClose,
}: ExcalidrawWrapperProps) {
  const [excalidrawAPI, setExcalidrawAPI] = useState<any>(null);

  // Load initial data once API is ready
  useEffect(() => {
    if (!excalidrawAPI || !initialData) return;
    try {
      excalidrawAPI.updateScene({
        elements: initialData.elements || [],
        appState: {
          ...initialData.appState,
          // Prevent zoom or scroll resetting issues
          collaborative: false,
        },
      });
    } catch (err) {
      console.error('Error loading Excalidraw scene:', err);
    }
  }, [excalidrawAPI, initialData]);

  const handleSave = () => {
    if (!excalidrawAPI) return;
    try {
      const elements = excalidrawAPI.getSceneElements();
      const appState = excalidrawAPI.getAppState();
      // Only keep serializable properties to avoid Supabase storage issues
      const cleanedAppState = {
        theme: appState.theme,
        viewBackgroundColor: appState.viewBackgroundColor,
        gridSize: appState.gridSize,
      };
      
      onSave({
        elements: elements.filter((el: any) => !el.isDeleted),
        appState: cleanedAppState,
      });
    } catch (err) {
      console.error('Error saving Excalidraw scene:', err);
      alert('Failed to extract drawing data.');
    }
  };

  const handleClear = () => {
    if (!excalidrawAPI) return;
    if (confirm('Clear the canvas?')) {
      excalidrawAPI.updateScene({ elements: [] });
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border border-slate-700 rounded-lg overflow-hidden relative min-h-[500px]">
      {/* Excalidraw Canvas Container */}
      <div className="flex-1 w-full relative h-[450px]">
        <Excalidraw
          excalidrawAPI={(api) => setExcalidrawAPI(api)}
          theme="dark"
        />
      </div>

      {/* Control Panel */}
      <div className="p-3 bg-slate-800 border-t border-slate-700 flex justify-between items-center text-sm">
        <button
          onClick={handleClear}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-700 hover:bg-slate-650 hover:cursor-pointer rounded-lg text-slate-300 font-medium transition"
          title="Reset canvas"
        >
          <RotateCcw className="h-4 w-4" />
          Clear
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-700 hover:bg-slate-650 hover:cursor-pointer rounded-lg text-slate-350 hover:text-slate-100 font-medium transition"
          >
            <X className="h-4 w-4" />
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 hover:cursor-pointer rounded-lg text-white font-semibold transition shadow-md"
          >
            <Save className="h-4 w-4" />
            Save Drawing
          </button>
        </div>
      </div>
    </div>
  );
}
