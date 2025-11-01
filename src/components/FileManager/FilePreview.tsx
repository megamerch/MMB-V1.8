import React from 'react';
import { createPortal } from 'react-dom';
import { X, FileText, Image, File, ZoomIn, ZoomOut, RotateCcw, Edit2 } from 'lucide-react';
import { SavedFile } from './FileManager';

interface FilePreviewProps {
  file: SavedFile;
  onClose: () => void;
  onRename?: (fileId: string, newName: string) => Promise<void>;
}

const FilePreview: React.FC<FilePreviewProps> = ({ file, onClose, onRename }) => {
  const [zoom, setZoom] = React.useState(1);
  const [portalRoot, setPortalRoot] = React.useState<HTMLElement | null>(null);
  const [isRenaming, setIsRenaming] = React.useState(false);
  const [newFileName, setNewFileName] = React.useState(file.name);
  const [imageError, setImageError] = React.useState(false);
  const [imageLoading, setImageLoading] = React.useState(true);
  const [position, setPosition] = React.useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = React.useState(false);
  const [dragStart, setDragStart] = React.useState({ x: 0, y: 0 });
  const imageContainerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const root = document.getElementById('root') || document.body;
    setPortalRoot(root);
  }, []);

  React.useEffect(() => {
    setImageLoading(true);
    setImageError(false);
    setZoom(1);
    setPosition({ x: 0, y: 0 });
  }, [file.id, file.file_url]);

  React.useEffect(() => {
    const container = imageContainerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      setZoom(prev => Math.min(Math.max(prev * delta, 0.1), 5));
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, []);

  if (!portalRoot) {
    return null;
  }


  const handleRename = async () => {
    if (!onRename || !newFileName.trim() || newFileName === file.name) {
      setIsRenaming(false);
      return;
    }

    try {
      await onRename(file.id, newFileName.trim());
      setIsRenaming(false);
    } catch (error) {
      console.error('Rename failed:', error);
      alert('Failed to rename file. Please try again.');
    }
  };

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev * 1.2, 5));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev / 1.2, 0.1));
  };

  const resetZoom = () => {
    setZoom(1);
    setPosition({ x: 0, y: 0 });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (zoom > 1) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
      e.preventDefault();
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setPosition({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const renderFileContent = () => {
    const fileName = file.name.toLowerCase();

    // PNG/Image files
    if (file.file_type.startsWith('image/') || fileName.endsWith('.png')) {
      if (imageError) {
        return (
          <div className="flex flex-col items-center justify-center p-8 text-center">
            <div className="p-6 bg-red-100 rounded-full mb-4">
              <Image className="h-16 w-16 text-red-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Failed to Load Image</h3>
            <p className="text-gray-600 mb-4">
              The image could not be loaded.
            </p>
          </div>
        );
      }
      return (
        <div
          ref={imageContainerRef}
          className="flex items-center justify-center p-4 blue-checker-bg overflow-hidden h-full relative"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          style={{ cursor: zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default' }}
        >
          {imageLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-50">
              <div className="flex flex-col items-center space-y-3">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
                <p className="text-sm text-gray-600">Loading image...</p>
              </div>
            </div>
          )}
          <img
            src={file.file_url}
            alt={file.name}
            style={{
              transform: `translate(${position.x}px, ${position.y}px) scale(${zoom})`,
              transition: isDragging ? 'none' : 'transform 0.2s ease-in-out',
              maxWidth: zoom === 1 ? '100%' : 'none',
              maxHeight: zoom === 1 ? '100%' : 'none',
              opacity: imageLoading ? 0 : 1,
              userSelect: 'none',
              pointerEvents: 'none',
            }}
            className="object-contain rounded-lg shadow-lg"
            onLoad={() => setImageLoading(false)}
            onError={() => {
              setImageLoading(false);
              setImageError(true);
            }}
          />
        </div>
      );
    }
    
    // PDF files
    if (file.file_type === 'application/pdf' || fileName.endsWith('.pdf')) {
      return (
        <div className="flex flex-col items-center justify-center p-8 text-center">
          <div className="p-6 bg-red-100 rounded-full mb-4">
            <FileText className="h-16 w-16 text-red-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">PDF File</h3>
          <p className="text-gray-600 mb-4">
            PDF files cannot be previewed directly. Download to view.
          </p>
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <p className="text-sm text-gray-700">
              <strong>File:</strong> {file.name}<br/>
              <strong>Size:</strong> {(file.file_size / 1024 / 1024).toFixed(2)} MB<br/>
              <strong>Type:</strong> Portable Document Format
            </p>
          </div>
        </div>
      );
    }
    
    // EPS files
    if (fileName.endsWith('.eps')) {
      return (
        <div className="flex flex-col items-center justify-center p-8 text-center">
          <div className="p-6 bg-green-100 rounded-full mb-4">
            <FileText className="h-16 w-16 text-green-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">EPS File</h3>
          <p className="text-gray-600 mb-4">
            EPS files cannot be previewed in the browser. This is a vector graphics file.
          </p>
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <p className="text-sm text-gray-700">
              <strong>File:</strong> {file.name}<br/>
              <strong>Size:</strong> {(file.file_size / 1024 / 1024).toFixed(2)} MB<br/>
              <strong>Type:</strong> Encapsulated PostScript
            </p>
          </div>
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
          This file type cannot be previewed.
        </p>
        <div className="bg-gray-50 rounded-lg p-4 mb-4">
          <p className="text-sm text-gray-700">
            <strong>File:</strong> {file.name}<br/>
            <strong>Size:</strong> {(file.file_size / 1024 / 1024).toFixed(2)} MB<br/>
            <strong>Type:</strong> {file.file_type || 'Unknown'}
          </p>
        </div>
      </div>
    );
  };

  const modalContent = (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-2">
      <div className="bg-white rounded-lg w-[95vw] h-[95vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-gray-50">
          <div className="flex items-center space-x-3 flex-1">
            <Image className="h-5 w-5 text-green-600" />
            <div className="flex-1">
              {isRenaming ? (
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={newFileName}
                    onChange={(e) => setNewFileName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleRename();
                      if (e.key === 'Escape') setIsRenaming(false);
                    }}
                    className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    autoFocus
                  />
                  <button
                    onClick={handleRename}
                    className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-colors"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => {
                      setIsRenaming(false);
                      setNewFileName(file.name);
                    }}
                    className="px-3 py-1 bg-gray-300 text-gray-700 text-sm rounded hover:bg-gray-400 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <h3 className="text-lg font-semibold text-gray-900">{file.name}</h3>
                  <p className="text-sm text-gray-600">
                    {(file.file_size / 1024 / 1024).toFixed(2)} MB • {new Date(file.created_at).toLocaleDateString()}
                  </p>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {onRename && !isRenaming && (
              <button
                onClick={() => setIsRenaming(true)}
                className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded transition-colors"
                title="Rename File"
              >
                <Edit2 className="h-4 w-4" />
              </button>
            )}
            {/* Zoom Controls - only show for images */}
            {file.file_type.startsWith('image/') && (
              <>
                <div className="w-px h-6 bg-gray-300 mx-2"></div>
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
            <div className="w-px h-6 bg-gray-300 mx-2"></div>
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

export default FilePreview;