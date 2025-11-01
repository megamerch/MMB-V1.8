import React from 'react';
import { createPortal } from 'react-dom';
import { X, Download, FileText, Image, File } from 'lucide-react';

interface FilePreviewModalProps {
  fileUrl: string;
  fileName: string;
  onClose: () => void;
}

const FilePreviewModal: React.FC<FilePreviewModalProps> = ({ fileUrl, fileName, onClose }) => {
  const [portalRoot, setPortalRoot] = React.useState<HTMLElement | null>(null);

  React.useEffect(() => {
    const root = document.getElementById('root') || document.body;
    setPortalRoot(root);
  }, []);

  if (!portalRoot) {
    return null;
  }

  const downloadFile = () => {
    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderFileContent = () => {
    const fileExtension = fileName.toLowerCase().split('.').pop();
    
    if (fileExtension === 'png' || fileExtension === 'jpg' || fileExtension === 'jpeg') {
      return (
        <div className="flex items-center justify-center p-4 checkered-bg overflow-auto h-full">
          <img 
            src={fileUrl} 
            alt={fileName}
            className="max-w-full max-h-full object-contain rounded-lg shadow-lg w-auto h-auto"
            style={{ 
              maxWidth: 'calc(100% - 2rem)', 
              maxHeight: 'calc(100% - 2rem)',
              width: 'auto',
              height: 'auto'
            }}
          />
        </div>
      );
    }
    
    if (fileExtension === 'pdf') {
      return (
        <div className="flex flex-col items-center justify-center p-8 text-center">
          <div className="p-6 bg-red-100 rounded-full mb-4">
            <FileText className="h-16 w-16 text-red-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">PDF File</h3>
          <p className="text-gray-600 mb-4">
            PDF files cannot be previewed directly. Download to view.
          </p>
          <button
            onClick={downloadFile}
            className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
          >
            <Download className="h-4 w-4" />
            <span>Download PDF</span>
          </button>
        </div>
      );
    }
    
    if (fileExtension === 'eps') {
      return (
        <div className="flex flex-col items-center justify-center p-8 text-center">
          <div className="p-6 bg-green-100 rounded-full mb-4">
            <FileText className="h-16 w-16 text-green-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">EPS File</h3>
          <p className="text-gray-600 mb-4">
            EPS files cannot be previewed in the browser. This is a vector graphics file.
          </p>
          <button
            onClick={downloadFile}
            className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
          >
            <Download className="h-4 w-4" />
            <span>Download EPS</span>
          </button>
        </div>
      );
    }
    
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center">
        <div className="p-6 bg-gray-100 rounded-full mb-4">
          <File className="h-16 w-16 text-gray-600" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">File Preview</h3>
        <p className="text-gray-600 mb-4">
          This file type cannot be previewed.
        </p>
      </div>
    );
  };

  const modalContent = (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-2">
      <div className="bg-white rounded-lg w-[95vw] h-[95vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-4 border-b bg-gray-50">
          <div className="flex items-center space-x-3">
            <Image className="h-5 w-5 text-blue-600" />
            <h3 className="text-lg font-semibold text-gray-900">{fileName}</h3>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={downloadFile}
              className="flex items-center space-x-2 px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              <Download className="h-4 w-4" />
              <span>Download</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-hidden min-h-0">
          {renderFileContent()}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, portalRoot);
};

export default FilePreviewModal;