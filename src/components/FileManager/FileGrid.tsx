import React from 'react';
import {
  FileText, Image, File, Download, Trash2, Eye, Folder,
  Calendar, HardDrive, ExternalLink
} from 'lucide-react';
import { SavedFile } from './FileManager';

interface FileGridProps {
  files: SavedFile[];
  viewMode: 'grid' | 'list';
  selectedFiles: SavedFile[];
  onFileSelect?: (file: SavedFile) => void;
  onFilePreview: (file: SavedFile) => void;
  onFileDelete: (fileId: string) => void;
  multiSelect: boolean;
}

const FileGrid: React.FC<FileGridProps> = ({
  files,
  viewMode,
  selectedFiles,
  onFileSelect,
  onFilePreview,
  onFileDelete,
  multiSelect
}) => {
  const getFileIcon = (fileType: string, fileName: string) => {
    const extension = fileName.toLowerCase().split('.').pop();
    
    if (fileType.startsWith('image/') || extension === 'png') {
      return null;
    }
    if (extension === 'pdf') {
      return <FileText className="h-8 w-8 text-red-600" />;
    }
    if (extension === 'eps') {
      return <FileText className="h-8 w-8 text-green-600" />;
    }
    return <File className="h-8 w-8 text-gray-600" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const isSelected = (file: SavedFile) => {
    return selectedFiles.some(f => f.id === file.id);
  };

  const handleFileClick = (file: SavedFile) => {
    if (onFileSelect) {
      onFileSelect(file);
    }
  };

  const downloadFile = async (file: SavedFile) => {
    try {
      const response = await fetch(file.file_url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.original_name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  const openPdfInNewTab = (file: SavedFile) => {
    window.open(file.file_url, '_blank');
  };

  const isPdfFile = (file: SavedFile) => {
    const extension = file.name.toLowerCase().split('.').pop();
    return extension === 'pdf' || file.file_type === 'application/pdf';
  };

  if (files.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        <div className="text-center">
          <Folder className="h-12 w-12 mx-auto mb-4 text-gray-400" />
          <p className="text-lg font-medium">No files found</p>
          <p className="text-sm text-gray-500">
            {multiSelect ? 'Upload files using the upload button above' : 'This folder is empty'}
          </p>
        </div>
      </div>
    );
  }

  if (viewMode === 'grid') {
    return (
      <div className="p-4">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {files.map((file) => (
            <div
              key={file.id}
              className={`bg-white border-2 rounded-lg p-4 hover:shadow-md transition-all cursor-pointer ${
                isSelected(file) ? 'border-green-500 bg-green-50' : 'border-gray-200'
              }`}
              onClick={() => handleFileClick(file)}
            >
              {/* File Preview */}
              <div className="aspect-square bg-gray-50 rounded-lg mb-3 flex items-center justify-center overflow-hidden">
                {file.file_type.startsWith('image/') ? (
                  <img
                    src={file.file_url}
                    alt={file.name}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                      e.currentTarget.nextElementSibling?.style.setProperty('display', 'flex');
                    }}
                  />
                ) : null}
                <div className="w-full h-full flex items-center justify-center" style={{ display: file.file_type.startsWith('image/') ? 'none' : 'flex' }}>
                  {getFileIcon(file.file_type, file.name)}
                </div>
              </div>

              {/* File Info */}
              <div className="space-y-1">
                <h4 className="font-medium text-gray-900 text-sm truncate" title={file.name}>
                  {file.name}
                </h4>
                <p className="text-xs text-gray-500">{formatFileSize(file.file_size)}</p>
                <p className="text-xs text-gray-400">
                  {new Date(file.created_at).toLocaleDateString()}
                </p>
              </div>

              {/* Actions */}
              <div className="flex space-x-2 mt-3">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onFilePreview(file);
                  }}
                  className="flex-1 flex items-center justify-center px-3 py-2 bg-green-100 text-green-700 rounded text-sm hover:bg-green-200 transition-colors"
                  title="Preview"
                >
                  <Eye className="h-4 w-4" />
                </button>
                {isPdfFile(file) && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openPdfInNewTab(file);
                    }}
                    className="flex-1 flex items-center justify-center px-3 py-2 bg-blue-100 text-blue-700 rounded text-sm hover:bg-blue-200 transition-colors"
                    title="Open PDF in new tab"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (window.confirm('Delete this file?')) {
                      onFileDelete(file.id);
                    }
                  }}
                  className="flex-1 flex items-center justify-center px-3 py-2 bg-red-100 text-red-700 rounded text-sm hover:bg-red-200 transition-colors"
                  title="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // List view
  return (
    <div className="p-4">
      <div className="space-y-2">
        {files.map((file) => (
          <div
            key={file.id}
            className={`flex items-center space-x-4 p-3 border rounded-lg hover:shadow-sm transition-all cursor-pointer ${
              isSelected(file) ? 'border-green-500 bg-green-50' : 'border-gray-200 bg-white'
            }`}
            onClick={() => handleFileClick(file)}
          >
            {/* File Icon */}
            <div className="flex-shrink-0">
              {getFileIcon(file.file_type, file.name)}
            </div>

            {/* File Info */}
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-gray-900 truncate">{file.name}</h4>
              <div className="flex items-center space-x-4 text-sm text-gray-500">
                <span className="flex items-center space-x-1">
                  <HardDrive className="h-3 w-3" />
                  <span>{formatFileSize(file.file_size)}</span>
                </span>
                <span className="flex items-center space-x-1">
                  <Calendar className="h-3 w-3" />
                  <span>{new Date(file.created_at).toLocaleDateString()}</span>
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex space-x-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onFilePreview(file);
                }}
                className="p-3 text-green-600 hover:bg-green-100 rounded transition-colors"
                title="Preview"
              >
                <Eye className="h-5 w-5" />
              </button>
              {isPdfFile(file) && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openPdfInNewTab(file);
                  }}
                  className="p-3 text-blue-600 hover:bg-blue-100 rounded transition-colors"
                  title="Open PDF in new tab"
                >
                  <ExternalLink className="h-5 w-5" />
                </button>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (window.confirm('Delete this file?')) {
                    onFileDelete(file.id);
                  }
                }}
                className="p-3 text-red-600 hover:bg-red-100 rounded transition-colors"
                title="Delete"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default FileGrid;