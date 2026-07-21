"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Trash2, AlertTriangle, Database, Users, FileBox, ShoppingCart, MessageSquare, ChevronDown } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface DataStats {
  users: number;
  models: number;
  orders: number;
  messages: number;
  reviews: number;
  favorites: number;
}

interface DataItem {
  id: string;
  label: string;
}

type DataType = 'users' | 'models' | 'orders' | 'messages' | 'reviews' | 'favorites' | 'all';

export default function FounderDataManagement() {
  const router = useRouter();
  const [stats, setStats] = useState<DataStats>({
    users: 0,
    models: 0,
    orders: 0,
    messages: 0,
    reviews: 0,
    favorites: 0,
  });
  const [loading, setLoading] = useState(true);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [selectedDataType, setSelectedDataType] = useState<DataType | null>(null);
  const [specificId, setSpecificId] = useState("");
  
  // Dropdown data
  const [dataItems, setDataItems] = useState<Record<DataType, DataItem[]>>({
    users: [],
    models: [],
    orders: [],
    messages: [],
    reviews: [],
    favorites: [],
    all: [],
  });
  const [loadingItems, setLoadingItems] = useState<Record<DataType, boolean>>({
    users: false,
    models: false,
    orders: false,
    messages: false,
    reviews: false,
    favorites: false,
    all: false,
  });

  const loadDataItems = async (dataType: DataType) => {
    if (dataItems[dataType].length > 0) return; // Already loaded
    
    setLoadingItems(prev => ({ ...prev, [dataType]: true }));
    try {
      const response = await fetch(`/api/founder/data-list?type=${dataType}`);
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body?.error || `Failed to load ${dataType} list`);
      }
      const items = await response.json();
      setDataItems(prev => ({ ...prev, [dataType]: items }));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load items';
      console.error('Failed to load items:', err);
      setError(message);
    } finally {
      setLoadingItems(prev => ({ ...prev, [dataType]: false }));
    }
  };

  const checkAuthAndLoadStats = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/me');
      const data = await response.json();
      
      if (data.role !== 'FOUNDER') {
        router.push('/dashboard');
        return;
      }

      // Load stats
      const statsResponse = await fetch('/api/founder/data-stats');
      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        setStats(statsData);
      }
    } catch (err) {
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const openDeleteDialog = (dataType: DataType, id?: string) => {
    setSelectedDataType(dataType);
    setSpecificId(id || "");
    setConfirmText("");
    setDialogOpen(true);
  };

  // Check authorization and load stats
  useEffect(() => {
    checkAuthAndLoadStats();
  }, []);

  const handleDelete = async () => {
    if (!selectedDataType) return;

    const requiredText = specificId ? "DELETE ONE" : "DELETE ALL";
    if (confirmText !== requiredText) {
      setError(`Please type "${requiredText}" to confirm`);
      return;
    }

    try {
      setDeleteLoading(true);
      setError(null);

      const response = await fetch('/api/founder/delete-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataType: selectedDataType,
          specificId: specificId || null,
          confirmText,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        setSuccess(result.message);
        setDialogOpen(false);
        setConfirmText("");
        setSpecificId("");
        // Reload stats
        await checkAuthAndLoadStats();
      } else {
        setError(result.error || 'Failed to delete data');
      }
    } catch (err) {
      setError('An error occurred while deleting data');
    } finally {
      setDeleteLoading(false);
    }
  };

  const dataCards = [
    {
      title: "Users",
      icon: Users,
      count: stats.users,
      description: "Total user accounts",
      type: 'users' as DataType,
      color: "text-blue-600"
    },
    {
      title: "Models",
      icon: FileBox,
      count: stats.models,
      description: "Total 3D models",
      type: 'models' as DataType,
      color: "text-purple-600"
    },
    {
      title: "Orders",
      icon: ShoppingCart,
      count: stats.orders,
      description: "Total orders",
      type: 'orders' as DataType,
      color: "text-green-600"
    },
    {
      title: "Messages",
      icon: MessageSquare,
      count: stats.messages,
      description: "Total messages",
      type: 'messages' as DataType,
      color: "text-orange-600"
    },
    {
      title: "Reviews",
      icon: Database,
      count: stats.reviews,
      description: "Total reviews/comments",
      type: 'reviews' as DataType,
      color: "text-pink-600"
    },
    {
      title: "Favorites",
      icon: Database,
      count: stats.favorites,
      description: "Total favorites",
      type: 'favorites' as DataType,
      color: "text-red-600"
    },
  ];

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Database className="h-8 w-8" />
            Data Management
          </h1>
          <p className="text-muted-foreground mt-1">
            Founder-level data management and deletion controls
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => router.push('/dashboard')}>
            Back to Dashboard
          </Button>
          <Badge variant="destructive" className="text-sm">FOUNDER ONLY</Badge>
        </div>
      </div>

      {/* Alerts */}
      <div className="space-y-2">
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {success && (
          <Alert>
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        )}
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="font-semibold">
            ⚠️ WARNING: Data deletion is permanent and cannot be undone. Use with extreme caution.
          </AlertDescription>
        </Alert>
      </div>

      {/* Data Type Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {dataCards.map((card) => (
          <Card key={card.type} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <card.icon className={`h-5 w-5 ${card.color}`} />
                  {card.title}
                </div>
                <span className="text-2xl font-bold">{card.count}</span>
              </CardTitle>
              <CardDescription>{card.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                variant="destructive"
                size="sm"
                className="w-full"
                onClick={() => openDeleteDialog(card.type)}
                disabled={card.count === 0}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete All {card.title}
              </Button>
              
              {/* Specific ID delete option */}
              <div className="space-y-2">
                <Select
                  value={selectedDataType === card.type ? specificId : ""}
                  onValueChange={(value) => {
                    setSelectedDataType(card.type);
                    setSpecificId(value);
                  }}
                  onOpenChange={(open) => {
                    if (open) {
                      loadDataItems(card.type);
                    }
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={`Select ${card.title.slice(0, -1)} to delete`} />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    {loadingItems[card.type] ? (
                      <SelectItem value="loading" disabled>
                        Loading...
                      </SelectItem>
                    ) : dataItems[card.type].length === 0 ? (
                      <SelectItem value="none" disabled>
                        No items found
                      </SelectItem>
                    ) : (
                      dataItems[card.type].map((item: DataItem) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.label}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => openDeleteDialog(card.type, specificId)}
                  disabled={!specificId || selectedDataType !== card.type}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Selected
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Nuclear Option */}
      <Card className="border-red-500 dark:border-red-900">
        <CardHeader>
          <CardTitle className="text-red-600 dark:text-red-400 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Nuclear Option: Delete ALL Data
          </CardTitle>
          <CardDescription>
            This will delete ALL data from the entire database. This action is irreversible.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="destructive"
            className="w-full"
            onClick={() => openDeleteDialog('all')}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete Everything
          </Button>
        </CardContent>
      </Card>

      {/* Confirmation Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              Confirm Data Deletion
            </DialogTitle>
            <DialogDescription>
              {specificId ? (
                <>
                  You are about to delete a specific {selectedDataType} record (ID: {specificId}).
                  This action cannot be undone.
                </>
              ) : selectedDataType === 'all' ? (
                <>
                  You are about to delete ALL data from the entire database.
                  This will permanently remove all users, models, orders, messages, and every other piece of data.
                  This action is IRREVERSIBLE.
                </>
              ) : (
                <>
                  You are about to delete all {selectedDataType} from the database.
                  This action cannot be undone.
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="confirm">
                Type <span className="font-bold text-red-600">
                  {specificId ? "DELETE ONE" : "DELETE ALL"}
                </span> to confirm
              </Label>
              <Input
                id="confirm"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder={specificId ? "DELETE ONE" : "DELETE ALL"}
                className="font-mono"
              />
            </div>

            {selectedDataType && !specificId && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  This will delete {stats[selectedDataType as keyof DataStats] || 0} records
                </AlertDescription>
              </Alert>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDialogOpen(false);
                setConfirmText("");
              }}
              disabled={deleteLoading}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={
                deleteLoading ||
                confirmText !== (specificId ? "DELETE ONE" : "DELETE ALL")
              }
            >
              {deleteLoading ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
