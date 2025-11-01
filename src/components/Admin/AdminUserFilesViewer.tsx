import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Download, Eye, Search, Filter, User, FolderOpen, FileText, RefreshCw, Calendar, HardDrive } from 'lucide-react';

interface UserFile {
  id: string;
  name: string;
  original_name: string;
  file_path: string;
  file_url: string;
  file_size: number;
  file_type: string;
  folder_path: string;
  created_at: string;
  user_id: string;
  profiles: {
    company_name: string;
    customer_name: string;
    email: string;
  };
}

interface FilePreviewModalProps {
  fileUrl: string;
  fileName: string;
  onClose: () => void;
}

const FilePreviewModal: React.FC<FilePreviewModalProps> = ({ fileUrl, fileName, onClose }) => {
  const isImage = fileName.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i);
  const isPdf = fileName.match(/\.pdf$/i);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-lg max-w-6xl max-h-[90vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b bg-gray-50">
          <h3 className="text-lg font-semibold text-gray-900 truncate">{fileName}</h3>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <span className="text-2xl">&times;</span>
          </button>
        </div>
        <div className="flex-1 overflow-auto p-6 bg-gray-100">
          {isImage ? (
            <div className="flex items-center justify-center">
              <img
                src={fileUrl}
                alt={fileName}
                className="max-w-full max-h-[70vh] object-contain rounded shadow-lg"
              />
            </div>
          ) : isPdf ? (
            <div className="text-center py-12">
              <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">PDF preview not available. Click download to view the file.</p>
              <a
                href={fileUrl}
                download={fileName}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                <Download className="w-4 h-4 mr-2" />
                Download PDF
              </a>
            </div>
          ) : (
            <div className="text-center py-12">
              <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">Preview not available for this file type.</p>
              <a
                href={fileUrl}
                download={fileName}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                <Download className="w-4 h-4 mr-2" />
                Download File
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default function AdminUserFilesViewer() {
  const [files, setFiles] = useState<UserFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [userFilter, setUserFilter] = useState<string>('all');
  const [users, setUsers] = useState<Array<{ id: string; company_name: string; customer_name: string }>>([]);
  const [previewFile, setPreviewFile] = useState<{ url: string; name: string } | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);

      const [filesResult, usersResult] = await Promise.all([
        supabase
          .from('saved_files')
          .select(`
            *,
            profiles!saved_files_user_id_fkey (
              company_name,
              customer_name,
              email
            )
          `)
          .order('created_at', { ascending: false }),
        supabase
          .from('profiles')
          .select('id, company_name, customer_name')
          .order('company_name')
      ]);

      if (filesResult.error) throw filesResult.error;
      if (usersResult.error) throw usersResult.error;

      setFiles(filesResult.data || []);
      setUsers(usersResult.data || []);
    } catch (error: any) {
      showMessage('error', `Failed to load files: ${error.message}`);
    } finally {
      setLoading(false);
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

  const downloadFile = async (file: UserFile) => {
    try {
      const response = await fetch(file.file_url);
      if (!response.ok) throw new Error('Download failed');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.original_name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      showMessage('success', 'File downloaded successfully');
    } catch (error: any) {
      showMessage('error', `Download failed: ${error.message}`);
    }
  };

  const filteredFiles = files.filter(file => {
    const matchesSearch =
      file.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      file.original_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      file.profiles?.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      file.profiles?.customer_name?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesUser = userFilter === 'all' || file.user_id === userFilter;

    return matchesSearch && matchesUser;
  });

  const groupedFiles = filteredFiles.reduce((acc, file) => {
    const userId = file.user_id;
    if (!acc[userId]) {
      acc[userId] = {
        user: file.profiles,
        files: []
      };
    }
    acc[userId].files.push(file);
    return acc;
  }, {} as Record<string, { user: UserFile['profiles']; files: UserFile[] }>);

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading user files...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Customer Files</h2>
          <p className="text-sm text-gray-600 mt-1">View and download customer artwork files</p>
        </div>
        <button
          onClick={loadData}
          className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {message && (
        <div className={`p-4 rounded-lg ${message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
          {message.text}
        </div>
      )}

      <div className="bg-white p-6 rounded-lg shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search files or customers..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Filter className="text-gray-400 w-5 h-5" />
            <select
              value={userFilter}
              onChange={(e) => setUserFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Customers</option>
              {users.map(user => (
                <option key={user.id} value={user.id}>
                  {user.company_name} - {user.customer_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-sm text-gray-600">
          Showing {filteredFiles.length} of {files.length} files
        </div>

        <div className="space-y-6">
          {Object.entries(groupedFiles).map(([userId, { user, files: userFiles }]) => (
            <div key={userId} className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <User className="w-5 h-5 text-blue-600" />
                    <div>
                      <h3 className="font-semibold text-gray-900">{user?.company_name}</h3>
                      <p className="text-sm text-gray-600">{user?.customer_name} • {user?.email}</p>
                    </div>
                  </div>
                  <div className="text-sm text-gray-500">
                    {userFiles.length} file{userFiles.length !== 1 ? 's' : ''}
                  </div>
                </div>
              </div>

              <div className="divide-y divide-gray-200">
                {userFiles.map((file) => (
                  <div key={file.id} className="p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <FileText className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <h4 className="font-medium text-gray-900 truncate">{file.name}</h4>
                        </div>

                        <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                          {file.folder_path && (
                            <span className="flex items-center gap-1">
                              <FolderOpen className="w-3 h-3" />
                              {file.folder_path}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <HardDrive className="w-3 h-3" />
                            {formatFileSize(file.file_size)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(file.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>

                      <div className="flex gap-2 flex-shrink-0">
                        <button
                          onClick={() => setPreviewFile({ url: file.file_url, name: file.original_name })}
                          className="flex items-center gap-1 px-3 py-1.5 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                          title="Preview file"
                        >
                          <Eye className="w-3 h-3" />
                          Preview
                        </button>
                        <button
                          onClick={() => downloadFile(file)}
                          className="flex items-center gap-1 px-3 py-1.5 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors"
                          title="Download file"
                        >
                          <Download className="w-3 h-3" />
                          Download
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {Object.keys(groupedFiles).length === 0 && (
            <div className="text-center py-12">
              <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No files found</h3>
              <p className="text-gray-600">
                {searchTerm || userFilter !== 'all'
                  ? 'No files match your filters'
                  : 'No customer files have been uploaded yet'}
              </p>
            </div>
          )}
        </div>
      </div>

      {previewFile && (
        <FilePreviewModal
          fileUrl={previewFile.url}
          fileName={previewFile.name}
          onClose={() => setPreviewFile(null)}
        />
      )}
    </div>
  );
}
