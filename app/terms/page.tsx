"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="text-center mb-12">
              <h1 className="text-4xl font-bold mb-4">Terms of Service</h1>
              <p className="text-muted-foreground">Last updated: January 1, 2024</p>
            </div>

            <Card className="bg-card border-border">
              <CardContent className="p-8 prose prose-slate dark:prose-invert max-w-none">
                <div className="space-y-8">
                  <section>
                    <h2 className="text-2xl font-semibold mb-4">1. Acceptance of Terms</h2>
                    <p className="text-muted-foreground leading-relaxed">
                      By accessing and using TVS Cube ("the Service"), you accept and agree to be bound by the terms and
                      provision of this agreement. If you do not agree to abide by the above, please do not use this
                      service.
                    </p>
                  </section>

                  <Separator />

                  <section>
                    <h2 className="text-2xl font-semibold mb-4">2. Description of Service</h2>
                    <p className="text-muted-foreground leading-relaxed mb-4">
                      TVS Cube is a 3D marketplace and configurator platform that allows users to:
                    </p>
                    <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                      <li>Browse and purchase 3D models</li>
                      <li>Customize 3D models using our configurator</li>
                      <li>Upload and sell 3D content (for creators)</li>
                      <li>Participate in community events and competitions</li>
                    </ul>
                  </section>

                  <Separator />

                  <section>
                    <h2 className="text-2xl font-semibold mb-4">3. User Accounts</h2>
                    <p className="text-muted-foreground leading-relaxed mb-4">
                      To access certain features of the Service, you must register for an account. You agree to:
                    </p>
                    <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                      <li>Provide accurate and complete information</li>
                      <li>Maintain the security of your password</li>
                      <li>Accept responsibility for all activities under your account</li>
                      <li>Notify us immediately of any unauthorized use</li>
                    </ul>
                  </section>

                  <Separator />

                  <section>
                    <h2 className="text-2xl font-semibold mb-4">4. Content and Intellectual Property</h2>
                    <p className="text-muted-foreground leading-relaxed mb-4">
                      Users retain ownership of their uploaded content but grant TVS Cube certain rights:
                    </p>
                    <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                      <li>Right to display and distribute content on the platform</li>
                      <li>Right to create derivative works for platform functionality</li>
                      <li>Content must be original or properly licensed</li>
                      <li>Users are responsible for ensuring they have rights to uploaded content</li>
                    </ul>
                  </section>

                  <Separator />

                  <section>
                    <h2 className="text-2xl font-semibold mb-4">5. Licensing and Usage Rights</h2>
                    <p className="text-muted-foreground leading-relaxed mb-4">
                      Different license types are available for 3D models:
                    </p>
                    <div className="space-y-4">
                      <div>
                        <h3 className="font-semibold mb-2">Standard License</h3>
                        <p className="text-muted-foreground">Personal and non-commercial use only</p>
                      </div>
                      <div>
                        <h3 className="font-semibold mb-2">Extended License</h3>
                        <p className="text-muted-foreground">Commercial use permitted with attribution</p>
                      </div>
                      <div>
                        <h3 className="font-semibold mb-2">Exclusive License</h3>
                        <p className="text-muted-foreground">Full commercial rights with no attribution required</p>
                      </div>
                    </div>
                  </section>

                  <Separator />

                  <section>
                    <h2 className="text-2xl font-semibold mb-4">6. Prohibited Uses</h2>
                    <p className="text-muted-foreground leading-relaxed mb-4">You may not use the Service to:</p>
                    <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                      <li>Upload illegal, harmful, or offensive content</li>
                      <li>Infringe on intellectual property rights</li>
                      <li>Distribute malware or harmful code</li>
                      <li>Engage in fraudulent activities</li>
                      <li>Violate any applicable laws or regulations</li>
                    </ul>
                  </section>

                  <Separator />

                  <section>
                    <h2 className="text-2xl font-semibold mb-4">7. Payment and Refunds</h2>
                    <p className="text-muted-foreground leading-relaxed mb-4">Payment terms and refund policies:</p>
                    <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                      <li>All payments are processed securely through our payment partners</li>
                      <li>Refunds are available within 30 days for unused digital content</li>
                      <li>Creator earnings are paid monthly with a 30-day holding period</li>
                      <li>Platform fees apply to all transactions</li>
                    </ul>
                  </section>

                  <Separator />

                  <section>
                    <h2 className="text-2xl font-semibold mb-4">8. Privacy and Data Protection</h2>
                    <p className="text-muted-foreground leading-relaxed">
                      Your privacy is important to us. Please review our Privacy Policy to understand how we collect,
                      use, and protect your information. By using the Service, you consent to our data practices as
                      described in the Privacy Policy.
                    </p>
                  </section>

                  <Separator />

                  <section>
                    <h2 className="text-2xl font-semibold mb-4">9. Limitation of Liability</h2>
                    <p className="text-muted-foreground leading-relaxed">
                      TVS Cube shall not be liable for any indirect, incidental, special, consequential, or punitive
                      damages resulting from your use of the Service. Our total liability shall not exceed the amount
                      paid by you for the Service in the 12 months preceding the claim.
                    </p>
                  </section>

                  <Separator />

                  <section>
                    <h2 className="text-2xl font-semibold mb-4">10. Changes to Terms</h2>
                    <p className="text-muted-foreground leading-relaxed">
                      We reserve the right to modify these terms at any time. We will notify users of significant
                      changes via email or platform notifications. Continued use of the Service after changes
                      constitutes acceptance of the new terms.
                    </p>
                  </section>

                  <Separator />

                  <section>
                    <h2 className="text-2xl font-semibold mb-4">11. Contact Information</h2>
                    <p className="text-muted-foreground leading-relaxed">
                      If you have any questions about these Terms of Service, please contact us at:
                    </p>
                    <div className="mt-4 p-4 bg-muted rounded-lg">
                      <p className="font-medium">TVS Cube Legal Team</p>
                      <p className="text-muted-foreground">Email: legal@tvscube.com</p>
                      <p className="text-muted-foreground">Address: 123 Innovation Drive, San Francisco, CA 94105</p>
                    </div>
                  </section>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
