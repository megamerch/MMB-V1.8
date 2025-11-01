import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { FileText, AlertCircle, CheckCircle, RefreshCw, Database, FolderTree, Upload } from 'lucide-react';

interface FileValidationTest {
  fileName: string;
  fileType: string;
  extension: string;
  shouldPass: boolean;
  result?: 'pass' | 'fail';
  message?: string;
}

const FileManagerDebug: React.FC = () => {
  const { profile } = useAuth();
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [validationTests, setValidationTests] = useState<FileValidationTest[]>([]);

  const ALLOWED_EXTENSIONS = ['pdf', 'png', 'eps'];
  const ALLOWED_MIME_TYPES = [
    'application/pdf',
    'image/png',
    'application/postscript',
    'application/eps',
    'application/x-eps',
    'image/eps',
    'image/x-eps'
  ];

  const runFileManagerDiagnostics = async () => {
    setTesting(true);
    const diagnosticResults: any = {
      timestamp: new Date().toISOString(),
      user: {
        id: profile?.id,
        email: profile?.email,
        company: profile?.company_name
      },
      database: {},
      storage: {},
      fileValidation: {},
      folders: {},
      permissions: {}
    };

    try {
      console.log('🔍 Starting File Manager diagnostics...');

      console.log('📊 Checking database tables...');
      const { data: filesData, error: filesError } = await supabase
        .from('saved_files')
        .select('*')
        .eq('user_id', profile?.id);

      diagnosticResults.database.savedFiles = {
        success: !filesError,
        count: filesData?.length || 0,
        error: filesError?.message,
        files: filesData?.map(f => ({
          id: f.id,
          name: f.name,
          type: f.file_type,
          extension: f.name.split('.').pop(),
          size: f.file_size,
          folder_id: f.folder_id,
          created_at: f.created_at
        }))
      };

      console.log('📁 Checking user folders...');
      const { data: foldersData, error: foldersError } = await supabase
        .from('user_folders')
        .select('*')
        .eq('user_id', profile?.id);

      diagnosticResults.folders = {
        success: !foldersError,
        count: foldersData?.length || 0,
        error: foldersError?.message,
        folders: foldersData?.map(f => ({
          id: f.id,
          name: f.name,
          path: f.path,
          parent_id: f.parent_id
        }))
      };

      console.log('🗂️ Checking storage bucket...');
      const { data: storageList, error: storageError } = await supabase.storage
        .from('artwork-files')
        .list(`artwork/${profile?.id}`);

      diagnosticResults.storage = {
        success: !storageError,
        fileCount: storageList?.length || 0,
        error: storageError?.message,
        files: storageList?.map(f => ({
          name: f.name,
          size: f.metadata?.size,
          created: f.created_at
        }))
      };

      console.log('✅ Validating file type restrictions...');
      const testFiles: FileValidationTest[] = [
        { fileName: 'test.pdf', fileType: 'application/pdf', extension: 'pdf', shouldPass: true },
        { fileName: 'test.png', fileType: 'image/png', extension: 'png', shouldPass: true },
        { fileName: 'test.eps', fileType: 'application/postscript', extension: 'eps', shouldPass: true },
        { fileName: 'test.jpg', fileType: 'image/jpeg', extension: 'jpg', shouldPass: false },
        { fileName: 'test.svg', fileType: 'image/svg+xml', extension: 'svg', shouldPass: false },
        { fileName: 'test.doc', fileType: 'application/msword', extension: 'doc', shouldPass: false },
        { fileName: 'test.txt', fileType: 'text/plain', extension: 'txt', shouldPass: false }
      ];

      const validationResults = testFiles.map(test => {
        const extValid = ALLOWED_EXTENSIONS.includes(test.extension);
        const mimeValid = ALLOWED_MIME_TYPES.includes(test.fileType);
        const passed = extValid;

        return {
          ...test,
          result: passed === test.shouldPass ? 'pass' : 'fail',
          message: passed
            ? `✅ Correctly ${test.shouldPass ? 'accepted' : 'rejected'} ${test.fileName}`
            : `❌ Should have been ${test.shouldPass ? 'accepted' : 'rejected'} ${test.fileName}`
        };
      });

      setValidationTests(validationResults);
      diagnosticResults.fileValidation = {
        allowedExtensions: ALLOWED_EXTENSIONS,
        allowedMimeTypes: ALLOWED_MIME_TYPES,
        tests: validationResults,
        allTestsPassed: validationResults.every(t => t.result === 'pass')
      };

      console.log('🔐 Checking RLS policies...');
      const { data: testInsert, error: insertError } = await supabase
        .from('user_folders')
        .insert({
          user_id: profile?.id,
          name: '__test_folder_delete_me__',
          path: '__test_folder_delete_me__',
          parent_id: null
        })
        .select()
        .single();

      if (testInsert && !insertError) {
        await supabase
          .from('user_folders')
          .delete()
          .eq('id', testInsert.id);

        diagnosticResults.permissions.canCreateFolders = true;
        diagnosticResults.permissions.canDeleteFolders = true;
      } else {
        diagnosticResults.permissions.error = insertError?.message;
      }

      console.log('✅ Diagnostics complete');
      setResults(diagnosticResults);

    } catch (error: any) {
      console.error('❌ Diagnostics failed:', error);
      diagnosticResults.error = error.message;
      setResults(diagnosticResults);
    } finally {
      setTesting(false);
    }
  };

  const checkFileIntegrity = async () => {
    if (!results?.database?.savedFiles?.files) return;

    console.log('🔍 Checking file integrity...');
    const integrityResults = [];

    for (const file of results.database.savedFiles.files) {
      const ext = file.extension?.toLowerCase();
      const isValid = ALLOWED_EXTENSIONS.includes(ext || '');

      integrityResults.push({
        fileName: file.name,
        extension: ext,
        valid: isValid,
        message: isValid
          ? `✅ Valid file type`
          : `❌ Invalid file type - should be removed`
      });
    }

    console.log('File integrity results:', integrityResults);
    alert(`File Integrity Check:\n\n${integrityResults.map(r => `${r.fileName}: ${r.message}`).join('\n')}`);
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <FileText className="h-6 w-6 text-blue-600" />
          <div>
            <h2 className="text-xl font-bold text-gray-900">File Manager Debug Tool</h2>
            <p className="text-sm text-gray-600">Diagnostic tools for file upload and storage</p>
          </div>
        </div>
        <button
          onClick={runFileManagerDiagnostics}
          disabled={testing}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {testing ? (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          <span>{testing ? 'Running Tests...' : 'Run Diagnostics'}</span>
        </button>
      </div>

      {results && (
        <div className="space-y-6">
          {/* File Type Validation */}
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-3">
              <Upload className="h-5 w-5 text-green-600" />
              <h3 className="font-semibold text-gray-900">File Type Validation</h3>
            </div>
            <div className="space-y-2 mb-4">
              <div className="text-sm">
                <strong>Allowed Extensions:</strong> {ALLOWED_EXTENSIONS.join(', ').toUpperCase()}
              </div>
              <div className="text-sm">
                <strong>Allowed MIME Types:</strong> {ALLOWED_MIME_TYPES.join(', ')}
              </div>
            </div>
            {validationTests.length > 0 && (
              <div className="space-y-1">
                {validationTests.map((test, idx) => (
                  <div key={idx} className="flex items-center space-x-2 text-sm">
                    {test.result === 'pass' ? (
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-red-600" />
                    )}
                    <span className={test.result === 'pass' ? 'text-gray-700' : 'text-red-600'}>
                      {test.message}
                    </span>
                  </div>
                ))}
              </div>
            )}
            {results.fileValidation?.allTestsPassed ? (
              <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center space-x-2 text-green-700">
                <CheckCircle className="h-5 w-5" />
                <span className="font-medium">All validation tests passed!</span>
              </div>
            ) : (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-2 text-red-700">
                <AlertCircle className="h-5 w-5" />
                <span className="font-medium">Some validation tests failed</span>
              </div>
            )}
          </div>

          {/* Database Status */}
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-3">
              <Database className="h-5 w-5 text-blue-600" />
              <h3 className="font-semibold text-gray-900">Database Status</h3>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-50 rounded p-3">
                <div className="text-2xl font-bold text-gray-900">{results.database.savedFiles?.count || 0}</div>
                <div className="text-sm text-gray-600">Files in Database</div>
                {results.database.savedFiles?.success ? (
                  <CheckCircle className="h-4 w-4 text-green-600 mt-2" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-red-600 mt-2" />
                )}
              </div>
              <div className="bg-gray-50 rounded p-3">
                <div className="text-2xl font-bold text-gray-900">{results.folders?.count || 0}</div>
                <div className="text-sm text-gray-600">User Folders</div>
                {results.folders?.success ? (
                  <CheckCircle className="h-4 w-4 text-green-600 mt-2" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-red-600 mt-2" />
                )}
              </div>
            </div>
            {results.database.savedFiles?.files && results.database.savedFiles.files.length > 0 && (
              <button
                onClick={checkFileIntegrity}
                className="mt-4 px-3 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
              >
                Check File Integrity
              </button>
            )}
          </div>

          {/* Storage Status */}
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-3">
              <FolderTree className="h-5 w-5 text-purple-600" />
              <h3 className="font-semibold text-gray-900">Storage Status</h3>
            </div>
            <div className="bg-gray-50 rounded p-3">
              <div className="text-2xl font-bold text-gray-900">{results.storage?.fileCount || 0}</div>
              <div className="text-sm text-gray-600">Files in Storage Bucket</div>
              {results.storage?.success ? (
                <CheckCircle className="h-4 w-4 text-green-600 mt-2" />
              ) : (
                <AlertCircle className="h-4 w-4 text-red-600 mt-2" />
              )}
            </div>
          </div>

          {/* Raw Data */}
          <div className="border border-gray-200 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-3">Raw Diagnostic Data</h3>
            <pre className="bg-gray-900 text-gray-100 p-4 rounded text-xs overflow-auto max-h-96">
              {JSON.stringify(results, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileManagerDebug;
