"use client";
import { useEffect, useRef, useState } from "react";

type Defaults = { name?: string; brand?: string; model?: string; upc?: string };

// Minimal typing for the browser BarcodeDetector API (Chrome/Edge/Android; not Safari).
type Detector = { detect: (src: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
type DetectorCtor = new (opts: { formats: string[] }) => Detector;

export function CheckForm({ defaults = {}, compact = false }: { defaults?: Defaults; compact?: boolean }) {
  const upcRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  // Decided after the page loads, so the server and browser render the same HTML first.
  const [canScan, setCanScan] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time feature detection
    setCanScan("BarcodeDetector" in window && !!navigator.mediaDevices);
  }, []);

  async function scan() {
    setScanError(null);
    const Ctor = (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector;
    if (!Ctor) return;
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      setScanning(true);
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();
      const detector = new Ctor({ formats: ["upc_a", "upc_e", "ean_13", "ean_8"] });
      const started = Date.now();
      while (Date.now() - started < 20_000) {
        const codes = await detector.detect(video);
        if (codes.length) {
          if (upcRef.current) upcRef.current.value = codes[0].rawValue;
          break;
        }
        await new Promise((r) => setTimeout(r, 250));
      }
    } catch {
      setScanError("Couldn't open the camera. You can type the barcode numbers instead.");
    } finally {
      stream?.getTracks().forEach((t) => t.stop());
      setScanning(false);
    }
  }

  return (
    <form action="/check" method="get" className="space-y-4" id="check">
      <div className={`grid gap-4 ${compact ? "sm:grid-cols-2" : "sm:grid-cols-2"}`}>
        <div>
          <label className="label" htmlFor="brand">Brand</label>
          <input className="input" id="brand" name="brand" defaultValue={defaults.brand} placeholder="e.g. Graco, IKEA, Fisher-Price" autoComplete="off" />
        </div>
        <div>
          <label className="label" htmlFor="model">Model number <span className="font-normal text-gray-500">(best clue)</span></label>
          <input className="input" id="model" name="model" defaultValue={defaults.model} placeholder="usually on a label underneath" autoComplete="off" />
        </div>
        <div>
          <label className="label" htmlFor="name">What is it?</label>
          <input className="input" id="name" name="name" defaultValue={defaults.name} placeholder="e.g. high chair, space heater" autoComplete="off" />
        </div>
        <div>
          <label className="label" htmlFor="upc">Barcode (UPC) <span className="font-normal text-gray-500">optional</span></label>
          <div className="flex gap-2">
            <input className="input" id="upc" name="upc" ref={upcRef} defaultValue={defaults.upc} inputMode="numeric" placeholder="12 or 13 digits" autoComplete="off" />
            {canScan && (
              <button type="button" className="btn-secondary shrink-0" onClick={scan} disabled={scanning}>
                {scanning ? "Scanning…" : "Scan"}
              </button>
            )}
          </div>
        </div>
      </div>
      <video ref={videoRef} className={scanning ? "max-h-56 w-full rounded-lg bg-black object-cover" : "hidden"} muted playsInline />
      {scanError && <p className="text-sm text-red-ink">{scanError}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-primary">Check for recalls</button>
        <span className="muted">Searches CPSC, NHTSA car seat and FDA food recalls.</span>
      </div>
    </form>
  );
}
