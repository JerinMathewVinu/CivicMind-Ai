"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { MapPin, ChevronRight, CheckCircle, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AppLayout } from "@/components/ui/DesignSystem";

const INDIAN_CITIES = [
  { name: "Agartala",           state: "Tripura",                     lat: 23.8315, lng: 91.2868 },
  { name: "Aizawl",             state: "Mizoram",                     lat: 23.7307, lng: 92.7173 },
  { name: "Amaravati",          state: "Andhra Pradesh",              lat: 16.5131, lng: 80.5165 },
  { name: "Bengaluru",          state: "Karnataka",                   lat: 12.9716, lng: 77.5946 },
  { name: "Bhopal",             state: "Madhya Pradesh",              lat: 23.2599, lng: 77.4126 },
  { name: "Bhubaneswar",        state: "Odisha",                      lat: 20.2961, lng: 85.8245 },
  { name: "Chandigarh",         state: "Punjab & Haryana",            lat: 30.7333, lng: 76.7794 },
  { name: "Chennai",            state: "Tamil Nadu",                  lat: 13.0827, lng: 80.2707 },
  { name: "Delhi",              state: "Delhi",                       lat: 28.7041, lng: 77.1025 },
  { name: "Jaipur",             state: "Rajasthan",                   lat: 26.9124, lng: 75.7873 },
  { name: "Kolkata",            state: "West Bengal",                 lat: 22.5726, lng: 88.3639 },
  { name: "Mumbai",             state: "Maharashtra",                 lat: 19.0760, lng: 72.8777 },
  { name: "Siliguri",           state: "West Bengal",                 lat: 26.7271, lng: 88.3953 },
];

