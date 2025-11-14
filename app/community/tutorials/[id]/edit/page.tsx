"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { X, Loader2 } from "lucide-react"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { authedFetch } from "@/lib/authedFetch"
import { useTutorial } from "@/lib/hooks/useCommunity"

export default function EditTutorialPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { tutorial, loading: tutorialLoading, error: tutorialError } = useTutorial(params.id);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    tutorial_type: "text",
    difficulty: "",
    thumbnail_url: "",
    estimated_duration_minutes: "",
    status: "draft",
    tags: [] as string[],
  });
  const [tagInput, setTagInput] = useState("");

  const tutorialTypes = [
    { value: "text", label: "Text" },
    { value: "video", label: "Video" },
    { value: "hybrid", label: "Hybrid" },
  ];

  const difficulties = [
    { value: "beginner", label: "Beginner" },
    { value: "intermediate", label: "Intermediate" },
    { value: "advanced", label: "Advanced" },
  ];

  // Load tutorial data
  useEffect(() => {
    if (tutorial) {
      setFormData({
        title: tutorial.title,
        description: tutorial.description || "",
        tutorial_type: tutorial.tutorial_type,
        difficulty: tutorial.difficulty || "",
        thumbnail_url: tutorial.thumbnail_url || "",
        estimated_duration_minutes: tutorial.estimated_duration_minutes?.toString() || "",
        status: tutorial.status,
        tags: tutorial.tags || [],
      });
    }
  }, [tutorial]);

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setError("");
  };

  const handleAddTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !formData.tags.includes(tag) && formData.tags.length < 10) {
      setFormData((prev) => ({ ...prev, tags: [...prev.tags, tag] }));
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((tag) => tag !== tagToRemove),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!formData.title.trim() || !formData.description.trim()) {
      setError("Please fill in title and description");
      return;
    }

    setIsLoading(true);

    try {
      const response = await authedFetch(`/api/community/tutorials/${params.id}`, {
        method: "PATCH",
        jsonBody: {
          title: formData.title.trim(),
          description: formData.description.trim(),
          tutorial_type: formData.tutorial_type,
          difficulty: formData.difficulty || null,
          thumbnail_url: formData.thumbnail_url.trim() || null,
          estimated_duration_minutes: formData.estimated_duration_minutes
            ? parseInt(formData.estimated_duration_minutes)
            : null,
          status: formData.status,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update tutorial");
      }

      // Update tags
      const currentTags = tutorial?.tags || [];
      const tagsToAdd = formData.tags.filter(tag => !currentTags.includes(tag));
      const tagsToRemove = currentTags.filter(tag => !formData.tags.includes(tag));

      for (const tag of tagsToAdd) {
        await authedFetch(`/api/community/tutorials/${params.id}/tags`, {
          method: "POST",
          jsonBody: { tag },
        });
      }

      for (const tag of tagsToRemove) {
        await authedFetch(`/api/community/tutorials/${params.id}/tags?tag=${encodeURIComponent(tag)}`, {
          method: "DELETE",
        });
      }

      router.push(`/community/tutorials/${params.id}`);
    } catch (err: any) {
      setError(err.message || "Failed to update tutorial. Please try again.");
      setIsLoading(false);
    }
  };

  if (tutorialLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </main>
        <Footer />
      </div>
    );
  }

  if (tutorialError || !tutorial) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-2">Tutorial not found</h1>
            <p className="text-muted-foreground mb-4">{tutorialError || "The tutorial you are looking for does not exist."}</p>
            <Link href="/community">
              <Button>Back to Community</Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!tutorial.is_author) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
            <p className="text-muted-foreground mb-4">You don't have permission to edit this tutorial.</p>
            <Link href={`/community/tutorials/${params.id}`}>
              <Button>Back to Tutorial</Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-8 max-w-3xl">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
            <Link href="/community" className="hover:text-primary">
              Community
            </Link>
            <span>/</span>
            <Link href={`/community/tutorials/${params.id}`} className="hover:text-primary">
              Tutorial
            </Link>
            <span>/</span>
            <span>Edit</span>
          </div>

          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Edit Tutorial</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {error && (
                  <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm">
                    {error}
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    placeholder="Enter a clear tutorial title..."
                    value={formData.title}
                    onChange={(e) => handleInputChange("title", e.target.value)}
                    required
                    maxLength={200}
                    className="bg-input border-border"
                    disabled={isLoading}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe what this tutorial covers..."
                    value={formData.description}
                    onChange={(e) => handleInputChange("description", e.target.value)}
                    required
                    minLength={10}
                    maxLength={5000}
                    className="min-h-[120px] bg-input border-border"
                    disabled={isLoading}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="tutorial_type">Type *</Label>
                    <Select
                      value={formData.tutorial_type}
                      onValueChange={(value) => handleInputChange("tutorial_type", value)}
                      disabled={isLoading}
                    >
                      <SelectTrigger className="bg-input border-border">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {tutorialTypes.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="difficulty">Difficulty (optional)</Label>
                    <Select
                      value={formData.difficulty}
                      onValueChange={(value) => handleInputChange("difficulty", value)}
                      disabled={isLoading}
                    >
                      <SelectTrigger className="bg-input border-border">
                        <SelectValue placeholder="Select difficulty" />
                      </SelectTrigger>
                      <SelectContent>
                        {difficulties.map((diff) => (
                          <SelectItem key={diff.value} value={diff.value}>
                            {diff.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="status">Status *</Label>
                    <Select
                      value={formData.status}
                      onValueChange={(value) => handleInputChange("status", value)}
                      disabled={isLoading}
                    >
                      <SelectTrigger className="bg-input border-border">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="published">Published</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="thumbnail_url">Thumbnail URL (optional)</Label>
                    <Input
                      id="thumbnail_url"
                      type="url"
                      placeholder="https://example.com/image.jpg"
                      value={formData.thumbnail_url}
                      onChange={(e) => handleInputChange("thumbnail_url", e.target.value)}
                      className="bg-input border-border"
                      disabled={isLoading}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="estimated_duration_minutes">Duration (minutes, optional)</Label>
                    <Input
                      id="estimated_duration_minutes"
                      type="number"
                      placeholder="45"
                      value={formData.estimated_duration_minutes}
                      onChange={(e) => handleInputChange("estimated_duration_minutes", e.target.value)}
                      min="1"
                      className="bg-input border-border"
                      disabled={isLoading}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tags">Tags (optional, max 10)</Label>
                  <div className="flex gap-2">
                    <Input
                      id="tags"
                      placeholder="Add a tag..."
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddTag();
                        }
                      }}
                      className="bg-input border-border"
                      disabled={isLoading || formData.tags.length >= 10}
                    />
                    <Button
                      type="button"
                      onClick={handleAddTag}
                      disabled={isLoading || formData.tags.length >= 10 || !tagInput.trim()}
                      variant="outline"
                    >
                      Add
                    </Button>
                  </div>
                  {formData.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {formData.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                          #{tag}
                          <button
                            type="button"
                            onClick={() => handleRemoveTag(tag)}
                            className="ml-1 hover:text-destructive"
                            disabled={isLoading}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-4 pt-4">
                  <Link href={`/community/tutorials/${params.id}`}>
                    <Button type="button" variant="outline" disabled={isLoading}>
                      Cancel
                    </Button>
                  </Link>
                  <Button
                    type="submit"
                    className="bg-gradient-main text-primary-foreground glow-hover"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      "Update Tutorial"
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
}

