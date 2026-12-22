"use client";
import { useState, useEffect } from "react";
import { supabaseClient } from "@/lib/supabaseClient";
import { DemoLoginPanel } from "@/components/DemoLoginPanel";
import { useAuth } from "@/components/auth-provider";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Eye, EyeOff, Mail, Github } from "lucide-react";
import Link from "next/link";

type AuthMode = "signin" | "magic";

export default function AuthPage() {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();

  // Handle hydration
  useEffect(() => {
    setIsHydrated(true);
  }, []);

  // Prevent hydration mismatches by not rendering user-specific content until hydrated
  if (!isHydrated || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center space-y-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="text-muted-foreground">Loading...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center space-y-4">
            <h1 className="text-2xl font-bold">You're signed in</h1>
            <p className="text-muted-foreground">Welcome back, {user.firstName || user.email?.split('@')[0] || 'User'}!</p>
            <Button onClick={() => router.push("/")} className="w-full">
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMsg("");
    setIsLoading(true);

    try {
      const { error } = await supabaseClient.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setError(error.message);
      } else {
        router.push("/dashboard");
      }
    } catch (err: any) {
      setError(err.message || "Sign in failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = () => {
    router.push("/signup");
  };

  const sendMagicLink = async () => {
    setMsg("Sending magic link…");
    setError("");
    setIsLoading(true);
    
    try {
      const { error } = await supabaseClient.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`
        }
      });
      
      if (error) {
        setError(error.message);
      } else {
        setMsg("Check your email for the magic link!");
      }
    } catch (err: any) {
      setError(err.message || "Failed to send magic link");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="h-12 w-12 mx-auto bg-gradient-main rounded-lg flex items-center justify-center">
            <div className="h-6 w-6 bg-primary-foreground rounded"></div>
          </div>
          <h1 className="text-3xl font-bold">Welcome Back</h1>
          <p className="text-muted-foreground">Sign in to your TVS Cube account</p>
        </div>

        <Card className="bg-card border-border glow-primary">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">
              {mode === "signin" ? "Sign In" : "Magic Link"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Mode Toggle */}
            <div className="flex space-x-2">
              <Button
                variant={mode === "signin" ? "default" : "outline"}
                onClick={() => setMode("signin")}
                className="flex-1"
              >
                Sign In
              </Button>
              <Button
                variant={mode === "magic" ? "default" : "outline"}
                onClick={() => setMode("magic")}
                className="flex-1"
              >
                Magic Link
              </Button>
            </div>

            {/* Error/Success Messages */}
            {error && (
              <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm">
                {error}
              </div>
            )}
            {msg && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
                {msg}
              </div>
            )}

            <DemoLoginPanel />

            {mode === "magic" ? (
              /* Magic Link Form */
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="magic-email">Email</Label>
                  <Input
                    id="magic-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="bg-input border-border focus:ring-primary"
                  />
                </div>
                <Button
                  onClick={sendMagicLink}
                  className="w-full bg-gradient-main text-primary-foreground glow-hover"
                  disabled={!email || isLoading}
                >
                  {isLoading ? "Sending..." : "Send Magic Link"}
                </Button>
              </div>
            ) : (
              /* Email/Password Form */
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="bg-input border-border focus:ring-primary"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="bg-input border-border focus:ring-primary pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>


                <Button
                  type="submit"
                  className="w-full bg-gradient-main text-primary-foreground glow-hover"
                  disabled={isLoading}
                >
                  {isLoading ? "Signing in..." : "Sign In"}
                </Button>
              </form>
            )}

            <div className="text-center text-sm space-y-2">
              <div>
                <span className="text-muted-foreground">Don't have an account? </span>
                <button onClick={handleSignUp} className="text-primary hover:underline font-medium">
                  Sign up
                </button>
              </div>
              <div>
                <Link href="/auth/forgot" className="text-primary hover:underline font-medium">
                  Forgot password?
                </Link>
              </div>
              {mode === "magic" && (
                <div>
                  <span className="text-muted-foreground">Prefer password? </span>
                  <button onClick={() => setMode("signin")} className="text-primary hover:underline font-medium">
                    Sign in with password
                  </button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