const STEPS = ["location", "welcome"];

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createClient();

  const [step, setStep] = useState(0);            // 0=location, 1=welcome
  const [locState, setLocState] = useState("idle"); // idle | detecting | detected | manual
  const [detected, setDetected] = useState(null);
  const [selectedCity, setSelectedCity] = useState("");
  const [saving, setSaving] = useState(false);

  const detectLocation = () => {
    if (!navigator.geolocation) { setLocState("manual"); return; }
    setLocState("detecting");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        const nearest = INDIAN_CITIES.reduce((best, city) => {
          const d = Math.hypot(city.lat - lat, city.lng - lng);
          return d < best.d ? { city, d } : best;
        }, { city: INDIAN_CITIES[0], d: Infinity }).city;
        setDetected({ ...nearest, lat, lng });
        setLocState("detected");
      },
      () => setLocState("manual"),
      { timeout: 8000, maximumAge: 60000 }
    );
  };

  const finish = async (city) => {
    setSaving(true);
    try {
      await fetch("/api/me?t=" + Date.now(), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ has_onboarded: true }),
      });

      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase
          .from("profiles")
          .update({ has_onboarded: true })
          .eq("id", user.id);
      }
    } catch {}
    setSaving(false);
    setStep(1);  // welcome step
    setTimeout(() => {
      window.location.href = "/helper/home";
    }, 2200);
  };

  const chosenCity = locState === "detected" ? detected
    : INDIAN_CITIES.find((c) => c.name === selectedCity);

  return (
    <AppLayout>
      <div className="min-h-screen flex flex-col items-center justify-center px-6 py-12 bg-[#050505] relative overflow-hidden">
        
        {/* Ambient grids */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute w-80 h-80 rounded-full opacity-5 blur-[120px] bg-blue-500 top-1/4 left-1/4" />
          <div className="absolute w-80 h-80 rounded-full opacity-5 blur-[120px] bg-violet-500 bottom-1/4 right-1/4" />
        </div>

        <div className="relative z-10 w-full max-w-sm flex flex-col items-center">
          
          {/* STEP 0: Location Detect */}
          {step === 0 && (
            <motion.div
              className="w-full flex flex-col items-center"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <LogoMark />
              <h2 className="text-xl font-extrabold mt-6 text-white tracking-tight">Confirm Location</h2>
              <p className="text-xs text-gray-500 mt-1 text-center max-w-xs leading-relaxed">
                Confirm your primary operational municipality circle.
              </p>

              <div className="w-full mt-8">
                {locState === "idle" && (
                  <div className="space-y-3">
                    <motion.button
                      onClick={detectLocation}
                      className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-white font-bold text-xs bg-blue-600 hover:bg-blue-500 cursor-pointer"
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                    >
                      <MapPin className="w-4 h-4" />
                      Auto-detect Location
                    </motion.button>
                    <button
                      onClick={() => setLocState("manual")}
                      className="w-full py-3.5 rounded-2xl text-xs font-semibold bg-white/5 border border-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
                    >
                      Choose manually
                    </button>
                  </div>
                )}

                {locState === "detecting" && (
                  <div className="flex flex-col items-center gap-3 py-6">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                    <p className="text-xs text-gray-500">Querying satellite locks...</p>
                  </div>
                )}

                {locState === "detected" && detected && (
                  <div className="space-y-4">
                    <div className="px-4 py-5 rounded-2xl text-center border border-green-500/25 bg-green-500/[0.02]">
                      <CheckCircle className="w-6 h-6 mx-auto mb-2 text-green-400" />
                      <p className="text-[10px] text-green-400 uppercase tracking-widest font-bold">Locks Confirmed</p>
                      <p className="font-extrabold text-lg text-white mt-1.5">{detected.name}</p>
                      <p className="text-[10px] text-gray-500 mt-0.5">{detected.state}</p>
                    </div>
                    <motion.button
                      onClick={() => finish(detected)}
                      disabled={saving}
                      className="w-full py-3.5 rounded-2xl text-white font-bold text-xs bg-blue-600 hover:bg-blue-500 flex items-center justify-center gap-1.5 cursor-pointer"
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                    >
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
                      Use Detected Location
                    </motion.button>
                  </div>
                )}

                {locState === "manual" && (
                  <div className="space-y-3">
                    <select
                      value={selectedCity}
                      onChange={(e) => setSelectedCity(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl text-sm border border-white/10 bg-[#0d0d0d] text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10 cursor-pointer"
                    >
                      <option value="" className="text-gray-500">Select city...</option>
                      {INDIAN_CITIES.map((c) => (
                        <option key={c.name} value={c.name} className="bg-[#0d0d0d]">{c.name}, {c.state}</option>
                      ))}
                    </select>
                    <motion.button
                      onClick={() => selectedCity && finish(chosenCity)}
                      disabled={!selectedCity || saving}
                      className="w-full py-3.5 rounded-2xl text-white font-bold text-xs bg-blue-600 hover:bg-blue-500 flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
                      whileHover={selectedCity ? { scale: 1.01 } : {}}
                      whileTap={selectedCity ? { scale: 0.99 } : {}}
                    >
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <ChevronRight className="w-4 h-4" />}
                      Confirm Selection
                    </motion.button>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* STEP 1: Welcome Redirect */}
          {step === 1 && (
            <motion.div
              className="w-full flex flex-col items-center text-center"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <div className="w-20 h-20 rounded-full flex items-center justify-center mb-6 bg-green-500/10 border border-green-500/25 animate-pulse">
                <CheckCircle className="w-10 h-10 text-green-400" />
              </div>
              <h1 className="text-2xl font-extrabold text-white tracking-tight">Welcome to CivicMind!</h1>
              <p className="text-xs text-gray-500 mt-2 max-w-xs leading-relaxed">You&apos;re all set. Start reporting civic issues and helping your community.</p>
              <div className="mt-8 flex flex-col items-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
                <p className="text-[10px] text-gray-600 font-mono">Syncing account matrices...</p>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}

function LogoMark() {
  return (
    <div className="relative w-16 h-16">
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{
          background: "conic-gradient(from 0deg, #3b82f6, #f97316, #8b5cf6, #3b82f6)",
          padding: "2px",
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: 7, repeat: Infinity, ease: "linear" }}
      />
      <div className="absolute inset-[2px] rounded-full flex items-center justify-center bg-[#050505]">
        <MapPin className="w-6 h-6 text-blue-400" />
      </div>
    </div>
  );
}
