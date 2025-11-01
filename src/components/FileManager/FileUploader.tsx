import React, { useRef } from 'react';
import { Upload, Plus } from 'lucide-react';
import { UserFolder } from './FileManager';

interface FileUploaderProps {
  onUpload: (files: File[]) => Promise<any>;
  uploading: boolean;
  currentFolder: UserFolder | null;
  showFolderSelection?: boolean;
}

const FileUploader: React.FC<FileUploaderProps> = ({
  onUpload,
  uploading,
  currentFolder,
  showFolderSelection = false
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const ALLOWED_TYPES = {
    'application/pdf': '.pdf',
    'image/png': '.png',
    'application/postscript': '.eps',
    'application/eps': '.eps',
    'application/x-eps': '.eps',
    'image/eps': '.eps',
    'image/x-eps': '.eps'
  };

  const validateFile = (file: File): { valid: boolean; error?: string } => {
    const fileExtension = file.name.toLowerCase().split('.').pop();
    const allowedExtensions = ['pdf', 'png', 'eps'];

    console.log('🔍 Validating file:', {
      name: file.name,
      type: file.type,
      extension: fileExtension,
      size: file.size
    });

    if (!fileExtension || !allowedExtensions.includes(fileExtension)) {
      return {
        valid: false,
        error: `Invalid file type. Only PDF, PNG, and EPS files are allowed. Rejected: ${file.name}`
      };
    }

    if (file.type && !Object.keys(ALLOWED_TYPES).includes(file.type)) {
      console.warn('⚠️ File MIME type not in allowed list:', file.type);
    }

    return { valid: true };
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      const invalidFiles: string[] = [];
      const validFiles: File[] = [];

      files.forEach(file => {
        const validation = validateFile(file);
        if (validation.valid) {
          validFiles.push(file);
        } else {
          invalidFiles.push(validation.error || file.name);
        }
      });

      if (invalidFiles.length > 0) {
        alert(`The following files were rejected:\n\n${invalidFiles.join('\n')}\n\nOnly PDF, PNG, and EPS files are allowed.`);
      }

      if (validFiles.length > 0) {
        try {
          await onUpload(validFiles);
          // Reset input
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
        } catch (error) {
          console.error('Upload failed:', error);
        }
      } else {
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    }
  };

  return (
    <div className="flex items-center space-x-2">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".png,.pdf,.eps"
        onChange={handleFileSelect}
        className="hidden"
      />
      
      <button
        onClick={() => fileInputRef.current?.click()}
        disabled={uploading}
        className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium whitespace-nowrap"
      >
        {uploading ? (
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
        ) : (
          <Upload className="h-4 w-4" />
        )}
        <span>
          {uploading 
            ? 'Uploading...' 
            : showFolderSelection
              ? 'Upload & Choose Folder'
              : currentFolder 
                ? `Upload to ${currentFolder.name.length > 10 ? currentFolder.name.substring(0, 10) + '...' : currentFolder.name}`
                : 'Upload Files'
          }
        </span>
      </button>
    </div>
  );
};

export default FileUploader;