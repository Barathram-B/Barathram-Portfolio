import { useEffect, useRef, useState } from "react";
import { Download, ExternalLink, X } from "lucide-react";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.min.mjs";
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import { useScrollLock } from "../hooks/useScrollLock.js";
import "./ResumeModal.css";

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

function isImageUrl(url) {
  if (!url || typeof url !== "string") return false;
  return /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(url.trim());
}

export default function ResumeModal({
  open,
  resumeUrl,
  previewImageUrl = "",
  onClose,
  onDownload,
  downloading,
}) {
  const viewerRef = useRef(null);
  const pagesContainerRef = useRef(null);
  const [status, setStatus] = useState("loading"); // loading | ready | image | error

  useScrollLock(open);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const directImageSrc = previewImageUrl || (isImageUrl(resumeUrl) ? resumeUrl : "");

  useEffect(() => {
    if (!open) return undefined;

    if (directImageSrc) {
      setStatus("image");
      return undefined;
    }

    if (!resumeUrl) {
      setStatus("error");
      return undefined;
    }

    let cancelled = false;
    let loadingTask = null;

    async function loadPdfDocument(buffer) {
      try {
        loadingTask = pdfjsLib.getDocument({ data: buffer.slice(0) });
        return await loadingTask.promise;
      } catch {
        // Retry without Web Worker for older/restricted mobile browsers
        loadingTask = pdfjsLib.getDocument({
          data: buffer.slice(0),
          disableWorker: true,
        });
        return await loadingTask.promise;
      }
    }

    async function renderPdf() {
      setStatus("loading");
      const container = pagesContainerRef.current;
      if (container) {
        container.innerHTML = "";
      }

      try {
        const response = await fetch(resumeUrl);
        if (!response.ok) throw new Error("Could not fetch resume");
        const buffer = await response.arrayBuffer();
        if (cancelled) return;

        const pdf = await loadPdfDocument(buffer);
        if (cancelled) return;

        const targetContainer = pagesContainerRef.current;
        const viewerEl = viewerRef.current;
        if (!targetContainer || !viewerEl) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        const renderWidth = Math.max(viewerEl.clientWidth, 360);

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
          const page = await pdf.getPage(pageNum);
          if (cancelled) return;

          const baseViewport = page.getViewport({ scale: 1 });
          const fitScale = (renderWidth / baseViewport.width) * Math.max(dpr, 2);
          const viewport = page.getViewport({ scale: fitScale });

          const canvas = document.createElement("canvas");
          canvas.className = "resume-page-canvas";
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);

          const ctx = canvas.getContext("2d");
          await page.render({ canvasContext: ctx, viewport }).promise;
          if (cancelled) return;

          targetContainer.appendChild(canvas);
        }

        setStatus("ready");
      } catch {
        if (!cancelled) {
          setStatus("error");
        }
      }
    }

    void renderPdf();

    return () => {
      cancelled = true;
      if (loadingTask) {
        void loadingTask.destroy().catch(() => {});
      }
    };
  }, [open, resumeUrl, directImageSrc]);

  if (!open) return null;

  return (
    <div
      className="resume-modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Resume Viewer"
    >
      <div
        className="resume-modal-shell"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="resume-top-actions">
          <button
            type="button"
            className="resume-fab-btn resume-fab-download"
            onClick={onDownload}
            disabled={downloading}
          >
            <Download size={15} />
            <span>{downloading ? "Downloading..." : "Download"}</span>
          </button>

          <button
            type="button"
            className="resume-fab-btn resume-fab-close"
            onClick={onClose}
            aria-label="Close resume"
          >
            <X size={16} />
            <span>Close</span>
          </button>
        </div>

        <div ref={viewerRef} className="resume-modal-viewer">
          {status === "loading" && (
            <div className="resume-loading-state">Loading resume...</div>
          )}

          {status === "image" && (
            <img
              src={directImageSrc}
              alt="Resume"
              className="resume-image-view"
            />
          )}

          {status === "error" && (
            <div className="resume-error-state">
              <p>Could not preview this file inline.</p>
              <a
                href={resumeUrl}
                target="_blank"
                rel="noreferrer"
                className="resume-fab-btn resume-fab-download"
              >
                <ExternalLink size={15} />
                <span>Open Resume</span>
              </a>
            </div>
          )}

          <div
            ref={pagesContainerRef}
            className="resume-pages-list"
            style={{ display: status === "ready" ? "flex" : "none" }}
          />
        </div>
      </div>
    </div>
  );
}
