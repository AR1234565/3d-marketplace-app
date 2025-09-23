'use client';

import { useState } from 'react';
import { authedFetch } from '@/lib/authedFetch';

export default function TestAuthedFetchPage() {
  const [results, setResults] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const testJsonBody = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await authedFetch('/api/test-cookies', {
        method: 'POST',
        jsonBody: { test: 'json body test' }
      });
      
      const data = await response.json();
      setResults({
        type: 'JSON Body Test',
        status: response.status,
        data: data,
        success: response.ok
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const testFormData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Create a test FormData
      const formData = new FormData();
      formData.append('test', 'form data test');
      formData.append('file', new Blob(['test content'], { type: 'text/plain' }), 'test.txt');
      
      const response = await authedFetch('/api/test-cookies', {
        method: 'POST',
        body: formData
      });
      
      const data = await response.json();
      setResults({
        type: 'FormData Test',
        status: response.status,
        data: data,
        success: response.ok
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const testRegularBody = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await authedFetch('/api/test-cookies', {
        method: 'POST',
        body: JSON.stringify({ test: 'regular body test' }),
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      const data = await response.json();
      setResults({
        type: 'Regular Body Test',
        status: response.status,
        data: data,
        success: response.ok
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Test authedFetch Functionality</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <button
            onClick={testJsonBody}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 px-4 py-2 rounded"
          >
            Test JSON Body
          </button>
          
          <button
            onClick={testFormData}
            disabled={loading}
            className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 px-4 py-2 rounded"
          >
            Test FormData
          </button>
          
          <button
            onClick={testRegularBody}
            disabled={loading}
            className="bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 px-4 py-2 rounded"
          >
            Test Regular Body
          </button>
        </div>

        {loading && (
          <div className="text-center py-4">
            <div className="text-blue-400">Testing...</div>
          </div>
        )}

        {error && (
          <div className="bg-red-900 border border-red-700 text-red-200 px-4 py-3 rounded mb-4">
            <strong>Error:</strong> {error}
          </div>
        )}

        {results && (
          <div className="bg-gray-800 border border-gray-700 p-4 rounded">
            <h3 className="text-lg font-semibold mb-2">{results.type}</h3>
            <div className="space-y-2">
              <div><strong>Status:</strong> {results.status}</div>
              <div><strong>Success:</strong> {results.success ? '✅ Yes' : '❌ No'}</div>
              <div><strong>Response:</strong></div>
              <pre className="bg-gray-900 p-2 rounded text-sm overflow-auto">
                {JSON.stringify(results.data, null, 2)}
              </pre>
            </div>
          </div>
        )}

        <div className="mt-8 bg-blue-900 border border-blue-700 p-4 rounded">
          <h3 className="text-lg font-semibold mb-2">Test Instructions</h3>
          <ul className="list-disc list-inside space-y-1 text-sm">
            <li><strong>JSON Body Test:</strong> Tests the jsonBody parameter functionality</li>
            <li><strong>FormData Test:</strong> Tests FormData handling (should preserve multipart/form-data)</li>
            <li><strong>Regular Body Test:</strong> Tests manual JSON body with headers</li>
            <li>Check browser console for authedFetch debug logs</li>
            <li>All tests should include authentication cookies and Bearer tokens</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
