"use client";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { User, Settings, LogOut, Upload, Star, Edit, Check, X, UserCheck } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { authedFetch } from "@/lib/authedFetch";

export default function UserMenu() {
  const { user, logout, isLoading } = useAuth();
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Display name state
  const [displayName, setDisplayName] = useState("");
  const [canChangeDisplayName, setCanChangeDisplayName] = useState(false);
  const [isEditingDisplayName, setIsEditingDisplayName] = useState(false);
  const [newDisplayName, setNewDisplayName] = useState("");
  const [isSavingDisplayName, setIsSavingDisplayName] = useState(false);
  const [displayNameError, setDisplayNameError] = useState("");

  // Fetch display name info on component mount
  useEffect(() => {
    if (user) {
      fetchDisplayNameInfo();
    }
  }, [user]);

  const fetchDisplayNameInfo = async () => {
    try {
      const response = await authedFetch("/api/profile/display-name");
      if (response.ok) {
        const data = await response.json();
        setDisplayName(data.displayName || "");
        setCanChangeDisplayName(data.canChange);
      }
    } catch (error) {
      console.error("Failed to fetch display name info:", error);
    }
  };

  const handleEditDisplayName = () => {
    setNewDisplayName(displayName);
    setIsEditingDisplayName(true);
    setDisplayNameError("");
  };

  const handleCancelDisplayName = () => {
    setIsEditingDisplayName(false);
    setNewDisplayName("");
    setDisplayNameError("");
  };

  const handleSaveDisplayName = async () => {
    if (!newDisplayName.trim()) {
      setDisplayNameError("Display name cannot be empty");
      return;
    }

    if (newDisplayName.trim() === displayName) {
      setIsEditingDisplayName(false);
      return;
    }

    setIsSavingDisplayName(true);
    setDisplayNameError("");

    try {
      const response = await authedFetch("/api/profile/display-name", {
        method: "PUT",
        jsonBody: { displayName: newDisplayName.trim() },
      });

      if (response.ok) {
        const data = await response.json();
        setDisplayName(data.displayName);
        setCanChangeDisplayName(false);
        setIsEditingDisplayName(false);
        // Refresh the page to update user info
        window.location.reload();
      } else {
        const errorData = await response.json();
        setDisplayNameError(errorData.error || "Failed to update display name");
      }
    } catch (error) {
      setDisplayNameError("Failed to update display name");
    } finally {
      setIsSavingDisplayName(false);
    }
  };

  if (isLoading) return null;
  if (!user) return <Link className="text-sm underline" href="/auth">Sign in</Link>;

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('avatar', file);

      const response = await authedFetch('/api/profile/avatar', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        // Refresh the page to update the avatar
        window.location.reload();
      } else {
        const error = await response.json();
        alert(`Failed to upload avatar: ${error.error}`);
      }
    } catch (error) {
      console.error('Avatar upload error:', error);
      alert('Failed to upload avatar');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="relative h-8 w-8 rounded-full">
            <Avatar className="h-8 w-8">
              <AvatarImage src={user.avatar} alt={user.email} />
              <AvatarFallback>
                <User className="h-4 w-4" />
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-64" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">{user.email}</p>
              <p className="text-xs leading-none text-muted-foreground">
                {user.role || 'User'}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          
          {/* Display Name Section */}
          <div className="px-2 py-1">
            <div className="text-xs font-medium text-muted-foreground mb-2">Display Name</div>
            {isEditingDisplayName ? (
              <div className="space-y-2">
                <Input
                  value={newDisplayName}
                  onChange={(e) => setNewDisplayName(e.target.value)}
                  placeholder="Enter display name"
                  maxLength={50}
                  className="h-8 text-xs"
                />
                {displayNameError && (
                  <p className="text-xs text-red-500">{displayNameError}</p>
                )}
                <div className="flex gap-1">
                  <Button
                    onClick={handleSaveDisplayName}
                    disabled={isSavingDisplayName}
                    size="sm"
                    className="h-6 px-2 text-xs"
                  >
                    {isSavingDisplayName ? "Saving..." : "Save"}
                  </Button>
                  <Button
                    onClick={handleCancelDisplayName}
                    variant="outline"
                    size="sm"
                    className="h-6 px-2 text-xs"
                    disabled={isSavingDisplayName}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">
                    {displayName || "Not set"}
                  </span>
                  {canChangeDisplayName && (
                    <Button
                      onClick={handleEditDisplayName}
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                    >
                      <Edit className="h-3 w-3" />
                    </Button>
                  )}
                </div>
                {!canChangeDisplayName && displayName && (
                  <p className="text-xs text-muted-foreground">
                    Set during signup
                  </p>
                )}
                {canChangeDisplayName && (
                  <p className="text-xs text-amber-600 dark:text-amber-400">
                    You can set this once
                  </p>
                )}
              </div>
            )}
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/dashboard" className="flex items-center">
              <User className="mr-2 h-4 w-4" />
              <span>Dashboard</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/my-models" className="flex items-center">
              <Upload className="mr-2 h-4 w-4" />
              <span>My Models</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/account/security" className="flex items-center">
              <Settings className="mr-2 h-4 w-4" />
              <span>Settings</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleAvatarClick} disabled={isUploadingAvatar}>
            <Star className="mr-2 h-4 w-4" />
            <span>{isUploadingAvatar ? 'Uploading...' : 'Change Avatar'}</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={logout}>
            <LogOut className="mr-2 h-4 w-4" />
            <span>Sign out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleAvatarUpload}
        className="hidden"
      />
    </div>
  );
}
