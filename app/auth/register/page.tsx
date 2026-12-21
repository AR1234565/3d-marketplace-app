"use client"

import type React from "react"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Checkbox } from "@/components/ui/checkbox"
import { Eye, EyeOff, Github, Mail, User, Briefcase } from "lucide-react"
import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { authedFetch } from "@/lib/authedFetch"

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    userType: "user" as "user" | "creator",
    displayName: "",
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [agreeToTerms, setAgreeToTerms] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (formData.password !== formData.confirmPassword) {
      alert("Passwords don't match")
      return
    }
    if (!agreeToTerms) {
      alert("Please agree to the terms and conditions")
      return
    }

    setIsLoading(true)

    try {
      const response = await authedFetch("/api/auth/signup", {
        method: "POST",
        jsonBody: {
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          password: formData.password,
          userType: formData.userType,
          displayName: formData.displayName.trim() || undefined, // Only send if not empty
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Registration failed")
      }

      // Registration successful
      alert("Account created successfully! Please sign in.")
      router.push("/auth")
    } catch (error: any) {
      alert(error.message || "Registration failed. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  /**
   * Social sign-in needs OAuth providers configured in Supabase
   * (Authentication -> Providers). Until that exists this is honest about it
   * instead of faking a successful registration and redirecting to /dashboard.
   */
  const handleSocialRegister = (provider: string) => {
    alert(
      `${provider} sign-in is not configured on this deployment yet. Please create an account with email and password.`
    )
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />

      <main className="flex-1 flex items-center justify-center py-12 px-4">
        <div className="w-full max-w-md space-y-8">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="h-12 w-12 mx-auto bg-gradient-main rounded-lg flex items-center justify-center">
              <div className="h-6 w-6 bg-primary-foreground rounded"></div>
            </div>
            <h1 className="text-3xl font-bold">Join TVS Cube</h1>
            <p className="text-muted-foreground">Create your account and start exploring 3D models</p>
          </div>

          <Card className="bg-card border-border glow-primary">
            <CardHeader className="space-y-1">
              <CardTitle className="text-2xl text-center">Create Account</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* User Type Selection */}
              <div className="space-y-3">
                <Label className="text-base font-semibold">Choose your role:</Label>
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant={formData.userType === "user" ? "default" : "outline"}
                    className={`h-auto p-6 flex-col gap-3 transition-all duration-300 ${
                      formData.userType === "user" 
                        ? "bg-gradient-main text-primary-foreground shadow-lg scale-105" 
                        : "bg-transparent border-border hover:border-primary/50 hover:bg-primary/5"
                    }`}
                    onClick={() => handleInputChange("userType", "user")}
                  >
                    <User className="h-8 w-8" />
                    <div className="text-center">
                      <div className="text-sm font-semibold">Buyer</div>
                      <div className="text-xs opacity-80 mt-1">Purchase & download 3D models</div>
                    </div>
                  </Button>
                  <Button
                    type="button"
                    variant={formData.userType === "creator" ? "default" : "outline"}
                    className={`h-auto p-6 flex-col gap-3 transition-all duration-300 ${
                      formData.userType === "creator" 
                        ? "bg-gradient-main text-primary-foreground shadow-lg scale-105" 
                        : "bg-transparent border-border hover:border-primary/50 hover:bg-primary/5"
                    }`}
                    onClick={() => handleInputChange("userType", "creator")}
                  >
                    <Briefcase className="h-8 w-8" />
                    <div className="text-center">
                      <div className="text-sm font-semibold">Creator</div>
                      <div className="text-xs opacity-80 mt-1">Upload & sell 3D models</div>
                    </div>
                  </Button>
                </div>
                <div className="text-xs text-muted-foreground text-center">
                  {formData.userType === "user" 
                    ? "💡 Perfect for individuals looking to purchase 3D models for personal or commercial use"
                    : "💡 Ideal for 3D artists, designers, and developers who want to monetize their creations"
                  }
                </div>
              </div>

              {/* Social Registration */}
              <div className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full bg-transparent border-border hover:bg-muted"
                  disabled
                  title="Not configured on this deployment"
                  onClick={() => handleSocialRegister("Google")}
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Continue with Google
                </Button>
                <Button
                  variant="outline"
                  className="w-full bg-transparent border-border hover:bg-muted"
                  disabled
                  title="Not configured on this deployment"
                  onClick={() => handleSocialRegister("GitHub")}
                >
                  <Github className="h-4 w-4 mr-2" />
                  Continue with GitHub
                </Button>
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <Separator className="w-full" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">Or register with email</span>
                </div>
              </div>

              {/* Registration Form */}
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First Name</Label>
                    <Input
                      id="firstName"
                      type="text"
                      placeholder="John"
                      value={formData.firstName}
                      onChange={(e) => handleInputChange("firstName", e.target.value)}
                      required
                      className="bg-input border-border focus:ring-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input
                      id="lastName"
                      type="text"
                      placeholder="Doe"
                      value={formData.lastName}
                      onChange={(e) => handleInputChange("lastName", e.target.value)}
                      required
                      className="bg-input border-border focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="john@example.com"
                    value={formData.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                    required
                    className="bg-input border-border focus:ring-primary"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="displayName">
                    Display Name <span className="text-muted-foreground text-xs">(Optional)</span>
                  </Label>
                  <Input
                    id="displayName"
                    type="text"
                    placeholder="How others will see you"
                    value={formData.displayName}
                    onChange={(e) => handleInputChange("displayName", e.target.value)}
                    className="bg-input border-border focus:ring-primary"
                    maxLength={50}
                  />
                  <p className="text-xs text-muted-foreground">
                    Choose a unique name that will appear on your comments and reviews. You can set this later if you skip it.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Create a strong password"
                      value={formData.password}
                      onChange={(e) => handleInputChange("password", e.target.value)}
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

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm Password</Label>
                  <div className="relative">
                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Confirm your password"
                      value={formData.confirmPassword}
                      onChange={(e) => handleInputChange("confirmPassword", e.target.value)}
                      required
                      className="bg-input border-border focus:ring-primary pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>

                <div className="flex items-start space-x-2">
                  <Checkbox
                    id="terms"
                    checked={agreeToTerms}
                    onCheckedChange={(checked) => setAgreeToTerms(checked as boolean)}
                    className="mt-1"
                  />
                  <Label htmlFor="terms" className="text-sm font-normal cursor-pointer leading-relaxed">
                    I agree to the{" "}
                    <Link href="/terms" className="text-primary hover:underline">
                      Terms of Service
                    </Link>{" "}
                    and{" "}
                    <Link href="/privacy" className="text-primary hover:underline">
                      Privacy Policy
                    </Link>
                  </Label>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-gradient-main text-primary-foreground glow-hover"
                  disabled={isLoading}
                >
                  {isLoading ? "Creating account..." : "Create Account"}
                </Button>
              </form>

              <div className="text-center text-sm">
                <span className="text-muted-foreground">Already have an account? </span>
                <Link href="/auth" className="text-primary hover:underline font-medium">
                  Sign in
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  )
}
