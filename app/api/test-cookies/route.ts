import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

export const dynamic = "force-dynamic";

/**
 * Test endpoint to verify cookie-based authentication
 * This endpoint tests both cookie-based and token-based auth side by side
 */
export async function GET(req: NextRequest) {
  try {
    const results = {
      timestamp: new Date().toISOString(),
      cookieAuth: null as any,
      tokenAuth: null as any,
      cookies: {} as any,
      headers: {} as any,
      comparison: {} as any
    };

    // 1. Test Cookie-based Authentication (NEW METHOD)
    try {
      const cookieStore = cookies();
      const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
      
      const { data: cookieData, error: cookieError } = await supabase.auth.getUser();
      
      results.cookieAuth = {
        success: !cookieError && !!cookieData.user,
        user: cookieData.user ? {
          id: cookieData.user.id,
          email: cookieData.user.email,
          created_at: cookieData.user.created_at
        } : null,
        error: cookieError?.message || null,
        method: 'createRouteHandlerClient with cookies'
      };
    } catch (error: any) {
      results.cookieAuth = {
        success: false,
        user: null,
        error: error.message,
        method: 'createRouteHandlerClient with cookies'
      };
    }

    // 2. Test Token-based Authentication (current method)
    try {
      const auth = req.headers.get("authorization") || "";
      const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
      
      if (token) {
        const { createClient } = await import("@supabase/supabase-js");
        const supabase = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          {
            global: { headers: { Authorization: `Bearer ${token}` } },
            auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
          }
        );

        const { data: tokenData, error: tokenError } = await supabase.auth.getUser();
        
        results.tokenAuth = {
          success: !tokenError && !!tokenData.user,
          user: tokenData.user ? {
            id: tokenData.user.id,
            email: tokenData.user.email,
            created_at: tokenData.user.created_at
          } : null,
          error: tokenError?.message || null
        };
      } else {
        results.tokenAuth = {
          success: false,
          user: null,
          error: "No Bearer token found in Authorization header"
        };
      }
    } catch (error: any) {
      results.tokenAuth = {
        success: false,
        user: null,
        error: error.message
      };
    }

    // 3. Extract and analyze cookies
    const cookieHeader = req.headers.get("cookie") || "";
    const cookieArray = cookieHeader.split(';').map(c => c.trim()).filter(c => c);
    
    results.cookies = {
      raw: cookieHeader,
      parsed: cookieArray.reduce((acc, cookie) => {
        const [key, value] = cookie.split('=');
        if (key && value) {
          acc[key] = value;
        }
        return acc;
      }, {} as Record<string, string>),
      supabaseCookies: cookieArray.filter(c => c.startsWith('sb-')),
      count: cookieArray.length
    };

    // 4. Extract relevant headers
    results.headers = {
      authorization: req.headers.get("authorization"),
      cookie: req.headers.get("cookie"),
      userAgent: req.headers.get("user-agent"),
      origin: req.headers.get("origin"),
      referer: req.headers.get("referer")
    };

    // 5. Compare both methods
    results.comparison = {
      bothWork: results.cookieAuth.success && results.tokenAuth.success,
      onlyCookieWorks: results.cookieAuth.success && !results.tokenAuth.success,
      onlyTokenWorks: !results.cookieAuth.success && results.tokenAuth.success,
      neitherWorks: !results.cookieAuth.success && !results.tokenAuth.success,
      sameUser: results.cookieAuth.success && results.tokenAuth.success && 
                results.cookieAuth.user?.id === results.tokenAuth.user?.id,
      cookieUser: results.cookieAuth.user?.id || null,
      tokenUser: results.tokenAuth.user?.id || null
    };

    return NextResponse.json(results, { status: 200 });

  } catch (error: any) {
    return NextResponse.json({
      error: "Test failed",
      message: error.message,
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}

/**
 * Test endpoint for POST requests (to test direct Supabase auth)
 */
export async function POST(req: NextRequest) {
  try {
    const results = {
      timestamp: new Date().toISOString(),
      method: 'POST',
      cookieAuth: null as any,
      cookies: {} as any,
      headers: {} as any,
      directAuthTest: {} as any
    };

    // Test direct cookie-based authentication
    try {
      const cookieStore = cookies();
      const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
      
      const { data: cookieData, error: cookieError } = await supabase.auth.getUser();
      
      results.cookieAuth = {
        success: !cookieError && !!cookieData.user,
        user: cookieData.user ? {
          id: cookieData.user.id,
          email: cookieData.user.email,
          created_at: cookieData.user.created_at
        } : null,
        error: cookieError?.message || null
      };

      // Test session retrieval
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      
      results.directAuthTest = {
        sessionSuccess: !sessionError && !!sessionData.session,
        session: sessionData.session ? {
          hasAccessToken: !!sessionData.session.access_token,
          hasRefreshToken: !!sessionData.session.refresh_token,
          expiresAt: sessionData.session.expires_at,
          tokenType: sessionData.session.token_type
        } : null,
        sessionError: sessionError?.message || null
      };
    } catch (error: any) {
      results.cookieAuth = {
        success: false,
        user: null,
        error: error.message
      };
      results.directAuthTest = {
        sessionSuccess: false,
        session: null,
        sessionError: error.message
      };
    }

    // Extract and analyze cookies
    const cookieHeader = req.headers.get("cookie") || "";
    const cookieArray = cookieHeader.split(';').map(c => c.trim()).filter(c => c);
    
    results.cookies = {
      raw: cookieHeader,
      parsed: cookieArray.reduce((acc, cookie) => {
        const [key, value] = cookie.split('=');
        if (key && value) {
          acc[key] = value;
        }
        return acc;
      }, {} as Record<string, string>),
      supabaseCookies: cookieArray.filter(c => c.startsWith('sb-')),
      count: cookieArray.length
    };

    // Extract relevant headers
    results.headers = {
      authorization: req.headers.get("authorization"),
      cookie: req.headers.get("cookie"),
      userAgent: req.headers.get("user-agent"),
      origin: req.headers.get("origin"),
      referer: req.headers.get("referer")
    };

    return NextResponse.json(results, { status: 200 });

  } catch (error: any) {
    return NextResponse.json({
      error: "POST test failed",
      message: error.message,
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}
