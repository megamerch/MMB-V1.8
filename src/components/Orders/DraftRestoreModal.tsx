import React from 'react';
import { createPortal } from 'react-dom';
import { Clock, FileText, Trash2, Download } from 'lucide-react';

interface DraftRestoreModalProps {
  isOpen: boolean;
  onRestore: () => void;
  onDiscard: () => void;
  onCancel: () => void;
  lastSaved: Date | null;
  itemCount: number;
}

const DraftRestoreModal: React.FC<DraftRestoreModalProps> = ({
  isOpen,
  onRestore,
  onDiscard,
  onCancel,
  lastSaved,
  itemCount
}) => {
  const [portalRoot, setPortalRoot] = React.useState<HTMLElement | null>(null);

  React.useEffect(() => {
    const root = document.getElementById('root') || document.body;
    setPortalRoot(root);
  }, []);

  if (!isOpen || !portalRoot) {
    return null;
  }

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
  };

  const modalContent = (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-6 py-4 bg-blue-50 border-b border-blue-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <Clock className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-blue-900">Draft Found</h3>
              <p className="text-sm text-blue-700">We found a saved draft of your order</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="px-6 py-6">
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <FileText className="h-4 w-4 text-gray-600" />
                  <span className="font-medium text-gray-900">Draft Details</span>
                </div>
                {lastSaved && (
                  <span className="text-xs text-gray-500">
                    {formatTimeAgo(lastSaved)}
                  </span>
                )}
              </div>
              
              <div className="space-y-2 text-sm text-gray-700">
                <div className="flex justify-between">
                  <span>Order items:</span>
                  <span className="font-medium">{itemCount} item{itemCount !== 1 ? 's' : ''}</span>
                </div>
                {lastSaved && (
                  <div className="flex justify-between">
                    <span>Last saved:</span>
                    <span className="font-medium">
                      {lastSaved.toLocaleDateString()} at {lastSaved.toLocaleTimeString()}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start space-x-2">
                <div className="w-4 h-4 bg-yellow-400 rounded-full flex-shrink-0 mt-0.5"></div>
                <div className="text-sm text-yellow-800">
                  <p className="font-medium mb-1">What would you like to do?</p>
                  <p>You can restore your draft to continue where you left off, or start fresh with a new order.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
          <div className="flex flex-col space-y-3">
            <button
              onClick={onRestore}
              className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              <Download className="h-4 w-4" />
              <span>Restore Draft</span>
            </button>
            
            <div className="flex space-x-3">
              <button
                onClick={onDiscard}
                className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors font-medium"
              >
                <Trash2 className="h-4 w-4" />
                <span>Start Fresh</span>
              </button>
              
              <button
                onClick={onCancel}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, portalRoot);
};

export default DraftRestoreModal;