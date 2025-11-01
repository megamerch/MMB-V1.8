import React, { useState, useCallback } from 'react';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';

export type AutoSaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface AutoSaveState {
  status: AutoSaveStatus;
  lastSaved: Date | null;
  error: string | null;
}

export const useAutoSave = () => {
  const [autoSaveState, setAutoSaveState] = useState<AutoSaveState>({
    status: 'idle',
    lastSaved: null,
    error: null,
  });

  const withAutoSave = useCallback(async (
    operation: () => Promise<void>, 
    description: string
  ) => {
    try {
      setAutoSaveState(prev => ({ ...prev, status: 'saving', error: null }));
      console.log(`🔄 Auto-saving: ${description}`);
      
      await operation();
      
      const now = new Date();
      setAutoSaveState({
        status: 'saved',
        lastSaved: now,
        error: null,
      });
      
      console.log(`✅ Auto-saved: ${description}`);
      
      // Reset to idle after 3 seconds
      setTimeout(() => {
        setAutoSaveState(prev => ({ ...prev, status: 'idle' }));
      }, 3000);
    } catch (error: any) {
      console.error(`❌ Auto-save failed: ${description}`, error);
      setAutoSaveState({
        status: 'error',
        lastSaved: null,
        error: error.message || 'Save failed',
      });
      
      // Reset to idle after 5 seconds on error
      setTimeout(() => {
        setAutoSaveState(prev => ({ ...prev, status: 'idle' }));
      }, 5000);
      
      throw error;
    }
  }, []);

  return { autoSaveState, withAutoSave };
};

interface AutoSaveIndicatorProps {
  autoSaveState: AutoSaveState;
  className?: string;
}

export const AutoSaveIndicator: React.FC<AutoSaveIndicatorProps> = ({ 
  autoSaveState, 
  className = '' 
}) => {
  const getStatusColor = () => {
    switch (autoSaveState.status) {
      case 'saving': return 'text-yellow-600';
      case 'saved': return 'text-green-600';
      case 'error': return 'text-red-600';
      default: return 'text-gray-400';
    }
  };

  const getStatusText = () => {
    switch (autoSaveState.status) {
      case 'saving': return 'Saving...';
      case 'saved': return `Saved ${autoSaveState.lastSaved?.toLocaleTimeString()}`;
      case 'error': return autoSaveState.error || 'Save failed';
      default: return 'Auto-save enabled';
    }
  };

  const getStatusIcon = () => {
    switch (autoSaveState.status) {
      case 'saving':
        return <Loader2 className="h-3 w-3 animate-spin" />;
      case 'saved':
        return <CheckCircle className="h-3 w-3" />;
      case 'error':
        return <XCircle className="h-3 w-3" />;
      default:
        return null;
    }
  };

  return (
    <div className={`flex items-center space-x-2 text-sm ${getStatusColor()} ${className}`}>
      {getStatusIcon()}
      <span>{getStatusText()}</span>
    </div>
  );
};