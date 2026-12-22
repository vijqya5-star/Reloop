import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Bookmark,
  Camera,
  CheckCircle2,
  Crop,
  Gamepad2,
  Info,
  Mic,
  RefreshCw,
  RotateCw,
  ScanLine,
  Search,
  ShieldAlert,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { GENERATED_ASSETS } from '../config/assets';
import { useApp } from '../context/AppContext';
import type { ScanItemResult, WasteItem, WasteStream } from '../types';
import {
  formatBytes,
  processPhotoForScan,
  transformProcessedPhoto,
  validatePhotoFile,
  type ProcessedPhoto,
} from '../utils/imageProcessor';
import { DemoBadge } from '../components/common/DemoBadge';
import { AnimatedBinIcon, STREAM_META, StreamBadge } from '../components/common/StreamBadge';
import { SortGame } from '../components/scan/SortGame';

const DEMO_SAMPLE_RESULTS: ScanItemResult[] = [
  {
    name: 'Plastic water bottle',
    material: 'PET (#1) clear plastic',
    stream: 'Recyclable',
    confidence: 0.94,
    condition: 'Empty and clean',
    reusable: 'yes',
    preparationSteps: [
      'Empty any remaining liquid completely.',
      'Give a quick rinse and drain dry.',
      'Screw cap back on gently per local rule before placing in recycling.',
    ],
    disposalRoute: 'Place in curbside plastic/mixed recycling bin.',
    binOrDropOff: 'Blue/yellow recycling bin (check local rules)',
    hazards: [],
    reuseIdeas: ['Self-watering herb planter', 'Seed-starting cloche', 'Desk pen holder'],
    alternatives: [],
  },
  {
    name: 'Banana peel',
    material: 'Organic fruit waste',
    stream: 'Organic',
    confidence: 0.97,
    condition: 'Fresh peel',
    reusable: 'no',
    preparationSteps: [
      'Remove any small plastic produce sticker.',
      'Place directly into organic waste or home compost.',
    ],
    disposalRoute: 'Compost at home or place in green organics bin.',
    binOrDropOff: 'Green/brown organics bin',
    hazards: [],
    reuseIdeas: ['Soak peel scraps in water for gentle houseplant nutrition'],
    alternatives: [],
  },
  {
    name: 'AA alkaline battery',
    material: 'Zinc-manganese / steel casing',
    stream: 'Hazardous',
    confidence: 0.89,
    condition: 'Used cell',
    reusable: 'no',
    preparationSteps: [
      'NEVER put in household recycling or general trash.',
      'Store dry in a non-metal container.',
      'Take to a retail or municipal battery drop-off point.',
    ],
    disposalRoute: 'Authorized battery or Household Hazardous Waste collection point.',
    binOrDropOff: 'Battery drop-off box (safety stream)',
    hazards: ['Corrosive chemicals and fire risk if crushed in collection trucks.'],
    reuseIdeas: ['Switch to rechargeable NiMH AA batteries'],
    alternatives: [],
    safetyOverrideApplied: true,
    safetyOverrideReason: 'Verified against safety rules database: household batteries always route to a battery drop-off.',
  },
];

