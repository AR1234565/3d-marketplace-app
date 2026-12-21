"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Mail, Phone, MapPin, Clock, MessageCircle, Send } from "lucide-react"
import { useState } from "react"

export default function ContactPage() {
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState("")
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle")
  const [feedback, setFeedback] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus("sending")
    setFeedback("")

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, lastName, email, subject, message }),
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        // The API reports 503 when this deployment has no mail provider, rather
        // than pretending a message was delivered.
        setStatus("error")
        setFeedback(data.error || "Your message could not be sent. Please try again.")
        return
      }

      setStatus("sent")
      setFeedback("Thanks - your message has been sent. We reply within two business days.")
      setFirstName("")
      setLastName("")
      setEmail("")
      setSubject("")
      setMessage("")
    } catch {
      setStatus("error")
      setFeedback("Network error. Please check your connection and try again.")
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4">
              Contact <span className="text-primary">Us</span>
            </h1>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Have a question or need support? We're here to help you succeed with TVS Cube
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Contact Information */}
            <div className="space-y-6">
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle>Get in Touch</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Mail className="h-5 w-5 text-primary" />
                    <div>
                      <p className="font-medium">Email</p>
                      <p className="text-sm text-muted-foreground">support@tvscube.com</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Phone className="h-5 w-5 text-primary" />
                    <div>
                      <p className="font-medium">Phone</p>
                      <p className="text-sm text-muted-foreground">+1 (555) 123-4567</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <MapPin className="h-5 w-5 text-primary" />
                    <div>
                      <p className="font-medium">Address</p>
                      <p className="text-sm text-muted-foreground">
                        123 Innovation Drive
                        <br />
                        San Francisco, CA 94105
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Clock className="h-5 w-5 text-primary" />
                    <div>
                      <p className="font-medium">Business Hours</p>
                      <p className="text-sm text-muted-foreground">
                        Mon-Fri: 9:00 AM - 6:00 PM PST
                        <br />
                        Sat-Sun: 10:00 AM - 4:00 PM PST
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-primary/10 to-secondary/10 border-primary/20">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <MessageCircle className="h-6 w-6 text-primary" />
                    <h3 className="font-semibold">Live Chat Support</h3>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">
                    Get instant help from our support team during business hours
                  </p>
                  <Button className="w-full bg-gradient-main text-white">Start Live Chat</Button>
                </CardContent>
              </Card>
            </div>

            {/* Contact Form */}
            <div className="lg:col-span-2">
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle>Send us a Message</CardTitle>
                </CardHeader>
                <CardContent>
                  <form className="space-y-6" onSubmit={handleSubmit}>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="firstName">First Name</Label>
                        <Input id="firstName" placeholder="John" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="lastName">Last Name</Label>
                        <Input id="lastName" placeholder="Doe" value={lastName} onChange={(e) => setLastName(e.target.value)} />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input id="email" type="email" placeholder="john@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="subject">Subject</Label>
                      <Select value={subject} onValueChange={setSubject}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a topic" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="general">General Inquiry</SelectItem>
                          <SelectItem value="technical">Technical Support</SelectItem>
                          <SelectItem value="billing">Billing Question</SelectItem>
                          <SelectItem value="creator">Creator Program</SelectItem>
                          <SelectItem value="partnership">Partnership</SelectItem>
                          <SelectItem value="feedback">Feedback</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="message">Message</Label>
                      <Textarea id="message" placeholder="Tell us how we can help you..." className="min-h-[120px]" value={message} onChange={(e) => setMessage(e.target.value)} required minLength={10} />
                    </div>

                    {feedback && (
                      <p
                        role="status"
                        className={
                          status === "sent" ? "text-sm text-primary" : "text-sm text-destructive"
                        }
                      >
                        {feedback}
                      </p>
                    )}

                    <Button
                      type="submit"
                      disabled={status === "sending"}
                      className="w-full bg-gradient-main text-white"
                    >
                      <Send className="h-4 w-4 mr-2" />
                      {status === "sending" ? "Sending..." : "Send Message"}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              {/* FAQ Quick Links */}
              <div className="mt-8">
                <h3 className="text-xl font-semibold mb-4">Quick Help</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card className="bg-card border-border hover:border-primary/50 transition-colors cursor-pointer group">
                    <CardContent className="p-4">
                      <h4 className="font-medium group-hover:text-primary transition-colors mb-2">
                        How to download models?
                      </h4>
                      <p className="text-sm text-muted-foreground">Learn about our download process and file formats</p>
                    </CardContent>
                  </Card>

                  <Card className="bg-card border-border hover:border-primary/50 transition-colors cursor-pointer group">
                    <CardContent className="p-4">
                      <h4 className="font-medium group-hover:text-primary transition-colors mb-2">Creator Program</h4>
                      <p className="text-sm text-muted-foreground">Start selling your 3D models on our platform</p>
                    </CardContent>
                  </Card>

                  <Card className="bg-card border-border hover:border-primary/50 transition-colors cursor-pointer group">
                    <CardContent className="p-4">
                      <h4 className="font-medium group-hover:text-primary transition-colors mb-2">Licensing Options</h4>
                      <p className="text-sm text-muted-foreground">Understand our different license types</p>
                    </CardContent>
                  </Card>

                  <Card className="bg-card border-border hover:border-primary/50 transition-colors cursor-pointer group">
                    <CardContent className="p-4">
                      <h4 className="font-medium group-hover:text-primary transition-colors mb-2">Technical Issues</h4>
                      <p className="text-sm text-muted-foreground">Troubleshoot common problems</p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
