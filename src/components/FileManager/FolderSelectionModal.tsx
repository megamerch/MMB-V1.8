import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Folder, CheckCircle, X, FileText } from 'lucide-react';
import { UserFolder, SavedFile } from './FileManager';
import FolderTree from './FolderTree';

interface FolderSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectFolder: (folder: UserFolder | null) => void;
  files: SavedFile[] | File[];
  folders: UserFolder[];
  loading: boolean;
}

const FolderSelectionModal: React.FC<FolderSelectionModalProps> = ({
  isOpen,
  onClose,
  onSelectFolder,
  files,
  folders,
  loading
}) => {
  const [selectedFolder, setSelectedFolder] = useState<UserFolder | null>(null);
  const [portalRoot, setPortalRoot] = React.useState<HTMLElement | null>(null);

  React.useEffect(() => {
    const root = document.getElementById('root') || document.body;
    setPortalRoot(root);
  }, []);


  if (!isOpen || !portalRoot) {
    return null;
  }

  const handleConfirm = () => {
    onSelectFolder(selectedFolder);
  };

  const modalContent = (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-[80vw] h-[80vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-4 py-3 bg-green-600 text-white flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Folder className="h-5 w-5" />
              <h3 className="text-base font-semibold">Select Folder for Files</h3>
            </div>
            <button
              onClick={onClose}
              disabled={loading}
              className="p-1.5 text-green-100 hover:text-white hover:bg-green-700 rounded transition-colors disabled:opacity-50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Files to be assigned */}
        <div className="px-4 py-2 bg-green-50 border-b border-green-200 flex-shrink-0">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-green-900">Files to organize: {files.length}</h4>
            {selectedFolder && (
              <span className="text-xs text-green-700 font-medium">
                → {selectedFolder.name}
              </span>
            )}
          </div>
        </div>

        {/* Folder Selection */}
        <div className="flex flex-col overflow-hidden flex-1 min-h-0">
          {/* Folder Tree */}
          <div className="w-full p-4 flex flex-col overflow-hidden flex-1 min-h-0">
            <div className="border border-gray-200 rounded-lg bg-gray-50 overflow-y-auto flex-1 min-h-0">
              <div className="p-3">
                <FolderTree
                  folders={folders}
                  currentFolder={selectedFolder}
                  onFolderSelect={setSelectedFolder}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex-shrink-0">
          <div className="flex justify-end items-center space-x-2">
            <button
              onClick={onClose}
              disabled={loading}
              className="px-3 py-1.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 disabled:opacity-50 transition-colors text-sm font-medium"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              disabled={loading}
              className="flex items-center space-x-1.5 px-4 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors text-sm font-medium"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
              ) : (
                <CheckCircle className="h-3 w-3" />
              )}
              <span>{loading ? 'Assigning...' : 'Assign to Folder'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, portalRoot);
};

export default FolderSelectionModal;