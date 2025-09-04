"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { X, Upload, Palette, Settings, Download, Share2 } from "lucide-react"
import { useState } from "react"

interface ConfiguratorPanelProps {
  onClose: () => void
}

export function ConfiguratorPanel({ onClose }: ConfiguratorPanelProps) {
  const [selectedMaterial, setSelectedMaterial] = useState("metal")
  const [roughness, setRoughness] = useState([0.5])
  const [metallic, setMetallic] = useState([0.8])
  const [emission, setEmission] = useState([0.0])

  const materials = [
    { id: "metal", name: "Metal", color: "#8C8C8C" },
    { id: "plastic", name: "Plastic", color: "#FF6B6B" },
    { id: "glass", name: "Glass", color: "#4ECDC4" },
    { id: "wood", name: "Wood", color: "#D4A574" },
    { id: "fabric", name: "Fabric", color: "#9B59B6" },
  ]

  const colors = [
    "#FF6B6B",
    "#4ECDC4",
    "#45B7D1",
    "#96CEB4",
    "#FFEAA7",
    "#DDA0DD",
    "#98D8C8",
    "#F7DC6F",
    "#BB8FCE",
    "#85C1E9",
  ]

  return (
    <Card className="bg-card border-border">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Palette className="h-5 w-5" />
          3D Model Configurator
        </CardTitle>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 3D Viewer */}
          <div className="space-y-4">
            <div className="aspect-square bg-gradient-to-br from-muted to-background rounded-lg border border-border flex items-center justify-center">
              <div className="text-center space-y-4">
                <div className="h-24 w-24 mx-auto bg-gradient-main rounded-full flex items-center justify-center animate-pulse">
                  <Settings className="h-12 w-12 text-primary-foreground" />
                </div>
                <p className="text-muted-foreground">3D Model Preview</p>
                <p className="text-sm text-muted-foreground">Real-time material updates</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                <Upload className="h-4 w-4 mr-2" />
                Load Model
              </Button>
              <Button variant="outline" size="sm" className="bg-transparent">
                Reset
              </Button>
            </div>
          </div>

          {/* Controls */}
          <div className="space-y-6">
            {/* Material Selection */}
            <div className="space-y-3">
              <Label>Material Type</Label>
              <div className="grid grid-cols-3 gap-2">
                {materials.map((material) => (
                  <Button
                    key={material.id}
                    variant={selectedMaterial === material.id ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedMaterial(material.id)}
                    className={`flex items-center gap-2 ${
                      selectedMaterial === material.id ? "bg-gradient-main" : "bg-transparent border-border"
                    }`}
                  >
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: material.color }}></div>
                    <span className="text-xs">{material.name}</span>
                  </Button>
                ))}
              </div>
            </div>

            {/* Color Swatches */}
            <div className="space-y-3">
              <Label>Base Color</Label>
              <div className="grid grid-cols-5 gap-2">
                {colors.map((color, index) => (
                  <button
                    key={index}
                    className="w-8 h-8 rounded-full border-2 border-border hover:border-primary transition-colors"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            {/* Material Parameters */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Roughness</Label>
                <Slider value={roughness} onValueChange={setRoughness} max={1} step={0.01} className="w-full" />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Smooth</span>
                  <span>{roughness[0].toFixed(2)}</span>
                  <span>Rough</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Metallic</Label>
                <Slider value={metallic} onValueChange={setMetallic} max={1} step={0.01} className="w-full" />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Non-Metal</span>
                  <span>{metallic[0].toFixed(2)}</span>
                  <span>Metal</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Emission</Label>
                <Slider value={emission} onValueChange={setEmission} max={1} step={0.01} className="w-full" />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>No Glow</span>
                  <span>{emission[0].toFixed(2)}</span>
                  <span>Bright</span>
                </div>
              </div>
            </div>

            {/* Decal Upload */}
            <div className="space-y-3">
              <Label>Custom Decals</Label>
              <div className="border-2 border-dashed border-border rounded-lg p-4 text-center">
                <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground mb-2">Upload custom textures</p>
                <Button variant="outline" size="sm" className="bg-transparent">
                  Choose File
                </Button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-4 border-t border-border">
              <Button className="flex-1 bg-gradient-main text-primary-foreground">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
              <Button variant="outline" className="bg-transparent">
                <Share2 className="h-4 w-4 mr-2" />
                Share
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
