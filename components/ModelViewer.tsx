"use client"

import { useEffect, useState } from "react"

interface ModelViewerProps {
  /** Short-lived signed URL for the .glb/.gltf object. */
  src: string
  /** Shown while the model loads, and as the fallback if the viewer fails. */
  poster?: string
  alt?: string
  className?: string
}

/**
 * Renders a 3D model with Google's <model-viewer> web component.
 *
 * This replaces an iframe pointed at gltf-viewer.donmccurdy.com, which sent the
 * buyer's short-lived signed storage URL to a third-party server, could not be
 * branded or styled, and broke whenever that site changed. It also means the
 * viewer works offline of any third party and cannot leak storage paths.
 */
export function ModelViewer({ src, poster, alt, className }: ModelViewerProps) {
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    // The package touches window/document at import time, so it is loaded on
    // the client only, and only when a 3D model is actually being shown.
    import("@google/model-viewer")
      .then(() => {
        if (!cancelled) setReady(true)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (failed || !ready) {
    return poster ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={poster} alt={alt || "3D model preview"} className={className} />
    ) : (
      <div className={className} aria-label={alt || "3D model preview"} />
    )
  }

  return (
    <model-viewer
      src={src}
      poster={poster}
      alt={alt || "3D model"}
      camera-controls
      auto-rotate
      shadow-intensity="1"
      exposure="1"
      loading="lazy"
      className={className}
      style={{ width: "100%", height: "100%", backgroundColor: "transparent" }}
    />
  )
}
