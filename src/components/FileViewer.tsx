import React from 'react';
import { createPortal } from 'react-dom';
import { X, Download, FileText, Image, File, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';

interface FileViewerProps {
  file: File;
  onClose: () => void;
}

const FileViewer: React.FC<FileViewerProps> = ({ file, onClose }) => {
  const [zoom, setZoom] = React.useState(1);
  const [imageLoaded, setImageLoaded] = React.useState(false);
  const [portalRoot, setPortalRoot] = React.useState<HTMLElement | null>(null);
  const fileName = file.name.toLowerCase();
  const fileUrl = URL.createObjectURL(file);

  React.useEffect(() => {
    // Ensure we have a valid portal root
    const root = document.getElementById('root') || document.body;
    setPortalRoot(root);
    
    // Cleanup function to revoke object URL
    return () => {
      URL.revokeObjectURL(fileUrl);
    };
  }, [fileUrl]);

  // Don't render until we have a valid portal root
  if (!portalRoot) {
    return null;
  }

  const downloadFile = () => {
    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev * 1.2, 5));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev / 1.2, 0.1));
  };

  const resetZoom = () => {
    setZoom(1);
  };

  const renderFileContent = () => {
    // PNG/Image files
    if (file.type.startsWith('image/') || fileName.endsWith('.png')) {
      return (
        <div className="flex items-center justify-center p-4 blue-checker-bg overflow-hidden h-full">
          <img 
            src={fileUrl} 
            alt={file.name}
            style={{ 
              transform: `scale(${zoom})`,
              transition: 'transform 0.2s ease-in-out',
              maxWidth: zoom === 1 ? '100%' : 'none',
              maxHeight: zoom === 1 ? '100%' : 'none',
              width: zoom === 1 ? 'auto' : 'auto',
              height: zoom === 1 ? 'auto' : 'auto'
            }}
            className="object-contain rounded-lg shadow-lg max-w-full max-h-full"
            onLoad={() => setImageLoaded(true)}
          />
        </div>
      );
    }
    
    // PDF files
    if (file.type === 'application/pdf' || fileName.endsWith('.pdf')) {
      return (
        <div className="flex flex-col items-center justify-center p-8 text-center">
          <div className="p-6 bg-red-100 rounded-full mb-4">
            <FileText className="h-16 w-16 text-red-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">PDF File Preview</h3>
          <p className="text-gray-600 mb-4">
            PDF files cannot be previewed directly in the browser due to security policies. 
            Download the file to view it in your default PDF viewer.
          </p>
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <p className="text-sm text-gray-700">
              <strong>File:</strong> {file.name}<br/>
              <strong>Size:</strong> {(file.size / 1024 / 1024).toFixed(2)} MB<br/>
              <strong>Type:</strong> Portable Document Format
            </p>
          </div>
          <button
            onClick={downloadFile}
            className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
          >
            <Download className="h-4 w-4" />
            <span>Download to View</span>
          </button>
        </div>
      );
    }
    
    // EPS files (cannot be displayed directly in browser)
    if (fileName.endsWith('.eps') || file.type.includes('postscript') || file.type.includes('eps')) {
      return (
        <div className="flex flex-col items-center justify-center p-8 text-center">
          <div className="p-6 bg-green-100 rounded-full mb-4">
            <FileText className="h-16 w-16 text-green-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">EPS File Preview</h3>
          <p className="text-gray-600 mb-4">
            EPS files cannot be previewed in the browser. This is a vector graphics file commonly used for professional printing.
          </p>
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <p className="text-sm text-gray-700">
              <strong>File:</strong> {file.name}<br/>
              <strong>Size:</strong> {(file.size / 1024 / 1024).toFixed(2)} MB<br/>
              <strong>Type:</strong> Encapsulated PostScript
            </p>
          </div>
          <button
            onClick={downloadFile}
            className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
          >
            <Download className="h-4 w-4" />
            <span>Download to View</span>
          </button>
        </div>
      );
    }
    
    // Fallback for other file types
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center">
        <div className="p-6 bg-gray-100 rounded-full mb-4">
          <File className="h-16 w-16 text-gray-600" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">File Preview</h3>
        <p className="text-gray-600 mb-4">
          This file type cannot be previewed in the browser.
        </p>
        <div className="bg-gray-50 rounded-lg p-4 mb-4">
          <p className="text-sm text-gray-700">
            <strong>File:</strong> {file.name}<br/>
            <strong>Size:</strong> {(file.size / 1024 / 1024).toFixed(2)} MB<br/>
            <strong>Type:</strong> {file.type || 'Unknown'}
          </p>
        </div>
      </div>
    );
  };

  const modalContent = (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-2">
      <div className="bg-white rounded-lg w-[90vw] h-[95vh] max-w-4xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-gray-50 flex-shrink-0">
          <div className="flex items-center space-x-3">
            {file.type.startsWith('image/') ? (
              <Image className="h-5 w-5 text-green-600" />
            ) : fileName.endsWith('.pdf') ? (
              <FileText className="h-5 w-5 text-red-600" />
            ) : fileName.endsWith('.eps') ? (
              <FileText className="h-5 w-5 text-purple-600" />
            ) : (
              <File className="h-5 w-5 text-gray-600" />
            )}
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{file.name}</h3>
              <p className="text-sm text-gray-600">
                {(file.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {/* Zoom Controls - only show for images and PDFs */}
            {file.type.startsWith('image/') && (
              <>
                <button
                  onClick={handleZoomOut}
                  className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded transition-colors"
                  title="Zoom Out"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="text-sm text-gray-600 min-w-[3rem] text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  onClick={handleZoomIn}
                  className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded transition-colors"
                  title="Zoom In"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  onClick={resetZoom}
                  className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded transition-colors"
                  title="Reset Zoom"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </>
            )}
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          {renderFileContent()}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, portalRoot);
};

export default FileViewer;