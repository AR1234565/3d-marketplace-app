"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="text-center mb-12">
              <h1 className="text-4xl font-bold mb-4">Privacy Policy</h1>
              <p className="text-muted-foreground">Last updated: January 1, 2024</p>
            </div>

            <Card className="bg-card border-border">
              <CardContent className="p-8 prose prose-slate dark:prose-invert max-w-none">
                <div className="space-y-8">
                  <section>
                    <h2 className="text-2xl font-semibold mb-4">1. Information We Collect</h2>
                    <p className="text-muted-foreground leading-relaxed mb-4">
                      We collect information you provide directly to us, such as when you create an account, make a
                      purchase, or contact us for support.
                    </p>

                    <h3 className="text-lg font-semibold mb-2">Personal Information</h3>
                    <ul className="list-disc pl-6 space-y-2 text-muted-foreground mb-4">
                      <li>Name and contact information</li>
                      <li>Account credentials</li>
                      <li>Payment information</li>
                      <li>Profile information and preferences</li>
                    </ul>

                    <h3 className="text-lg font-semibold mb-2">Usage Information</h3>
                    <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                      <li>Device and browser information</li>
                      <li>IP address and location data</li>
                      <li>Usage patterns and preferences</li>
                      <li>Interaction with 3D models and configurator</li>
                    </ul>
                  </section>

                  <Separator />

                  <section>
                    <h2 className="text-2xl font-semibold mb-4">2. How We Use Your Information</h2>
                    <p className="text-muted-foreground leading-relaxed mb-4">We use the information we collect to:</p>
                    <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                      <li>Provide and maintain our services</li>
                      <li>Process transactions and send confirmations</li>
                      <li>Personalize your experience</li>
                      <li>Communicate with you about updates and promotions</li>
                      <li>Improve our platform and develop new features</li>
                      <li>Ensure security and prevent fraud</li>
                    </ul>
                  </section>

                  <Separator />

                  <section>
                    <h2 className="text-2xl font-semibold mb-4">3. Information Sharing</h2>
                    <p className="text-muted-foreground leading-relaxed mb-4">
                      We do not sell, trade, or rent your personal information to third parties. We may share
                      information in the following circumstances:
                    </p>
                    <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                      <li>With your consent</li>
                      <li>To comply with legal obligations</li>
                      <li>To protect our rights and safety</li>
                      <li>With service providers who assist our operations</li>
                      <li>In connection with business transfers</li>
                    </ul>
                  </section>

                  <Separator />

                  <section>
                    <h2 className="text-2xl font-semibold mb-4">4. Data Security</h2>
                    <p className="text-muted-foreground leading-relaxed mb-4">
                      We implement appropriate security measures to protect your information:
                    </p>
                    <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                      <li>Encryption of data in transit and at rest</li>
                      <li>Regular security audits and monitoring</li>
                      <li>Access controls and authentication</li>
                      <li>Secure payment processing</li>
                      <li>Employee training on data protection</li>
                    </ul>
                  </section>

                  <Separator />

                  <section>
                    <h2 className="text-2xl font-semibold mb-4">5. Cookies and Tracking</h2>
                    <p className="text-muted-foreground leading-relaxed mb-4">
                      We use cookies and similar technologies to:
                    </p>
                    <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                      <li>Remember your preferences and settings</li>
                      <li>Analyze usage patterns and improve our service</li>
                      <li>Provide personalized content and recommendations</li>
                      <li>Enable social media features</li>
                    </ul>
                    <p className="text-muted-foreground leading-relaxed mt-4">
                      You can control cookie settings through your browser preferences.
                    </p>
                  </section>

                  <Separator />

                  <section>
                    <h2 className="text-2xl font-semibold mb-4">6. Your Rights and Choices</h2>
                    <p className="text-muted-foreground leading-relaxed mb-4">
                      You have the following rights regarding your personal information:
                    </p>
                    <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                      <li>Access and review your information</li>
                      <li>Correct inaccurate information</li>
                      <li>Delete your account and information</li>
                      <li>Export your data</li>
                      <li>Opt out of marketing communications</li>
                      <li>Restrict processing in certain circumstances</li>
                    </ul>
                  </section>

                  <Separator />

                  <section>
                    <h2 className="text-2xl font-semibold mb-4">7. International Data Transfers</h2>
                    <p className="text-muted-foreground leading-relaxed">
                      Your information may be transferred to and processed in countries other than your own. We ensure
                      appropriate safeguards are in place to protect your information in accordance with applicable data
                      protection laws.
                    </p>
                  </section>

                  <Separator />

                  <section>
                    <h2 className="text-2xl font-semibold mb-4">8. Children's Privacy</h2>
                    <p className="text-muted-foreground leading-relaxed">
                      Our service is not intended for children under 13 years of age. We do not knowingly collect
                      personal information from children under 13. If we become aware that we have collected such
                      information, we will take steps to delete it.
                    </p>
                  </section>

                  <Separator />

                  <section>
                    <h2 className="text-2xl font-semibold mb-4">9. Changes to This Policy</h2>
                    <p className="text-muted-foreground leading-relaxed">
                      We may update this Privacy Policy from time to time. We will notify you of any material changes by
                      posting the new policy on this page and updating the "Last updated" date.
                    </p>
                  </section>

                  <Separator />

                  <section>
                    <h2 className="text-2xl font-semibold mb-4">10. Contact Us</h2>
                    <p className="text-muted-foreground leading-relaxed">
                      If you have any questions about this Privacy Policy, please contact us:
                    </p>
                    <div className="mt-4 p-4 bg-muted rounded-lg">
                      <p className="font-medium">TVS Cube Privacy Team</p>
                      <p className="text-muted-foreground">Email: privacy@tvscube.com</p>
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
