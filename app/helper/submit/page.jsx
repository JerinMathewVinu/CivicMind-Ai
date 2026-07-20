"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  Camera, Mic, MapPin, FileText, ChevronRight, ChevronLeft,
  AlertCircle, Loader2, CheckCircle, X
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { uploadToSupabase } from "@/lib/utils";
import { CATEGORIES } from "@/lib/constants";
import useGeolocation from "@/hooks/useGeolocation";
import GeoCamera from "@/components/camera/GeoCamera";
import { VoiceRecorder } from "@/components/report/VoiceRecorder";
import { AppLayout, GlassCard, ProgressStepper, FileDropzone, LocationPicker } from "@/components/ui/DesignSystem";

export default function SubmitReport() {
  const router = useRouter();
  const { user, supabase } = useAuth();
  const { position, accuracy, error: geoError, loading: geoLoading } = useGeolocation();

  const [step, setStep] = useState(0);
  const [photo, setPhoto] = useState(null);
  const [title, setTitle] = useState("New Report");
  const [description, setDescription] = useState("Pending AI Analysis");
  const [category, setCategory] = useState("other");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  const steps = ["Media Capture", "Geo Validation"];

  const canAdvance = () => {
    if (step === 0) return !!photo;
    if (step === 1) return !!position;
    return false;
  };

  const handleSubmit = async () => {
    if (!photo || !position) {
      setError("Please capture a photo and verify your location.");
      return;
    }
    setSubmitting(true);
    setError(null);

    try {
      // 1. Upload photo
      const imageUrl = await uploadToSupabase(supabase, photo.blob, "report-images", "reports");

      // 2. Create report
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          category,
          image_url: imageUrl,
          voice_url: null,
          lat: position.lat,
          lng: position.lng,
          reporter_id: user.id,
        }),
      });

      if (!res.ok) throw new Error((await res.json()).error || "Failed to submit");
      const { report } = await res.json();

      // 3. Trigger analysis + deduplication in background
      fetch("/api/check-duplicate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId: report.id, lat: position.lat, lng: position.lng,
          category, description,
        }),
      }).catch(() => {});

      setSubmitted(true);
      setTimeout(() => router.push("/helper/my-reports"), 2200);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-screen text-center px-6 bg-civicbg text-civictext transition-colors duration-300">
          <motion.div
            className="w-20 h-20 rounded-full flex items-center justify-center mb-6 bg-green-500/10 border border-green-500/30"
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            <CheckCircle className="w-10 h-10 text-green-400" />
          </motion.div>
          <h2 className="text-xl font-extrabold text-civictext">Report Submitted!</h2>
          <p className="text-xs text-gray-500 mt-2 max-w-xs leading-relaxed">
            FastAPI models will process the image logs shortly. Re-routing you to your submission circle.
          </p>
        </div>
      </AppLayout>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-civicbg text-civictext transition-colors duration-300">
      {/* Header & Stepper */}
      <div className="border-b border-civicborder bg-civicsurface px-6 py-5 transition-colors duration-300">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => step > 0 ? setStep(s => s - 1) : router.back()}
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-white/5 border border-white/10 text-gray-400 hover:text-white"
          >
            <ChevronLeft className="w-4.5 h-4.5" />
          </button>
          <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
            Submit Civic Ticket
          </span>
          <span className="text-xs text-gray-500 font-mono">
            {step + 1}/{steps.length}
          </span>
        </div>
        <ProgressStepper current={step} steps={steps} />
      </div>

      {/* Main Steps Container */}
      <main className="flex-1 px-6 py-6 overflow-y-auto max-w-lg mx-auto w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Step 1: Capture Media */}
            {step === 0 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-white tracking-tight">Camera Feed Capture</h2>
                  <p className="text-xs text-gray-500 mt-1">
                    Provide a clear photo of the civic issue target zone.
                  </p>
                </div>
                <GeoCamera onCapture={setPhoto} onFileSelect={setPhoto} />
                {photo?.url && (
                  <div className="relative rounded-2xl overflow-hidden border border-white/10">
                    <img src={photo.url} alt="Preview" className="w-full h-48 object-cover" />
                    <button
                      onClick={() => setPhoto(null)}
                      className="absolute top-2.5 right-2.5 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/85"
                    >
                      <X className="w-4.5 h-4.5" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Location Review */}
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-bold text-white tracking-tight">Location Verification</h2>
                  <p className="text-xs text-gray-500 mt-1">
                    Verify geo-satellite pins before filing.
                  </p>
                </div>

                <LocationPicker
                  loading={geoLoading}
                  position={position}
                  error={geoError}
                />

                {/* Summary Panel */}
                <div className="rounded-2xl border border-civicborder bg-civicsurface/10 p-5 space-y-3 text-xs leading-relaxed transition-colors duration-300">
                  <p className="font-bold text-civictext mb-2 uppercase text-[10px] tracking-wider text-gray-500">Submission Summary</p>
                  {photo?.url && (
                    <img src={photo.url} alt="" className="w-full h-32 object-cover rounded-xl border border-white/5" />
                  )}
                  <div className="flex justify-between py-1 border-b border-white/5">
                    <span className="text-gray-500">Predicted Category</span>
                    <span className="font-semibold text-blue-400 capitalize">Auto-detecting via YOLOv8</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-white/5">
                    <span className="text-gray-500">Priority Severity</span>
                    <span className="font-semibold text-indigo-400">Auto-evaluating via XGBoost</span>
                  </div>
                </div>

                {error && (
                  <div className="flex items-center gap-2 p-3.5 rounded-xl text-xs bg-red-500/5 border border-red-500/20 text-red-400">
                    <AlertCircle className="w-4.5 h-4.5 shrink-0" />
                    {error}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Stepper Buttons */}
      <div className="border-t border-civicborder bg-civicsurface px-6 py-4.5 flex gap-3 transition-colors duration-300">
        {step < steps.length - 1 ? (
          <button
            onClick={() => setStep(s => s + 1)}
            disabled={!canAdvance()}
            className="w-full py-3.5 rounded-2xl text-white font-bold text-xs bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-500/10 disabled:opacity-40 transition-all cursor-pointer flex items-center justify-center gap-1.5"
          >
            Continue <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={submitting || !position}
            className="w-full py-3.5 rounded-2xl text-white font-bold text-xs bg-green-600 hover:bg-green-500 shadow-lg shadow-green-500/10 disabled:opacity-40 transition-all cursor-pointer flex items-center justify-center gap-1.5"
          >
            {submitting ? (
              <><Loader2 className="w-4.5 h-4.5 animate-spin" /> Uploading Logs...</>
            ) : (
              <><CheckCircle className="w-4.5 h-4.5" /> Submit Ticket</>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
