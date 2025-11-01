/**
 * AdminFiles Component - ADMIN RESOURCES ONLY
 *
 * This component is for admin-to-admin file sharing (NOT customer files):
 * - Upload company resources, logos, templates, documents
 * - Share files between admins with public/private access control
 * - Generate public and signed URLs for file sharing
 * - Categorize and organize admin resources
 *
 * IMPORTANT: This is separate from customer artwork files.
 * To view customer files, use the "Customer Files" tab (AdminUserFilesViewer).
 */

import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Upload, Trash2, Copy, ExternalLink, Eye, EyeOff, Search, Filter } from 'lucide-react';

interface AdminFile {
  id: string;
  file_name: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  is_public: boolean;
  description: string | null;
  category: string | null;
  created_at: string;
}

export default function AdminFiles() {
  const [files, setFiles] = useState<AdminFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [categories, setCategories] = useState<string[]>([]);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [uploadForm, setUploadForm] = useState({
    file: null as File | null,
    description: '',
    category: '',
    is_public: false,
  });

  useEffect(() => {
    loadFiles();
  }, []);

  useEffect(() => {
    const uniqueCategories = Array.from(new Set(files.map(f => f.category).filter(Boolean))) as string[];
    setCategories(uniqueCategories);
  }, [files]);

  const loadFiles = async () => {
    try {
      const { data, error } = await supabase
        .from('admin_files')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFiles(data || []);
    } catch (error: any) {
      showMessage('error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadForm.file) {
      showMessage('error', 'Please select a file');
      return;
    }

    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const fileExt = uploadForm.file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('admin-files')
        .upload(filePath, uploadForm.file);

      if (uploadError) throw uploadError;

      const { error: dbError } = await supabase
        .from('admin_files')
        .insert({
          user_id: user.id,
          file_name: uploadForm.file.name,
          file_path: filePath,
          file_size: uploadForm.file.size,
          mime_type: uploadForm.file.type,
          is_public: uploadForm.is_public,
          description: uploadForm.description || null,
          category: uploadForm.category || null,
        });

      if (dbError) throw dbError;

      showMessage('success', 'File uploaded successfully');
      setUploadForm({ file: null, description: '', category: '', is_public: false });
      const fileInput = document.getElementById('file-upload') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
      loadFiles();
    } catch (error: any) {
      showMessage('error', error.message);
    } finally {
      setUploading(false);
    }
  };

  const togglePublicAccess = async (file: AdminFile) => {
    try {
      const { error } = await supabase
        .from('admin_files')
        .update({ is_public: !file.is_public })
        .eq('id', file.id);

      if (error) throw error;
      showMessage('success', `File is now ${!file.is_public ? 'public' : 'private'}`);
      loadFiles();
    } catch (error: any) {
      showMessage('error', error.message);
    }
  };

  const deleteFile = async (file: AdminFile) => {
    if (!confirm(`Delete ${file.file_name}?`)) return;

    try {
      const { error: storageError } = await supabase.storage
        .from('admin-files')
        .remove([file.file_path]);

      if (storageError) throw storageError;

      const { error: dbError } = await supabase
        .from('admin_files')
        .delete()
        .eq('id', file.id);

      if (dbError) throw dbError;

      showMessage('success', 'File deleted successfully');
      loadFiles();
    } catch (error: any) {
      showMessage('error', error.message);
    }
  };

  const getPublicUrl = (filePath: string) => {
    const { data } = supabase.storage
      .from('admin-files')
      .getPublicUrl(filePath);
    return data.publicUrl;
  };

  const getSignedUrl = async (filePath: string) => {
    const { data, error } = await supabase.storage
      .from('admin-files')
      .createSignedUrl(filePath, 3600);

    if (error) throw error;
    return data.signedUrl;
  };

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showMessage('success', `${type} URL copied to clipboard`);
    } catch (error) {
      showMessage('error', 'Failed to copy URL');
    }
  };

  const copySignedUrl = async (filePath: string) => {
    try {
      const url = await getSignedUrl(filePath);
      await copyToClipboard(url, 'Private');
    } catch (error: any) {
      showMessage('error', error.message);
    }
  };

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 3000);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const filteredFiles = files.filter(file => {
    const matchesSearch = file.file_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         file.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || file.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  if (loading) {
    return <div className="text-center py-8">Loading admin files...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Admin Files</h2>
      </div>

      {message && (
        <div className={`p-4 rounded-lg ${message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleFileUpload} className="bg-white p-6 rounded-lg shadow-sm space-y-4">
        <h3 className="text-lg font-semibold">Upload New File</h3>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select File
          </label>
          <input
            id="file-upload"
            type="file"
            onChange={(e) => setUploadForm({ ...uploadForm, file: e.target.files?.[0] || null })}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            accept="image/*,application/pdf,video/*,.zip,.txt,.csv"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description (optional)
            </label>
            <input
              type="text"
              value={uploadForm.description}
              onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
              placeholder="Brief description of the file"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category (optional)
            </label>
            <input
              type="text"
              value={uploadForm.category}
              onChange={(e) => setUploadForm({ ...uploadForm, category: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
              placeholder="e.g., logos, photos, documents"
              list="categories"
            />
            <datalist id="categories">
              {categories.map(cat => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>
        </div>

        <div className="flex items-center">
          <input
            type="checkbox"
            id="is_public"
            checked={uploadForm.is_public}
            onChange={(e) => setUploadForm({ ...uploadForm, is_public: e.target.checked })}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label htmlFor="is_public" className="ml-2 block text-sm text-gray-700">
            Make this file publicly accessible (generates public URL)
          </label>
        </div>

        <button
          type="submit"
          disabled={uploading || !uploadForm.file}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
        >
          <Upload className="w-4 h-4" />
          {uploading ? 'Uploading...' : 'Upload File'}
        </button>
      </form>

      <div className="bg-white p-6 rounded-lg shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search files..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Filter className="text-gray-400 w-5 h-5" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-md"
            >
              <option value="all">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-sm text-gray-600">
          Showing {filteredFiles.length} of {files.length} files
        </div>

        <div className="space-y-3">
          {filteredFiles.map((file) => (
            <div key={file.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="font-medium text-gray-900 truncate">{file.file_name}</h4>
                    {file.is_public ? (
                      <Eye className="w-4 h-4 text-green-600" title="Public" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-gray-400" title="Private" />
                    )}
                  </div>

                  {file.description && (
                    <p className="text-sm text-gray-600 mt-1">{file.description}</p>
                  )}

                  <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
                    {file.category && (
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded">
                        {file.category}
                      </span>
                    )}
                    <span>{formatFileSize(file.file_size)}</span>
                    <span>{new Date(file.created_at).toLocaleDateString()}</span>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-3">
                    {file.is_public && (
                      <>
                        <button
                          onClick={() => copyToClipboard(getPublicUrl(file.file_path), 'Public')}
                          className="flex items-center gap-1 text-xs px-3 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200"
                        >
                          <Copy className="w-3 h-3" />
                          Copy Public URL
                        </button>
                        <a
                          href={getPublicUrl(file.file_path)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-xs px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Open Public URL
                        </a>
                      </>
                    )}
                    <button
                      onClick={() => copySignedUrl(file.file_path)}
                      className="flex items-center gap-1 text-xs px-3 py-1 bg-purple-100 text-purple-700 rounded hover:bg-purple-200"
                    >
                      <Copy className="w-3 h-3" />
                      Copy Private URL (1hr)
                    </button>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => togglePublicAccess(file)}
                    className="p-2 text-gray-600 hover:bg-gray-100 rounded"
                    title={file.is_public ? 'Make private' : 'Make public'}
                  >
                    {file.is_public ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => deleteFile(file)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded"
                    title="Delete file"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}

          {filteredFiles.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              {searchTerm || categoryFilter !== 'all'
                ? 'No files match your filters'
                : 'No files uploaded yet. Upload your first file above.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
