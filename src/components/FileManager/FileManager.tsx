/**
 * FileManager Component - USER SIDE ONLY
 *
 * This component provides FULL file management capabilities for users:
 * - Create, rename, and delete folders
 * - Upload files to selected folders
 * - Organize files with folder hierarchy
 * - Preview and download their own files
 * - Search and filter capabilities
 *
 * IMPORTANT: This component is for USER-SIDE operations only.
 * Admins should use AdminUserFilesViewer for read-only access to customer files.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import FileUploader from './FileUploader';
import FolderTree from './FolderTree';
import FileGrid from './FileGrid';
import FilePreview from './FilePreview';
import PasswordPromptModal from './PasswordPromptModal';
import {
  Folder, FolderPlus, Upload, Search, Grid, List,
  RefreshCw, AlertCircle, CheckCircle
} from 'lucide-react';

export interface SavedFile {
  id: string;
  name: string;
  original_name: string;
  file_path: string;
  file_url: string;
  file_size: number;
  file_type: string;
  folder_id: string | null;
  folder_path: string;
  thumbnail_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserFolder {
  id: string;
  name: string;
  path: string;
  parent_id: string | null;
  created_at: string;
  children?: UserFolder[];
}

interface FileManagerProps {
  onFileSelect?: (file: SavedFile) => void;
  selectedFiles?: SavedFile[];
  multiSelect?: boolean;
  showUploader?: boolean;
  forceFolderSelection?: boolean;
  onNewFilesUploaded?: (files: SavedFile[]) => void;
  className?: string;
}

const FileManager: React.FC<FileManagerProps> = ({
  onFileSelect,
  selectedFiles = [],
  multiSelect = false,
  showUploader = true,
  forceFolderSelection = false,
  onNewFilesUploaded,
  className = ''
}) => {
  const { user, profile } = useAuth();
  const [folders, setFolders] = useState<UserFolder[]>([]);
  const [files, setFiles] = useState<SavedFile[]>([]);
  const [currentFolder, setCurrentFolder] = useState<UserFolder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [previewFile, setPreviewFile] = useState<SavedFile | null>(null);
  const [uploading, setUploading] = useState(false);
  const [createFolderName, setCreateFolderName] = useState('');
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);
  const [showFolderSelectionForUpload, setShowFolderSelectionForUpload] = useState(false);
  const [pendingUploadFiles, setPendingUploadFiles] = useState<File[]>([]);
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
  const [folderToDelete, setFolderToDelete] = useState<UserFolder | null>(null);
  const [profileReady, setProfileReady] = useState(false);
  const [loadTimeout, setLoadTimeout] = useState(false);

  const fetchFolders = useCallback(async () => {
    try {
      const userId = user?.id;

      if (!userId) {
        console.log('fetchFolders: No userId available, skipping fetch');
        return null; // Return null instead of empty array to indicate "no fetch"
      }

      const { data, error } = await supabase
        .from('user_folders')
        .select('*')
        .eq('user_id', userId)
        .order('name');

      if (error) throw error;

      // Build hierarchical structure
      const folderMap = new Map();
      const rootFolders: UserFolder[] = [];

      data?.forEach(folder => {
        folderMap.set(folder.id, { ...folder, children: [] });
      });

      data?.forEach(folder => {
        if (folder.parent_id) {
          const parent = folderMap.get(folder.parent_id);
          if (parent) {
            parent.children.push(folderMap.get(folder.id));
          }
        } else {
          rootFolders.push(folderMap.get(folder.id));
        }
      });

      setFolders(rootFolders);
      return rootFolders;
    } catch (err: any) {
      console.error('Failed to load folders:', err);
      setError('Failed to load folders: ' + err.message);
      return null;
    }
  }, [user?.id]);

  const fetchFiles = useCallback(async (folderId?: string | null) => {
    try {
      const userId = user?.id;

      if (!userId) {
        return;
      }

      const query = supabase
        .from('saved_files')
        .select('*')
        .eq('user_id', userId);

      if (folderId) {
        query.eq('folder_id', folderId);
      } else {
        query.is('folder_id', null);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;
      setFiles(data || []);
    } catch (err: any) {
      setError('Failed to load files: ' + err.message);
    }
  }, [user?.id]);

  // Wait for user to be ready
  useEffect(() => {
    if (user?.id) {
      setProfileReady(true);
    } else {
      setProfileReady(false);
    }
  }, [user?.id]);

  // Set timeout for loading
  useEffect(() => {
    const timer = setTimeout(() => {
      if (loading && !initialLoadComplete) {
        setLoadTimeout(true);
        setLoading(false);
        setError('Loading timed out. Please refresh the page or try again.');
      }
    }, 30000); // 30 second timeout (increased from 10)

    return () => clearTimeout(timer);
  }, [loading, initialLoadComplete]);

  useEffect(() => {
    if (profileReady && user?.id && !initialLoadComplete) {
      const loadData = async () => {
        setLoading(true);
        setError('');
        setLoadTimeout(false);
        try {
          const [foldersData] = await Promise.all([fetchFolders(), fetchFiles(null)]);
          // Only update folders if we got data back (not null)
          if (foldersData !== null) {
            setFolders(foldersData);
          }
        } catch (error: any) {
          setError('Failed to load file manager data: ' + error.message);
        } finally {
          setLoading(false);
          setInitialLoadComplete(true);
        }
      };
      loadData();
    }
  }, [profileReady, user?.id, initialLoadComplete]);

  // Separate effect for folder changes
  useEffect(() => {
    if (user?.id && initialLoadComplete) {
      fetchFiles(currentFolder?.id || null);
    }
  }, [currentFolder, initialLoadComplete, user?.id, fetchFiles]);

  const createFolder = async () => {
    const folderNameTrimmed = createFolderName.trim();

    if (!folderNameTrimmed) {
      setError('Folder name cannot be empty');
      return;
    }

    if (!/^[a-zA-Z0-9\s_-]+$/.test(folderNameTrimmed)) {
      setError('Folder name can only contain letters, numbers, spaces, hyphens, and underscores');
      return;
    }

    // Double check user is ready
    if (!user?.id) {
      setError('Authentication is still loading. Please wait a moment and try again.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const userId = user.id;

      const folderPath = currentFolder
        ? `${currentFolder.path}/${folderNameTrimmed}`
        : folderNameTrimmed;

      // Check if folder with this path already exists
      const { data: existingFolder } = await supabase
        .from('user_folders')
        .select('id')
        .eq('user_id', userId)
        .eq('path', folderPath)
        .maybeSingle();

      if (existingFolder) {
        setError(`A folder with the name "${folderNameTrimmed}" already exists in this location`);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('user_folders')
        .insert({
          user_id: userId,
          name: folderNameTrimmed,
          path: folderPath,
          parent_id: currentFolder?.id || null
        })
        .select();

      if (error) {
        // Handle specific error codes
        if (error.code === '23505') {
          setError(`A folder with the name "${folderNameTrimmed}" already exists in this location`);
        } else {
          throw error;
        }
        return;
      }

      setCreateFolderName('');
      setShowCreateFolder(false);

      // Refresh folders - ensure folders state is updated
      const updatedFolders = await fetchFolders();
      if (updatedFolders !== null) {
        setFolders(updatedFolders);
      }
    } catch (err: any) {
      console.error('Error creating folder:', err);
      setError('Failed to create folder: ' + (err.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const editFolder = async (folder: UserFolder, newName: string) => {
    try {
      // Update the folder name and path
      const newPath = folder.parent_id 
        ? folder.path.replace(folder.name, newName)
        : newName;

      const { error } = await supabase
        .from('user_folders')
        .update({ 
          name: newName,
          path: newPath,
          updated_at: new Date().toISOString()
        })
        .eq('id', folder.id);

      if (error) throw error;

      // Update paths of all child folders recursively
      await updateChildFolderPaths(folder.id, folder.path, newPath);

      // Update file paths for files in this folder
      await supabase
        .from('saved_files')
        .update({ folder_path: newPath })
        .eq('folder_id', folder.id);

      // Refresh folders and ensure state is updated
      const updatedFolders = await fetchFolders();
      if (updatedFolders !== null) {
        setFolders(updatedFolders);
      }
      await fetchFiles(currentFolder?.id || null);
    } catch (err: any) {
      setError('Failed to rename folder: ' + err.message);
    }
  };

  const updateChildFolderPaths = async (parentId: string, oldParentPath: string, newParentPath: string) => {
    try {
      // Get all child folders
      const { data: childFolders, error } = await supabase
        .from('user_folders')
        .select('*')
        .eq('parent_id', parentId);

      if (error) throw error;

      // Update each child folder's path
      for (const child of childFolders || []) {
        const newChildPath = child.path.replace(oldParentPath, newParentPath);
        
        await supabase
          .from('user_folders')
          .update({ 
            path: newChildPath,
            updated_at: new Date().toISOString()
          })
          .eq('id', child.id);

        // Update files in this child folder
        await supabase
          .from('saved_files')
          .update({ folder_path: newChildPath })
          .eq('folder_id', child.id);

        // Recursively update grandchildren
        await updateChildFolderPaths(child.id, child.path, newChildPath);
      }
    } catch (err: any) {
      console.error('Failed to update child folder paths:', err);
    }
  };

  const handleFolderDelete = (folder: UserFolder) => {
    setFolderToDelete(folder);
    setShowPasswordPrompt(true);
  };

  const confirmFolderDelete = async (password: string) => {
    if (!folderToDelete || !profile?.email) return;

    try {
      // Create a temporary Supabase client for password verification
      const { createClient } = await import('@supabase/supabase-js');
      const tempSupabase = createClient(
        import.meta.env.VITE_SUPABASE_URL,
        import.meta.env.VITE_SUPABASE_ANON_KEY
      );

      // Verify password using temporary client (won't affect current session)
      const { error: authError } = await tempSupabase.auth.signInWithPassword({
        email: profile.email,
        password: password
      });

      if (authError) {
        throw new Error('Incorrect password');
      }

      // Check if folder has files or subfolders
      const { data: files } = await supabase
        .from('saved_files')
        .select('id')
        .eq('folder_id', folderToDelete.id);

      const { data: subfolders } = await supabase
        .from('user_folders')
        .select('id')
        .eq('parent_id', folderToDelete.id);

      if ((files && files.length > 0) || (subfolders && subfolders.length > 0)) {
        throw new Error('Cannot delete folder: it contains files or subfolders. Please move or delete the contents first.');
      }

      // Delete the folder
      const { error: deleteError } = await supabase
        .from('user_folders')
        .delete()
        .eq('id', folderToDelete.id);

      if (deleteError) {
        throw deleteError;
      }

      // If we were viewing the deleted folder, go to root
      if (currentFolder?.id === folderToDelete.id) {
        setCurrentFolder(null);
      }

      // Refresh folders and ensure state is updated
      const updatedFolders = await fetchFolders();
      if (updatedFolders !== null) {
        setFolders(updatedFolders);
      }
      await fetchFiles(null);
      setShowPasswordPrompt(false);
      setFolderToDelete(null);
    } catch (err: any) {
      setError('Failed to delete folder: ' + err.message);
    } finally {
      setShowPasswordPrompt(false);
      setFolderToDelete(null);
    }
  };

  const handleFileUpload = async (uploadedFiles: File[]) => {
    // If forceFolderSelection is enabled, show folder selection modal
    if (forceFolderSelection) {
      setPendingUploadFiles(uploadedFiles);
      setShowFolderSelectionForUpload(true);
      return;
    }

    return await processFileUpload(uploadedFiles, currentFolder);
  };

  const processFileUpload = async (uploadedFiles: File[], targetFolder: UserFolder | null = null) => {
    setUploading(true);

    try {
      const savedFiles: SavedFile[] = [];

      for (const file of uploadedFiles) {

        // Upload to Supabase Storage
        const fileName = `${Date.now()}_${file.name}`;
        const filePath = `artwork/${user?.id}/${fileName}`;

        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('artwork-files')
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from('artwork-files')
          .getPublicUrl(filePath);

        // Save file metadata to database
        const { data: savedFile, error: saveError } = await supabase
          .from('saved_files')
          .insert({
            user_id: user?.id,
            folder_id: targetFolder?.id || null,
            name: file.name,
            original_name: file.name,
            file_path: filePath,
            file_url: publicUrl,
            file_size: file.size,
            file_type: file.type,
            folder_path: targetFolder?.path || ''
          })
          .select()
          .single();

        if (saveError) throw saveError;
        savedFiles.push(savedFile);
      }

      // Notify parent component of new files
      if (onNewFilesUploaded) {
        onNewFilesUploaded(savedFiles);
      } else {
        await fetchFiles(targetFolder?.id || null);
      }
      
      return savedFiles;
    } catch (err: any) {
      setError('Failed to upload files: ' + err.message);
      throw err;
    } finally {
      setUploading(false);
    }
  };

  const handleFolderSelectionForUpload = async (selectedFolder: UserFolder | null) => {
    setShowFolderSelectionForUpload(false);

    if (pendingUploadFiles.length > 0) {
      try {
        await processFileUpload(pendingUploadFiles, selectedFolder);
        setPendingUploadFiles([]);
      } catch (error: any) {
        setError('Failed to upload files to selected folder: ' + error.message);
      }
    }
  };

  const deleteFile = async (fileId: string) => {
    try {
      const file = files.find(f => f.id === fileId);
      if (!file) return;

      // Delete from storage
      const { error: storageError } = await supabase.storage
        .from('artwork-files')
        .remove([file.file_path]);

      if (storageError) console.warn('Storage deletion failed:', storageError);

      // Delete from database
      const { error: dbError } = await supabase
        .from('saved_files')
        .delete()
        .eq('id', fileId);

      if (dbError) throw dbError;

      await fetchFiles();
    } catch (err: any) {
      setError('Failed to delete file: ' + err.message);
    }
  };

  const renameFile = async (fileId: string, newName: string) => {
    try {
      const file = files.find(f => f.id === fileId);
      if (!file) throw new Error('File not found');

      const { error } = await supabase
        .from('saved_files')
        .update({
          name: newName,
          updated_at: new Date().toISOString()
        })
        .eq('id', fileId);

      if (error) throw error;

      await fetchFiles();

      // Update preview file if it's the one being renamed
      if (previewFile && previewFile.id === fileId) {
        setPreviewFile({ ...previewFile, name: newName });
      }
    } catch (err: any) {
      setError('Failed to rename file: ' + err.message);
      throw err;
    }
  };

  const filteredFiles = files.filter(file =>
    file.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    file.original_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className={`bg-white rounded-lg shadow-lg overflow-hidden ${className}`}>
      {/* Header */}
      <div className="px-6 py-4 text-white" style={{ backgroundColor: '#000000' }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Folder className="h-6 w-6" />
            <div>
              <h3 className="text-lg font-semibold">File Manager</h3>
              <p className="text-gray-300 text-sm">
                {currentFolder ? currentFolder.path : 'Root Folder'} • {filteredFiles.length} files
                {forceFolderSelection && <span className="text-yellow-300"> • Folder selection required</span>}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              className="p-2 text-gray-300 hover:text-white hover:bg-gray-700 rounded transition-colors"
            >
              {viewMode === 'grid' ? <List className="h-4 w-4" /> : <Grid className="h-4 w-4" />}
            </button>
            <button
              onClick={() => {
                fetchFolders();
                fetchFiles();
              }}
              className="p-2 text-gray-300 hover:text-white hover:bg-gray-700 rounded transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="px-6 py-3 bg-red-50 border-b border-red-200">
          <div className="flex items-center space-x-2 text-red-600">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm">{error}</span>
          </div>
        </div>
      )}

      <div className="flex h-96">
        {/* Sidebar - Folder Tree */}
        <div className="w-1/4 border-r border-gray-200 bg-gray-50 flex flex-col">
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-medium text-gray-900">Folders</h4>
              <button
                onClick={() => setShowCreateFolder(true)}
                disabled={!user?.id || loading}
                className="p-1 text-gray-600 hover:text-gray-800 hover:bg-gray-200 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title={!user?.id ? "Loading..." : "Create Folder"}
              >
                <FolderPlus className="h-4 w-4" />
              </button>
            </div>

            {showCreateFolder && (
              <div className="mb-4 p-3 bg-white rounded border">
                <input
                  type="text"
                  value={createFolderName}
                  onChange={(e) => setCreateFolderName(e.target.value)}
                  placeholder="Folder name"
                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-green-500"
                  onKeyPress={(e) => e.key === 'Enter' && createFolder()}
                />
                <div className="flex space-x-2 mt-2">
                  <button
                    onClick={createFolder}
                    disabled={loading || !user?.id}
                    className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Creating...' : 'Create'}
                  </button>
                  <button
                    onClick={() => {
                      setShowCreateFolder(false);
                      setCreateFolderName('');
                    }}
                    className="px-3 py-1 bg-gray-300 text-gray-700 text-xs rounded hover:bg-gray-400"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

          </div>
          <div className="flex-1 overflow-y-auto px-4 pb-4">
            <FolderTree
              folders={folders}
              currentFolder={currentFolder}
              onFolderSelect={setCurrentFolder}
              onFolderEdit={editFolder}
              onFolderDelete={handleFolderDelete}
            />
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col">
          {/* Search and Upload */}
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center space-x-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search files..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
              {showUploader && (
                <FileUploader
                  onUpload={handleFileUpload}
                  uploading={uploading}
                  currentFolder={currentFolder}
                />
              )}
            </div>
          </div>

          {/* File Grid/List */}
          <div className="flex-1 overflow-auto">
            {!profileReady ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading user profile...</p>
                </div>
              </div>
            ) : loading && !initialLoadComplete ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading files...</p>
                  {loadTimeout && (
                    <button
                      onClick={() => {
                        setLoadTimeout(false);
                        setLoading(true);
                        fetchFolders();
                        fetchFiles(null);
                      }}
                      className="mt-4 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                    >
                      Retry
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <FileGrid
                files={filteredFiles}
                viewMode={viewMode}
                selectedFiles={selectedFiles}
                onFileSelect={onFileSelect}
                onFilePreview={setPreviewFile}
                onFileDelete={deleteFile}
                multiSelect={multiSelect}
              />
            )}
          </div>
        </div>
      </div>

      {/* File Preview Modal */}
      {previewFile && (
        <FilePreview
          file={previewFile}
          onClose={() => setPreviewFile(null)}
          onRename={renameFile}
        />
      )}

      {/* Folder Selection Modal for Upload */}
      {showFolderSelectionForUpload && (
        <FolderSelectionModal
          isOpen={showFolderSelectionForUpload}
          onClose={() => {
            setShowFolderSelectionForUpload(false);
            setPendingUploadFiles([]);
          }}
          onSelectFolder={handleFolderSelectionForUpload}
          files={pendingUploadFiles.map((file, index) => ({
            id: `temp-${index}`,
            name: file.name,
            original_name: file.name,
            file_path: '',
            file_url: '',
            file_size: file.size,
            file_type: file.type,
            folder_id: null,
            folder_path: '',
            thumbnail_url: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }))}
          folders={folders}
          loading={uploading}
        />
      )}

      {/* Password Prompt Modal */}
      {showPasswordPrompt && folderToDelete && (
        <PasswordPromptModal
          isOpen={showPasswordPrompt}
          onClose={() => {
            setShowPasswordPrompt(false);
            setFolderToDelete(null);
          }}
          onConfirm={confirmFolderDelete}
          title="Delete Folder"
          message={`Are you sure you want to delete the folder "${folderToDelete.name}"? This action cannot be undone.`}
        />
      )}
    </div>
  );
};

export default FileManager;