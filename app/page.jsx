"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { ROLES } from "@/lib/constants";
import {
  Camera, HardHat, ShieldCheck, ArrowRight,
  MapPin, Users, CheckCircle2, Zap, Brain, Shield, Activity, Sparkles, AlertTriangle
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import GradientText from "@/components/ui/GradientText";
import GooeyNav from "@/components/ui/GooeyNav";
import TextCursor from "@/components/ui/TextCursor";
import { AppLayout, GlassCard, StatCard, ThemeSwitcher } from "@/components/ui/DesignSystem";

// Aurora uses WebGL — SSR must be disabled
const Aurora = dynamic(() => import("@/components/ui/Aurora"), { ssr: false });

const NAV_ITEMS = [
  { label: "Home",        href: "#hero" },
  { label: "Features",    href: "#features" },
  { label: "How It Works",href: "#how-it-works" },
  { label: "Access",      href: "#roles" },
  { label: "About",       href: "#about" },
];

export default function Landing() {
  const { user, role, loading } = useAuth();
  const router = useRouter();
  const heroRef = useRef(null);
  const [heroHovered, setHeroHovered] = useState(false);

  useEffect(() => {
    if (!loading && user && role) {
      const map = {
        [ROLES.ADMIN]: "/admin/dashboard",
        [ROLES.WORKER]: "/worker/dashboard",
        [ROLES.HELPER]: "/helper/home",
      };
      router.replace(map[role] || "/helper/home");
    }
  }, [loading, user, role, router]);

  if (loading || (user && role)) {
    return (
      <div className="flex h-screen items-center justify-center bg-civicbg transition-colors duration-300">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <AppLayout>
      <div className="relative min-h-screen overflow-x-hidden bg-civicbg text-civictext transition-colors duration-300">
        
        {/* Floating navbar */}
        <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between py-4 px-6 max-w-5xl mx-auto w-full">
          <div className="flex-1" />
          <div className="relative overflow-hidden rounded-full border border-civicborder bg-civicsurface/80 px-2 py-1.5 shadow-2xl backdrop-blur-xl transition-colors duration-300">
            <GooeyNav
              items={NAV_ITEMS}
              animationTime={600}
              particleCount={12}
              particleDistances={[80, 10]}
              particleR={90}
              timeVariance={250}
              colors={[1, 2, 3, 1, 2, 3]}
              initialActiveIndex={0}
            />
          </div>
          <div className="flex-1 flex justify-end">
            <ThemeSwitcher />
          </div>
        </header>

        {/* Hero Area */}
        <section
          id="hero"
          ref={heroRef}
          className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 pt-24 pb-16"
          onMouseEnter={() => setHeroHovered(true)}
          onMouseLeave={() => setHeroHovered(false)}
        >
          <div className="pointer-events-none absolute inset-0">
            <Aurora
              colorStops={["#3b82f6", "#8b5cf6", "#f97316"]}
              blend={0.5}
              amplitude={1.0}
              speed={0.6}
            />
          </div>

          <div
            className="pointer-events-none absolute inset-0 dark:block hidden"
            style={{
              background: "radial-gradient(circle at 50% 50%, transparent 20%, #050505 100%)",
            }}
          />
          <div
            className="pointer-events-none absolute inset-0 dark:hidden block"
            style={{
              background: "radial-gradient(circle at 50% 50%, transparent 20%, #f9fafb 100%)",
            }}
          />

          {heroHovered && (
            <div className="pointer-events-none absolute inset-0 z-10">
              <TextCursor
                text="✨"
                spacing={90}
                followMouseDirection={true}
                randomFloat={true}
                exitDuration={0.3}
                removalInterval={25}
                maxPoints={8}
              />
            </div>
          )}

          <div className="relative z-20 mx-auto max-w-4xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/5 px-4 py-1.5 text-xs font-semibold text-blue-400">
              <Zap className="h-3.5 w-3.5" />
              Next-Gen Smart City Infrastructure
            </div>

            <h1 className="mb-2 leading-none">
              <GradientText
                colors={["#3b82f6", "#8b5cf6", "#f97316"]}
                animationSpeed={7}
                showBorder={false}
                className="text-6xl font-extrabold sm:text-7xl md:text-8xl tracking-tight"
              >
                CivicMind AI
              </GradientText>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-civicmuted sm:text-xl">
              Transforming urban reporting through computer vision, text vectorization, and rank models. Real-time mapping, automated worker assignment, and proactive maintenance logs.
            </p>

            {/* Quick Stats */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-8 sm:gap-12">
              {[
                { icon: MapPin,       value: "100%",        label: "Geo-Tracked" },
                { icon: Brain,        value: "YOLOv8 + NLP", label: "Edge Analysis" },
                { icon: CheckCircle2, value: "XGBoost",     label: "Priority Logic" },
              ].map(({ icon: Icon, value, label }) => (
                <div key={label} className="flex flex-col items-center gap-1">
                  <Icon className="h-4 w-4 text-civicmuted" />
                  <span className="text-lg font-bold text-civictext mt-1">{value}</span>
                  <span className="text-[10px] uppercase tracking-wider text-civicmuted">{label}</span>
                </div>
              ))}
            </div>

            <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
              <Link
                href="/login/helper"
                className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition-all hover:scale-105 hover:bg-blue-500"
              >
                Access Portal
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="#roles"
                className="inline-flex items-center gap-2 rounded-full border border-white/5 bg-white/5 px-8 py-3 text-sm font-semibold text-gray-300 transition hover:bg-white/10 hover:text-white"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById("roles")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Explore Roles
              </Link>
            </div>
          </div>
        </section>

        {/* Features Grids */}
        <section id="features" className="py-24 px-6 relative z-20 border-t border-civicborder bg-civicsurface/40 transition-colors duration-300">
          <div className="mx-auto max-w-5xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-500">Features</p>
            <h2 className="text-3xl font-extrabold text-civictext sm:text-4xl mt-2">Enterprise-grade civic intelligence</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-civicmuted">
              A comprehensive toolset bridging the gap between local citizens, service crews, and government authorities.
            </p>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 text-left">
              {FEATURES.map((f, i) => (
                <GlassCard key={i} className="hover:border-blue-500/20">
                  <div className="mb-4 inline-flex rounded-xl bg-blue-500/10 p-3 text-blue-400">
                    <f.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mb-1 text-base font-bold text-civictext">{f.title}</h3>
                  <p className="text-xs leading-relaxed text-civicmuted">{f.description}</p>
                </GlassCard>
              ))}
            </div>
          </div>
        </section>

        {/* Timeline Workflow */}
        <section id="how-it-works" className="py-24 px-6 relative z-20 border-t border-civicborder">
          <div className="mx-auto max-w-4xl">
            <div className="mb-16 text-center">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-500">Workflow</p>
              <h2 className="text-3xl font-extrabold text-civictext sm:text-4xl mt-2">Platform lifecycle operations</h2>
            </div>

            <div className="relative space-y-8 pl-8 md:pl-0 flex flex-col">
              <div className="absolute left-8 top-2 bottom-2 w-0.5 bg-civicborder hidden md:block" />
              {STEPS.map((step, idx) => (
                <div key={idx} className="relative flex gap-6 md:gap-8 items-start">
                  <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-civicborder bg-civicsurface text-xs font-bold text-civictext shadow-xl transition-colors duration-300">
                    {idx + 1}
                  </div>
                  <div className="flex-1 rounded-2xl border border-civicborder bg-civicsurface/10 p-5 transition-colors duration-300">
                    <h3 className="font-semibold text-civictext text-sm">{step.title}</h3>
                    <p className="text-xs text-civicmuted mt-1 leading-relaxed">{step.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Green nature & sustainability section */}
        <section id="green-initiative" className="py-24 px-6 relative z-20 border-t border-civicborder bg-emerald-500/5">
          <div className="mx-auto max-w-5xl">
            <div className="grid gap-12 md:grid-cols-2 items-center">
              <div className="text-left">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/5 px-4 py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <span className="text-sm">🌱</span> Sustainable Infrastructure
                </div>
                <h2 className="text-3xl font-extrabold text-civictext sm:text-4xl leading-tight">
                  Driving eco-friendly & green urban planning
                </h2>
                <p className="mt-4 text-sm text-civicmuted leading-relaxed">
                  CivicSense integrates environmental impact scores to incentivize community action. By tracking issue reports like water leaks, flooding, or fallen trees, our platform automatically flags ecology concerns and helps restore green spaces.
                </p>
                <div className="mt-8 space-y-4">
                  {[
                    "Protects green assets and tracks environmental hazards in real time.",
                    "Integrates with local forestry departments for automated sapling planting programs.",
                    "Boosts your profile ranking and community reputation score with Green badges."
                  ].map((text, idx) => (
                    <div key={idx} className="flex items-start gap-3">
                      <div className="mt-1 rounded-full bg-emerald-500/20 p-1 text-emerald-600 dark:text-emerald-400 shrink-0">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </div>
                      <p className="text-xs text-civicmuted leading-tight">{text}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative overflow-hidden rounded-3xl border border-civicborder shadow-2xl">
                <img 
                  src="/green_smart_city.png" 
                  alt="Sustainable green smart city with trees and eco gardens" 
                  className="w-full object-cover aspect-video md:aspect-square hover:scale-105 transition-transform duration-500" 
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-6 left-6 text-left">
                  <p className="text-[10px] font-bold text-emerald-300 uppercase tracking-widest">Eco-Oasis Simulation</p>
                  <p className="text-sm font-extrabold text-white">Visualizing carbon-neutral civic hubs</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Roles Gate Selection */}
        <section id="roles" className="py-24 px-6 relative z-20 border-t border-civicborder bg-civicsurface/40 transition-colors duration-300">
          <div className="mx-auto max-w-5xl">
            <div className="mb-16 text-center">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-500">Secure Access</p>
              <h2 className="text-3xl font-extrabold text-civictext sm:text-4xl mt-2">Select your access terminal</h2>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {[
                {
                  href: "/login/helper",
                  icon: Camera,
                  title: "Citizen Circle",
                  desc: "Submit geo-tagged images, track resolution milestones, and earn contributor points on the community board.",
                  btnText: "Access Portal",
                  accent: "border-green-500/20 hover:border-green-500/40 bg-green-500/[0.02] text-green-500"
                },
                {
                  href: "/login/worker",
                  icon: HardHat,
                  title: "Field Officer",
                  desc: "View assigned routes, update status on-site (Start/Escalate), and upload proof-of-work completions.",
                  btnText: "Field Console",
                  accent: "border-amber-500/20 hover:border-amber-500/40 bg-amber-500/[0.02] text-amber-500"
                },
                {
                  href: "/login/admin",
                  icon: ShieldCheck,
                  title: "Administrator",
                  desc: "Assign field tickets, manage maintenance schedules, post announcements, and view analytics.",
                  btnText: "Admin Console",
                  accent: "border-blue-500/20 hover:border-blue-500/40 bg-blue-500/[0.02] text-blue-500"
                }
              ].map((roleCard, idx) => (
                <Link
                  key={idx}
                  href={roleCard.href}
                  className={`group relative flex flex-col justify-between rounded-2xl border p-6 transition-all hover:scale-[1.01] hover:shadow-2xl cursor-pointer ${roleCard.accent}`}
                >
                  <div className="text-left">
                    <div className="mb-4 inline-flex rounded-xl bg-civicglass p-3 border border-civicborder text-civictext">
                      <roleCard.icon className="h-6 w-6" />
                    </div>
                    <h3 className="text-lg font-bold text-civictext">{roleCard.title}</h3>
                    <p className="text-xs leading-relaxed text-civicmuted mt-2">{roleCard.desc}</p>
                  </div>
                  <div className="mt-6 flex items-center gap-1 text-xs font-semibold">
                    {roleCard.btnText}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Project Summary */}
        <section id="about" className="py-24 px-6 border-t border-civicborder relative z-20">
          <div className="mx-auto max-w-5xl">
            <div className="mb-14 text-center">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-500">Overview</p>
              <h2 className="text-3xl font-extrabold text-civictext sm:text-4xl mt-2">Enterprise Smart City Suite</h2>
              <p className="mx-auto mt-4 max-w-2xl text-xs leading-relaxed text-civicmuted">
                CivicMind AI provides crowdsourced report analytics through vision bounding checks, NLP urgency vectorization, and smart distance auto-assignment. SQLite persistence ensures reliable service execution.
              </p>
            </div>
            <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
              <StatCard label="Resolved Issues" value="1,240+" icon={CheckCircle2} colorClass="text-green-400" bgClass="bg-green-500/10" />
              <StatCard label="Active Personnel" value="48" icon={Users} colorClass="text-blue-400" bgClass="bg-blue-500/10" />
              <StatCard label="AI Auto-Assigns" value="94%" icon={Brain} colorClass="text-purple-400" bgClass="bg-purple-500/10" />
              <StatCard label="Average Resolution" value="2.1d" icon={Activity} colorClass="text-orange-400" bgClass="bg-orange-500/10" />
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-civicborder py-12 text-center text-xs text-civicmuted relative z-20 transition-colors duration-300">
          <p>CivicMind AI &mdash; Advanced Urban Infrastructure Resolution System</p>
          <p className="mt-1 text-[10px] text-civicmuted opacity-75">Empowering Communities through Smart Architecture &middot; MIT License</p>
        </footer>
      </div>
    </AppLayout>
  );
}

const FEATURES = [
  {
    icon: Camera,
    title: "Geo-Tagged Photos",
    description: "GPS coordinate validation ensures precise reporting logs directly from citizen mobile cameras."
  },
  {
    icon: Brain,
    title: "YOLOv8 Object Detection",
    description: "Real-time Vision API classifies issues automatically into infrastructure divisions (potholes, lights, waste)."
  },
  {
    icon: Zap,
    title: "XGBoost Severity Predict",
    description: "Machine learning ranks priority based on description intensity, object labels, and community weights."
  },
  {
    icon: MapPin,
    title: "Interactive Operations Map",
    description: "A customized dark basemap maps issue coordinates, clusters markers, and helps workers navigate."
  },
  {
    icon: Activity,
    title: "Analytics Tracking",
    description: "Category breakdown ratios, monthly performance timelines, and resolution rates in a single pane."
  },
  {
    icon: Shield,
    title: "Deduplication Engines",
    description: "Checks coordinates within a 100m radius to group overlapping requests, bypassing duplicate work orders."
  }
];

const STEPS = [
  {
    title: "Report Filing",
    description: "Citizens upload details. The system captures geo-coordinates, photo buffers, and optional voice notes."
  },
  {
    title: "AI Analysis",
    description: "Models analyze the image and text to identify targets, calculate confidence scales, and verify priority rank."
  },
  {
    title: "Deduplication & Clustering",
    description: "We filter nearby tickets to merge duplicate files, allocating extra community upvotes to parent issues."
  },
  {
    title: "Auto-Assignment",
    description: "Proximity coordinates and current tasks determine the closest available officer for automatic dispatch."
  },
  {
    title: "Field Action",
    description: "Crews navigate to sites via coordinates, complete repairs, and submit resolution images for verification."
  }
];
