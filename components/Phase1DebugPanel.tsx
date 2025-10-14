"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { fetchJSON, isSignedIn } from "@/lib/apiUtils";
import { useAuth } from "@/components/auth-provider";

export function Phase1DebugPanel() {
  const { user } = useAuth();
  const [debugInfo, setDebugInfo] = useState<any>({});
  const [testResults, setTestResults] = useState<string[]>([]);

  const addTestResult = (result: string) => {
    setTestResults(prev => [...prev, `${new Date().toLocaleTimeString()}: ${result}`]);
  };

  const testAuthStatus = () => {
    const signedIn = isSignedIn();
    addTestResult(`Auth Status: ${signedIn ? 'Signed In' : 'Not Signed In'}`);
    addTestResult(`User ID: ${user?.id || 'No user'}`);
  };

  const testFavoritesAPI = async () => {
    try {
      addTestResult("Testing favorites API...");
      const response = await fetchJSON<{ data: any[] }>("/api/favorites");
      addTestResult(`Favorites API: SUCCESS - ${response.data?.length || 0} favorites`);
    } catch (error) {
      addTestResult(`Favorites API: ERROR - ${error}`);
    }
  };

  const testFavoriteToggle = async () => {
    try {
      addTestResult("Testing favorite toggle...");
      // Use a test model ID - you'll need to replace this with an actual model ID
      const testModelId = "test-model-id";
      const response = await fetchJSON(`/api/models/${testModelId}/favorite`, {
        method: "POST"
      });
      addTestResult(`Favorite Toggle: SUCCESS - ${JSON.stringify(response)}`);
    } catch (error) {
      addTestResult(`Favorite Toggle: ERROR - ${error}`);
    }
  };

  const clearResults = () => {
    setTestResults([]);
  };

  useEffect(() => {
    testAuthStatus();
  }, [user]);

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          🔧 Phase 1 Debug Panel
          <Badge variant="outline">Development Only</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Auth Status */}
        <div className="p-3 bg-muted rounded-lg">
          <h3 className="font-semibold mb-2">Authentication Status</h3>
          <div className="text-sm space-y-1">
            <div>Signed In: <Badge variant={isSignedIn() ? "default" : "secondary"}>{isSignedIn() ? "Yes" : "No"}</Badge></div>
            <div>User ID: <code className="text-xs bg-background px-1 rounded">{user?.id || "None"}</code></div>
            <div>Email: <code className="text-xs bg-background px-1 rounded">{user?.email || "None"}</code></div>
          </div>
        </div>

        {/* Test Buttons */}
        <div className="flex gap-2 flex-wrap">
          <Button onClick={testAuthStatus} size="sm" variant="outline">
            Test Auth
          </Button>
          <Button onClick={testFavoritesAPI} size="sm" variant="outline">
            Test Favorites API
          </Button>
          <Button onClick={testFavoriteToggle} size="sm" variant="outline">
            Test Favorite Toggle
          </Button>
          <Button onClick={clearResults} size="sm" variant="destructive">
            Clear Results
          </Button>
        </div>

        {/* Test Results */}
        <div className="p-3 bg-muted rounded-lg">
          <h3 className="font-semibold mb-2">Test Results</h3>
          <div className="text-xs space-y-1 max-h-40 overflow-y-auto">
            {testResults.length === 0 ? (
              <div className="text-muted-foreground">No tests run yet</div>
            ) : (
              testResults.map((result, index) => (
                <div key={index} className="font-mono text-xs">
                  {result}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Quick Instructions */}
        <div className="p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
          <h3 className="font-semibold mb-2 text-blue-900 dark:text-blue-100">Quick Test Instructions</h3>
          <ol className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
            <li>1. Make sure you're signed in</li>
            <li>2. Go to /marketplace</li>
            <li>3. Hover over a model card</li>
            <li>4. Click the heart icon</li>
            <li>5. Check if it turns red and count increases</li>
            <li>6. Go to /dashboard → Favorites tab</li>
            <li>7. Verify the model appears in your favorites</li>
          </ol>
        </div>
      </CardContent>
    </Card>
  );
}