export function SmartSortPage() {
  const {
    itemsDb,
    activeRegion,
    regionDisclaimer,
    serverConfig,
    navPrefillQuery,
    setNavPrefillQuery,
    addToPassport,
    setActiveSection,
    pushToast,
    playSoftSound,
  } = useApp();

  const [tab, setTab] = useState<'scan' | 'search' | 'game'>('scan');

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<WasteItem | null>(null);
  const [listening, setListening] = useState(false);
  const [showHowItWorks, setShowHowItWorks] = useState(false);

  // Scanner state
  const [photos, setPhotos] = useState<ProcessedPhoto[]>([]);
  const [userHint, setUserHint] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [processingLocal, setProcessingLocal] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [scanMode, setScanMode] = useState<'live' | 'demo' | null>(null);
  const [imageQualityWarning, setImageQualityWarning] = useState<string | null>(null);
  const [scanResults, setScanResults] = useState<ScanItemResult[]>([]);
  const [feedbackMap, setFeedbackMap] = useState<Record<number, string>>({});
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [aiNotConnectedMsg, setAiNotConnectedMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (navPrefillQuery !== '') {
      setTab('search');
      setSearchQuery(navPrefillQuery);
      const exact = itemsDb.find(
        (i) => i.name.toLowerCase() === navPrefillQuery.toLowerCase()
      );
      if (exact) setSelectedItem(exact);
      setNavPrefillQuery('');
    }
  }, [navPrefillQuery, itemsDb, setNavPrefillQuery]);

  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return itemsDb.slice(0, 12);
    return itemsDb
      .filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.aliases.some((a) => a.toLowerCase().includes(q)) ||
          i.stream.toLowerCase().includes(q)
      )
      .slice(0, 20);
  }, [itemsDb, searchQuery]);

  const handleFilesSelected = async (incoming: FileList | File[]) => {
    setUploadError(null);
    setAiNotConnectedMsg(null);
    const list = Array.from(incoming);
    if (list.length === 0) return;

    const remaining = serverConfig.maxFilesPerScan - photos.length;
    if (remaining <= 0) {
      setUploadError(`You can upload up to ${serverConfig.maxFilesPerScan} photos per scan.`);
      return;
    }

    const slice = list.slice(0, remaining);
    setProcessingLocal(true);
    try {
      const processed: ProcessedPhoto[] = [];
      for (const file of slice) {
        const err = validatePhotoFile(file, serverConfig.maxUploadMb);
        if (err) {
          setUploadError(err);
          continue;
        }
        const result = await processPhotoForScan(file);
        processed.push(result);
      }
      if (processed.length > 0) {
        setPhotos((prev) => [...prev, ...processed]);
        setScanResults([]);
        setScanMode(null);
        setImageQualityWarning(null);
      }
    } catch {
      setUploadError('Could not process one of the selected photos. Try JPG, PNG, WEBP, or a fresh camera photo.');
    } finally {
      setProcessingLocal(false);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    if (tab !== 'scan') return;
    const items = e.clipboardData?.files;
    if (items && items.length > 0) {
      handleFilesSelected(items);
    }
  };

  const rotatePhoto = async (id: string) => {
    const target = photos.find((p) => p.id === id);
    if (!target) return;
    const updated = await transformProcessedPhoto(target, 90, false);
    setPhotos((prev) => prev.map((p) => (p.id === id ? updated : p)));
  };

  const cropPhotoSquare = async (id: string) => {
    const target = photos.find((p) => p.id === id);
    if (!target) return;
    const updated = await transformProcessedPhoto(target, 0, true);
    setPhotos((prev) => prev.map((p) => (p.id === id ? updated : p)));
  };

  const removePhoto = (id: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target && target.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((p) => p.id !== id);
    });
  };

  const cancelScan = () => {
    abortRef.current?.abort();
    setScanning(false);
    setProgress(0);
    pushToast({ title: 'Scan cancelled', tone: 'info' });
  };

  const runScan = async () => {
    if (photos.length === 0) return;
    setUploadError(null);
    setAiNotConnectedMsg(null);
    setImageQualityWarning(null);
    setScanning(true);
    setProgress(18);
    setScanResults([]);

    const controller = new AbortController();
    abortRef.current = controller;

    const timer = setInterval(() => {
      setProgress((p) => (p < 88 ? p + 12 : p));
    }, 350);

    try {
      const fd = new FormData();
      photos.forEach((p) => fd.append('images', p.file));
      fd.append('regionId', activeRegion.id);
      if (userHint.trim()) fd.append('hint', userHint.trim());

      const res = await fetch('/api/scan', {
        method: 'POST',
        body: fd,
        signal: controller.signal,
      });

      const data = await res.json();
      setProgress(100);

      if (!res.ok) {
        if (data?.error === 'AI_NOT_CONNECTED') {
          setAiNotConnectedMsg(
            data.message || 'AI scanner not connected. Try Search an Item instead.'
          );
        } else {
          setUploadError(
            data?.message || 'Scan failed. Please retry or use Search an Item.'
          );
        }
        return;
      }

      if (data.imageQuality && data.imageQuality !== 'good') {
        setImageQualityWarning(
          data.qualityTip ||
            'This image looks blurry, dark, or unclear. Try retaking in bright natural light.'
        );
      }

      setScanMode('live');
      setScanResults(Array.isArray(data.items) ? data.items : []);
      playSoftSound('success');
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setUploadError('Network error while scanning. Check your connection or try offline Search an Item.');
      }
    } finally {
      clearInterval(timer);
      setScanning(false);
    }
  };

  const runDemoScan = () => {
    setUploadError(null);
    setAiNotConnectedMsg(null);
    setImageQualityWarning(null);
    setScanning(true);
    setProgress(40);
    setTimeout(() => {
      setProgress(100);
      setScanning(false);
      setScanMode('demo');
      setScanResults(DEMO_SAMPLE_RESULTS);
      playSoftSound('success');
    }, 900);
  };

  const submitFeedback = async (
    idx: number,
    item: ScanItemResult,
    verdict: 'yes' | 'no' | 'change',
    correctedStream?: WasteStream
  ) => {
    setFeedbackMap((prev) => ({
      ...prev,
      [idx]: correctedStream ? `Updated to ${correctedStream} (demo)` : verdict === 'yes' ? 'Thanks! Marked accurate.' : 'Feedback recorded (demo).',
    }));
    setEditingIdx(null);
    if (correctedStream) {
      setScanResults((prev) =>
        prev.map((r, i) => (i === idx ? { ...r, stream: correctedStream } : r))
      );
    }
    try {
      await fetch('/api/scan/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemName: item.name,
          predictedStream: item.stream,
          correctedStream,
          verdict,
        }),
      });
    } catch {
      // Offline demo fallback
    }
  };

  const startVoiceSearch = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => { lang: string; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; onerror: () => void; start: () => void } }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => { lang: string; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; onerror: () => void; start: () => void } }).webkitSpeechRecognition;

    if (!SpeechRec) {
      pushToast({ title: 'Voice search not supported in this browser', tone: 'info' });
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    setListening(true);
    rec.onresult = (e) => {
      const text = e.results?.[0]?.[0]?.transcript || '';
      if (text) setSearchQuery(text);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
  };

  return (
    <div className="space-y-6" onPaste={handlePaste}>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold">Smart Sort</h1>
          <p className="text-sm text-[var(--theme-text-muted)] mt-1">
            Photo AI scanner, offline database ({itemsDb.length} items), and hybrid safety rules.
          </p>
        </div>

        {/* Interactive segmented mode tabs */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--theme-surface)] border border-[var(--theme-border)]">
          {[
            { id: 'scan' as const, label: 'Photo Scan', Icon: ScanLine },
            { id: 'search' as const, label: 'Search Item', Icon: Search },
            { id: 'game' as const, label: 'Sort Game', Icon: Gamepad2 },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                tab === id
                  ? 'bg-[var(--color-brand-dark)] text-[var(--color-accent)]'
                  : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* Honest region disclaimer */}
      <div className="text-xs text-[var(--theme-text-muted)] flex flex-wrap items-center gap-2">
        <Info className="w-3.5 h-3.5 shrink-0 text-[var(--theme-primary)]" />
        <span>
          <strong>{activeRegion.name}:</strong> {regionDisclaimer}
        </span>
      </div>

      {/* TAB 1: AI PHOTO SCANNER */}
      {tab === 'scan' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              {/* Dropzone */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFilesSelected(e.dataTransfer.files);
                }}
                className="surface-card rounded-3xl p-6 sm:p-8 border-dashed border-2 border-[var(--theme-primary)]/35 text-center space-y-4 relative overflow-hidden"
              >
                {scanning && (
                  <div className="absolute inset-0 bg-[var(--color-brand-dark)]/85 backdrop-blur-xs z-20 flex flex-col items-center justify-center p-6 text-white">
                    <div className="relative w-48 h-32 border border-[var(--color-accent)]/50 rounded-xl overflow-hidden mb-4">
                      <div className="scan-laser w-full h-1 bg-[var(--color-accent)] shadow-[0_0_16px_var(--color-accent)]" />
                    </div>
                    <p className="font-display text-xl font-semibold">Analyzing items…</p>
                    <div className="w-56 h-1.5 rounded-full bg-white/15 mt-3 overflow-hidden">
                      <div
                        className="h-full bg-[var(--color-accent)] transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={cancelScan}
                      className="mt-4 px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                <Upload className="w-8 h-8 text-[var(--theme-primary)] mx-auto" />
                <div>
                  <h2 className="font-display text-xl font-semibold">
                    Drop up to {serverConfig.maxFilesPerScan} photos or paste from clipboard
                  </h2>
                  <p className="text-xs text-[var(--theme-text-muted)] mt-1">
                    JPG, PNG, WEBP, HEIC/HEIF (converted automatically) · Max {serverConfig.maxUploadMb} MB per photo
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2.5 rounded-xl bg-[var(--color-brand-dark)] text-[var(--color-accent)] text-sm font-semibold cursor-pointer"
                  >
                    Choose photos
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="px-4 py-2.5 rounded-xl surface-card text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    Camera
                  </button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
                  onChange={(e) => e.target.files && handleFilesSelected(e.target.files)}
                  className="hidden"
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => e.target.files && handleFilesSelected(e.target.files)}
                  className="hidden"
                />

                <p className="text-[11px] text-[var(--theme-text-muted)]">
                  Privacy: EXIF/location data is stripped before upload. Photos are analyzed temporarily and never stored unless you save to your Waste Passport.
                </p>
              </div>

              {processingLocal && (
                <p className="text-xs text-[var(--theme-primary)] font-medium">
                  Optimizing photo (stripping EXIF, resizing to ≤2048px)…
                </p>
              )}

              {uploadError && (
                <div
                  role="alert"
                  className="p-4 rounded-2xl bg-[var(--color-cat-hazard)]/10 border border-[var(--color-cat-hazard)]/35 text-sm text-[var(--color-cat-hazard)] flex items-start gap-2.5"
                >
                  <AlertTriangle className="w-4.5 h-4.5 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-semibold">Upload or scan issue</p>
                    <p className="text-xs mt-0.5">{uploadError}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setUploadError(null)}
                    className="cursor-pointer"
                    aria-label="Dismiss error"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {aiNotConnectedMsg && (
                <div
                  role="status"
                  className="p-4 rounded-2xl surface-card border border-[var(--color-cat-hazard)]/40 text-sm space-y-2"
                >
                  <p className="font-semibold">{aiNotConnectedMsg}</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setTab('search')}
                      className="px-3 py-1.5 rounded-lg bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer"
                    >
                      Search an Item instead
                    </button>
                    <button
                      type="button"
                      onClick={runDemoScan}
                      className="px-3 py-1.5 rounded-lg surface-card text-xs font-semibold cursor-pointer"
                    >
                      Load labeled demonstration result
                    </button>
                  </div>
                </div>
              )}

              {/* Previews */}
              {photos.length > 0 && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {photos.map((p) => (
                      <div key={p.id} className="surface-card rounded-2xl overflow-hidden">
                        <div className="relative h-44 bg-[var(--theme-bg)]">
                          <img
                            src={p.previewUrl}
                            alt={p.originalName}
                            className="w-full h-full object-contain"
                          />
                          <button
                            type="button"
                            onClick={() => removePhoto(p.id)}
                            aria-label="Remove photo"
                            className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="p-3 space-y-2">
                          <p className="text-xs font-medium truncate">{p.originalName}</p>
                          <p className="text-[11px] text-[var(--theme-text-muted)] tabular-nums">
                            {formatBytes(p.originalSizeBytes)} → {formatBytes(p.optimizedSizeBytes)}
                            {p.convertedFromHeic ? ' · HEIC converted' : ''}
                          </p>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => rotatePhoto(p.id)}
                              className="px-2.5 py-1 rounded-lg bg-[var(--theme-bg)] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCw className="w-3 h-3" /> Rotate
                            </button>
                            <button
                              type="button"
                              onClick={() => cropPhotoSquare(p.id)}
                              className="px-2.5 py-1 rounded-lg bg-[var(--theme-bg)] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Crop className="w-3 h-3" /> {p.croppedSquare ? 'Cropped' : 'Square crop'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      value={userHint}
                      onChange={(e) => setUserHint(e.target.value)}
                      placeholder="Optional note (e.g., greasy inside, painted wood)…"
                      className="flex-1 px-3.5 py-2.5 rounded-xl surface-card text-sm"
                    />
                    <button
                      type="button"
                      onClick={runScan}
                      disabled={scanning || processingLocal}
                      className="px-5 py-2.5 rounded-xl bg-[var(--color-brand-dark)] text-[var(--color-accent)] font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      <Sparkles className="w-4 h-4" />
                      Analyze {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right panel: sample demo image + quick tips */}
            <div className="lg:col-span-5 space-y-4">
              <div className="surface-card rounded-3xl overflow-hidden">
                <img
                  src={GENERATED_ASSETS.scanSampleItems}
                  alt="Sample flatlay of a plastic bottle, banana peel, and AA battery"
                  className="w-full h-44 object-cover"
                />
                <div className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold">Try multi-item scan demo</h3>
                    <DemoBadge label="Demo sample" />
                  </div>
                  <p className="text-xs text-[var(--theme-text-muted)] leading-relaxed">
                    See how Smart Sort splits a single photo with 3 items (plastic bottle, banana peel, AA battery) into separate cards with safety overrides.
                  </p>
                  <button
                    type="button"
                    onClick={runDemoScan}
                    className="w-full py-2.5 rounded-xl bg-[var(--theme-tint)] text-[var(--color-brand-dark)] dark:text-[var(--theme-text)] text-xs font-semibold cursor-pointer"
                  >
                    Run demonstration result (3 items)
                  </button>
                </div>
              </div>

              <div className="surface-card rounded-2xl p-4 text-xs text-[var(--theme-text-muted)] space-y-1.5">
                <p className="font-semibold text-[var(--theme-text)]">Best photo tips</p>
                <p>· Place items on a bright, plain surface with space between them.</p>
                <p>· Photograph labels or inside grease stains for accurate sorting.</p>
                <p>· If AI is unsure (&lt;80%), always tap one of the alternatives or search manually.</p>
              </div>
            </div>
          </div>

          {/* Quality warning */}
          {imageQualityWarning && (
            <div
              role="alert"
              className="p-4 rounded-2xl bg-[var(--color-cat-hazard)]/10 border border-[var(--color-cat-hazard)]/30 text-sm text-[var(--color-cat-hazard)] flex items-center justify-between gap-3"
            >
              <span>{imageQualityWarning}</span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg bg-[var(--color-cat-hazard)] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                Retake photo
              </button>
            </div>
          )}

          {/* Scan Results */}
          <div aria-live="polite" className="space-y-4">
            {scanResults.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <h2 className="font-display text-2xl font-semibold">
                    Detected {scanResults.length} {scanResults.length === 1 ? 'item' : 'items'}
                  </h2>
                  {scanMode === 'demo' && <DemoBadge label="Demonstration result" />}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setScanResults([]);
                    setScanMode(null);
                  }}
                  className="text-xs font-medium text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Clear results
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <AnimatePresence>
                {scanResults.map((item, idx) => {
                  const confLabel =
                    item.confidence >= 0.8
                      ? 'Confident'
                      : item.confidence >= 0.5
                      ? 'Likely — please confirm'
                      : 'Not sure — please retake or search';
                  return (
                    <motion.article
                      key={`${item.name}-${idx}`}
                      initial={{ opacity: 0, y: 18, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ delay: idx * 0.1, duration: 0.32 }}
                      className="surface-card rounded-3xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[11px] text-[var(--theme-text-muted)]">
                              {item.material} · {item.condition}
                            </p>
                            <h3 className="font-display text-xl font-semibold leading-snug">
                              {item.name}
                            </h3>
                          </div>
                          <AnimatedBinIcon stream={item.stream} open size={42} />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <StreamBadge stream={item.stream} size="sm" />
                          <span className="text-xs text-[var(--theme-text-muted)] tabular-nums">
                            {Math.round(item.confidence * 100)}% · {confLabel}
                          </span>
                        </div>

                        {item.safetyOverrideApplied && (
                          <div className="p-2.5 rounded-xl bg-[var(--color-cat-hazard)]/10 text-[var(--color-cat-hazard)] text-xs flex items-start gap-2">
                            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>{item.safetyOverrideReason}</span>
                          </div>
                        )}

                        {item.hazards?.length > 0 && (
                          <div className="p-2.5 rounded-xl bg-[var(--color-cat-hazard)]/10 text-[var(--color-cat-hazard)] text-xs">
                            <strong>Warning:</strong> {item.hazards[0]}
                          </div>
                        )}

                        {item.confidence < 0.8 && item.alternatives?.length > 0 && (
                          <div className="text-xs space-y-1">
                            <p className="font-semibold text-[var(--theme-text-muted)]">Alternatives:</p>
                            <div className="flex flex-wrap gap-1.5">
                              {item.alternatives.slice(0, 3).map((alt) => (
                                <button
                                  key={alt}
                                  type="button"
                                  onClick={() => {
                                    setSearchQuery(alt);
                                    setTab('search');
                                  }}
                                  className="px-2 py-1 rounded-lg bg-[var(--theme-bg)] border border-[var(--theme-border)] text-[11px] cursor-pointer"
                                >
                                  {alt}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        <div>
                          <p className="text-xs font-semibold mb-1">How to prepare it</p>
                          <ul className="space-y-1 text-xs text-[var(--theme-text-muted)]">
                            {item.preparationSteps.map((st, sIdx) => (
                              <li key={sIdx} className="flex items-start gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--theme-primary)] shrink-0 mt-0.5" />
                                <span>{st}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="text-xs">
                          <p className="font-semibold">Where it goes</p>
                          <p className="text-[var(--theme-text-muted)] mt-0.5">{item.binOrDropOff}</p>
                        </div>

                        {item.reuseIdeas?.length > 0 && (
                          <div className="text-xs">
                            <p className="font-semibold">Reuse ideas</p>
                            <p className="text-[var(--theme-text-muted)] mt-0.5">
                              {item.reuseIdeas.slice(0, 2).join(' · ')}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="space-y-3 pt-3 border-t border-[var(--theme-border)]">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              addToPassport({
                                name: item.name,
                                stream: item.stream,
                                source: 'scan',
                                note: scanMode === 'demo' ? 'Demo scan' : 'AI scan',
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-[var(--theme-tint)] text-[var(--color-brand-dark)] dark:text-[var(--theme-text)] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Bookmark className="w-3.5 h-3.5" /> Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveSection('reuse')}
                            className="px-2.5 py-1.5 rounded-lg bg-[var(--theme-bg)] text-xs font-medium cursor-pointer"
                          >
                            Reuse
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveSection('donate')}
                            className="px-2.5 py-1.5 rounded-lg bg-[var(--theme-bg)] text-xs font-medium cursor-pointer"
                          >
                            Donate
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveSection('pickups')}
                            className="px-2.5 py-1.5 rounded-lg bg-[var(--theme-bg)] text-xs font-medium cursor-pointer"
                          >
                            Remind
                          </button>
                        </div>

                        {/* Was this right? feedback */}
                        <div className="text-[11px] text-[var(--theme-text-muted)]">
                          {feedbackMap[idx] ? (
                            <span className="text-[var(--theme-primary)] font-medium">
                              {feedbackMap[idx]}
                            </span>
                          ) : editingIdx === idx ? (
                            <div className="flex flex-wrap gap-1">
                              {(['Recyclable', 'Organic', 'Electronic', 'General', 'Hazardous'] as WasteStream[]).map(
                                (st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() => submitFeedback(idx, item, 'change', st)}
                                    className="px-2 py-0.5 rounded bg-[var(--theme-bg)] border border-[var(--theme-border)] cursor-pointer"
                                  >
                                    {st}
                                  </button>
                                )
                              )}
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span>Was this right?</span>
                              <button
                                type="button"
                                onClick={() => submitFeedback(idx, item, 'yes')}
                                className="inline-flex items-center gap-0.5 hover:text-[var(--theme-primary)] cursor-pointer"
                              >
                                <ThumbsUp className="w-3 h-3" /> Yes
                              </button>
                              <button
                                type="button"
                                onClick={() => submitFeedback(idx, item, 'no')}
                                className="inline-flex items-center gap-0.5 hover:text-[var(--color-cat-hazard)] cursor-pointer"
                              >
                                <ThumbsDown className="w-3 h-3" /> No
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingIdx(idx)}
                                className="underline cursor-pointer"
                              >
                                Change
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: OFFLINE SEARCH */}
      {tab === 'search' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="flex-1 relative">
              <Search className="w-4.5 h-4.5 text-[var(--theme-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSelectedItem(null);
                }}
                placeholder='Search "banana peel", "pizza box", "AA battery", "paint can", "old T-shirt"…'
                className="w-full pl-10 pr-12 py-3 rounded-2xl surface-card text-sm"
              />
              <button
                type="button"
                onClick={startVoiceSearch}
                aria-label="Voice search"
                className={`absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg cursor-pointer ${
                  listening
                    ? 'bg-[var(--color-cat-hazard)] text-white'
                    : 'text-[var(--theme-text-muted)] hover:text-[var(--theme-text)]'
                }`}
              >
                <Mic className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowHowItWorks((v) => !v)}
              className="px-4 py-3 rounded-2xl surface-card text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              {showHowItWorks ? 'Hide stream guide' : 'How sorting works'}
            </button>
          </div>

          {showHowItWorks && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {(['Recyclable', 'Organic', 'Electronic', 'General', 'Hazardous'] as WasteStream[]).map(
                (stream) => {
                  const rule = activeRegion.streams[stream];
                  return (
                    <div key={stream} className="surface-card rounded-2xl p-4 space-y-2">
                      <StreamBadge stream={stream} size="xs" />
                      <p className="text-xs font-semibold">{rule?.binColorName}</p>
                      <p className="text-xs text-[var(--theme-text-muted)] leading-relaxed">
                        {rule?.accepted}
                      </p>
                    </div>
                  );
                }
              )}
            </div>
          )}

          {/* Quick pills for acceptance tests */}
          <div className="flex flex-wrap gap-2">
            {[
              'Banana peel',
              'Clean glass bottle',
              'Greasy pizza box',
              'AA battery',
              'Old smartphone',
              'Chip packet',
              'Plastic water bottle',
              'Paint can',
              'Old T-shirt',
            ].map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setSearchQuery(term);
                  const found = itemsDb.find((i) =>
                    i.name.toLowerCase().includes(term.toLowerCase())
                  );
                  if (found) setSelectedItem(found);
                }}
                className="px-3 py-1.5 rounded-xl bg-[var(--theme-surface)] border border-[var(--theme-border)] text-xs font-medium hover:border-[var(--theme-primary)]/50 cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {searchSuggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition cursor-pointer flex items-center justify-between gap-3 ${
                    selectedItem?.id === item.id
                      ? 'bg-[var(--theme-tint)] border-[var(--theme-primary)]'
                      : 'surface-card hover:border-[var(--theme-primary)]/40'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{item.name}</p>
                    <p className="text-xs text-[var(--theme-text-muted)] truncate">
                      {item.regionDependent ? 'Region-dependent · ' : ''}
                      {item.prepare[0]}
                    </p>
                  </div>
                  <StreamBadge stream={item.stream} size="xs" />
                </button>
              ))}
              {searchSuggestions.length === 0 && (
                <p className="text-sm text-[var(--theme-text-muted)] p-6 text-center surface-card rounded-2xl">
                  No offline item matched &ldquo;{searchQuery}&rdquo;. Try Eco Assistant or another keyword.
                </p>
              )}
            </div>

            <div className="lg:col-span-7">
              {selectedItem ? (
                <div className="surface-card rounded-3xl p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-[var(--theme-text-muted)]">
                        Offline verified entry {selectedItem.regionDependent ? '· Local rules vary' : ''}
                      </p>
                      <h2 className="font-display text-3xl font-semibold mt-1">
                        {selectedItem.name}
                      </h2>
                      <div className="flex flex-wrap items-center gap-2 mt-2.5">
                        <StreamBadge stream={selectedItem.stream} size="md" />
                        {selectedItem.secondaryStream && (
                          <span className="text-xs text-[var(--theme-text-muted)]">
                            Also check: {selectedItem.secondaryStream}
                          </span>
                        )}
                      </div>
                    </div>
                    <AnimatedBinIcon stream={selectedItem.stream} open size={58} />
                  </div>

                  {selectedItem.hazards && (
                    <div className="p-4 rounded-2xl bg-[var(--color-cat-hazard)]/12 border border-[var(--color-cat-hazard)]/35 text-sm text-[var(--color-cat-hazard)] flex items-start gap-2.5">
                      <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">Safety warning — never in household bin</p>
                        <p className="text-xs mt-0.5">{selectedItem.hazards}</p>
                      </div>
                    </div>
                  )}

                  {selectedItem.id === 'greasy-pizza-box' && (
                    <div className="p-4 rounded-2xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-xs space-y-1">
                      <p className="font-semibold text-[var(--theme-text)]">
                        Region rule ({activeRegion.name}):
                      </p>
                      <p className="text-[var(--theme-text-muted)]">
                        {activeRegion.streams.Recyclable?.pizzaBoxRule}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-4 rounded-2xl bg-[var(--theme-bg)]">
                      <p className="text-xs font-semibold mb-1.5">1. Prepare</p>
                      <ul className="space-y-1 text-xs text-[var(--theme-text-muted)]">
                        {selectedItem.prepare.map((step, i) => (
                          <li key={i}>· {step}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="p-4 rounded-2xl bg-[var(--theme-bg)]">
                      <p className="text-xs font-semibold mb-1.5">2. Place</p>
                      <p className="text-xs text-[var(--theme-text-muted)] font-medium">
                        {activeRegion.streams[selectedItem.stream]?.binColorName}
                      </p>
                      <p className="text-xs text-[var(--theme-text-muted)] mt-1">
                        {selectedItem.doList[0]}
                      </p>
                    </div>
                    <div className="p-4 rounded-2xl bg-[var(--theme-bg)]">
                      <p className="text-xs font-semibold mb-1.5">3. Avoid</p>
                      <ul className="space-y-1 text-xs text-[var(--theme-text-muted)]">
                        {selectedItem.dontList.map((d, i) => (
                          <li key={i}>· {d}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-3 border-t border-[var(--theme-border)]">
                    <div>
                      <p className="font-semibold">Reuse ideas</p>
                      <ul className="mt-1 space-y-1 text-[var(--theme-text-muted)]">
                        {selectedItem.reuseIdeas.map((idea, i) => (
                          <li key={i}>· {idea}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold">Donation &amp; local note</p>
                      <p className="text-[var(--theme-text-muted)] mt-1">
                        {selectedItem.donationSuitability}
                      </p>
                      <p className="text-[var(--theme-text-muted)] mt-1">
                        {selectedItem.localNotes}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        addToPassport({
                          name: selectedItem.name,
                          stream: selectedItem.stream,
                          source: 'search',
                        })
                      }
                      className="px-4 py-2 rounded-xl bg-[var(--color-brand-dark)] text-[var(--color-accent)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Bookmark className="w-3.5 h-3.5" /> Save to Waste Passport
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSection('reuse')}
                      className="px-4 py-2 rounded-xl surface-card text-xs font-semibold cursor-pointer"
                    >
                      Reuse Ideas
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSection('donate')}
                      className="px-4 py-2 rounded-xl surface-card text-xs font-semibold cursor-pointer"
                    >
                      Donate It
                    </button>
                  </div>
                </div>
              ) : (
                <div className="surface-card rounded-3xl p-10 text-center text-sm text-[var(--theme-text-muted)] space-y-2">
                  <Trash2 className="w-8 h-8 mx-auto opacity-30" />
                  <p className="font-medium text-[var(--theme-text)]">Select an item to see exact sorting guidance</p>
                  <p className="text-xs">
                    All {itemsDb.length} entries work 100% offline with your selected region profile ({activeRegion.name}).
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SORT GAME */}
      {tab === 'game' && <SortGame />}
    </div>
  );
}
