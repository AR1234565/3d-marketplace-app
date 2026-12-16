"use client";

import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Star, Eye, Download, Edit, Trash2, Plus, Upload, X, Check, Globe, EyeOff } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { authedFetch } from "@/lib/authedFetch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { isValidModelFile, isValidThumbnailFile, FILE_SIZE_LIMITS_MB } from "@/lib/file-types";
import { ModelEditModal } from "@/components/model-edit-modal";

// Type for model data from API
import { Model } from "@/lib/types";

export default function MyModelsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [models, setModels] = useState<Model[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  // Edit modal states
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingModel, setEditingModel] = useState<Model | null>(null);
  
  // Upload form states
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState("");
  const [uploadError, setUploadError] = useState("");
  
  // Form data
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [tags, setTags] = useState("");
  const [polygonCount, setPolygonCount] = useState("");
  
  // File states
  const [modelFile, setModelFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [modelFileName, setModelFileName] = useState("");
  const [thumbnailFileName, setThumbnailFileName] = useState("");
  
  // Drag and drop states
  const [isDragOver, setIsDragOver] = useState(false);
  const [dragOverType, setDragOverType] = useState<"model" | "thumbnail" | null>(null);
  
  // File refs
  const modelInputRef = useRef<HTMLInputElement>(null);
  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);
  
  // File size limits (in bytes)
  const MODEL_SIZE_LIMIT = 50 * 1024 * 1024; // 50 MB
  const THUMBNAIL_SIZE_LIMIT = 5 * 1024 * 1024; // 5 MB

  // Fetch user's models from API
  useEffect(() => {
    const fetchMyModels = async () => {
      try {
        setLoading(true);
        const response = await authedFetch("/api/models?scope=mine", { cache: "no-store" });
        const data = await response.json();
        
        if (data.error) {
          setError(data.error);
        } else {
          setModels(data.data || []);
        }
      } catch (err) {
        setError("Failed to load your models");
      } finally {
        setLoading(false);
      }
    };

    if (!authLoading) {
      fetchMyModels();
    }
  }, [authLoading]);

  // Handle publish/unpublish model
  const handleTogglePublish = async (modelId: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === 'LIVE' ? 'DRAFT' : 'LIVE';
      const endpoint = newStatus === 'LIVE' ? 'publish' : 'unpublish';
      
      const response = await authedFetch(`/api/models/${modelId}/${endpoint}`, {
        method: "POST",
      });
      
      const data = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }
      
      // Update the model status in the local state
      setModels(models.map(model => 
        model.id === modelId 
          ? { ...model, status: newStatus }
          : model
      ));
      
    } catch (err: any) {
      console.error('Failed to toggle publish status:', err);
      setError(err.message || "Failed to update model status");
    }
  };

  // File selection handlers
  const handleModelFileSelect = () => {
    modelInputRef.current?.click();
  };

  const handleThumbnailFileSelect = () => {
    thumbnailInputRef.current?.click();
  };

  const validateFile = (file: File, type: "model" | "thumbnail") => {
    const validation = type === "model" ? isValidModelFile(file) : isValidThumbnailFile(file);
    if (!validation.valid) {
      throw new Error(validation.error!);
    }
  };

  const handleModelFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        validateFile(file, "model");
        setModelFile(file);
        setModelFileName(file.name);
        setUploadError("");
      } catch (error: any) {
        setUploadError(error.message);
        setModelFile(null);
        setModelFileName("");
        if (modelInputRef.current) modelInputRef.current.value = "";
      }
    }
  };

  const handleThumbnailFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        validateFile(file, "thumbnail");
        setThumbnailFile(file);
        setThumbnailFileName(file.name);
        setUploadError("");
      } catch (error: any) {
        setUploadError(error.message);
        setThumbnailFile(null);
        setThumbnailFileName("");
        if (thumbnailInputRef.current) thumbnailInputRef.current.value = "";
      }
    }
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    setDragOverType(null);
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    setDragOverType(null);

    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    const file = files[0];
    const fileType = file.type;
    
    // Determine if it's a model or thumbnail based on file type
    if (fileType.startsWith('image/')) {
      // Image file - assign to thumbnail
      try {
        validateFile(file, "thumbnail");
        setThumbnailFile(file);
        setThumbnailFileName(file.name);
        setUploadError("");
      } catch (error: any) {
        setUploadError(error.message);
      }
    } else {
      // Assume it's a model file
      try {
        validateFile(file, "model");
        setModelFile(file);
        setModelFileName(file.name);
        setUploadError("");
      } catch (error: any) {
        setUploadError(error.message);
      }
    }
  };

  const clearUploadForm = () => {
    setTitle("");
    setDescription("");
    setPrice("");
    setCurrency("USD");
    setTags("");
    setPolygonCount("");
    setModelFile(null);
    setThumbnailFile(null);
    setModelFileName("");
    setThumbnailFileName("");
    setUploadError("");
    setUploadSuccess("");
    setIsDragOver(false);
    setDragOverType(null);
    if (modelInputRef.current) modelInputRef.current.value = "";
    if (thumbnailInputRef.current) thumbnailInputRef.current.value = "";
  };

  const handleUpload = async () => {
    if (!modelFile || !title.trim()) {
      setUploadError("Please select a model file and enter a title");
      return;
    }

    // Check authentication
    if (!user) {
      setUploadError("You must be logged in to upload models");
      return;
    }

    // Prevent double-submit
    if (uploading) {
      return;
    }

    setUploading(true);
    setUploadError("");
    setUploadSuccess("");

    // Populated once the model row exists, so a failure anywhere after that point
    // can clean up: delete whatever was uploaded to storage and the DRAFT row itself,
    // instead of leaving an orphaned file with nothing pointing to it.
    let createdModelId: string | null = null;
    const uploadedStoragePaths: string[] = [];

    const cleanupFailedUpload = async () => {
      if (!createdModelId) return; // nothing was created yet — nothing to clean up
      try {
        await authedFetch(`/api/models/${createdModelId}`, {
          method: "DELETE",
          jsonBody: { storagePaths: uploadedStoragePaths },
        });
      } catch {
        // Best-effort: the failed-upload error is what the user needs to see, not this.
      }
    };

    try {
      // Step 1: Create the model row first so every later step (storage paths,
      // model_files, cleanup) can key off its real ID — no more client-generated
      // UUID that never matched what the database assigned.
      const modelPayload = {
        title: title.trim(),
        description: description.trim() || "",
        price_cents: parseInt(String(Math.round((parseFloat(price) || 0) * 100))), // Ensure integer
      };

      const modelCreateResponse = await authedFetch("/api/models", {
        method: "POST",
        jsonBody: modelPayload,
      });

      const modelCreateData = await modelCreateResponse.json();
      if (modelCreateData.error) {
        throw new Error(modelCreateData.error);
      }

      createdModelId = modelCreateData.id;

      // Step 2: Upload model file under the real model ID
      const modelFormData = new FormData();
      modelFormData.append("file", modelFile);

      const modelResponse = await authedFetch("/api/upload", {
        method: "POST",
        headers: {
          "x-model-id": createdModelId as string,
          "x-filename": modelFile.name,
        },
        body: modelFormData,
      });

      const modelData = await modelResponse.json();
      if (modelData.error) {
        throw new Error(modelData.error);
      }

      const { file_url: fileUrl, format, size_mb: modelSizeMB } = modelData;
      uploadedStoragePaths.push(fileUrl);

      // Step 3: Upload thumbnail (optional) under the same model ID
      let thumbnailData = null;
      if (thumbnailFile) {
        const thumbnailFormData = new FormData();
        thumbnailFormData.append("file", thumbnailFile);

        const thumbnailResponse = await authedFetch("/api/upload/thumbnail", {
          method: "POST",
          headers: {
            "x-model-id": createdModelId as string,
            "x-filename": thumbnailFile.name,
          },
          body: thumbnailFormData,
        });

        thumbnailData = await thumbnailResponse.json();
        if (thumbnailData.error) {
          throw new Error(thumbnailData.error);
        }
        uploadedStoragePaths.push(thumbnailData.thumbnail_url);
      }

      // Step 4: Link the uploaded files to the model
      const files = [
        {
          file_type: "original",
          file_url: fileUrl,
          format,
          size_mb: modelSizeMB
        }
      ];

      if (thumbnailData) {
        files.push({
          file_type: "thumbnail",
          file_url: thumbnailData.thumbnail_url,
          format: "image",
          size_mb: thumbnailData.size_mb
        });
      }

      const modelFilesResponse = await authedFetch("/api/models/" + createdModelId + "/files", {
        method: "POST",
        jsonBody: { model_id: createdModelId, files },
      });

      const modelFilesData = await modelFilesResponse.json();
      if (modelFilesData.error) {
        throw new Error(modelFilesData.error);
      }

      // Step 5: Publish the model to make it visible in marketplace. A failure here
      // doesn't need cleanup — files are correctly linked, just still in DRAFT,
      // and the creator can publish manually.
      const publishResponse = await authedFetch("/api/models/" + createdModelId + "/publish", {
        method: "POST",
      });

      const publishData = await publishResponse.json();
      if (publishData.error) {
        setUploadSuccess("Model uploaded successfully! (Note: Model is in DRAFT status - you can publish it manually)");
      } else {
        setUploadSuccess("Model uploaded and published successfully!");
      }

      // Clear form
      clearUploadForm();

      // Refresh models list
      const refreshResponse = await authedFetch("/api/models?scope=mine", { cache: "no-store" });
      const refreshData = await refreshResponse.json();
      if (refreshData.data) {
        setModels(refreshData.data);
      }

    } catch (err: any) {
      let errorMessage = err.message || "Upload failed";

      // Handle specific Supabase Storage errors
      if (errorMessage.includes("exceeded the maximum allowed size")) {
        errorMessage = "This file is larger than the current storage limit (50 MB). Please compress or upload a smaller file. We can enable large/resumable uploads later.";
      }

      setUploadError(errorMessage);
      await cleanupFailedUpload();
    } finally {
      setUploading(false);
    }
  };

  if (authLoading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  
  if (!user) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-4">
            <h1 className="text-2xl font-bold">Please sign in</h1>
            <p className="text-muted-foreground">You need to be signed in to view your models.</p>
            <Link href="/auth">
              <Button>Sign In</Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!["CREATOR", "SUPER"].includes(user.role)) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-4">
            <h1 className="text-2xl font-bold">Creator Access Required</h1>
            <p className="text-muted-foreground">You need CREATOR or SUPER role to view your models.</p>
            <Link href="/auth">
              <Button>Sign In</Button>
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
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold">My Models</h1>
              <p className="text-muted-foreground">Manage your 3D model uploads</p>
            </div>
            <Button 
              onClick={() => setShowUploadForm(!showUploadForm)}
              className="bg-gradient-main text-primary-foreground glow-hover"
            >
              <Plus className="h-4 w-4 mr-2" />
              {showUploadForm ? "Hide Upload Form" : "Upload New Model"}
            </Button>
          </div>

          {/* Upload Form */}
          {showUploadForm && (
            <Card className="mb-8 bg-card border-border glow-primary">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Upload New Model</span>
                  <Button variant="ghost" size="sm" onClick={clearUploadForm}>
                    <X className="h-4 w-4" />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Drag and Drop Zone */}
                <div 
                  ref={dropZoneRef}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDragEnter={handleDragEnter}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                    isDragOver 
                      ? 'border-primary bg-primary/5' 
                      : 'border-border hover:border-primary/50'
                  }`}
                >
                  <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground mb-4">
                    Drag and drop files here, or click the buttons below
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Models: .glb, .gltf, .obj, .fbx, .zip (max {FILE_SIZE_LIMITS_MB.MODEL_MAX_SIZE_MB}MB) • Images: .png, .jpg, .jpeg, .webp (max {FILE_SIZE_LIMITS_MB.THUMBNAIL_MAX_SIZE_MB}MB)
                  </p>
                </div>

                {/* File Selection */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Model File *</Label>
                    <div className="flex items-center gap-2">
                      <Button
                        onClick={handleModelFileSelect}
                        variant="outline"
                        disabled={uploading}
                        className="flex-1"
                      >
                        <Upload className="h-4 w-4 mr-2" />
                        Choose Model File
                      </Button>
                      {modelFileName && (
                        <span className="text-sm text-muted-foreground truncate">
                          {modelFileName}
                        </span>
                      )}
                    </div>
                    <input
                      ref={modelInputRef}
                      type="file"
                      accept=".glb,.gltf,.obj,.fbx,.zip"
                      onChange={handleModelFileChange}
                      className="hidden"
                    />
                    <p className="text-xs text-muted-foreground">Max 50MB</p>
                  </div>

                  <div className="space-y-2">
                    <Label>Thumbnail (Optional)</Label>
                    <div className="flex items-center gap-2">
                      <Button
                        onClick={handleThumbnailFileSelect}
                        variant="outline"
                        disabled={uploading}
                        className="flex-1"
                      >
                        <Upload className="h-4 w-4 mr-2" />
                        Choose Thumbnail
                      </Button>
                      {thumbnailFileName && (
                        <span className="text-sm text-muted-foreground truncate">
                          {thumbnailFileName}
                        </span>
                      )}
                    </div>
                    <input
                      ref={thumbnailInputRef}
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp"
                      onChange={handleThumbnailFileChange}
                      className="hidden"
                    />
                    <p className="text-xs text-muted-foreground">Max 5MB</p>
                  </div>
                </div>

                {/* Model Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Title *</Label>
                    <Input
                      id="title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Enter model title"
                      disabled={uploading}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="price">Price</Label>
                    <div className="flex gap-2">
                      <Input
                        id="price"
                        type="number"
                        min="0"
                        step="0.01"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder="0.00"
                        disabled={uploading}
                        className="flex-1"
                      />
                      <select
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value)}
                        disabled={uploading}
                        className="px-3 py-2 border border-border rounded-md bg-input"
                      >
                        <option value="USD">USD</option>
                        <option value="EUR">EUR</option>
                        <option value="GBP">GBP</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Visibility Note */}
                <div className="p-3 bg-muted/50 border border-border rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    <strong>Note:</strong> All uploaded models are currently public. Visibility controls coming soon.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe your model..."
                    disabled={uploading}
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="tags">Tags</Label>
                    <Input
                      id="tags"
                      value={tags}
                      onChange={(e) => setTags(e.target.value)}
                      placeholder="tag1, tag2, tag3"
                      disabled={uploading}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="polygonCount">Polygon Count</Label>
                    <Input
                      id="polygonCount"
                      type="number"
                      min="0"
                      value={polygonCount}
                      onChange={(e) => setPolygonCount(e.target.value)}
                      placeholder="e.g., 5000"
                      disabled={uploading}
                    />
                  </div>
                </div>

                {/* Messages */}
                {uploadError && (
                  <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm">
                    {uploadError}
                  </div>
                )}

                {uploadSuccess && (
                  <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
                    <div className="flex items-center gap-2">
                      <Check className="h-4 w-4" />
                      {uploadSuccess}
                    </div>
                    <div className="mt-2 flex gap-2">
                      <Link href="/marketplace">
                        <Button variant="outline" size="sm">
                          View in Marketplace
                        </Button>
                      </Link>
                    </div>
                  </div>
                )}

                {/* Upload Button */}
                <Button
                  onClick={handleUpload}
                  disabled={!title.trim() || !modelFile || uploading}
                  className="w-full bg-gradient-main text-primary-foreground glow-hover"
                >
                  {uploading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-foreground mr-2"></div>
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Upload Model
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Models</p>
                    <p className="text-2xl font-bold">{models.length}</p>
                  </div>
                  <div className="h-8 w-8 bg-primary/10 rounded-lg flex items-center justify-center">
                    <Star className="h-4 w-4 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Live Models</p>
                    <p className="text-2xl font-bold">{models.length}</p>
                  </div>
                  <div className="h-8 w-8 bg-green-100 rounded-lg flex items-center justify-center">
                    <Eye className="h-4 w-4 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Downloads</p>
                    <p className="text-2xl font-bold">
                      {models.reduce((sum, m) => sum + (m.downloads || 0), 0)}
                    </p>
                  </div>
                  <div className="h-8 w-8 bg-yellow-100 rounded-lg flex items-center justify-center">
                    <Download className="h-4 w-4 text-yellow-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Models List */}
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <div className="text-muted-foreground">Loading your models...</div>
            </div>
          ) : error ? (
            <div className="flex justify-center items-center py-12">
              <div className="text-destructive">Error: {error}</div>
            </div>
          ) : models.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-muted-foreground mb-4">No models uploaded yet</div>
              <Button 
                onClick={() => setShowUploadForm(true)}
                className="bg-gradient-main text-primary-foreground glow-hover"
              >
                <Plus className="h-4 w-4 mr-2" />
                Upload Your First Model
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {models.map((model) => (
                <Card key={model.id} className="group hover:shadow-lg transition-all duration-300">
                  <CardContent className="p-0">
                    <div className="space-y-4">
                      {/* Thumbnail */}
                      <div className="relative aspect-square overflow-hidden rounded-t-lg">
                        <img
                          src={model.thumbnail_signed_url || "/placeholder.svg"}
                          alt={model.title}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                        <div className="absolute top-2 right-2">
                          <Badge 
                            variant={model.status === 'LIVE' ? "default" : "secondary"}
                            className="bg-background/80 backdrop-blur"
                          >
                            {model.status === 'LIVE' ? 'Live' : 'Draft'}
                          </Badge>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="p-4 space-y-3">
                        <div>
                          <h3 className="font-semibold text-lg group-hover:text-primary transition-colors duration-300">
                            {model.title}
                          </h3>
                          <p className="text-2xl font-bold text-primary">
                            ${((model.price_cents || 0) / 100).toFixed(2)}
                          </p>
                        </div>

                        {model.description && (
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {model.description}
                          </p>
                        )}

                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                          <span>Uploaded {model.created_at ? new Date(model.created_at).toLocaleDateString() : 'Unknown'}</span>
                          <div className="flex items-center gap-2">
                            <span className="flex items-center gap-1">
                              <Download className="h-3 w-3" />
                              {model.downloads || 0}
                            </span>
                            <Badge variant="outline" className="text-xs">
                              3D
                            </Badge>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="space-y-2 pt-2">
                          <div className="flex gap-2">
                            <Button 
                              variant={model.status === 'LIVE' ? "outline" : "default"}
                              size="sm" 
                              className="flex-1"
                              onClick={() => handleTogglePublish(model.id, model.status || 'DRAFT')}
                            >
                              {model.status === 'LIVE' ? (
                                <>
                                  <EyeOff className="h-4 w-4 mr-1" />
                                  Unpublish
                                </>
                              ) : (
                                <>
                                  <Globe className="h-4 w-4 mr-1" />
                                  Publish
                                </>
                              )}
                            </Button>
                            <Button variant="outline" size="sm" className="text-destructive hover:text-destructive">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="w-full"
                            onClick={() => {
                              setEditingModel(model);
                              setShowEditModal(true);
                            }}
                          >
                            <Edit className="h-4 w-4 mr-1" />
                            Edit Details
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />

      {/* Edit Modal */}
      {editingModel && (
        <ModelEditModal
          model={editingModel}
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            setEditingModel(null);
          }}
          onSave={(updatedModel) => {
            setModels(prev => prev.map(m => m.id === updatedModel.id ? updatedModel : m));
            setShowEditModal(false);
            setEditingModel(null);
          }}
        />
      )}
    </div>
  );
}
