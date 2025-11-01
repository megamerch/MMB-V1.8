import React from 'react';
import { CheckCircle, XCircle, Loader2, Clock, AlertTriangle } from 'lucide-react';

export type AutoSaveStatus = 'idle' | 'saving' | 'saved' | 'error' | 'restored';

export interface AutoSaveState {
  status: AutoSaveStatus;
  lastSaved: Date | null;
  error: string | null;
  hasUnsavedChanges: boolean;
}

interface AutoSaveIndicatorProps {
  autoSaveState: AutoSaveState;
  className?: string;
  showDetails?: boolean;
}

export const AutoSaveIndicator: React.FC<AutoSaveIndicatorProps> = ({ 
  autoSaveState, 
  className = '',
  showDetails = true
}) => {
  const getStatusColor = () => {
    switch (autoSaveState.status) {
      case 'saving': return 'text-yellow-600';
      case 'saved': return 'text-green-600';
      case 'restored': return 'text-blue-600';
      case 'error': return 'text-red-600';
      default: return 'text-gray-400';
    }
  };

  const getStatusText = () => {
    switch (autoSaveState.status) {
      case 'saving': return 'Auto-saving...';
      case 'saved': 
        return showDetails && autoSaveState.lastSaved 
          ? `Saved ${autoSaveState.lastSaved.toLocaleTimeString()}`
          : 'Saved';
      case 'restored': return 'Draft restored';
      case 'error': return autoSaveState.error || 'Save failed';
      default: 
        return autoSaveState.hasUnsavedChanges 
          ? 'Unsaved changes' 
          : 'Auto-save enabled';
    }
  };

  const getStatusIcon = () => {
    switch (autoSaveState.status) {
      case 'saving':
        return <Loader2 className="h-4 w-4 animate-spin" />;
      case 'saved':
        return <CheckCircle className="h-4 w-4" />;
      case 'restored':
        return <Clock className="h-4 w-4" />;
      case 'error':
        return <XCircle className="h-4 w-4" />;
      default:
        return autoSaveState.hasUnsavedChanges 
          ? <AlertTriangle className="h-4 w-4" />
          : <CheckCircle className="h-4 w-4 opacity-50" />;
    }
  };

  const getBgColor = () => {
    switch (autoSaveState.status) {
      case 'saving': return 'bg-yellow-50 border-yellow-200';
      case 'saved': return 'bg-green-50 border-green-200';
      case 'restored': return 'bg-blue-50 border-blue-200';
      case 'error': return 'bg-red-50 border-red-200';
      default: 
        return autoSaveState.hasUnsavedChanges 
          ? 'bg-orange-50 border-orange-200'
          : 'bg-gray-50 border-gray-200';
    }
  };

  return (
    <div className={`flex items-center space-x-2 px-3 py-2 rounded-lg border ${getBgColor()} ${className}`}>
      <div className={`flex items-center space-x-2 text-sm ${getStatusColor()}`}>
        {getStatusIcon()}
        <span className="font-medium">{getStatusText()}</span>
      </div>
    </div>
  );
};

interface UnsavedChangesWarningProps {
  show: boolean;
  onSave?: () => void;
  onDiscard?: () => void;
}

export const UnsavedChangesWarning: React.FC<UnsavedChangesWarningProps> = ({
  show,
  onSave,
  onDiscard
}) => {
  if (!show) return null;

  return (
    <div className="fixed top-4 right-4 z-50 bg-orange-100 border border-orange-300 rounded-lg p-4 shadow-lg max-w-sm">
      <div className="flex items-start space-x-3">
        <AlertTriangle className="h-5 w-5 text-orange-600 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <h4 className="font-medium text-orange-900">Unsaved Changes</h4>
          <p className="text-sm text-orange-800 mt-1">
            You have unsaved changes that will be lost if you leave this page.
          </p>
          {(onSave || onDiscard) && (
            <div className="flex space-x-2 mt-3">
              {onSave && (
                <button
                  onClick={onSave}
                  className="px-3 py-1 bg-orange-600 text-white text-sm rounded hover:bg-orange-700 transition-colors"
                >
                  Save Now
                </button>
              )}
              {onDiscard && (
                <button
                  onClick={onDiscard}
                  className="px-3 py-1 bg-gray-300 text-gray-700 text-sm rounded hover:bg-gray-400 transition-colors"
                >
                  Discard
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};