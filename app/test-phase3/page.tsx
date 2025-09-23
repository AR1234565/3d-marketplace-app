'use client';

import { useState } from 'react';
import { useAuth } from '@/components/auth-provider';
import { authedFetch } from '@/lib/authedFetch';

export default function TestPhase3Page() {
  const [results, setResults] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  const testReviews = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // First get a real model ID from the models API
      const modelsResponse = await authedFetch('/api/models?scope=live');
      const modelsData = await modelsResponse.json();
      
      if (!modelsData.data || modelsData.data.length === 0) {
        setResults({
          type: 'Reviews Test',
          error: 'No live models found to test with',
          success: false
        });
        return;
      }
      
      const testModelId = modelsData.data[0].id;
      
      // Test GET reviews (should work for public)
      const getResponse = await authedFetch(`/api/models/${testModelId}/reviews`);
      const getData = await getResponse.json();
      
      // Test POST review (requires auth) - but don't actually submit
      const postResponse = await authedFetch(`/api/models/${testModelId}/reviews`, {
        method: 'POST',
        jsonBody: {
          rating: 1, // Invalid rating to trigger validation error instead of auth error
          title: 'Test Review',
          comment: 'This is a test review'
        }
      });
      const postData = await postResponse.json();
      
      setResults({
        type: 'Reviews Test',
        testModelId: testModelId,
        getStatus: getResponse.status,
        postStatus: postResponse.status,
        getData: getData,
        postData: postData,
        success: getResponse.ok && (postResponse.status === 400 || postResponse.ok) // 400 is expected for validation
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const testComments = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // First get a real model ID from the models API
      const modelsResponse = await authedFetch('/api/models?scope=live');
      const modelsData = await modelsResponse.json();
      
      if (!modelsData.data || modelsData.data.length === 0) {
        setResults({
          type: 'Comments Test',
          error: 'No live models found to test with',
          success: false
        });
        return;
      }
      
      const testModelId = modelsData.data[0].id;
      
      // Test GET comments (should work for public)
      const getResponse = await authedFetch(`/api/models/${testModelId}/comments`);
      const getData = await getResponse.json();
      
      // Test POST comment (requires auth) - but don't actually submit
      const postResponse = await authedFetch(`/api/models/${testModelId}/comments`, {
        method: 'POST',
        jsonBody: {
          content: '' // Empty content to trigger validation error instead of auth error
        }
      });
      const postData = await postResponse.json();
      
      setResults({
        type: 'Comments Test',
        testModelId: testModelId,
        getStatus: getResponse.status,
        postStatus: postResponse.status,
        getData: getData,
        postData: postData,
        success: getResponse.ok && (postResponse.status === 400 || postResponse.ok) // 400 is expected for validation
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const testAvatarUpload = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Create a proper test image file (small PNG)
      const canvas = document.createElement('canvas');
      canvas.width = 10;
      canvas.height = 10;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(0, 0, 10, 10);
      }
      
      canvas.toBlob(async (blob) => {
        if (!blob) {
          setError('Failed to create test image');
          setLoading(false);
          return;
        }
        
        const testFile = new File([blob], 'test-avatar.png', { type: 'image/png' });
        const formData = new FormData();
        formData.append('avatar', testFile);
        
        const response = await authedFetch('/api/profile/avatar', {
          method: 'POST',
          body: formData
        });
        
        const data = await response.json();
        
        setResults({
          type: 'Avatar Upload Test',
          status: response.status,
          data: data,
          success: response.ok
        });
        setLoading(false);
      }, 'image/png');
      
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  const testAuthentication = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Test the /api/me endpoint which requires authentication
      const response = await authedFetch('/api/me');
      const data = await response.json();
      
      setResults({
        type: 'Authentication Test',
        status: response.status,
        data: data,
        success: response.ok,
        authenticated: !!data.user
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const testAccountDelete = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await authedFetch('/api/account/delete', {
        method: 'POST',
        jsonBody: {
          confirmed: false, // Don't actually delete
          reason: 'Test account deletion'
        }
      });
      
      const data = await response.json();
      
      setResults({
        type: 'Account Delete Test',
        status: response.status,
        data: data,
        success: response.status === 400 // Expected to fail due to confirmed: false
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const testAllEndpoints = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // First get a real model ID
      const modelsResponse = await authedFetch('/api/models?scope=live');
      const modelsData = await modelsResponse.json();
      
      if (!modelsData.data || modelsData.data.length === 0) {
        setResults({
          type: 'All Endpoints Test',
          error: 'No live models found to test with',
          success: false
        });
        return;
      }
      
      const testModelId = modelsData.data[0].id;
      const tests = [];
      
      // Test reviews GET
      tests.push(authedFetch(`/api/models/${testModelId}/reviews`).then(r => ({ 
        type: 'reviews-get', 
        status: r.status, 
        ok: r.ok 
      })));
      
      // Test comments GET
      tests.push(authedFetch(`/api/models/${testModelId}/comments`).then(r => ({ 
        type: 'comments-get', 
        status: r.status, 
        ok: r.ok 
      })));
      
      // Test profile avatar (should fail without proper file)
      const formData = new FormData();
      formData.append('avatar', new File(['test'], 'test.txt'));
      tests.push(authedFetch('/api/profile/avatar', { method: 'POST', body: formData }).then(r => ({ 
        type: 'avatar-upload', 
        status: r.status, 
        ok: r.ok 
      })));
      
      // Test account delete (should fail due to confirmation)
      tests.push(authedFetch('/api/account/delete', { 
        method: 'POST', 
        jsonBody: { confirmed: false } 
      }).then(r => ({ 
        type: 'account-delete', 
        status: r.status, 
        ok: r.ok 
      })));
      
      const results = await Promise.all(tests);
      
      setResults({
        type: 'All Endpoints Test',
        testModelId: testModelId,
        results: results,
        success: results.every(r => r.ok || r.status === 400) // 400 is expected for some tests
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Phase 3 Migration Testing</h1>
        
        <div className="mb-8 p-4 bg-blue-900 border border-blue-700 rounded">
          <h2 className="text-lg font-semibold mb-2">Current User Status</h2>
          <div className="text-sm">
            <div><strong>Logged In:</strong> {user ? '✅ Yes' : '❌ No'}</div>
            <div><strong>User ID:</strong> {user?.id || 'N/A'}</div>
            <div><strong>Email:</strong> {user?.email || 'N/A'}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          <button
            onClick={testAuthentication}
            disabled={loading}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-600 px-4 py-2 rounded"
          >
            Test Authentication
          </button>
          
          <button
            onClick={testReviews}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 px-4 py-2 rounded"
          >
            Test Reviews
          </button>
          
          <button
            onClick={testComments}
            disabled={loading}
            className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 px-4 py-2 rounded"
          >
            Test Comments
          </button>
          
          <button
            onClick={testAvatarUpload}
            disabled={loading}
            className="bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 px-4 py-2 rounded"
          >
            Test Avatar Upload
          </button>
          
          <button
            onClick={testAccountDelete}
            disabled={loading}
            className="bg-red-600 hover:bg-red-700 disabled:bg-gray-600 px-4 py-2 rounded"
          >
            Test Account Delete
          </button>
          
          <button
            onClick={testAllEndpoints}
            disabled={loading}
            className="bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-600 px-4 py-2 rounded col-span-2"
          >
            Test All Endpoints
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
              <div><strong>Success:</strong> {results.success ? '✅ Yes' : '❌ No'}</div>
              <div><strong>Results:</strong></div>
              <pre className="bg-gray-900 p-2 rounded text-sm overflow-auto">
                {JSON.stringify(results, null, 2)}
              </pre>
            </div>
          </div>
        )}

        <div className="mt-8 bg-green-900 border border-green-700 p-4 rounded">
          <h3 className="text-lg font-semibold mb-2">Testing Guide</h3>
          <div className="text-sm space-y-2">
            <div><strong>0. Authentication Test:</strong> Tests basic authentication with /api/me endpoint</div>
            <div><strong>1. Reviews Test:</strong> Tests both GET (public) and POST (auth required) for reviews</div>
            <div><strong>2. Comments Test:</strong> Tests both GET (public) and POST (auth required) for comments</div>
            <div><strong>3. Avatar Upload Test:</strong> Tests FormData upload with authentication</div>
            <div><strong>4. Account Delete Test:</strong> Tests account deletion endpoint (safe test)</div>
            <div><strong>5. All Endpoints Test:</strong> Tests all endpoints in parallel</div>
            <div className="mt-4"><strong>Note:</strong> Some tests may fail with 400/404 errors due to test data - this is expected. Focus on authentication working (no 401 errors).</div>
          </div>
        </div>
      </div>
    </div>
  );
}
