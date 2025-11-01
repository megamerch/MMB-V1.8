import React from 'react';
import { Folder, FolderOpen, Home, Edit2, Trash2, MoreVertical, ChevronRight, ChevronDown } from 'lucide-react';
import { UserFolder } from './FileManager';

interface FolderTreeProps {
  folders: UserFolder[];
  currentFolder: UserFolder | null;
  onFolderSelect: (folder: UserFolder | null) => void;
  onFolderEdit?: (folder: UserFolder, newName: string) => void;
  onFolderDelete?: (folder: UserFolder) => void;
}

const FolderTree: React.FC<FolderTreeProps> = ({
  folders,
  currentFolder,
  onFolderSelect,
  onFolderEdit,
  onFolderDelete
}) => {
  const [editingFolderId, setEditingFolderId] = React.useState<string | null>(null);
  const [editName, setEditName] = React.useState('');
  const [showMenuForFolder, setShowMenuForFolder] = React.useState<string | null>(null);
  const [expandedFolders, setExpandedFolders] = React.useState<Set<string>>(new Set());

  // Auto-expand all folders on mount
  React.useEffect(() => {
    const getAllFolderIds = (folderList: UserFolder[]): string[] => {
      const ids: string[] = [];
      folderList.forEach(folder => {
        ids.push(folder.id);
        if (folder.children && folder.children.length > 0) {
          ids.push(...getAllFolderIds(folder.children));
        }
      });
      return ids;
    };

    const allIds = getAllFolderIds(folders);
    setExpandedFolders(new Set(allIds));
  }, [folders]);

  const toggleFolderExpand = (folderId: string) => {
    setExpandedFolders(prev => {
      const newSet = new Set(prev);
      if (newSet.has(folderId)) {
        newSet.delete(folderId);
      } else {
        newSet.add(folderId);
      }
      return newSet;
    });
  };


  const handleEditStart = (folder: UserFolder) => {
    setEditingFolderId(folder.id);
    setEditName(folder.name);
    setShowMenuForFolder(null);
  };

  const handleEditSave = (folder: UserFolder) => {
    if (editName.trim() && editName !== folder.name && onFolderEdit) {
      onFolderEdit(folder, editName.trim());
    }
    setEditingFolderId(null);
    setEditName('');
  };

  const handleEditCancel = () => {
    setEditingFolderId(null);
    setEditName('');
  };

  const handleDelete = (folder: UserFolder) => {
    setShowMenuForFolder(null);
    if (onFolderDelete) {
      onFolderDelete(folder);
    }
  };

  const renderFolder = (folder: UserFolder, level = 0) => {
    const isSelected = currentFolder?.id === folder.id;
    const hasChildren = folder.children && folder.children.length > 0;
    const isEditing = editingFolderId === folder.id;
    const showMenu = showMenuForFolder === folder.id;
    const isExpanded = expandedFolders.has(folder.id);

    return (
      <div key={folder.id}>
        <div className="relative group">
          {isEditing ? (
            <div
              className="flex items-center space-x-2 px-2 py-1.5"
              style={{ paddingLeft: `${8 + level * 16}px` }}
            >
              <Folder className="h-4 w-4 text-gray-500 flex-shrink-0" />
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') handleEditSave(folder);
                  if (e.key === 'Escape') handleEditCancel();
                }}
                onBlur={() => handleEditSave(folder)}
                className="flex-1 px-1 py-0.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-green-500"
                autoFocus
              />
            </div>
          ) : (
            <div className="flex items-center">
              <div className="flex items-center flex-1">
                {hasChildren && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFolderExpand(folder.id);
                    }}
                    className="p-0.5 hover:bg-gray-200 rounded transition-colors"
                    style={{ marginLeft: `${level * 16}px` }}
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-3 w-3 text-gray-600" />
                    ) : (
                      <ChevronRight className="h-3 w-3 text-gray-600" />
                    )}
                  </button>
                )}
                <button
                  onClick={() => onFolderSelect(folder)}
                  className={`flex-1 flex items-center space-x-2 px-2 py-1.5 text-left text-sm rounded transition-colors ${
                    isSelected
                      ? 'bg-green-100 text-green-800 font-medium'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                  style={{ paddingLeft: hasChildren ? '4px' : `${8 + level * 16}px` }}
                >
                  {isSelected ? (
                    <FolderOpen className="h-4 w-4 text-green-600" />
                  ) : (
                    <Folder className="h-4 w-4 text-gray-500" />
                  )}
                  <span className="truncate">{folder.name}</span>
                </button>
              </div>
              
              {(onFolderEdit || onFolderDelete) && (
                <div className="relative">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowMenuForFolder(showMenu ? null : folder.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-gray-600 rounded transition-all"
                  >
                    <MoreVertical className="h-3 w-3" />
                  </button>
                  
                  {showMenu && (
                    <div className="absolute right-0 top-6 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-10 min-w-[120px]">
                      {onFolderEdit && (
                        <button
                          onClick={() => handleEditStart(folder)}
                          className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        >
                          <Edit2 className="h-3 w-3" />
                          <span>Rename</span>
                        </button>
                      )}
                      {onFolderDelete && (
                        <button
                          onClick={() => handleDelete(folder)}
                          className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {hasChildren && isExpanded && (
          <div>
            {folder.children?.map(child => renderFolder(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  // Close menu when clicking outside
  React.useEffect(() => {
    const handleClickOutside = () => {
      setShowMenuForFolder(null);
    };
    
    if (showMenuForFolder) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showMenuForFolder]);

  return (
    <div className="space-y-1">
      {/* Root folder */}
      <button
        onClick={() => onFolderSelect(null)}
        className={`w-full flex items-center space-x-2 px-2 py-1.5 text-left text-sm rounded transition-colors ${
          !currentFolder
            ? 'bg-green-100 text-green-800 font-medium'
            : 'text-gray-700 hover:bg-gray-100'
        }`}
      >
        <Home className="h-4 w-4 text-gray-500" />
        <span>All Files</span>
      </button>

      {/* Folder tree */}
      {folders.map(folder => renderFolder(folder))}
    </div>
  );
};

export default FolderTree;