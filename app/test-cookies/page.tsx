'use client';

import { useState } from 'react';
import { supabaseClient } from '@/lib/supabaseClient';
import { authedFetch } from '@/lib/authedFetch';

export default function TestCookiesPage() {
  const [results, setResults] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastAction, setLastAction] = useState<string>('');
  const [sessionStatus, setSessionStatus] = useState<any>(null);

  const testWithAuthedFetch = async () => {
    setLoading(true);
    setError(null);
    setLastAction('Testing with authedFetch (includes both cookies and Bearer token)');
    
    try {
      const response = await authedFetch('/api/test-cookies');
      const data = await response.json();
      setResults(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const testWithRegularFetch = async () => {
    setLoading(true);
    setError(null);
    setLastAction('Testing with regular fetch (cookies only, no Bearer token)');
    
    try {
      const response = await fetch('/api/test-cookies', {
        credentials: 'include'
      });
      const data = await response.json();
      setResults(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const testWithToken = async () => {
    setLoading(true);
    setError(null);
    setLastAction('Testing with Bearer token only (no cookies)');
    
    try {
      const { data: sessionData } = await supabaseClient.auth.getSession();
      const token = sessionData.session?.access_token;
      
      if (!token) {
        setError('No session token available - please login first');
        setLoading(false);
        return;
      }

      const response = await fetch('/api/test-cookies', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });
      const data = await response.json();
      setResults(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const testMiddleware = async () => {
    setLoading(true);
    setError(null);
    setLastAction('Testing middleware cookie setting');
    
    try {
      // Test if middleware is setting cookies by making a request to a protected route
      const response = await fetch('/api/me', {
        credentials: 'include'
      });
      
      const data = await response.json();
      
      // Also check what cookies are being sent
      const cookieResponse = await fetch('/api/test-cookies', {
        credentials: 'include'
      });
      const cookieData = await cookieResponse.json();
      
      setResults({
        ...cookieData,
        middlewareTest: {
          meEndpoint: data,
          meStatus: response.status,
          meHeaders: Object.fromEntries(response.headers.entries())
        }
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const testSupabaseClientConfig = async () => {
    setLoading(true);
    setError(null);
    setLastAction('Testing Supabase client configuration');
    
    try {
      // Test the current Supabase client configuration
      const { data: sessionData, error: sessionError } = await supabaseClient.auth.getSession();
      
      // Test if we can manually set a session
      const testSession = {
        access_token: sessionData.session?.access_token || 'test-token',
        refresh_token: sessionData.session?.refresh_token || 'test-refresh',
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        token_type: 'bearer',
        user: sessionData.session?.user || null
      };
      
      const { data: setSessionData, error: setSessionError } = await supabaseClient.auth.setSession(testSession);
      
      setResults({
        timestamp: new Date().toISOString(),
        supabaseConfig: {
          currentSession: sessionData,
          sessionError: sessionError?.message,
          setSessionResult: setSessionData,
          setSessionError: setSessionError?.message,
          clientConfig: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
            storage: typeof window !== 'undefined' ? 'localStorage' : 'undefined'
          }
        }
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const testCookieManually = async () => {
    setLoading(true);
    setError(null);
    setLastAction('Testing manual cookie setting');
    
    try {
      // Get current session
      const { data: sessionData } = await supabaseClient.auth.getSession();
      
      if (!sessionData.session) {
        setError('No session available - please login first');
        setLoading(false);
        return;
      }

      // Try to manually set cookies (this won't work due to security, but we can test the attempt)
      const testCookies = [
        `sb-access-token=${sessionData.session.access_token}; Path=/; HttpOnly; Secure; SameSite=Lax`,
        `sb-refresh-token=${sessionData.session.refresh_token}; Path=/; HttpOnly; Secure; SameSite=Lax`
      ];
      
      const response = await fetch('/api/test-cookies', {
        headers: {
          'Cookie': testCookies.join('; '),
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });
      
      const data = await response.json();
      setResults({
        ...data,
        manualCookieTest: {
          attemptedCookies: testCookies,
          sessionToken: sessionData.session.access_token.substring(0, 20) + '...',
          refreshToken: sessionData.session.refresh_token.substring(0, 20) + '...'
        }
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const testDirectSupabaseAuth = async () => {
    setLoading(true);
    setError(null);
    setLastAction('Testing direct Supabase auth with cookies');
    
    try {
      // Test if we can create a server-side Supabase client that uses cookies
      const response = await fetch('/api/test-cookies', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });
      
      const data = await response.json();
      setResults(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const testClientConfig = async () => {
    setLoading(true);
    setError(null);
    setLastAction('Testing client configuration and storage');
    
    try {
      // Test current client configuration
      const { data: sessionData } = await supabaseClient.auth.getSession();
      
      // Check what's in localStorage
      const localStorageData = typeof window !== 'undefined' ? {
        supabaseAuthToken: localStorage.getItem('sb-' + process.env.NEXT_PUBLIC_SUPABASE_URL?.split('//')[1]?.split('.')[0] + '-auth-token'),
        allKeys: Object.keys(localStorage).filter(key => key.startsWith('sb-'))
      } : null;
      
      // Check what cookies are available
      const cookieData = document.cookie.split(';').reduce((acc, cookie) => {
        const [key, value] = cookie.trim().split('=');
        if (key && value) {
          acc[key] = value;
        }
        return acc;
      }, {} as Record<string, string>);
      
      setResults({
        timestamp: new Date().toISOString(),
        clientConfig: {
          currentSession: sessionData,
          localStorage: localStorageData,
          cookies: cookieData,
          supabaseCookies: Object.keys(cookieData).filter(key => key.startsWith('sb-')),
          clientStorage: 'localStorage (current)',
          recommendation: 'Should be using cookies for server-side auth'
        }
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };


  const checkSession = async () => {
    setLastAction('Checking current session status');
    try {
      const { data: sessionData, error } = await supabaseClient.auth.getSession();
      console.log('Current session:', sessionData);
      console.log('Session error:', error);
      
      setSessionStatus({
        hasSession: !!sessionData.session,
        user: sessionData.session?.user ? {
          id: sessionData.session.user.id,
          email: sessionData.session.user.email,
          created_at: sessionData.session.user.created_at
        } : null,
        error: error?.message || null,
        expiresAt: sessionData.session?.expires_at
      });
      
      if (sessionData.session) {
        setError(null);
      } else {
        setError('No session found - please login first');
      }
    } catch (err: any) {
      console.error('Session check error:', err);
      setError(`Session check error: ${err.message}`);
      setSessionStatus(null);
    }
  };

  const login = async () => {
    setLastAction('Attempting to login with test credentials');
    setLoading(true);
    setError(null);
    
    try {
      const { error } = await supabaseClient.auth.signInWithPassword({
        email: 'test@example.com', // Replace with a test user
        password: 'password123'
      });
      
      if (error) {
        setError(`Login error: ${error.message}`);
      } else {
        setError(null);
        // Refresh session status after login
        setTimeout(checkSession, 500);
      }
    } catch (err: any) {
      setError(`Login error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLastAction('Logging out');
    setLoading(true);
    setError(null);
    
    try {
      await supabaseClient.auth.signOut();
      setError(null);
      setSessionStatus(null);
      setResults(null);
    } catch (err: any) {
      setError(`Logout error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <h1 className="text-3xl font-bold mb-6">Cookie Authentication Test</h1>
      
      {/* Status Bar */}
      <div className="mb-6 p-4 bg-gray-100 rounded-lg">
        <h2 className="text-lg font-semibold mb-2">Current Status</h2>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-600">Last Action:</p>
            <p className="font-medium">{lastAction || 'No action taken yet'}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Session Status:</p>
            <p className="font-medium">
              {sessionStatus ? (
                sessionStatus.hasSession ? (
                  <span className="text-green-600">✅ Logged in as {sessionStatus.user?.email}</span>
                ) : (
                  <span className="text-red-600">❌ Not logged in</span>
                )
              ) : (
                <span className="text-gray-500">Unknown - click "Check Session"</span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-4 mb-8">
        <div className="flex gap-4 flex-wrap">
          <button
            onClick={checkSession}
            disabled={loading}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
          >
            Check Current Session
          </button>
          <button
            onClick={login}
            disabled={loading}
            className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
          >
            Login (Test User)
          </button>
          <button
            onClick={logout}
            disabled={loading}
            className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 disabled:opacity-50"
          >
            Logout
          </button>
        </div>
        
        <div className="flex gap-4 flex-wrap">
          <button
            onClick={testWithAuthedFetch}
            disabled={loading}
            className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 disabled:opacity-50"
          >
            Test with authedFetch
          </button>
          <button
            onClick={testWithRegularFetch}
            disabled={loading}
            className="px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600 disabled:opacity-50"
          >
            Test with regular fetch
          </button>
          <button
            onClick={testWithToken}
            disabled={loading}
            className="px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600 disabled:opacity-50"
          >
            Test with Bearer token
          </button>
        </div>
        
        <div className="flex gap-4 flex-wrap">
          <button
            onClick={testMiddleware}
            disabled={loading}
            className="px-4 py-2 bg-indigo-500 text-white rounded hover:bg-indigo-600 disabled:opacity-50"
          >
            Test Middleware
          </button>
          <button
            onClick={testSupabaseClientConfig}
            disabled={loading}
            className="px-4 py-2 bg-pink-500 text-white rounded hover:bg-pink-600 disabled:opacity-50"
          >
            Test Supabase Config
          </button>
          <button
            onClick={testCookieManually}
            disabled={loading}
            className="px-4 py-2 bg-teal-500 text-white rounded hover:bg-teal-600 disabled:opacity-50"
          >
            Test Manual Cookies
          </button>
          <button
            onClick={testDirectSupabaseAuth}
            disabled={loading}
            className="px-4 py-2 bg-cyan-500 text-white rounded hover:bg-cyan-600 disabled:opacity-50"
          >
            Test Direct Auth
          </button>
          <button
            onClick={testClientConfig}
            disabled={loading}
            className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 disabled:opacity-50"
          >
            Test Client Config
          </button>
        </div>
      </div>

      {loading && (
        <div className="text-center py-4">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          <p className="mt-2">Testing...</p>
        </div>
      )}

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          <strong>Error:</strong> {error}
        </div>
      )}

      {results && (
        <div className="space-y-6">
          <div className="bg-gray-100 p-4 rounded">
            <h2 className="text-xl font-semibold mb-2">Test Results</h2>
            <p className="text-sm text-gray-600">Timestamp: {results.timestamp}</p>
            <p className="text-sm text-gray-600">Test Method: {lastAction}</p>
          </div>

          {/* Quick Summary */}
          <div className="bg-blue-50 p-4 rounded">
            <h3 className="text-lg font-semibold mb-3">Quick Summary</h3>
            <div className="grid md:grid-cols-3 gap-4 text-center">
              <div className={`p-3 rounded ${results.cookieAuth?.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                <div className="text-2xl mb-1">{results.cookieAuth?.success ? '✅' : '❌'}</div>
                <div className="font-semibold">Cookie Auth</div>
                <div className="text-sm">{results.cookieAuth?.success ? 'Working' : 'Failed'}</div>
              </div>
              <div className={`p-3 rounded ${results.tokenAuth?.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                <div className="text-2xl mb-1">{results.tokenAuth?.success ? '✅' : '❌'}</div>
                <div className="font-semibold">Token Auth</div>
                <div className="text-sm">{results.tokenAuth?.success ? 'Working' : 'Failed'}</div>
              </div>
              <div className={`p-3 rounded ${results.comparison?.sameUser ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                <div className="text-2xl mb-1">{results.comparison?.sameUser ? '✅' : '⚠️'}</div>
                <div className="font-semibold">Consistent</div>
                <div className="text-sm">{results.comparison?.sameUser ? 'Same User' : 'Different'}</div>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className={`p-4 rounded ${results.cookieAuth?.success ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'} border-2`}>
              <h3 className="text-lg font-semibold mb-2 flex items-center">
                <span className="mr-2">{results.cookieAuth?.success ? '✅' : '❌'}</span>
                Cookie Authentication
              </h3>
              <div className="space-y-2 text-sm">
                <p><strong>Status:</strong> 
                  <span className={`ml-2 px-2 py-1 rounded text-xs ${results.cookieAuth?.success ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'}`}>
                    {results.cookieAuth?.success ? 'SUCCESS' : 'FAILED'}
                  </span>
                </p>
                {results.cookieAuth?.user && (
                  <>
                    <p><strong>User ID:</strong> <code className="bg-gray-200 px-1 rounded">{results.cookieAuth.user.id}</code></p>
                    <p><strong>Email:</strong> {results.cookieAuth.user.email}</p>
                  </>
                )}
                {results.cookieAuth?.error && (
                  <p className="text-red-600"><strong>Error:</strong> {results.cookieAuth.error}</p>
                )}
              </div>
            </div>

            <div className={`p-4 rounded ${results.tokenAuth?.success ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'} border-2`}>
              <h3 className="text-lg font-semibold mb-2 flex items-center">
                <span className="mr-2">{results.tokenAuth?.success ? '✅' : '❌'}</span>
                Token Authentication
              </h3>
              <div className="space-y-2 text-sm">
                <p><strong>Status:</strong> 
                  <span className={`ml-2 px-2 py-1 rounded text-xs ${results.tokenAuth?.success ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'}`}>
                    {results.tokenAuth?.success ? 'SUCCESS' : 'FAILED'}
                  </span>
                </p>
                {results.tokenAuth?.user && (
                  <>
                    <p><strong>User ID:</strong> <code className="bg-gray-200 px-1 rounded">{results.tokenAuth.user.id}</code></p>
                    <p><strong>Email:</strong> {results.tokenAuth.user.email}</p>
                  </>
                )}
                {results.tokenAuth?.error && (
                  <p className="text-red-600"><strong>Error:</strong> {results.tokenAuth.error}</p>
                )}
              </div>
            </div>
          </div>

          <div className="bg-yellow-50 p-4 rounded border-2 border-yellow-200">
            <h3 className="text-lg font-semibold mb-2">Analysis</h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-center">
                <span className="mr-2">{results.comparison?.bothWork ? '✅' : '❌'}</span>
                <span><strong>Both methods work:</strong> {results.comparison?.bothWork ? 'Yes' : 'No'}</span>
              </div>
              <div className="flex items-center">
                <span className="mr-2">{results.comparison?.onlyCookieWorks ? '✅' : '❌'}</span>
                <span><strong>Only cookie works:</strong> {results.comparison?.onlyCookieWorks ? 'Yes' : 'No'}</span>
              </div>
              <div className="flex items-center">
                <span className="mr-2">{results.comparison?.onlyTokenWorks ? '✅' : '❌'}</span>
                <span><strong>Only token works:</strong> {results.comparison?.onlyTokenWorks ? 'Yes' : 'No'}</span>
              </div>
              <div className="flex items-center">
                <span className="mr-2">{results.comparison?.neitherWorks ? '✅' : '❌'}</span>
                <span><strong>Neither works:</strong> {results.comparison?.neitherWorks ? 'Yes' : 'No'}</span>
              </div>
              <div className="flex items-center">
                <span className="mr-2">{results.comparison?.sameUser ? '✅' : '⚠️'}</span>
                <span><strong>Same user returned:</strong> {results.comparison?.sameUser ? 'Yes' : 'No'}</span>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded">
            <h3 className="text-lg font-semibold mb-2">Cookie Information</h3>
            <div className="space-y-2 text-sm">
              <p><strong>Total cookies sent:</strong> {results.cookies?.count || 0}</p>
              <p><strong>Supabase cookies found:</strong> {results.cookies?.supabaseCookies?.length || 0}</p>
              {results.cookies?.supabaseCookies?.length > 0 ? (
                <div>
                  <p><strong>Supabase cookie names:</strong></p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {results.cookies.supabaseCookies.map((cookie: string, index: number) => (
                      <span key={index} className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs">
                        {cookie.split('=')[0]}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-red-600">⚠️ No Supabase cookies found - this indicates cookies are not being set properly</p>
              )}
            </div>
          </div>

          <details className="bg-gray-50 p-4 rounded">
            <summary className="cursor-pointer font-semibold">Raw Data (Click to expand)</summary>
            <pre className="mt-2 text-xs overflow-auto bg-white p-2 rounded border max-h-96">
              {JSON.stringify(results, null, 2)}
            </pre>
          </details>
        </div>
      )}

      <div className="mt-8 p-4 bg-blue-50 rounded">
        <h3 className="font-semibold mb-2">How to use this test:</h3>
        <ol className="list-decimal list-inside space-y-2 text-sm">
          <li><strong>Check Session:</strong> First, click "Check Current Session" to see if you're logged in</li>
          <li><strong>Login:</strong> If not logged in, click "Login (Test User)" - you'll need to create a test user first</li>
          <li><strong>Basic Tests:</strong> Run the basic authentication tests:
            <ul className="list-disc list-inside ml-4 mt-1 space-y-1">
              <li><strong>authedFetch:</strong> Tests both cookies AND Bearer token (current method)</li>
              <li><strong>regular fetch:</strong> Tests ONLY cookies (what we want to work)</li>
              <li><strong>Bearer token:</strong> Tests ONLY Bearer token (current server method)</li>
            </ul>
          </li>
          <li><strong>Diagnostic Tests:</strong> Run these to identify the root cause:
            <ul className="list-disc list-inside ml-4 mt-1 space-y-1">
              <li><strong>Test Middleware:</strong> Checks if middleware is setting cookies properly</li>
              <li><strong>Test Supabase Config:</strong> Verifies client configuration and session handling</li>
              <li><strong>Test Manual Cookies:</strong> Attempts to manually set cookies (will show limitations)</li>
              <li><strong>Test Direct Auth:</strong> Tests server-side cookie authentication directly</li>
            </ul>
          </li>
          <li><strong>Analyze Results:</strong> Look at the Quick Summary and Analysis sections to understand what's working</li>
          <li><strong>Check Cookies:</strong> Look for Supabase cookies (sb-*) in the Cookie Information section</li>
        </ol>
        
        <div className="mt-4 p-3 bg-yellow-100 rounded">
          <h4 className="font-semibold text-yellow-800 mb-1">Expected Results:</h4>
          <p className="text-sm text-yellow-700">
            Currently, you should see <strong>Token Auth: ✅</strong> and <strong>Cookie Auth: ❌</strong> 
            because the server routes are not using cookie-based authentication yet.
          </p>
        </div>
      </div>
    </div>
  );
}
