// Jemara, aplikasi React JavaScript (JSX) untuk belajar bahasa isyarat Indonesia.
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim, fileToBase64 } from "./runtime-client";
import { ArrowRight, Award, BadgeCheck, BellRing, BookOpen, Bus, CalendarDays, Camera, CloudSun, House, ImagePlus, PawPrint, PersonStanding, Check, CheckCircle2, ChevronDown, Crown, Eye, EyeOff, Flame, GraduationCap, Hand, Hash, Heart, HeartHandshake, HeartPulse, Info, Layers, LayoutDashboard, Lock, LogOut, Mail, MapPin, Medal, Megaphone, Menu, MessageCircle, MessagesSquare, Palette, Play, Puzzle, RefreshCw, Repeat, RotateCcw, ScrollText, Search, Send, Settings, ShieldCheck, Star, Sun, Target, Trash2, Trophy, Type, User, Users, UtensilsCrossed, X, XCircle, Zap } from "lucide-react";
import { api } from "./api";
import { ALL_SIGNS, MODULES, SENTENCES, TOTAL_SIGNS, TOTAL_VOCAB } from "./data";
import logoUrl from "./assets/logo.webp";
import logoTransparentUrl from "./assets/logo-transparent.png";
// Batas input form, disamakan dengan validasi di server.
const FIELDS = {
    login: { email: { maxLength: 120 }, password: { maxLength: 72 } },
    register: { name: { maxLength: 60 }, email: { maxLength: 120 }, password: { maxLength: 72 } },
    requestPasswordReset: { email: { maxLength: 120 } },
    resetPassword: { code: { maxLength: 6 }, newPassword: { maxLength: 72 } },
    updateProfile: { name: { maxLength: 60 } },
    changePassword: { currentPassword: { maxLength: 72 }, newPassword: { maxLength: 72 } },
};
const TOKEN_KEY = "jemara-token";
// Satu warna aksen untuk seluruh UI: teal, di atas netral putih/krem/abu.
// Kunci warna lama dipertahankan agar data modul tidak berubah.
// Sistem desain referensi: tinta hitam untuk aksi utama, satu aksen
// burnt-orange untuk sorotan, permukaan abu terang. Logo tetap berwarna.
const COLOR = {
    pink: { main: "#0a0a0a", dark: "#000000", soft: "#f1f0ee" },
    orange: { main: "#0a0a0a", dark: "#000000", soft: "#f1f0ee" },
    yellow: { main: "#0a0a0a", dark: "#000000", soft: "#f1f0ee" },
    green: { main: "#0a0a0a", dark: "#000000", soft: "#f1f0ee" },
    blue: { main: "#0a0a0a", dark: "#000000", soft: "#f1f0ee" },
};
const MODULE_ICONS = {
    hand: Hand,
    type: Type,
    hash: Hash,
    users: Users,
    palette: Palette,
    sun: Sun,
    heart: Heart,
    tanya: MessageCircle,
    waktu: CalendarDays,
    makanan: UtensilsCrossed,
    tempat: MapPin,
    sekolah: GraduationCap,
    sehat: HeartPulse,
    transport: Bus,
    hewan: PawPrint,
    rumah: House,
    tubuh: PersonStanding,
    cuaca: CloudSun,
};
function todayStr() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const a = copy[i];
        const b = copy[j];
        if (a !== undefined && b !== undefined) {
            copy[i] = b;
            copy[j] = a;
        }
    }
    return copy;
}
function xpOf(me) {
    if (typeof me.xp === "number")
        return me.xp;
    return me.completedModules.length * 50 + me.quizResults.reduce((sum, q) => sum + q.score * 10, 0);
}
function Logo({ size = 40 }) {
    return (<img src={logoUrl} alt="Logo Jemara: tangan dari potongan puzzle warna-warni" width={size} height={size} className="shrink-0 rounded-2xl object-cover" style={{ width: size, height: size }}/>);
}
function Wordmark({ size = 40, onClick }) {
    const inner = (<>
      <Logo size={size}/>
      <span className="font-display text-2xl font-semibold tracking-tight text-[var(--text)]">
        Jema<span style={{ color: "var(--pink)" }}>ra</span>
      </span>
    </>);
    if (!onClick)
        return <span className="inline-flex items-center gap-2">{inner}</span>;
    return (<button type="button" onClick={onClick} aria-label="Jemara, ke beranda" className="inline-flex items-center gap-2">
      {inner}
    </button>);
}

function initialsOf(name) {
    const parts = (name || "?").trim().split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] ?? "?";
    const second = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
    return (first + second).toUpperCase();
}
function Avatar({ name, src, size = 40, className = "" }) {
    if (src) {
        return (<img src={src} alt={`Foto profil ${name}`} width={size} height={size} className={`shrink-0 rounded-full object-cover ${className}`} style={{ width: size, height: size }}/>);
    }
    return (<span aria-hidden className={`font-display flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${className}`} style={{ width: size, height: size, background: "var(--accent)", fontSize: Math.max(12, Math.round(size * 0.38)) }}>
      {initialsOf(name)}
    </span>);
}
function ChunkyButton({ children, onClick, color = "pink", variant = "solid", disabled, type = "button", className = "", ariaLabel, }) {
    const c = COLOR[color];
    const style = variant === "solid"
        ? { background: c.main, color: "#fff", ["--btn-shadow"]: c.dark }
        : variant === "soft"
            ? { background: c.soft, color: c.dark, ["--btn-shadow"]: c.main }
            : { background: "#fff", color: "var(--text)", border: "2px solid var(--border)", ["--btn-shadow"]: "var(--border)" };
    return (<button type={type} onClick={onClick} disabled={disabled} aria-label={ariaLabel} className={`btn-chunky inline-flex items-center justify-center gap-2 whitespace-nowrap px-6 py-3 text-base ${className}`} style={style}>
      {children}
    </button>);
}
function Field({ label, error, children, }) {
    return (<label className="field block">
      <span className="mb-1.5 block text-sm font-extrabold text-[var(--text)]">{label}</span>
      {children}
      {error ? (<span role="alert" className="mt-1.5 block text-sm font-bold" style={{ color: "var(--pink-dark)" }}>
          {error}
        </span>) : null}
    </label>);
}
const inputClass = "w-full rounded-2xl border-2 border-[var(--border)] bg-white px-4 py-3 text-base font-semibold text-[var(--text)] outline-none transition placeholder:font-semibold placeholder:text-[var(--dim)] focus:border-[var(--blue)]";
function ErrorBanner({ message }) {
    return (<div role="alert" className="toast-in flex items-start gap-2 rounded-2xl px-4 py-3 text-sm font-bold" style={{ background: "var(--pink-soft)", color: "var(--pink-dark)" }}>
      <XCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden/>
      <span>{message}</span>
    </div>);
}
function SuccessBanner({ message }) {
    return (<div role="status" className="toast-in flex items-start gap-2 rounded-2xl px-4 py-3 text-sm font-bold" style={{ background: "var(--green-soft)", color: "var(--green-dark)" }}>
      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden/>
      <span>{message}</span>
    </div>);
}
function ProgressBar({ value, color = "green" }) {
    const pct = Math.max(0, Math.min(100, Math.round(value)));
    return (<div className="h-4 w-full overflow-hidden rounded-full" style={{ background: COLOR[color].soft }} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className="xp-shine h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: COLOR[color].main }}/>
    </div>);
}
function SystemBadge({ system, className = "" }) {
    const both = system.includes("BISINDO") && system.includes("SIBI");
    const style = system === "BISINDO"
        ? { background: "#f2c230", color: "#3d2c00" }
        : both
            ? { background: "#fbe9a7", color: "#6b5200" }
            : { background: "var(--ink)", color: "#fff" };
    return (<span className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide ${className}`} style={style}>
      {system}
    </span>);
}
function ModuleCard({ module, completed, onOpen, }) {
    const c = COLOR[module.color];
    const Icon = MODULE_ICONS[module.icon] ?? Hand;
    return (<button type="button" onClick={onOpen} aria-label={`Buka materi ${module.title}`} className="card-pop lift group relative w-full overflow-hidden p-5 text-left" style={{ "--lift-shadow": `${c.main}59` }}>
      <span aria-hidden className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-70 transition-transform duration-500 group-hover:scale-125" style={{ background: c.soft }}/>
      <div className="flex items-start justify-between gap-3">
        <span className="lift-icon relative flex h-14 w-14 items-center justify-center rounded-2xl text-white" style={{ background: c.main, boxShadow: `0 4px 0 ${c.dark}` }}>
          <Icon className="h-7 w-7" aria-hidden/>
        </span>
        {completed ? (<span className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold" style={{ background: "var(--green-soft)", color: "var(--green-dark)" }}>
            <Check className="h-3.5 w-3.5" aria-hidden/> Selesai
          </span>) : (<span className="rounded-full px-3 py-1 text-xs font-extrabold" style={{ background: c.soft, color: c.dark }}>
            {module.level}
          </span>)}
      </div>
      <h3 className="font-display relative mt-4 flex items-start justify-between gap-2 text-xl font-semibold text-[var(--text)]">
        <span className="min-w-0 flex-1">{module.title}</span>
        <ArrowRight className="mt-1 h-5 w-5 shrink-0 -rotate-45 opacity-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:opacity-100" style={{ color: c.main }} aria-hidden/>
      </h3>
      <p className="mt-1 text-sm font-semibold leading-relaxed text-[var(--dim)]">{module.description}</p>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-xs font-extrabold uppercase tracking-wide" style={{ color: c.dark }}>
        <span>{module.signs.length} isyarat · ±{module.minutes} menit</span>
        <SystemBadge system={module.system}/>
      </p>
    </button>);
}
/* ---------------- Visual gerakan isyarat (ilustrasi skematis) ---------------- */

function signVariant(sign) {
    const text = (sign.movement || "").toLowerCase();
    const twoHands = /kedua tangan|kedua telunjuk|kedua lengan|dua tangan|kedua ibu|kedua pergelangan/.test(text);
    let location = "front";
    if (/dahi/.test(text)) location = "forehead";
    else if (/dagu|bibir/.test(text)) location = "chin";
    else if (/pipi/.test(text)) location = "cheek";
    else if (/mulut/.test(text)) location = "mouth";
    else if (/dada/.test(text)) location = "chest";
    else if (/bahu/.test(text)) location = "shoulder";
    else if (/pinggang/.test(text)) location = "waist";
    else if (/wajah|kepala/.test(text)) location = "face";
    let motion = "sway";
    if (/memutar|melingkar|memeluk|silang/.test(text)) motion = "circle";
    else if (/lambaikan|goyang|kiri dan kanan|kiri-kanan|bergantian/.test(text)) motion = "sway";
    else if (/tepuk|ketuk|berulang|buka-tutup|menyentuh.*lalu/.test(text)) motion = "tap";
    else if (/turun|ke bawah|terkulai|jatuh/.test(text)) motion = "down";
    else if (/menjauh|ke depan|ke samping|menggambar|menunjuk/.test(text)) motion = "forward";
    else if (/naik|ke atas|terbit|angkat|tegak|mengangkat/.test(text)) motion = "up";
    let fingers = "open";
    if (/kepal|mengepal|mencengkeram/.test(text)) fingers = "fist";
    else if (/kelingking/.test(text) && !/telunjuk/.test(text)) fingers = "pinky";
    else if (/empat jari/.test(text)) fingers = "four";
    else if (/tiga jari/.test(text)) fingers = "three";
    else if (/dua jari|telunjuk dan jari tengah|kedua telunjuk/.test(text)) fingers = "two";
    else if (/telunjuk/.test(text)) fingers = "one";
    else if (/ibu jari/.test(text) && !/terbuka|semua jari/.test(text)) fingers = "thumb";
    const word = (sign.word || "").toLowerCase();
    let expression = "smile";
    if (/sedih|lelah|maaf/.test(word) || /murung|menyesal|terkulai/.test(text)) expression = "sad";
    else if (/tidur/.test(word) || /memejamkan/.test(text)) expression = "sleep";
    else if (/apa kabar/.test(word) || /mengangkat alis/.test(text)) expression = "ask";
    else if (/senang|semangat|sayang|bangga|baik/.test(word)) expression = "big-smile";
    const glyph = sign.word?.startsWith("Huruf ")
        ? sign.word.replace("Huruf ", "")
        : /\((\d+)\)/.test(sign.word || "")
            ? (sign.word.match(/\((\d+)\)/)?.[1] ?? null)
            : null;
    // Bentuk tangan persis untuk abjad dan angka, supaya huruf yang mirip
    // (A, S, T, M, N) dan angka 6 sampai 9 terlihat benar-benar berbeda.
    let shapeSpec = null;
    if (sign.word?.startsWith("Huruf "))
        shapeSpec = LETTER_SHAPES[sign.word.replace("Huruf ", "")] ?? null;
    else if (/\((\d+)\)/.test(sign.word || ""))
        shapeSpec = NUMBER_SHAPES[sign.word.match(/\((\d+)\)/)?.[1]] ?? null;
    if (sign.word === "Huruf J") motion = "drawj";
    if (sign.word === "Huruf Z") motion = "drawz";
    if (!shapeSpec && sign.shapeLetter)
        shapeSpec = LETTER_SHAPES[sign.shapeLetter] ?? null;
    if (!shapeSpec && sign.shape)
        shapeSpec = GENERIC_SHAPES[sign.shape] ?? null;
    if (!shapeSpec)
        shapeSpec = GENERIC_SHAPES[fingers] ?? GENERIC_SHAPES.open;
    return {
        twoHands: sign.hands ? sign.hands === 2 : twoHands,
        location: sign.location ?? location,
        motion: sign.motion ?? motion,
        fingers,
        shapeSpec,
        expression: sign.expression ?? expression,
        glyph,
    };
}

const LOCATION_POINT = {
    forehead: [100, 30],
    face: [100, 44],
    cheek: [122, 52],
    mouth: [100, 58],
    chin: [100, 68],
    shoulder: [140, 84],
    chest: [100, 96],
    waist: [100, 126],
    front: [100, 96],
};

// Spesifikasi bentuk tangan: keadaan tiap jari (telunjuk, tengah, manis,
// kelingking) dan ibu jari. Keadaan jari: up tegak, down menekuk rapat,
// bent menekuk seperti kait, curved melengkung, touch menyentuh ibu jari.
// Ibu jari: side tegak di samping, out terbuka ke samping, front melintang
// di depan jari, palm menempel di telapak, tucked terselip, between
// mengintip di antara telunjuk dan tengah, curve melengkung, touch0-3
// menyentuh ujung jari ke-n, none tidak terlihat.
const LETTER_SHAPES = {
    A: { f: ["down", "down", "down", "down"], thumb: "side" },
    B: { f: ["up", "up", "up", "up"], thumb: "palm" },
    C: { f: ["curved", "curved", "curved", "curved"], thumb: "curve" },
    D: { f: ["up", "touch", "touch", "touch"], thumb: "touch1" },
    E: { f: ["bent", "bent", "bent", "bent"], thumb: "under" },
    F: { f: ["touch", "up", "up", "up"], thumb: "touch0" },
    G: { f: ["up", "down", "down", "down"], thumb: "side", rotate: 90 },
    H: { f: ["up", "up", "down", "down"], thumb: "tucked", rotate: 90 },
    I: { f: ["down", "down", "down", "up"], thumb: "front" },
    J: { f: ["down", "down", "down", "up"], thumb: "front" },
    K: { f: ["up", "up", "down", "down"], thumb: "betweenLow", spread: true },
    L: { f: ["up", "down", "down", "down"], thumb: "out" },
    M: { f: ["bent", "bent", "bent", "down"], thumb: "none" },
    N: { f: ["bent", "bent", "down", "down"], thumb: "none" },
    O: { f: ["curved", "curved", "curved", "curved"], thumb: "curve", ring: true },
    P: { f: ["up", "up", "down", "down"], thumb: "betweenLow", spread: true, rotate: 180 },
    Q: { f: ["up", "down", "down", "down"], thumb: "side", rotate: 180 },
    R: { f: ["up", "up", "down", "down"], thumb: "tucked", cross: true },
    S: { f: ["down", "down", "down", "down"], thumb: "front" },
    T: { f: ["down", "down", "down", "down"], thumb: "between" },
    U: { f: ["up", "up", "down", "down"], thumb: "tucked" },
    V: { f: ["up", "up", "down", "down"], thumb: "tucked", spread: true },
    W: { f: ["up", "up", "up", "down"], thumb: "touch3", spread: true },
    X: { f: ["bent", "down", "down", "down"], thumb: "front" },
    Y: { f: ["down", "down", "down", "up"], thumb: "out" },
    Z: { f: ["up", "down", "down", "down"], thumb: "front" },
};
const NUMBER_SHAPES = {
    1: { f: ["up", "down", "down", "down"], thumb: "front" },
    2: { f: ["up", "up", "down", "down"], thumb: "tucked", spread: true },
    3: { f: ["up", "up", "up", "down"], thumb: "tucked" },
    4: { f: ["up", "up", "up", "up"], thumb: "palm", spread: true },
    5: { f: ["up", "up", "up", "up"], thumb: "out", spread: true },
    6: { f: ["up", "up", "up", "touch"], thumb: "touch3" },
    7: { f: ["up", "up", "touch", "up"], thumb: "touch2" },
    8: { f: ["up", "touch", "up", "up"], thumb: "touch1" },
    9: { f: ["touch", "up", "up", "up"], thumb: "touch0" },
    10: { f: ["down", "down", "down", "down"], thumb: "side" },
};
const GENERIC_SHAPES = {
    open: { f: ["up", "up", "up", "up"], thumb: "out", spread: true },
    flat: { f: ["up", "up", "up", "up"], thumb: "side" },
    four: { f: ["up", "up", "up", "up"], thumb: "palm", spread: true },
    three: { f: ["up", "up", "up", "down"], thumb: "tucked" },
    two: { f: ["up", "up", "down", "down"], thumb: "tucked", spread: true },
    one: { f: ["up", "down", "down", "down"], thumb: "front" },
    point: { f: ["up", "down", "down", "down"], thumb: "front" },
    pinky: { f: ["down", "down", "down", "up"], thumb: "front" },
    thumb: { f: ["down", "down", "down", "down"], thumb: "side" },
    fist: { f: ["down", "down", "down", "down"], thumb: "front" },
    pinch: { f: ["curved", "curved", "curved", "curved"], thumb: "curve", pinch: true },
    cup: { f: ["curved", "curved", "curved", "curved"], thumb: "curve" },
    claw: { f: ["bent", "bent", "bent", "bent"], thumb: "out" },
    beak: { f: ["touch", "down", "down", "down"], thumb: "touch0" },
    hook: { f: ["bent", "down", "down", "down"], thumb: "front" },
    Y: { f: ["down", "down", "down", "up"], thumb: "out" },
    L: { f: ["up", "down", "down", "down"], thumb: "out" },
    W: { f: ["up", "up", "up", "down"], thumb: "touch3", spread: true },
    F: { f: ["touch", "up", "up", "up"], thumb: "touch0" },
};

const SKIN = "#f0bd93";
const SKIN_DARK = "#dfa06e";
function HandShape({ x, y, scale = 1, flip = false, shapeSpec }) {
    const spec = shapeSpec ?? GENERIC_SHAPES.open;
    const dxs = [-19, -6.5, 6.5, 19];
    const heights = [37, 45, 41, 31];
    const finger = (state, i) => {
        const dx = dxs[i];
        const h = heights[i];
        const rot = spec.cross && i < 2 ? (i === 0 ? 15 : -15)
            : spec.spread ? (i - 1.5) * 7 : 0;
        const wrap = (inner) => (<g key={i} transform={rot ? `rotate(${rot} ${dx} 4)` : undefined}>{inner}</g>);
        if (state === "up")
            return wrap(<>
              <rect x={dx - 5.5} y={-h} width="11" height={h + 12} rx="5.5" fill={SKIN} stroke="#111111" strokeWidth="2.4"/>
              <ellipse cx={dx} cy={-h + 6} rx="3" ry="4.2" fill="#fbe3cf"/>
              <path d={`M${dx - 4} ${-h + 16} h8`} stroke="#111111" strokeWidth="1.4" opacity="0.35"/>
            </>);
        if (state === "bent")
            return wrap(<>
              <rect x={dx - 5.5} y={-26} width="11" height="34" rx="5.5" fill={SKIN} stroke="#111111" strokeWidth="2.4"/>
              <rect x={dx - 5.5} y={-30} width="11" height="10" rx="5" fill={SKIN_DARK} stroke="#111111" strokeWidth="2.4"/>
            </>);
        if (state === "curved")
            return wrap(<>
              <path d={`M${dx - 5.5} 8 L${dx - 5.5} -20 Q${dx - 5.5} -32 ${dx + 2} -32 Q${dx + 8} -32 ${dx + 6} -20 L${dx + 5.5} 8 Z`} fill={SKIN} stroke="#111111" strokeWidth="2.4" strokeLinejoin="round"/>
            </>);
        if (state === "touch")
            return wrap(<>
              <path d={`M${dx - 5.5} 8 L${dx - 5.5} -14 Q${dx - 5.5} -26 ${dx - 12} -24 Q${dx - 18} -22 ${dx - 14} -12 L${dx + 5.5} 8 Z`} fill={SKIN} stroke="#111111" strokeWidth="2.4" strokeLinejoin="round"/>
            </>);
        // down: buku jari menekuk rapat di atas telapak
        return wrap(<>
          <rect x={dx - 5.5} y={-13} width="11" height="21" rx="5.5" fill={SKIN_DARK} stroke="#111111" strokeWidth="2.4"/>
          <path d={`M${dx - 4} -6 h8`} stroke="#111111" strokeWidth="1.4" opacity="0.35"/>
        </>);
    };
    const thumbEl = (() => {
        const t = spec.thumb;
        if (t === "none")
            return null;
        if (t === "side")
            return <rect x="-35" y="-30" width="12" height="42" rx="6" fill={SKIN} stroke="#111111" strokeWidth="2.4" transform="rotate(10 -29 8)"/>;
        if (t === "out")
            return <rect x="-44" y="-26" width="12" height="40" rx="6" fill={SKIN} stroke="#111111" strokeWidth="2.4" transform="rotate(42 -38 10)"/>;
        if (t === "front")
            return <rect x="-30" y="-12" width="46" height="12" rx="6" fill={SKIN} stroke="#111111" strokeWidth="2.4" transform="rotate(16 -8 -6)"/>;
        if (t === "palm")
            return <rect x="-24" y="14" width="38" height="11" rx="5.5" fill={SKIN_DARK} stroke="#111111" strokeWidth="2.4" transform="rotate(-8 -5 20)"/>;
        if (t === "under")
            return <rect x="-22" y="2" width="40" height="11" rx="5.5" fill={SKIN_DARK} stroke="#111111" strokeWidth="2.4"/>;
        if (t === "between")
            return <rect x="-17" y="-24" width="10" height="24" rx="5" fill={SKIN} stroke="#111111" strokeWidth="2.4"/>;
        if (t === "betweenLow")
            return <rect x="-18" y="-14" width="11" height="26" rx="5.5" fill={SKIN} stroke="#111111" strokeWidth="2.4" transform="rotate(14 -12 8)"/>;
        if (t === "curve")
            return <path d="M-24 26 Q-40 8 -34 -14 Q-32 -24 -24 -22 Q-17 -20 -19 -8 L-14 22 Z" fill={SKIN} stroke="#111111" strokeWidth="2.4" strokeLinejoin="round"/>;
        if (t === "tucked")
            return <ellipse cx="-25" cy="16" rx="7" ry="10" fill={SKIN_DARK} stroke="#111111" strokeWidth="2.4"/>;
        if (t?.startsWith("touch")) {
            const i = Number(t.replace("touch", ""));
            const tx = dxs[i] - 13;
            return <path d={`M-22 30 Q-34 6 ${tx} -16 Q${tx + 3} -24 ${tx + 9} -20 Q${tx + 13} -16 ${tx + 6} -6 L-8 30 Z`} fill={SKIN} stroke="#111111" strokeWidth="2.4" strokeLinejoin="round"/>;
        }
        return null;
    })();
    return (<g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale}) rotate(${spec.rotate ?? 0})`}>
      {spec.thumb === "front" || spec.thumb === "palm" || spec.thumb === "under" ? null : thumbEl}
      {spec.f.map((state, i) => finger(state, i))}
      <rect x="-27" y="-4" width="54" height="46" rx="16" fill={SKIN} stroke="#111111" strokeWidth="2.4"/>
      <path d="M-16 12 q10 6 22 2 M-14 24 q12 5 24 0" fill="none" stroke="#111111" strokeWidth="1.4" opacity="0.3"/>
      {spec.thumb === "front" || spec.thumb === "palm" || spec.thumb === "under" ? thumbEl : null}
      {spec.ring ? <ellipse cx="0" cy="-18" rx="17" ry="15" fill="none" stroke="#111111" strokeWidth="2" opacity="0.45"/> : null}
      {spec.pinch ? <circle cx="-6" cy="-26" r="4" fill="#111111" opacity="0.5"/> : null}
    </g>);
}

function MotionArrow({ motion, color }) {
    const stroke = COLOR[color].dark;
    const common = {
        fill: "none",
        stroke,
        strokeWidth: 4,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        className: "sign-arrow-pulse",
    };
    if (motion === "up")
        return (<path d="M168 108 V52 M154 66 L168 50 L182 66" {...common}/>);
    if (motion === "down")
        return (<path d="M168 48 V104 M154 90 L168 106 L182 90" {...common}/>);
    if (motion === "forward")
        return (<path d="M138 44 H178 M164 30 L180 44 L164 58" {...common}/>);
    if (motion === "back")
        return (<path d="M182 36 L146 64 M146 44 v20 h20" {...common}/>);
    if (motion === "circle")
        return (<path d="M156 40 a17 17 0 1 1 -12 12 M140 36 l4 17 l16 -6" {...common}/>);
    if (motion === "tap")
        return (<path d="M168 40 v18 M168 72 v18 M156 84 l12 14 l12 -14" {...common}/>);
    return (<path d="M140 44 h44 M152 32 l-14 12 l14 12 M172 32 l14 12 l-14 12" {...common}/>);
}

function SignVisual({ sign, color = "pink", compact = false, showLabel = true, hideWord = false, decorative = false }) {
    const [replay, setReplay] = useState(0);
    const variant = signVariant(sign);
    const c = COLOR[color];
    const [lx, ly] = LOCATION_POINT[variant.location] || LOCATION_POINT.front;
    const HAND_POS = {
        forehead: [132, 58], face: [132, 70], cheek: [130, 66], mouth: [128, 78],
        chin: [126, 88], shoulder: [140, 100], chest: [100, 106], waist: [100, 120], front: [100, 102],
    };
    const [handX, handY] = HAND_POS[variant.location] || HAND_POS.front;
    const twoY = variant.location === "waist" ? 118 : 104;
    return (<figure className="relative overflow-hidden rounded-[1.25rem]" style={{ background: c.soft }} aria-hidden={decorative || undefined} aria-label={decorative ? undefined : hideWord ? "Ilustrasi skematis gerakan isyarat soal ini" : `Ilustrasi skematis gerakan isyarat ${sign.word}`}>
      <svg viewBox="0 0 200 150" className={compact ? "h-32 w-full" : "h-44 w-full"} role="img" aria-hidden="true">
        <circle cx="100" cy="46" r="27" fill="#f3e9dc" stroke="#111111" strokeWidth="2.5"/>
        {variant.expression === "sleep" ? (<>
            <path d="M86 44 q5 4 10 0 M104 44 q5 4 10 0" fill="none" stroke="#111111" strokeWidth="2.5" strokeLinecap="round"/>
          </>) : (<>
            <circle cx="91" cy="43" r="2.6" fill="#111111"/>
            <circle cx="109" cy="43" r="2.6" fill="#111111"/>
          </>)}
        {variant.expression === "ask" ? (<path d="M85 36 q6 -4 12 -1 M103 35 q6 -3 12 1" fill="none" stroke="#111111" strokeWidth="2.5" strokeLinecap="round"/>) : null}
        {variant.expression === "sad" ? (<path d="M92 60 q8 -6 16 0" fill="none" stroke="#111111" strokeWidth="2.5" strokeLinecap="round"/>)
          : variant.expression === "big-smile" ? (<path d="M90 54 q10 10 20 0 q-10 4 -20 0" fill="#111111" stroke="#111111" strokeWidth="2" strokeLinejoin="round"/>)
          : (<path d="M92 56 q8 6 16 0" fill="none" stroke="#111111" strokeWidth="2.5" strokeLinecap="round"/>)}
        {variant.glyph && !hideWord ? (<g>
            <circle cx="34" cy="34" r="17" fill="#ffffff" stroke={c.dark} strokeWidth="2.5"/>
            <text x="34" y="41" textAnchor="middle" fontFamily="Fredoka, sans-serif" fontWeight="600" fontSize="19" fill={c.dark}>{variant.glyph}</text>
          </g>) : null}
        <path d="M52 150 q6 -52 48 -52 q42 0 48 52 Z" fill="#ffffff" stroke="#111111" strokeWidth="2.5"/>
        <circle cx={lx} cy={ly} r="7" fill={c.main} opacity="0.35"/>
        <circle cx={lx} cy={ly} r="3.5" fill={c.dark}/>
        <MotionArrow motion={variant.motion} color={color}/>
        <g key={replay} className={`sign-anim-${variant.motion}`}>
          {variant.twoHands ? (<>
              <HandShape x={70} y={twoY} scale={0.72} shapeSpec={variant.shapeSpec}/>
              <HandShape x={130} y={twoY} scale={0.72} flip shapeSpec={variant.shapeSpec}/>
            </>) : (<HandShape x={handX} y={handY} scale={0.85} shapeSpec={variant.shapeSpec}/>)}
        </g>
      </svg>
{decorative ? null : (<button type="button" onClick={() => setReplay((r) => r + 1)} aria-label={hideWord ? "Putar ulang animasi gerakan soal ini" : `Putar ulang animasi gerakan ${sign.word}`} className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow" style={{ color: c.dark }}>
        <RefreshCw className="h-[18px] w-[18px]" aria-hidden/>
      </button>)}
      {showLabel ? (<figcaption className="px-3 pb-2.5 text-center text-[11px] font-extrabold uppercase tracking-wide" style={{ color: c.dark }}>
          Ilustrasi skematis pengantar
        </figcaption>) : null}
    </figure>);
}

/* ---------------- Gerak hidup: reveal, count-up, confetti, maskot ---------------- */


/* ---------------- Pagination ---------------- */

function usePagination(items, initialPageSize, resetKey = "") {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(initialPageSize);
    useEffect(() => {
        setPage(1);
    }, [resetKey, pageSize]);
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const from = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
    const to = Math.min(total, safePage * pageSize);
    return {
        pageItems: items.slice(from === 0 ? 0 : from - 1, to),
        page: safePage,
        setPage,
        pageSize,
        setPageSize,
        totalPages,
        total,
        from,
        to,
    };
}

function Pagination({ pager, pageSizeOptions, label = "halaman" }) {
    if (pager.total === 0)
        return null;
    const { page, totalPages, setPage } = pager;
    const numbers = [];
    for (let n = 1; n <= totalPages; n++) {
        if (n === 1 || n === totalPages || Math.abs(n - page) <= 1)
            numbers.push(n);
        else if (numbers[numbers.length - 1] !== "…")
            numbers.push("…");
    }
    const btn = "flex h-11 min-w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-white px-3 text-sm font-bold text-[var(--text)] transition hover:border-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40";
    return (<nav className="mt-8 flex flex-col items-center gap-3 border-t border-[var(--border)] pt-5 sm:flex-row sm:flex-wrap sm:items-center" aria-label={`Pagination ${label}`}>
      <p className="text-sm text-[var(--dim)]" aria-live="polite">
        Menampilkan {pager.from}–{pager.to} dari {pager.total}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:ml-auto sm:justify-end">
        {pageSizeOptions ? (<label className="mr-1 flex items-center gap-2 text-sm text-[var(--dim)]">
            <span className="hidden sm:inline">Per halaman</span>
            <select value={pager.pageSize} onChange={(e) => pager.setPageSize(Number(e.target.value))} aria-label="Jumlah per halaman" className="h-11 rounded-xl border border-[var(--border)] bg-white px-2 font-bold text-[var(--text)]">
              {pageSizeOptions.map((n) => (<option key={n} value={n}>{n}</option>))}
            </select>
          </label>) : null}
        <button type="button" className={btn} disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Halaman sebelumnya">
          ←
        </button>
        {numbers.map((n, i) => n === "…" ? (<span key={`gap-${i}`} className="hidden px-1 text-[var(--dim)] sm:inline" aria-hidden>…</span>) : (<button key={n} type="button" className={btn} aria-current={n === page ? "page" : undefined} style={n === page ? { background: "var(--accent)", borderColor: "var(--accent)", color: "#fff" } : undefined} onClick={() => setPage(n)} aria-label={`Halaman ${n}`}>
              {n}
            </button>))}
        <button type="button" className={btn} disabled={page >= totalPages} onClick={() => setPage(page + 1)} aria-label="Halaman berikutnya">
          →
        </button>
      </div>
    </nav>);
}

function Reveal({ children, delay = 0, className = "", as: Tag = "div" }) {
    const ref = useRef(null);
    const [visible, setVisible] = useState(false);
    useEffect(() => {
        const el = ref.current;
        if (!el)
            return;
        if (typeof IntersectionObserver === "undefined") {
            setVisible(true);
            return;
        }
        const observer = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    setVisible(true);
                    observer.disconnect();
                }
            }
        }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
        observer.observe(el);
        const failsafe = setTimeout(() => setVisible(true), 1000);
        return () => {
            observer.disconnect();
            clearTimeout(failsafe);
        };
    }, []);
    return (<Tag ref={ref} className={`reveal ${visible ? "in" : ""} ${className}`} style={{ "--d": `${delay}ms` }}>
      {children}
    </Tag>);
}

function CountUp({ value }) {
    return <span>{value}</span>;
}

const CONFETTI_COLORS = ["#b15f2c", "#97501f", "#cf8047", "#e3e2df", "#0a0a0a"];
function Confetti({ burstKey }) {
    const pieces = useMemo(() => Array.from({ length: 36 }, (_, i) => ({
        left: (i * 37) % 100,
        delay: (i % 9) * 70,
        cx: ((i * 53) % 121) - 60,
        cr: 240 + ((i * 97) % 360),
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        round: i % 3 === 0,
    })), []);
    if (!burstKey)
        return null;
    return (<div key={burstKey} className="confetti-wrap" aria-hidden="true">
      {pieces.map((p, i) => (<span key={i} className="confetti-piece" style={{
            left: `${p.left}%`,
            background: p.color,
            borderRadius: p.round ? "50%" : "3px",
            "--d": `${p.delay}ms`,
            "--cx": `${p.cx}px`,
            "--cr": `${p.cr}deg`,
        }}/>))}
    </div>);
}

function Mascot({ size = 72, className = "" }) {
    return (<img src={logoUrl} alt="" aria-hidden width={size} height={size} className={`mascot-wave shrink-0 rounded-[28%] object-cover ${className}`} style={{ width: size, height: size }}/>);
}

function PuzzlePiece({ color, size = 34, className = "", style }) {
    return (<span aria-hidden="true" className={`pointer-events-none absolute ${className}`} style={style}>
      <Puzzle style={{ width: size, height: size, color, fill: color, opacity: 0.85 }}/>
    </span>);
}

/* ---------------- Landing ---------------- */
/* ---------------- Landing: bahasa desain referensi, isi Jemara ---------------- */

function LiveClock({ dark = false }) {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const id = setInterval(() => setNow(new Date()), 60000);
        return () => clearInterval(id);
    }, []);
    const date = now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    return (<span className="inline-flex items-center tabular-nums">
      <span className="font-medium">{date}</span>
    </span>);
}

function PageLoader({ onDone }) {
    const [exiting, setExiting] = useState(false);
    useEffect(() => {
        if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
            onDone();
            return;
        }
        document.body.style.overflow = "hidden";
        const exitTimer = setTimeout(() => setExiting(true), 800);
        const doneTimer = setTimeout(() => {
            document.body.style.overflow = "";
            onDone();
        }, 1250);
        return () => {
            clearTimeout(exitTimer);
            clearTimeout(doneTimer);
            document.body.style.overflow = "";
        };
    }, [onDone]);
    return (<div className={`fixed inset-0 z-[120] flex flex-col items-center justify-center rounded-b-[2rem] ${exiting ? "loader-exit" : ""}`} style={{ background: "#f1f0ee" }} role="status" aria-label="Memuat Jemara">
      <div className="flex flex-col items-center transition-all duration-500" style={exiting ? { opacity: 0, transform: "translateY(-12px)" } : undefined}>
        <img src={logoTransparentUrl} alt="Logo Jemara: tangan terbuka dari potongan puzzle warna-warni" className="loader-hand h-36 w-36 object-contain sm:h-44 sm:w-44" style={{ filter: "drop-shadow(0 18px 24px rgba(17,17,17,0.14))" }}/>
        <span aria-hidden className="loader-shadow mt-1 h-2.5 w-20 rounded-full" style={{ background: "rgba(17,17,17,0.35)" }}/>
        <span className="font-display mt-5 text-xl font-semibold tracking-tight text-[var(--text)]">
          Jema<span style={{ color: "var(--accent)" }}>ra</span>
        </span>
      </div>
    </div>);
}

/* Tangan puzzle berwarna: potongan-potongan logo bisa berpecah lalu menyatu.
   Logo utuh tidak diubah; tiap potongan adalah salinan gambar yang sama yang
   di-clip ke wilayahnya, lalu digeser menjauhi pusat saat tangan "berpecah".
   Sentuh/klik/seret memicu pecah-menyatu; kursor yang mendekat menyebarkannya
   halus; saat idle sesekali bernapas pelan. Reduced-motion: tangan statis. */
const HAND_TILES = (() => {
    const tiles = [];
    const n = 4;
    for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
            const cx = (c + 0.5) / n;
            const cy = (r + 0.5) / n;
            tiles.push({
                key: `${r}-${c}`,
                clip: `inset(${Math.max(0, r * 25 - 0.4)}% ${Math.max(0, 100 - (c + 1) * 25 - 0.4)}% ${Math.max(0, 100 - (r + 1) * 25 - 0.4)}% ${Math.max(0, c * 25 - 0.4)}%)`,
                dx: (cx - 0.5) * 2,
                dy: (cy - 0.5) * 2,
                dist: Math.hypot(cx - 0.5, cy - 0.5),
                rot: ((r * 7 + c * 13) % 5 - 2) * 5,
            });
        }
    }
    return tiles;
})();

function PuzzleHand({ onFirstTouch }) {
    const wrapRef = useRef(null);
    const touchRef = useRef(onFirstTouch);
    touchRef.current = onFirstTouch;
    const [box, setBox] = useState(null);
    const [spread, setSpread] = useState(0);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const stateRef = useRef({ spread: 0, dragging: null, lastInteract: 0, timers: [] });
    const setSpreadBoth = (v) => { stateRef.current.spread = v; setSpread(v); };
    // Ukur posisi & ukuran tangan: slot khusus di mobile, besar di kanan desktop.
    useEffect(() => {
        const wrap = wrapRef.current;
        if (!wrap) return;
        const measure = () => {
            const rect = wrap.getBoundingClientRect();
            if (!rect.width) return;
            const slot = rect.width < 640 ? document.querySelector("[data-hand-slot]")?.getBoundingClientRect() : null;
            if (slot && slot.height > 0) {
                const size = Math.min(slot.height - 40, slot.width * 0.82);
                setBox({ size, x: slot.left - rect.left + (slot.width - size) / 2, y: slot.top - rect.top });
            } else {
                const size = Math.min(rect.width * 0.48, 600, rect.height * 0.92);
                setBox({ size, x: rect.width - size * 0.98 - 24, y: (rect.height - size) / 2 + 16 });
            }
        };
        measure();
        const ro = new ResizeObserver(measure);
        ro.observe(wrap);
        window.addEventListener("resize", measure);
        return () => { ro.disconnect(); window.removeEventListener("resize", measure); };
    }, []);
    useEffect(() => {
        const wrap = wrapRef.current;
        if (!wrap) return;
        if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
        const st = stateRef.current;
        const later = (fn, ms) => { const t = window.setTimeout(fn, ms); st.timers.push(t); };
        const burst = (peak = 1, hold = 850) => {
            st.lastInteract = Date.now();
            setSpreadBoth(peak);
            later(() => { if (!st.dragging) setSpreadBoth(0); }, hold);
        };
        // Sambutan: berpecah sekali lalu menyatu; sesekali bernapas pelan saat idle.
        later(() => burst(0.85, 950), 700);
        const idlePulse = window.setInterval(() => {
            if (document.hidden || st.dragging) return;
            if (Date.now() - st.lastInteract < 9000) return;
            burst(0.4, 1150);
        }, 9000);
        const inHero = (e) => {
            const rect = wrap.getBoundingClientRect();
            return e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
        };
        const onDown = (e) => {
            if (!inHero(e) || e.target.closest("button, a, input, textarea, select")) return;
            touchRef.current?.();
            st.lastInteract = Date.now();
            st.dragging = { startX: e.clientX, startY: e.clientY };
            setSpreadBoth(1);
        };
        const onMove = (e) => {
            if (!inHero(e)) return;
            if (st.dragging) {
                const clamp = (v, m) => Math.max(-m, Math.min(m, v));
                setOffset({
                    x: clamp(e.clientX - st.dragging.startX, 170),
                    y: clamp((e.clientY - st.dragging.startY) * 0.6, 105),
                });
                st.lastInteract = Date.now();
                return;
            }
            if (!window.matchMedia?.("(pointer: fine)").matches) return;
            // Kursor mendekat: potongan menyebar halus mengikuti kedekatan.
            const hand = wrap.querySelector("[data-puzzle-hand]")?.getBoundingClientRect();
            if (!hand) return;
            const dist = Math.hypot(e.clientX - (hand.left + hand.width / 2), e.clientY - (hand.top + hand.height / 2));
            const target = Math.max(0, Math.min(1, 1.12 - dist / (hand.width * 0.78))) * 0.62;
            if (Math.abs(target - st.spread) > 0.03) setSpreadBoth(target);
        };
        const onUp = () => {
            if (!st.dragging) return;
            st.dragging = null;
            st.lastInteract = Date.now();
            later(() => setSpreadBoth(0), 650);
            const decay = () => {
                setOffset((prev) => {
                    const next = { x: prev.x * 0.86, y: prev.y * 0.86 };
                    if (Math.abs(next.x) < 0.5 && Math.abs(next.y) < 0.5) return { x: 0, y: 0 };
                    requestAnimationFrame(decay);
                    return next;
                });
            };
            requestAnimationFrame(decay);
        };
        window.addEventListener("pointerdown", onDown, { passive: true });
        window.addEventListener("pointermove", onMove, { passive: true });
        window.addEventListener("pointerup", onUp, { passive: true });
        window.addEventListener("pointercancel", onUp, { passive: true });
        return () => {
            window.clearInterval(idlePulse);
            st.timers.forEach((t) => window.clearTimeout(t));
            window.removeEventListener("pointerdown", onDown);
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
            window.removeEventListener("pointercancel", onUp);
        };
    }, []);
    return (<div ref={wrapRef} className="absolute inset-0" role="img" aria-label="Tangan terbuka berwarna yang terbentuk dari potongan puzzle pink, oranye, kuning, hijau, dan biru">
      {box ? (<div data-puzzle-hand aria-hidden className="absolute" style={{ left: box.x, top: box.y, width: box.size, height: box.size, transform: `translate(${offset.x}px, ${offset.y}px) rotate(${offset.x * 0.02}deg)`, willChange: "transform" }}>
          <div className="floaty absolute inset-0">
            {HAND_TILES.map((tile) => (<img key={tile.key} src={logoTransparentUrl} alt="" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full select-none object-contain" style={{
                    clipPath: tile.clip,
                    transform: `translate(${tile.dx * spread * box.size * 0.13}px, ${tile.dy * spread * box.size * 0.13}px) rotate(${tile.rot * spread}deg) scale(${1 - spread * 0.045})`,
                    transition: `transform 0.58s cubic-bezier(0.34, 1.45, 0.64, 1) ${Math.round(tile.dist * 150)}ms`,
                }}/>))}
          </div>
        </div>) : null}
    </div>);
}

/* Navbar publik: dipakai landing, Kamus, dan Tentang.
   Urutan Beranda Tentang Kamus Materi Komunitas, garis pembeda,
   hide-on-scroll, chip tanggal, Masuk/Daftar; mobile logo + garis tiga. */
function PublicNav({ loggedIn, go, dashboardView = "dashboard", ready = true, current = "landing" }) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const goMobile = (view) => { setMobileMenuOpen(false); go(view); };
    const [navHidden, setNavHidden] = useState(false);
    const [navScrolled, setNavScrolled] = useState(false);
    const navLastY = useRef(0);
    const navIdleTimer = useRef(0);
    useEffect(() => {
        const getY = (e) => {
            const t = e?.target;
            if (t && t !== document && typeof t.scrollTop === "number") return t.scrollTop;
            return window.scrollY || document.documentElement.scrollTop || 0;
        };
        navLastY.current = getY();
        const onScroll = (e) => {
            const y = getY(e);
            setNavScrolled(y > 24);
            const delta = y - navLastY.current;
            if (y < 80) {
                setNavHidden(false);
                navLastY.current = y;
            } else if (delta > 12) {
                setNavHidden(true);
                navLastY.current = y;
            } else if (delta < -6) {
                setNavHidden(false);
                navLastY.current = y;
            }
            window.clearTimeout(navIdleTimer.current);
            navIdleTimer.current = window.setTimeout(() => setNavHidden(false), 320);
        };
        window.addEventListener("scroll", onScroll, { passive: true, capture: true });
        return () => {
            window.removeEventListener("scroll", onScroll, { capture: true });
            window.clearTimeout(navIdleTimer.current);
        };
    }, []);
    const navItems = [
        { label: "Beranda", view: "landing" },
        { label: "Tentang", view: "tentang" },
        { label: "Kamus", view: "dictionary" },
        { label: "Materi", view: loggedIn ? "lessons" : "register" },
        { label: "Komunitas", view: loggedIn ? "community" : "register" },
    ];
    return (<header className="fixed inset-x-0 top-0 z-50 pt-safe" style={{
        transform: !ready ? "translateY(-16px)" : navHidden && !mobileMenuOpen ? "translateY(-110%)" : "translateY(0)",
        opacity: ready ? 1 : 0,
        visibility: ready && (!navHidden || mobileMenuOpen) ? "visible" : "hidden",
        pointerEvents: navHidden && !mobileMenuOpen ? "none" : "auto",
        backgroundColor: navScrolled || mobileMenuOpen ? "rgba(241,240,238,0.94)" : "transparent",
        backdropFilter: navScrolled || mobileMenuOpen ? "blur(12px)" : "none",
        WebkitBackdropFilter: navScrolled || mobileMenuOpen ? "blur(12px)" : "none",
        transition: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
          ? "background-color 0.2s ease"
          : `transform 0.4s cubic-bezier(0.22,1,0.36,1), opacity 0.45s ease, background-color 0.3s ease, visibility 0s linear ${navHidden && !mobileMenuOpen ? "0.4s" : "0s"}`,
      }}>
        <div className="shell-lumora flex items-center justify-between gap-6 px-5 py-2 sm:px-8 sm:py-2.5">
          <Wordmark size={36} onClick={() => go("landing")}/>
          <nav className="hidden lg:block" aria-label="Navigasi utama">
            <ul className="flex items-center gap-8 text-sm font-medium">
              {navItems.map((item) => {
                const active = item.view === current;
                return (<li key={item.label}>
                  <button type="button" onClick={() => go(item.view)} aria-current={active ? "page" : undefined} className={`nav-pill py-1 text-[var(--text)] transition hover:-translate-y-0.5 hover:opacity-100 ${active ? "font-semibold opacity-100" : "opacity-80"}`} style={{ borderBottom: active ? "2px solid var(--accent)" : "2px solid transparent" }}>
                    {item.label}
                  </button>
                </li>);
              })}
            </ul>
          </nav>
          <div className="hidden items-center gap-3 lg:flex">
            <span className="hidden items-center rounded-[0.875rem] border border-[rgba(230,229,226,0.8)] px-3 py-1.5 text-xs backdrop-blur xl:flex" style={{ background: "rgba(255,255,255,0.4)", color: "rgba(17,17,17,0.7)" }}>
              <LiveClock/>
            </span>
            {loggedIn ? (<button type="button" onClick={() => go(dashboardView)} className="btn-chunky inline-flex min-h-10 items-center gap-2 whitespace-nowrap px-4 py-2 text-sm font-medium text-white" style={{ background: "var(--ink)" }}>
                Ke Dashboard <ArrowRight className="h-4 w-4" aria-hidden/>
              </button>) : (<>
              <button type="button" onClick={() => go("login")} className="inline-flex min-h-10 items-center whitespace-nowrap rounded-full border border-[rgba(17,17,17,0.18)] px-4 py-2 text-sm font-medium text-[var(--text)] backdrop-blur transition hover:bg-white/80" style={{ background: "rgba(255,255,255,0.45)" }}>
                Masuk
              </button>
              <button type="button" onClick={() => go("register")} className="btn-chunky inline-flex min-h-10 items-center whitespace-nowrap px-4 py-2 text-sm font-medium text-white" style={{ background: "var(--ink)" }}>
                Daftar
              </button>
            </>)}
          </div>
          {/* Mobile: cukup logo + garis tiga */}
          <button type="button" onClick={() => setMobileMenuOpen((open) => !open)} aria-expanded={mobileMenuOpen} aria-label={mobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[rgba(230,229,226,0.9)] text-[var(--text)] backdrop-blur transition hover:bg-white/80 lg:hidden" style={{ background: "rgba(255,255,255,0.55)" }}>
            {mobileMenuOpen ? <X className="h-6 w-6" aria-hidden/> : <Menu className="h-6 w-6" aria-hidden/>}
          </button>
        </div>
        {/* Garis pembeda navbar */}
        <div aria-hidden className="border-b" style={{ borderColor: "rgba(17,17,17,0.14)" }}/>
        {mobileMenuOpen ? (<nav className="shell-lumora px-5 pb-4 pt-3 sm:px-8 lg:hidden" aria-label="Menu navigasi">
            <div className="toast-in overflow-hidden rounded-[1.5rem] border border-[rgba(230,229,226,0.9)] p-2 shadow-xl backdrop-blur-xl" style={{ background: "rgba(255,255,255,0.96)" }}>
              <ul>
                {navItems.map((item, i) => {
                  const active = item.view === current;
                  return (<li key={item.label}>
                    <button type="button" onClick={() => goMobile(item.view)} aria-current={active ? "page" : undefined} className={`flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-base text-[var(--text)] transition hover:bg-[var(--surface-soft)] ${active ? "bg-[var(--surface-soft)] font-semibold" : "font-medium"}`}>
                      <span className="text-xs font-medium" style={{ color: active ? "var(--accent)" : "rgba(17,17,17,0.35)" }}>0{i + 1}</span>
                      <span className="flex-1">{item.label}</span>
                      <ArrowRight className="h-4 w-4 -rotate-45" style={{ color: "rgba(17,17,17,0.35)" }} aria-hidden/>
                    </button>
                  </li>);
                })}
              </ul>
              <div className="mt-2 border-t border-[var(--border)] p-2 pt-3">
                {loggedIn ? (<button type="button" onClick={() => goMobile(dashboardView)} className="btn-chunky flex min-h-12 w-full items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white" style={{ background: "var(--ink)" }}>
                    Ke Dashboard <ArrowRight className="h-4 w-4" aria-hidden/>
                  </button>) : (<div className="flex gap-2">
                    <button type="button" onClick={() => goMobile("login")} className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full border border-[rgba(17,17,17,0.18)] px-5 py-3 text-sm font-medium text-[var(--text)] transition hover:bg-[var(--surface-soft)]">
                      Masuk
                    </button>
                    <button type="button" onClick={() => goMobile("register")} className="btn-chunky inline-flex min-h-12 flex-1 items-center justify-center px-5 py-3 text-sm font-medium text-white" style={{ background: "var(--ink)" }}>
                      Daftar
                    </button>
                  </div>)}
                <p className="px-2 pb-1 pt-3 text-xs" style={{ color: "rgba(17,17,17,0.5)" }}>
                  <LiveClock/>
                </p>
              </div>
            </div>
          </nav>) : null}
      </header>);
}

function Landing({ loggedIn, go, openModule, dashboardView = "dashboard", }) {
    const [openFaq, setOpenFaq] = useState(0);
    const [handTouched, setHandTouched] = useState(false);
    const [ready, setReady] = useState(() => {
        try {
            return loggedIn || sessionStorage.getItem("jemara-loader-seen") === "1" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        } catch {
            return false;
        }
    });
    const finishLoader = () => {
        try { sessionStorage.setItem("jemara-loader-seen", "1"); } catch { /* abaikan */ }
        setReady(true);
    };
    const announcementQuery = useQuery({
        queryKey: ["announcement"],
        queryFn: () => api.getAnnouncement({}),
    });
    const announcement = announcementQuery.data?.announcement ?? "";
    const faqs = [
        {
            q: "Apakah Jemara gratis?",
            a: "Ya. Kamu bisa daftar dan belajar semua materi pengantar, kuis, dan kamus isyarat tanpa biaya. Progres belajarmu tersimpan di akunmu.",
        },
        {
            q: "Bahasa isyarat apa yang diajarkan?",
            a: "Materi di Jemara memakai kosakata umum BISINDO dan SIBI. Bentuk isyarat bisa berbeda antar daerah dan komunitas Tuli, jadi anggap ini langkah pertama. Kalau mau lebih lancar, berlatihlah bersama teman Tuli atau pengajar.",
        },
        {
            q: "Saya benar-benar pemula. Mulai dari mana?",
            a: "Mulai dari modul Sapaan & Salam, lalu Abjad Isyarat. Setelah itu kerjakan kuis singkat untuk menguji ingatanmu dan kumpulkan XP.",
        },
        {
            q: "Bagaimana cara kerja XP dan streak?",
            a: "Menyelesaikan modul memberi 50 XP. Jawaban kuis yang benar memberi 10 XP di level Pemula, 15 di Menengah, dan 20 di Lanjut. Target harianmu 20 XP, dan streak menghitung berapa hari berturut-turut kamu belajar.",
        },
    ];
    const services = [
        { title: "Materi Terstruktur", text: `${MODULES.length} modul pendek dari sapaan, nama hari dan bulan, sampai hewan dan cuaca, masing-masing dengan deskripsi gerakan.`, view: loggedIn ? "lessons" : "register" },
        { title: "Latihan Interaktif", text: "Flashcard, kuis berlevel, tebak visual, dan susun kalimat dengan umpan balik langsung.", view: loggedIn ? "practice" : "register" },
        { title: "Kamus Isyarat", text: `Cari ${TOTAL_VOCAB} kosakata plus abjad dan angka, saring per kategori dan sistem.`, view: "dictionary" },
        { title: "Komunitas", text: "Forum diskusi dan papan peringkat buat belajar bareng pengguna lain.", view: loggedIn ? "community" : "register" },
    ];
    const stats = [
        { value: MODULES.length, suffix: "", label: "Modul materi" },
        { value: TOTAL_VOCAB, suffix: "", label: "Kosakata" },
        { value: 26, suffix: "", label: "Huruf abjad jari" },
        { value: 10, suffix: "", label: "Angka isyarat" },
    ];
    const revealStyle = (delay) => ready
        ? { transform: "translateY(0)", transition: `transform 0.8s cubic-bezier(0.16,1,0.3,1) ${delay}ms` }
        : { transform: "translateY(16px)" };
    return (<div>
      {!ready ? <PageLoader onDone={finishLoader}/> : null}

      <PublicNav loggedIn={loggedIn} go={go} dashboardView={dashboardView} ready={ready} current="landing"/>

      <main>
      {/* Hero */}
      <section className="relative isolate overflow-hidden rounded-b-[2rem]" style={{ background: "linear-gradient(180deg, #ecebe9, #c9c9c9)", touchAction: "pan-y", cursor: "grab" }}>
        <PuzzleHand onFirstTouch={() => setHandTouched(true)}/>
        {!handTouched ? (<p aria-hidden className="pointer-events-none absolute bottom-10 right-10 z-20 hidden rounded-full px-3 py-1.5 text-xs font-medium backdrop-blur sm:block" style={{ background: "rgba(255,255,255,0.75)", color: "rgba(17,17,17,0.65)" }}>
            Sentuh tangannya
          </p>) : null}
        <div aria-hidden className="pointer-events-none absolute inset-0 z-[1]" style={{ background: "linear-gradient(to bottom, rgba(255,255,255,0.35), transparent, rgba(255,255,255,0.35))" }}/>
        <p aria-hidden className="pointer-events-none absolute inset-x-0 bottom-8 z-[1] select-none text-center font-bold leading-none text-white/25 sm:text-white/40" style={{ fontSize: "clamp(3.75rem, 15vw, 13rem)", opacity: ready ? undefined : 0, transition: "opacity 1s ease 300ms" }}>
          JEMARA
        </p>
        {/* Stiker kata isyarat melayang di sekitar tangan */}
        {[
          { word: "Halo!", cls: "inline-flex right-4 top-[61%] sm:right-[7%] sm:top-[24%]", bg: "var(--ink)", fg: "#fff", r: "0deg", t: "7s" },
          { word: "Terima kasih", cls: "hidden lg:inline-flex lg:right-[37%] lg:top-[30%]", bg: "rgba(255,255,255,0.92)", fg: "#111", r: "0deg", t: "8s" },
          { word: "Senang", cls: "inline-flex bottom-24 left-5 sm:bottom-[24%] sm:left-auto sm:right-[9%]", bg: "linear-gradient(135deg,#cf8047,#97501f)", fg: "#fff", r: "0deg", t: "7.5s" },
          { word: "A–Z · 1–10", cls: "hidden lg:inline-flex lg:bottom-[17%] lg:right-[35%]", bg: "rgba(255,255,255,0.92)", fg: "#111", r: "0deg", t: "9s" },
        ].map((st) => (<span key={st.word} aria-hidden className={`drift pointer-events-none absolute z-20 rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-lg sm:text-sm ${st.cls}`} style={{ background: st.bg, color: st.fg, "--r": st.r, "--t": st.t, opacity: ready ? 1 : 0, transition: "opacity 0.5s ease 250ms" }}>
            {st.word}
          </span>))}
        <div className="shell-lumora relative z-20 flex flex-col gap-6 px-5 pb-10 pt-24 sm:px-8 sm:pt-28 lg:grid lg:min-h-[41rem] lg:grid-cols-12 lg:items-center lg:gap-10 lg:pb-12 lg:pt-28">
          <div className="flex flex-col items-start gap-7 lg:col-span-7">
            <p className="inline-flex items-center gap-2 text-sm font-medium" style={{ color: "rgba(17,17,17,0.7)", ...revealStyle(200) }}>
              <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--accent)" }}/>
              Belajar bahasa isyarat Indonesia
            </p>
            <h1 className="poster-word whitespace-nowrap text-[clamp(1.7rem,8.6vw,2.75rem)] sm:max-w-[18ch] sm:whitespace-normal sm:text-6xl lg:text-[5.25rem]" style={{ fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 0.95 }}>
              {["Tanganmu", "Berbicara"].map((line, i) => (<span key={line} className={`inline-block overflow-hidden pb-1 align-bottom sm:block ${i === 0 ? "mr-[0.28em] sm:mr-0" : ""}`}>
                  <span className={`block ${i === 1 ? "bg-gradient-to-br from-[#cf8047] to-[#97501f] bg-clip-text text-transparent" : ""}`} style={ready ? { transform: "translateY(0)", opacity: 1, transition: `transform 0.65s cubic-bezier(0.215,0.61,0.355,1) ${i * 90}ms, opacity 0.65s ease ${i * 90}ms` } : { transform: "translateY(100%)", opacity: 0 }}>
                    {line}
                  </span>
                </span>))}
            </h1>
            <p className="max-w-lg font-medium leading-relaxed" style={{ color: "rgba(17,17,17,0.7)", ...revealStyle(550) }}>
              Kenali BISINDO dan SIBI lewat sapaan, abjad, angka, dan kosakata sehari-hari.
              Sentuh dan susun puzzle untuk belajar bahasa isyarat dengan cara yang menyenangkan!
            </p>
            <div className="flex w-full flex-nowrap gap-3 sm:w-auto sm:flex-wrap" style={revealStyle(750)}>
              <button type="button" onClick={() => go(loggedIn ? "lessons" : "register")} className="btn-chunky inline-flex min-w-0 flex-1 items-center justify-between gap-2 py-1.5 pl-4 pr-1.5 text-[13px] font-medium text-white sm:flex-none sm:justify-start sm:gap-3 sm:pl-6 sm:text-sm" style={{ background: "var(--ink)" }}>
                <span className="whitespace-nowrap">{loggedIn ? "Lanjut Belajar" : "Mulai Belajar"}</span>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white sm:h-9 sm:w-9" style={{ color: "var(--ink)" }}>
                  <ArrowRight className="h-4 w-4" aria-hidden/>
                </span>
              </button>
              <button type="button" onClick={() => go("dictionary")} className="btn-chunky inline-flex min-w-0 flex-1 items-center justify-between gap-2 border border-[var(--border)] bg-transparent py-1.5 pl-4 pr-1.5 text-[13px] font-medium text-[var(--text)] sm:flex-none sm:justify-start sm:gap-3 sm:pl-6 sm:text-sm">
                <span className="whitespace-nowrap">Lihat Kamus</span>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white sm:h-9 sm:w-9" style={{ background: "var(--ink)" }}>
                  <ArrowRight className="h-4 w-4" aria-hidden/>
                </span>
              </button>
            </div>
          </div>
          {/* Ruang khusus tangan di mobile agar tidak menimpa teks */}
          <div data-hand-slot aria-hidden className="flex h-80 items-end justify-center sm:hidden">
            {!handTouched ? (<p className="rounded-full px-3 py-1.5 text-xs font-medium backdrop-blur" style={{ background: "rgba(255,255,255,0.75)", color: "rgba(17,17,17,0.65)" }}>
              Sentuh tangannya
            </p>) : null}
          </div>
        </div>
      </section>

      {/* Strip marquee kata isyarat */}
      <div aria-hidden className="overflow-hidden bg-white py-5">
        <div className="marquee py-3.5 shadow-xl" style={{ background: "var(--ink)" }}>
          <div className="marquee-track items-center text-white">
            {[0, 1].map((copy) => (<span key={copy} className="flex items-center">
                {["Halo", "Apa kabar?", "Terima kasih", "Senang", "Belajar", "Bersama", "BISINDO", "SIBI", "Abjad", "Angka"].map((word) => (<span key={word} className="font-display flex items-center gap-8 whitespace-nowrap pr-8 text-lg font-semibold tracking-tight">
                    {word}
                    <span className="h-2 w-2 rounded-full" style={{ background: "var(--accent)" }}/>
                  </span>))}
              </span>))}
          </div>
        </div>
      </div>

      {announcement ? (<div className="shell-lumora px-5 pt-6 sm:px-8" role="status">
          <p className="flex items-center gap-2.5 rounded-[1.25rem] px-5 py-4 font-medium" style={{ background: "var(--surface-soft)", color: "var(--text)" }}>
            <Megaphone className="h-5 w-5 shrink-0" style={{ color: "var(--accent)" }} aria-hidden/> {announcement}
          </p>
        </div>) : null}

      {/* Tentang Jemara: eyebrow kecil + judul section */}
      <section className="relative overflow-hidden bg-white" aria-label="Tentang Jemara">
        <PuzzlePiece color="#b15f2c" size={44} className="drift right-[6%] top-10 hidden opacity-30 lg:block" style={{ "--r": "0deg", "--t": "8s" }}/>
        <PuzzlePiece color="#e3e2df" size={64} className="drift bottom-8 right-[14%] hidden lg:block" style={{ "--r": "0deg", "--t": "9s", "--d": "700ms" }}/>
        <div className="shell-lumora relative px-5 py-8 sm:px-8 lg:py-12">
          <Reveal>
            <p className="inline-flex items-center gap-2 text-sm font-medium" style={{ color: "rgba(17,17,17,0.7)" }}>
              <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--accent)" }}/>
              Tentang Jemara
            </p>
            <h2 className="font-display mt-5 text-[1.65rem] font-semibold leading-tight tracking-tight sm:text-4xl max-w-4xl">
              {"Kami menemani pemula belajar ".split(" ").map((word, i) => (<span key={i} className="word-in" style={{ "--d": `${i * 35}ms` }}>{word}&nbsp;</span>))}
              <span style={{ color: "#8d8d8d" }}>
                {"bahasa isyarat Indonesia. Materinya singkat, latihannya jelas, dan progresmu tercatat.".split(" ").map((word, i) => (<span key={i} className="word-in" style={{ "--d": `${(i + 5) * 35}ms` }}>{word}&nbsp;</span>))}
              </span>
            </h2>
            <ul className="mt-8 flex flex-wrap gap-2.5">
              {["BISINDO & SIBI", "Materi pengantar"].map((chip) => (<li key={chip} className="rounded-full border border-[var(--border)] px-4 py-2 text-sm font-medium" style={{ color: "rgba(17,17,17,0.75)" }}>{chip}</li>))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Komunitas Jemara: eyebrow kecil + judul section */}
      <section aria-label="Komunitas Jemara" className="relative overflow-hidden text-white" style={{ background: "var(--ink)" }}>
        <p aria-hidden className="pointer-events-none absolute -bottom-8 right-0 select-none font-bold leading-none text-white/5" style={{ fontSize: "clamp(4rem, 13vw, 11rem)" }}>BERSAMA</p>
        <div className="shell-lumora relative z-10 px-5 py-8 sm:px-8 lg:py-12">
          <Reveal>
            <p className="inline-flex items-center gap-2 text-sm font-medium" style={{ color: "rgba(255,255,255,0.7)" }}>
              <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--accent)" }}/>
              Komunitas Jemara
            </p>
            <h2 className="font-display mt-5 text-[1.65rem] font-semibold leading-tight tracking-tight text-white sm:text-4xl">Kita belajar <span className="bg-gradient-to-br from-[#cf8047] to-[#97501f] bg-clip-text text-transparent">bersama</span></h2>
          </Reveal>
          <Reveal delay={200}>
            <p className="mt-5 max-w-xl leading-relaxed" style={{ color: "rgba(255,255,255,0.65)" }}>
              Bahasa isyarat dipakai orang setiap hari. Di sini kamu bisa berlatih bareng teman,
              bertanya di forum, dan melihat progresmu naik sedikit demi sedikit.
            </p>
            <ul className="mt-6 flex flex-wrap gap-2.5 text-sm font-medium">
              {["Forum diskusi", "Papan peringkat"].map((item) => (<li key={item} className="inline-flex items-center gap-2 rounded-full border border-white/25 px-4 py-2 text-white/85">
                  <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--accent)" }}/>
                  {item}
                </li>))}
            </ul>
            <button type="button" onClick={() => go(loggedIn ? "community" : "register")} className="btn-chunky mt-8 inline-flex items-center gap-3 py-1.5 pl-6 pr-1.5 text-sm font-medium text-white" style={{ background: "linear-gradient(135deg,#cf8047,#97501f)" }}>
              Lihat Komunitas
              <span className="grid h-9 w-9 place-items-center rounded-full bg-white" style={{ color: "var(--ink)" }}>
                <ArrowRight className="h-4 w-4" aria-hidden/>
              </span>
            </button>
          </Reveal>
        </div>
      </section>

      {/* Kategori materi: kartu visual dengan ilustrasi isyarat */}
      <section className="bg-white" aria-label="Kategori materi">
        <div className="shell-lumora px-5 py-8 sm:px-8 lg:py-12">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <Reveal>
              <p className="inline-flex items-center gap-2 text-sm font-medium" style={{ color: "rgba(17,17,17,0.7)" }}>
                <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--accent)" }}/>
                Kategori Materi
              </p>
              <h2 className="font-display mt-5 text-[1.65rem] font-semibold leading-tight tracking-tight sm:text-4xl">Pilih topikmu</h2>
            </Reveal>
            <Reveal delay={100}>
              <p className="max-w-sm text-sm leading-relaxed" style={{ color: "rgba(17,17,17,0.6)" }}>
                {MODULES.length} modul pengantar, dari sapaan dan perkenalan sampai nama hari, nama bulan, hewan, dan cuaca.
                Mulai dari topik yang paling sering kamu pakai.
              </p>
            </Reveal>
          </div>
          <ul className="mt-10 grid gap-5 sm:mt-12 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4">
            {MODULES.map((m, i) => {
            const Icon = MODULE_ICONS[m.icon] ?? Hand;
            const firstSign = m.signs[0];
            return (<Reveal as="li" key={m.id} delay={(i % 4) * 90} className={`h-full ${i === 0 ? "sm:col-span-2 xl:col-span-2" : ""}`}>
                <button type="button" onClick={() => (loggedIn ? openModule(m.id) : go("register"))} aria-label={`Buka materi ${m.title}`} className="work-card lift group flex h-full w-full flex-col overflow-hidden rounded-[1.75rem] border border-[var(--border)] bg-white text-left">
                  <span className="relative block p-3 pb-0">
                    {firstSign ? (<SignVisual sign={firstSign} color={m.color} compact={i !== 0} showLabel={false} hideWord decorative/>) : null}
                    <SystemBadge system={m.system} className="absolute left-6 top-6 shadow-sm"/>
                    <span aria-hidden className="work-badge absolute right-6 top-6 grid h-10 w-10 place-items-center rounded-full text-white" style={{ background: "var(--ink)" }}>
                      <ArrowRight className="h-4 w-4 -rotate-45" aria-hidden/>
                    </span>
                    {firstSign ? (<span className="absolute bottom-3 left-6 rounded-full px-3 py-1 text-xs font-medium backdrop-blur" style={{ background: "rgba(255,255,255,0.9)", color: "rgba(17,17,17,0.75)" }}>
                      Contoh: {firstSign.word}
                    </span>) : null}
                  </span>
                  <span className="flex flex-1 flex-col p-5 sm:p-6">
                    <span className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em]" style={{ color: "var(--accent)" }}>
                        <Icon className="h-4 w-4" aria-hidden/>
                        {m.category}
                      </span>
                      <span className="text-xs font-medium" style={{ color: "rgba(17,17,17,0.4)" }}>{String(i + 1).padStart(2, "0")}</span>
                    </span>
                    <span className={`font-display mt-3 block font-medium tracking-tight ${i === 0 ? "text-3xl" : "text-2xl"}`}>{m.title}</span>
                    <span className="mt-2 block text-sm leading-relaxed" style={{ color: "rgba(17,17,17,0.6)" }}>{m.description}</span>
                    <span className="mt-auto flex flex-wrap gap-2 pt-5">
                      {[m.level, `${m.signs.length} isyarat`, `±${m.minutes} menit`].map((tag) => (<span key={tag} className="inline-flex rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-medium" style={{ color: "rgba(17,17,17,0.75)" }}>{tag}</span>))}
                    </span>
                  </span>
                </button>
              </Reveal>);
        })}
          </ul>
          <p className="mt-6 text-xs" style={{ color: "rgba(17,17,17,0.45)" }}>
            Ilustrasi gerakan ini skematis, hanya untuk pengantar. Bentuk isyarat bisa berbeda antar daerah dan komunitas.
          </p>
        </div>
      </section>

      {/* Layanan: baris hover-fill */}
      <section className="bg-white" aria-label="Cara belajar di Jemara">
        <div className="shell-lumora px-5 py-8 sm:px-8 lg:py-12">
          <Reveal>
            <p className="inline-flex items-center gap-2 text-sm font-medium" style={{ color: "rgba(17,17,17,0.7)" }}>
              <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--accent)" }}/>
              Cara Belajar
            </p>
            <h2 className="font-display mt-5 text-[1.65rem] font-semibold leading-tight tracking-tight sm:text-4xl mb-6 max-w-[16ch] sm:mb-8">Yang bisa kamu lakukan</h2>
          </Reveal>
          <ul>
            {services.map((service, i) => (<Reveal as="li" key={service.title} delay={i * 80} className={i > 0 ? "border-t border-[var(--border)]" : ""}>
                <button type="button" onClick={() => go(service.view)} className="service-row group flex w-full items-center gap-3 rounded-[1.25rem] px-4 py-5 text-left sm:gap-6 sm:px-6 sm:py-8">
                  <span className="w-7 shrink-0 text-sm font-bold sm:w-10" style={{ color: "var(--accent)" }}>0{i + 1}</span>
                  <span className="font-display flex-1 text-[1.35rem] font-medium leading-snug tracking-tight transition-transform duration-300 group-hover:translate-x-1.5 sm:text-3xl md:text-4xl">{service.title}</span>
                  <span className="hidden max-w-xs text-sm lg:block" style={{ color: "rgba(17,17,17,0.55)" }}>{service.text}</span>
                  <span className="service-badge grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--ink)] text-white transition-colors group-hover:bg-[var(--accent)] sm:h-12 sm:w-12">
                    <ArrowRight className="h-5 w-5 -rotate-45" aria-hidden/>
                  </span>
                </button>
              </Reveal>))}
          </ul>
        </div>
      </section>

      {/* Statistik panel hitam */}
      <section className="bg-white" aria-label="Jemara dalam angka">
        <div className="shell-lumora px-5 pb-8 sm:px-8 lg:pb-12">
          <Reveal>
            <div className="relative overflow-hidden rounded-[2rem] px-6 py-10 text-white sm:px-8 sm:py-14 md:px-16" style={{ background: "var(--ink)" }}>
              <PuzzlePiece color="#ffffff" size={52} className="drift right-8 top-8 hidden opacity-20 sm:block" style={{ "--r": "0deg", "--t": "9s" }}/>
              <p className="inline-flex items-center gap-2 text-sm font-medium" style={{ color: "rgba(255,255,255,0.7)" }}>
                <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--accent)" }}/>
                Dalam Angka
              </p>
              <h2 className="font-display mt-5 text-[1.65rem] font-semibold leading-tight tracking-tight sm:text-4xl max-w-[20ch]">
                Kecil dulu, yang penting jalan.
              </h2>
              <ul className="mt-10 grid grid-cols-2 gap-x-8 gap-y-10 sm:mt-14 sm:gap-y-12 lg:grid-cols-4">
                {stats.map((stat, i) => (<Reveal as="li" key={stat.label} delay={i * 90}>
                    <p className="font-display text-6xl font-bold tracking-tight sm:text-7xl md:text-8xl">
                      <CountUp value={stat.value}/>{stat.suffix}
                    </p>
                    <p className="mt-3 text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: "rgba(255,255,255,0.55)" }}>{stat.label}</p>
                  </Reveal>))}
              </ul>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-white" aria-label="Sering ditanyakan">
        <div className="mx-auto w-full max-w-4xl px-5 pb-12 sm:px-8 lg:pb-16">
          <Reveal>
            <p className="inline-flex items-center gap-2 text-sm font-medium" style={{ color: "rgba(17,17,17,0.7)" }}>
              <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--accent)" }}/>
              Tanya Jawab
            </p>
            <h2 className="font-display mt-5 text-[1.65rem] font-semibold leading-tight tracking-tight sm:text-4xl mb-8 sm:mb-10">Sering ditanyakan</h2>
          </Reveal>
          <div>
            {faqs.map((faq, i) => {
            const open = openFaq === i;
            return (<Reveal key={faq.q} delay={i * 70}>
                <div className={i > 0 ? "border-t border-[var(--border)]" : ""}>
                  <button type="button" onClick={() => setOpenFaq(open ? null : i)} aria-expanded={open} className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors hover:text-[var(--accent)] sm:py-6">
                    <span className="font-display text-xl font-medium tracking-tight sm:text-2xl">{faq.q}</span>
                    <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} style={{ color: "var(--accent)" }} aria-hidden/>
                  </button>
                  {open ? (<p className="toast-in max-w-2xl pb-6 font-medium leading-relaxed" style={{ color: "rgba(17,17,17,0.6)" }}>{faq.a}</p>) : null}
                </div>
              </Reveal>);
        })}
          </div>
        </div>
      </section>
      </main>

      {/* Footer hitam */}
      <footer className="relative overflow-hidden rounded-t-[2rem] text-white" style={{ background: "var(--ink)" }}>
        <div className="shell-lumora relative z-10 px-5 pb-10 pt-16 sm:px-8 lg:pt-20">
          <div className="flex flex-col gap-8 border-b border-white/10 pb-12 lg:flex-row lg:items-end lg:justify-between">
            <h2 className="font-display max-w-[16ch] text-[2rem] font-semibold leading-tight tracking-tight sm:text-5xl md:text-6xl">
              Siap mulai berbicara dengan <span className="bg-gradient-to-br from-[#cf8047] to-[#97501f] bg-clip-text text-transparent">tanganmu?</span>
            </h2>
            <button type="button" onClick={() => go(loggedIn ? "dashboard" : "register")} className="btn-chunky inline-flex shrink-0 items-center gap-3 self-start py-1.5 pl-6 pr-1.5 text-sm font-medium lg:self-auto" style={{ background: "var(--surface-soft)", color: "#111" }}>
              {loggedIn ? "Ke Dashboard" : "Mulai Belajar"}
              <span className="grid h-9 w-9 place-items-center rounded-full text-white" style={{ background: "var(--ink)" }}>
                <ArrowRight className="h-4 w-4 -rotate-45" aria-hidden/>
              </span>
            </button>
          </div>
          <div className="grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <span className="flex items-center gap-2.5">
                <img src={logoUrl} alt="Logo Jemara: tangan terbuka dari potongan puzzle warna-warni" className="h-10 w-10 rounded-xl object-cover"/>
                <span className="font-display text-lg font-semibold">Jemara</span>
              </span>
              <p className="mt-4 max-w-xs text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>
                Tempat belajar bahasa isyarat Indonesia untuk pemula. Tanganmu bisa berbicara.
              </p>
            </div>
            {[
                { title: "Belajar", links: [
                    { label: "Materi", view: loggedIn ? "lessons" : "register" },
                    { label: "Latihan", view: loggedIn ? "practice" : "register" },
                    { label: "Kamus Isyarat", view: "dictionary" },
                    { label: "Komunitas", view: loggedIn ? "community" : "register" },
                ] },
                { title: "Jemara", links: [
                    { label: "Tentang", view: "tentang" },
                    { label: "Tentang Materi: BISINDO vs SIBI", view: "about" },
                    { label: "Masuk", view: "login" },
                    { label: "Daftar", view: "register" },
                ] },
            ].map((col) => (<nav key={col.title} aria-label={col.title}>
                <h3 className="text-xs uppercase tracking-wide" style={{ color: "rgba(255,255,255,0.4)" }}>{col.title}</h3>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((link) => (<li key={link.label}>
                      <button type="button" onClick={() => go(link.view)} className="text-sm opacity-65 transition hover:translate-x-1 hover:opacity-100">
                        {link.label}
                      </button>
                    </li>))}
                </ul>
              </nav>))}
            <div>
              <h3 className="text-xs uppercase tracking-wide" style={{ color: "rgba(255,255,255,0.4)" }}>Catatan</h3>
              <p className="mt-4 max-w-xs text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>
                Materi Jemara masih pengantar dan belum divalidasi penutur Tuli. Kalau mau lebih dalam,
                berlatihlah bersama teman Tuli atau pengajar bahasa isyarat.
              </p>
            </div>
          </div>
          <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-8 text-center text-xs sm:flex-row sm:text-left" style={{ color: "rgba(255,255,255,0.45)" }}>
            <p>© {new Date().getFullYear()} Jemara. Belajar bahasa isyarat, pelan-pelan saja.</p>
            <p className="inline-flex items-center gap-2"><LiveClock dark/></p>
          </div>
        </div>
        <p aria-hidden className="pointer-events-none absolute inset-x-0 -bottom-6 z-0 select-none text-center font-bold leading-none text-white/5" style={{ fontSize: "clamp(4.5rem, 15vw, 13rem)" }}>
          JEMARA
        </p>
      </footer>
    </div>);
}

/* ---------------- Auth ---------------- */
function AuthShell({ title, subtitle, go, children, }) {
    const [menuOpen, setMenuOpen] = useState(false);
    const goMenu = (view) => { setMenuOpen(false); go(view); };
    return (<div className="page-in section-tint relative mx-auto flex min-h-screen w-full max-w-6xl flex-col overflow-hidden px-4 pb-10 pt-safe sm:px-6">
      <PuzzlePiece color="#b15f2c" size={34} className="drift left-[8%] top-[18%] hidden opacity-40 md:block" style={{ "--r": "0deg", "--t": "8s" }}/>
      <PuzzlePiece color="#d8d5cd" size={46} className="drift right-[7%] top-[24%] hidden md:block" style={{ "--r": "0deg", "--t": "9s", "--d": "600ms" }}/>
      <PuzzlePiece color="#97501f" size={24} className="drift bottom-[16%] left-[14%] hidden opacity-40 lg:block" style={{ "--r": "0deg", "--t": "7s", "--d": "1100ms" }}/>
      <header className="relative z-30 flex items-center justify-between py-4">
        <Wordmark onClick={() => goMenu("landing")}/>
        <button type="button" onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen} aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"} className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[var(--border)] bg-white text-[var(--text)] transition hover:border-[var(--accent)] md:hidden">
          {menuOpen ? <X className="h-6 w-6" aria-hidden/> : <Menu className="h-6 w-6" aria-hidden/>}
        </button>
        {menuOpen ? (<>
          <button type="button" aria-label="Tutup menu" onClick={() => setMenuOpen(false)} className="fixed inset-0 z-0 cursor-default bg-[rgba(26,29,36,0.18)] md:hidden"/>
          <nav className="toast-in card-pop absolute right-0 top-full z-10 w-64 p-2 md:hidden" aria-label="Menu navigasi">
            {[
                { label: "Kamus Isyarat", view: "dictionary" },
                { label: "Masuk", view: "login" },
                { label: "Daftar Gratis", view: "register" },
            ].map((item) => (<button key={item.label} type="button" onClick={() => goMenu(item.view)} className="flex min-h-12 w-full items-center justify-between rounded-2xl px-4 py-3 text-left font-extrabold text-[var(--text)] transition hover:bg-[var(--pink-soft)]">
                {item.label} <ArrowRight className="h-4 w-4 shrink-0" style={{ color: "var(--accent)" }} aria-hidden/>
              </button>))}
          </nav>
        </>) : null}
      </header>
      <main className="flex flex-1 items-center justify-center py-6">
        <div className="card-pop w-full max-w-md !rounded-[32px] p-6 sm:p-8">
          <div className="text-center">
            <Mascot size={84} className="mx-auto shadow-lg"/>
            <h1 className="font-display mt-4 text-3xl font-semibold text-[var(--text)]">{title}</h1>
            <p className="mt-2 font-semibold text-[var(--dim)]">{subtitle}</p>
          </div>
          <div className="mt-7">{children}</div>
        </div>
      </main>
    </div>);
}
function PasswordInput({ label, value, onChange, autoComplete, fieldProps, placeholder, }) {
    const [show, setShow] = useState(false);
    return (<Field label={label}>
      <span className="relative block">
        <Lock className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--dim)]" aria-hidden/>
        <input {...fieldProps} type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} placeholder={placeholder ?? "••••••••"} aria-label={label} className={`${inputClass} !pl-12 !pr-12`}/>
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Sembunyikan password" : "Tampilkan password"} className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[var(--dim)] hover:bg-[var(--bg)]">
          {show ? <EyeOff className="h-5 w-5" aria-hidden/> : <Eye className="h-5 w-5" aria-hidden/>}
        </button>
      </span>
    </Field>);
}
function LoginPage({ go, onAuth, }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const login = useMutation({
        mutationFn: () => api.login({ email, password, today: todayStr() }),
        onSuccess: (res) => {
            if (res.ok)
                onAuth(res.token, res.user);
            else
                setError(res.error);
        },
        onError: (e) => setError(e.message),
    });
    const submit = (e) => {
        e.preventDefault();
        setError("");
        if (!email.trim())
            return setError("Email wajib diisi.");
        if (!password)
            return setError("Password wajib diisi.");
        login.mutate();
    };
    return (<AuthShell title="Selamat datang lagi!" subtitle="Masuk untuk melanjutkan belajar bahasa isyaratmu." go={go}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {error ? <ErrorBanner message={error}/> : null}
        <Field label="Email">
          <span className="relative block">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--dim)]" aria-hidden/>
            <input {...FIELDS.login.email} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="nama@email.com" aria-label="Email" className={`${inputClass} !pl-12`}/>
          </span>
        </Field>
        <PasswordInput label="Password" value={password} onChange={setPassword} autoComplete="current-password" fieldProps={FIELDS.login.password}/>
        <div className="text-right">
          <button type="button" onClick={() => go("forgot")} className="text-sm font-extrabold hover:underline" style={{ color: "var(--blue-dark)" }}>
            Lupa password?
          </button>
        </div>
        <ChunkyButton type="submit" disabled={login.isPending} className="w-full py-4 text-lg">
          {login.isPending ? "Memproses…" : "Masuk"}
        </ChunkyButton>
        <button type="button" disabled aria-label="Masuk dengan Google, segera hadir" className="w-full cursor-not-allowed rounded-full border-2 border-dashed border-[var(--border)] bg-white px-6 py-3 font-extrabold text-[var(--dim)] opacity-70">
          Masuk dengan Google · Segera hadir
        </button>
        <p className="pt-2 text-center font-semibold text-[var(--dim)]">
          Belum punya akun?{" "}
          <button type="button" onClick={() => go("register")} className="font-extrabold hover:underline" style={{ color: "var(--pink-dark)" }}>
            Daftar gratis
          </button>
        </p>
      </form>
    </AuthShell>);
}
function RegisterPage({ go, onAuth, }) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [error, setError] = useState("");
    const [pendingAuth, setPendingAuth] = useState(null);
    const register = useMutation({
        mutationFn: () => api.register({ name, email, password, today: todayStr() }),
        onSuccess: (res) => {
            if (res.ok && res.verificationCode)
                setPendingAuth({ token: res.token, code: res.verificationCode, user: res.user });
            else if (res.ok)
                onAuth(res.token, res.user);
            else
                setError(res.error);
        },
        onError: (e) => setError(e.message),
    });
    const submit = (e) => {
        e.preventDefault();
        setError("");
        if (name.trim().length < 2)
            return setError("Nama minimal 2 karakter.");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
            return setError("Format email tidak valid.");
        if (password.length < 6)
            return setError("Password minimal 6 karakter.");
        if (password !== confirm)
            return setError("Konfirmasi password tidak sama.");
        register.mutate();
    };
    if (pendingAuth) {
        return (<AuthShell title="Akunmu jadi!" subtitle="Satu langkah lagi: verifikasi emailmu di dashboard untuk bonus 20 XP." go={go}>
          <div className="space-y-5 text-center">
            <div className="rounded-3xl px-5 py-5" style={{ background: "var(--yellow-soft)" }} role="status">
              <p className="text-sm font-bold" style={{ color: "var(--yellow-dark)" }}>
                Kode verifikasi emailmu (berlaku 30 menit, ditampilkan di aplikasi karena pengiriman email sungguhan belum tersedia):
              </p>
              <p className="font-display mt-2 text-4xl font-semibold tracking-[0.3em] text-[var(--text)]">{pendingAuth.code}</p>
            </div>
            <p className="font-semibold text-[var(--dim)]">
              Catat kodenya, lalu masukkan di banner verifikasi pada dashboard atau halaman profil.
            </p>
            <ChunkyButton onClick={() => onAuth(pendingAuth.token, pendingAuth.user)} className="w-full py-4 text-lg">
              Masuk ke Dashboard <ArrowRight className="h-5 w-5" aria-hidden/>
            </ChunkyButton>
          </div>
        </AuthShell>);
    }
    return (<AuthShell title="Buat akun gratis" subtitle="Satu menit daftar, langsung bisa belajar isyarat pertamamu." go={go}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {error ? <ErrorBanner message={error}/> : null}
        <Field label="Nama lengkap">
          <span className="relative block">
            <User className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--dim)]" aria-hidden/>
            <input {...FIELDS.register.name} type="text" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Namamu" aria-label="Nama lengkap" className={`${inputClass} !pl-12`}/>
          </span>
        </Field>
        <Field label="Email">
          <span className="relative block">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--dim)]" aria-hidden/>
            <input {...FIELDS.register.email} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="nama@email.com" aria-label="Email" className={`${inputClass} !pl-12`}/>
          </span>
        </Field>
        <PasswordInput label="Password" value={password} onChange={setPassword} autoComplete="new-password" fieldProps={FIELDS.register.password} placeholder="Minimal 6 karakter"/>
        <PasswordInput label="Konfirmasi password" value={confirm} onChange={setConfirm} autoComplete="new-password" fieldProps={FIELDS.register.password} placeholder="Ulangi password"/>
        <ChunkyButton type="submit" disabled={register.isPending} className="w-full py-4 text-lg">
          {register.isPending ? "Memproses…" : "Daftar & Mulai Belajar"}
        </ChunkyButton>
        <button type="button" disabled aria-label="Daftar dengan Google, segera hadir" className="w-full cursor-not-allowed rounded-full border-2 border-dashed border-[var(--border)] bg-white px-6 py-3 font-extrabold text-[var(--dim)] opacity-70">
          Daftar dengan Google · Segera hadir
        </button>
        <p className="pt-2 text-center font-semibold text-[var(--dim)]">
          Sudah punya akun?{" "}
          <button type="button" onClick={() => go("login")} className="font-extrabold hover:underline" style={{ color: "var(--pink-dark)" }}>
            Masuk di sini
          </button>
        </p>
      </form>
    </AuthShell>);
}
function ForgotPage({ go }) {
    const [email, setEmail] = useState("");
    const [code, setCode] = useState("");
    const [issuedCode, setIssuedCode] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [error, setError] = useState("");
    const [done, setDone] = useState(false);
    const request = useMutation({
        mutationFn: () => api.requestPasswordReset({ email }),
        onSuccess: (res) => {
            if (res.ok) {
                setIssuedCode(res.code);
                setCode(res.code);
            }
            else
                setError(res.error);
        },
        onError: (e) => setError(e.message),
    });
    const reset = useMutation({
        mutationFn: () => api.resetPassword({ email, code, newPassword }),
        onSuccess: (res) => {
            if (res.ok)
                setDone(true);
            else
                setError(res.error);
        },
        onError: (e) => setError(e.message),
    });
    return (<AuthShell title="Lupa password?" subtitle="Tenang, kita buat password baru untuk akunmu." go={go}>
      {done ? (<div className="space-y-5">
          <SuccessBanner message="Password berhasil diganti. Sekarang kamu bisa masuk dengan password baru."/>
          <ChunkyButton onClick={() => go("login")} className="w-full py-4 text-lg">
            Masuk Sekarang
          </ChunkyButton>
        </div>) : (<div className="space-y-4">
          {error ? <ErrorBanner message={error}/> : null}
          <form onSubmit={(e) => {
                e.preventDefault();
                setError("");
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
                    return setError("Format email tidak valid.");
                request.mutate();
            }} className="space-y-4" noValidate>
            <Field label="Email akunmu">
              <span className="relative block">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--dim)]" aria-hidden/>
                <input {...FIELDS.requestPasswordReset.email} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="nama@email.com" aria-label="Email akunmu" className={`${inputClass} !pl-12`}/>
              </span>
            </Field>
            <ChunkyButton type="submit" color="blue" disabled={request.isPending} className="w-full py-3.5">
              {request.isPending ? "Memproses…" : issuedCode ? "Kirim Ulang Kode Reset" : "Minta Kode Reset"}
            </ChunkyButton>
          </form>
          {issuedCode ? (<form onSubmit={(e) => {
                    e.preventDefault();
                    setError("");
                    if (code.trim().length !== 6)
                        return setError("Kode reset harus 6 digit.");
                    if (newPassword.length < 6)
                        return setError("Password baru minimal 6 karakter.");
                    if (newPassword !== confirm)
                        return setError("Konfirmasi password tidak sama.");
                    reset.mutate();
                }} className="space-y-4 border-t-2 border-dashed border-[var(--border)] pt-5" noValidate>
              <div className="rounded-2xl px-4 py-3 text-center" style={{ background: "var(--yellow-soft)" }} role="status">
                <p className="text-sm font-bold" style={{ color: "var(--yellow-dark)" }}>
                  Kode resetmu (berlaku 15 menit, hanya ditampilkan untuk admin Jemara):
                </p>
                <p className="font-display mt-1 text-3xl font-semibold tracking-[0.3em] text-[var(--text)]">{issuedCode}</p>
              </div>
              <Field label="Kode reset 6 digit">
                <input {...FIELDS.resetPassword.code} type="text" inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="123456" aria-label="Kode reset 6 digit" className={`${inputClass} text-center tracking-[0.3em]`}/>
              </Field>
              <PasswordInput label="Password baru" value={newPassword} onChange={setNewPassword} autoComplete="new-password" fieldProps={FIELDS.resetPassword.newPassword} placeholder="Minimal 6 karakter"/>
              <PasswordInput label="Konfirmasi password baru" value={confirm} onChange={setConfirm} autoComplete="new-password" fieldProps={FIELDS.resetPassword.newPassword} placeholder="Ulangi password baru"/>
              <ChunkyButton type="submit" disabled={reset.isPending} className="w-full py-4 text-lg">
                {reset.isPending ? "Memproses…" : "Ganti Password"}
              </ChunkyButton>
            </form>) : null}
          <p className="pt-2 text-center font-semibold text-[var(--dim)]">
            Ingat passwordmu?{" "}
            <button type="button" onClick={() => go("login")} className="font-extrabold hover:underline" style={{ color: "var(--pink-dark)" }}>
              Kembali masuk
            </button>
          </p>
        </div>)}
    </AuthShell>);
}

/* ---------------- App shell (setelah login) ---------------- */
const NAV_ITEMS = [
    { view: "dashboard", label: "Dashboard", icon: LayoutDashboard, color: "pink" },
    { view: "lessons", label: "Materi", icon: BookOpen, color: "orange" },
    { view: "practice", label: "Latihan", icon: Target, color: "green" },
    { view: "dictionary", label: "Kamus", icon: Search, color: "blue" },
    { view: "community", label: "Komunitas", icon: Users, color: "pink" },
    { view: "profile", label: "Profil", icon: User, color: "yellow" },
];
function AppShell({ view, go, me, children, }) {
    const xp = xpOf(me);
    const [scrolled, setScrolled] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const goMenu = (nextView) => { setMenuOpen(false); go(nextView); };
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 24);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);
    const activeView = view === "lesson"
        ? "lessons"
        : ["quiz", "flashcard", "visual", "sentence"].includes(view)
            ? "practice"
            : view === "admin" || view === "about"
                ? "profile"
                : view;
    return (<div className="min-h-screen">
      {menuOpen ? (<button type="button" aria-label="Tutup menu" onClick={() => setMenuOpen(false)} className="fixed inset-0 z-10 cursor-default bg-[rgba(26,29,36,0.18)] md:hidden"/>) : null}
      <header className={`nav-shell sticky top-0 z-20 border-b-2 border-[var(--border)] bg-[var(--bg)]/90 pt-safe backdrop-blur ${scrolled ? "scrolled" : ""}`}>
        <div className="relative z-10 mx-auto flex max-w-[88rem] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Wordmark size={36} onClick={() => goMenu("dashboard")}/>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Navigasi aplikasi">
            {NAV_ITEMS.map((item) => {
            const active = activeView === item.view;
            return (<button key={item.view} type="button" onClick={() => go(item.view)} aria-current={active ? "page" : undefined} className="nav-pill inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3 py-2 text-sm font-extrabold xl:px-4" style={active
                    ? { background: COLOR[item.color].soft, color: COLOR[item.color].dark }
                    : { color: "var(--dim)" }}>
                  <item.icon className="h-[18px] w-[18px]" aria-hidden/> {item.label}
                </button>);
        })}
            <button type="button" onClick={() => go("tentang")} aria-current={view === "tentang" ? "page" : undefined} className="nav-pill inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3 py-2 text-sm font-extrabold xl:px-4" style={view === "tentang" ? { background: "var(--pink-soft)", color: "var(--pink-dark)" } : { color: "var(--dim)" }}>
              <Info className="h-[18px] w-[18px]" aria-hidden/> Tentang
            </button>
            {me.canAdmin ? (<button type="button" onClick={() => go("admin")} aria-current={view === "admin" ? "page" : undefined} className="nav-pill inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3 py-2 text-sm font-extrabold xl:px-4" style={view === "admin" ? { background: "var(--pink-soft)", color: "var(--pink-dark)" } : { color: "var(--dim)" }}>
                <ShieldCheck className="h-[18px] w-[18px]" aria-hidden/> Admin
              </button>) : null}
          </nav>
          <div className="hidden shrink-0 items-center gap-2 md:flex">
            <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-extrabold" style={{ background: "var(--orange-soft)", color: "var(--orange-dark)" }} aria-label={`Streak ${me.user.streak} hari`}>
              <Flame className="flame-pulse h-4 w-4" aria-hidden/> {me.user.streak}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-extrabold" style={{ background: "var(--yellow-soft)", color: "var(--yellow-dark)" }} aria-label={`${xp} XP`}>
              <Zap className="h-4 w-4" aria-hidden/> {xp} XP
            </span>
            <button type="button" onClick={() => go("profile")} aria-label={`Profil ${me.user.name}`} className="shrink-0 rounded-full transition hover:opacity-85">
              <Avatar name={me.user.name} src={me.user.avatarUrl} size={38}/>
            </button>
          </div>
          <button type="button" onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen} aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"} className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[var(--border)] bg-white text-[var(--text)] transition hover:border-[var(--accent)] md:hidden">
            {menuOpen ? <X className="h-6 w-6" aria-hidden/> : <Menu className="h-6 w-6" aria-hidden/>}
          </button>
        </div>
        {menuOpen ? (<nav className="toast-in relative z-10 border-t border-[var(--border)] bg-white/95 px-4 py-3 backdrop-blur md:hidden" aria-label="Menu navigasi">
            <div className="mx-auto max-w-6xl">
              <div className="mb-3 flex flex-wrap items-center gap-2 px-1">
                <button type="button" onClick={() => goMenu("profile")} aria-label={`Profil ${me.user.name}`} className="flex min-w-0 items-center gap-2.5 rounded-full pr-2 text-left">
                  <Avatar name={me.user.name} src={me.user.avatarUrl} size={38}/>
                  <span className="max-w-[140px] truncate font-extrabold text-[var(--text)]">{me.user.name}</span>
                </button>
                <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-extrabold" style={{ background: "var(--orange-soft)", color: "var(--orange-dark)" }}>
                  <Flame className="flame-pulse h-4 w-4" aria-hidden/> Streak {me.user.streak} hari
                </span>
                <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-extrabold" style={{ background: "var(--yellow-soft)", color: "var(--yellow-dark)" }}>
                  <Zap className="h-4 w-4" aria-hidden/> {xp} XP
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {NAV_ITEMS.map((item) => {
            const active = activeView === item.view;
            return (<button key={item.view} type="button" onClick={() => goMenu(item.view)} aria-current={active ? "page" : undefined} className="flex min-h-12 items-center gap-2.5 rounded-2xl px-4 py-3 text-left font-extrabold transition" style={active ? { background: COLOR[item.color].soft, color: COLOR[item.color].dark } : { color: "var(--text)" }}>
                      <item.icon className="h-5 w-5 shrink-0" aria-hidden/> {item.label}
                    </button>);
        })}
                <button type="button" onClick={() => goMenu("tentang")} aria-current={view === "tentang" ? "page" : undefined} className="flex min-h-12 items-center gap-2.5 rounded-2xl px-4 py-3 text-left font-extrabold transition" style={view === "tentang" ? { background: "var(--pink-soft)", color: "var(--pink-dark)" } : { color: "var(--text)" }}>
                  <Info className="h-5 w-5 shrink-0" aria-hidden/> Tentang
                </button>
                {me.canAdmin ? (<button type="button" onClick={() => goMenu("admin")} aria-current={view === "admin" ? "page" : undefined} className="flex min-h-12 items-center gap-2.5 rounded-2xl px-4 py-3 text-left font-extrabold transition" style={view === "admin" ? { background: "var(--pink-soft)", color: "var(--pink-dark)" } : { color: "var(--text)" }}>
                    <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden/> Admin
                  </button>) : null}
              </div>
            </div>
          </nav>) : null}
      </header>

      <main key={view} className="page-in mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 md:pb-14">{children}</main>

      {/* Navigasi bawah untuk HP */}
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-[var(--border)] bg-white/95 pb-safe backdrop-blur md:hidden" aria-label="Navigasi aplikasi">
        <div className="grid grid-cols-6">
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.view;
            return (<button key={item.view} type="button" onClick={() => go(item.view)} aria-current={active ? "page" : undefined} className="flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-extrabold" style={{ color: active ? COLOR[item.color].dark : "var(--dim)" }}>
                <span className={`flex h-8 w-11 items-center justify-center rounded-full transition-all duration-300 ${active ? "bounce-soft" : ""}`} style={active ? { background: COLOR[item.color].soft } : undefined}>
                  {item.view === "profile" && me.user.avatarUrl
                    ? <Avatar name={me.user.name} src={me.user.avatarUrl} size={28}/>
                    : <item.icon className="h-5 w-5" aria-hidden/>}
                </span>
                {item.label}
              </button>);
        })}
        </div>
      </nav>
    </div>);
}
function achievementsOf(me) {
    const done = me.completedModules.length;
    const xp = xpOf(me);
    const bestQuiz = me.quizResults.reduce((best, q) => Math.max(best, q.total > 0 ? q.score / q.total : 0), 0);
    return [
        { id: "first", title: "Langkah Pertama", text: "Selesaikan 1 modul", icon: Play, color: "pink", unlocked: done >= 1 },
        { id: "three", title: "Mulai Serius", text: "Selesaikan 3 modul", icon: BookOpen, color: "orange", unlocked: done >= 3 },
        { id: "all", title: "Master Isyarat", text: `Selesaikan ${MODULES.length} modul`, icon: Trophy, color: "yellow", unlocked: done >= MODULES.length },
        { id: "quiz", title: "Penjawab Tepat", text: "Skor kuis 80% atau lebih", icon: Target, color: "green", unlocked: bestQuiz >= 0.8 },
        { id: "xp", title: "Pengumpul XP", text: "Kumpulkan 300 XP", icon: Zap, color: "blue", unlocked: xp >= 300 },
        { id: "streak", title: "Konsisten", text: "Streak belajar 3 hari", icon: Flame, color: "pink", unlocked: me.user.streak >= 3 },
        { id: "streak7", title: "Seminggu Penuh", text: "Streak belajar 7 hari", icon: CalendarDays, color: "orange", unlocked: me.user.streak >= 7 },
        { id: "perfect", title: "Sempurna!", text: "Skor kuis 100%", icon: Crown, color: "yellow", unlocked: bestQuiz >= 1 },
        { id: "flash10", title: "Penghafal", text: "Hafal 10 flashcard", icon: Layers, color: "blue", unlocked: (me.flashcardKnown?.length ?? 0) >= 10 },
        { id: "flash50", title: "Kamus Berjalan", text: "Hafal 50 flashcard", icon: Medal, color: "green", unlocked: (me.flashcardKnown?.length ?? 0) >= 50 },
        { id: "verified", title: "Terverifikasi", text: "Verifikasi email", icon: BadgeCheck, color: "blue", unlocked: Boolean(me.user.emailVerified) },
        { id: "community", title: "Suara Komunitas", text: "Buat topik forum pertama", icon: MessageCircle, color: "pink", unlocked: (me.forumPostCount ?? 0) >= 1 },
        { id: "xp1000", title: "Legenda Jemara", text: "Kumpulkan 1.000 XP", icon: Trophy, color: "orange", unlocked: xp >= 1000 },
    ];
}
function VerifyEmailBox({ me, token }) {
    const queryClient = useQueryClient();
    const [code, setCode] = useState("");
    const [shownCode, setShownCode] = useState("");
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");
    const request = useMutation({
        mutationFn: () => api.requestEmailVerification({ token }),
        onSuccess: (res) => {
            if (res.ok) {
                setShownCode(res.code);
                setCode(res.code);
            }
            else
                setError(res.error);
        },
        onError: (e) => setError(e.message),
    });
    const verify = useMutation({
        mutationFn: () => api.verifyEmail({ token, code, today: todayStr() }),
        onSuccess: (res) => {
            if (res.ok) {
                setNotice("Email terverifikasi! Bonus 20 XP untukmu.");
                void queryClient.invalidateQueries({ queryKey: ["me"] });
            }
            else
                setError(res.error);
        },
        onError: (e) => setError(e.message),
    });
    if (me.user.emailVerified && !notice)
        return null;
    return (<section className="card-pop !rounded-[28px] p-5 sm:p-6" style={{ background: "var(--blue-soft)", borderColor: "transparent" }} aria-label="Verifikasi email">
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white" style={{ background: "var(--blue)", boxShadow: "0 4px 0 var(--blue-dark)" }}>
          <BadgeCheck className="h-6 w-6" aria-hidden/>
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl font-semibold text-[var(--text)]">Verifikasi emailmu</h2>
          <p className="text-sm font-semibold text-[var(--dim)]">
            Masukkan kode 6 digit dari saat mendaftar, atau minta kode baru. Kode ditampilkan di aplikasi karena pengiriman email sungguhan belum tersedia. Bonus 20 XP menanti!
          </p>
        </div>
      </div>
      {notice ? <div className="mt-4"><SuccessBanner message={notice}/></div> : null}
      {error ? <div className="mt-4"><ErrorBanner message={error}/></div> : null}
      {shownCode ? (<p className="mt-4 rounded-2xl bg-white px-4 py-3 text-center font-bold" style={{ color: "var(--blue-dark)" }} role="status">
          Kode verifikasimu: <span className="font-display text-2xl tracking-[0.3em]">{shownCode}</span>
        </p>) : null}
      <form className="mt-4 flex flex-wrap gap-3" noValidate onSubmit={(e) => {
            e.preventDefault();
            setError("");
            if (code.trim().length !== 6)
                return setError("Kode verifikasi harus 6 digit.");
            verify.mutate();
        }}>
        <input type="text" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="123456" aria-label="Kode verifikasi email 6 digit" className={`${inputClass} max-w-[180px] text-center tracking-[0.3em]`}/>
        <ChunkyButton type="submit" color="blue" disabled={verify.isPending} className="flex-1 px-4 sm:flex-none sm:px-6">
          {verify.isPending ? "Memproses…" : "Verifikasi"}
        </ChunkyButton>
        <ChunkyButton type="button" variant="outline" disabled={request.isPending} onClick={() => { setError(""); request.mutate(); }} className="flex-1 px-4 sm:flex-none sm:px-6">
          {request.isPending ? "Memproses…" : "Minta Kode Baru"}
        </ChunkyButton>
      </form>
    </section>);
}

function DailyTargetRing({ todayXp, target }) {
    const targetPct = Math.min(100, Math.round((todayXp / target) * 100));
    const [pct, setPct] = useState(0);
    useEffect(() => {
        const t = setTimeout(() => setPct(targetPct), 120);
        return () => clearTimeout(t);
    }, [targetPct]);
    const r = 34;
    const circumference = 2 * Math.PI * r;
    return (<div className="relative h-24 w-24 shrink-0" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Target harian ${todayXp} dari ${target} XP`}>
      <svg viewBox="0 0 84 84" className="h-24 w-24 -rotate-90">
        <circle cx="42" cy="42" r={r} fill="none" stroke="var(--green-soft)" strokeWidth="10"/>
        <circle cx="42" cy="42" r={r} fill="none" stroke="var(--green)" strokeWidth="10" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference - (pct / 100) * circumference} className="ring-anim"/>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-lg font-semibold leading-none text-[var(--text)]">{todayXp}/{target}</span>
        <span className="mt-0.5 text-[9px] font-extrabold uppercase tracking-wide text-[var(--dim)]">XP hari ini</span>
      </div>
    </div>);
}

function Dashboard({ me, token, go, openModule, openPractice, }) {
    const xp = xpOf(me);
    const level = Math.floor(xp / 200) + 1;
    const levelProgress = ((xp % 200) / 200) * 100;
    const doneSet = new Set(me.completedModules);
    const nextModule = MODULES.find((m) => !doneSet.has(m.id));
    const recommendations = MODULES.filter((m) => !doneSet.has(m.id)).slice(0, 3);
    const overall = (me.completedModules.length / MODULES.length) * 100;
    const firstName = me.user.name.split(" ")[0] ?? me.user.name;
    const achievements = achievementsOf(me);
    const reviewPager = usePagination(me.reviewItems ?? [], 12);
    const quizPager = usePagination(me.quizResults, 5);
    const leaderboardQuery = useQuery({
        queryKey: ["leaderboard", token],
        queryFn: () => api.leaderboard({ token }),
    });
    const leaderboard = leaderboardQuery.data?.ok ? leaderboardQuery.data : null;
    const todayXp = me.todayXp ?? 0;
    const dailyTarget = me.dailyTarget ?? 20;
    return (<div className="pop-in space-y-6 sm:space-y-8">
      <section className="flex items-center gap-4 sm:gap-5">
        <Avatar name={me.user.name} src={me.user.avatarUrl} size={80} className="shadow-lg"/>
        <div className="min-w-0 flex-1">
          <p className="font-hud text-[11px] font-bold" style={{ color: "var(--accent)" }}>Dashboard belajar</p>
          <h1 className="font-display mt-1 text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-4xl">
            Halo, <span className="font-serif-it" style={{ color: "var(--accent)" }}>{firstName}</span>
          </h1>
          <p className="mt-1 font-medium text-[var(--dim)]">
            {nextModule
            ? "Siap melanjutkan belajar bahasa isyarat hari ini?"
            : "Semua modul sudah selesai. Asah lagi lewat kuis, ya."}
          </p>
        </div>
      </section>

      {me.announcement ? (<p className="flex items-center gap-2.5 rounded-3xl px-5 py-3.5 font-bold" style={{ background: "var(--yellow-soft)", color: "var(--yellow-dark)" }} role="status">
          <Megaphone className="h-5 w-5 shrink-0" aria-hidden/> {me.announcement}
        </p>) : null}
      {nextModule ? (<section className="card-pop flex flex-col items-start gap-5 p-5 sm:flex-row sm:items-center sm:p-7" style={{ background: "var(--surface-soft)", borderColor: "transparent" }} aria-label="Lanjutkan materi">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white sm:h-16 sm:w-16" style={{ background: "var(--ink)" }}>
            {(() => {
                const Icon = MODULE_ICONS[nextModule.icon] ?? Hand;
                return <Icon className="h-8 w-8" aria-hidden/>;
            })()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold uppercase tracking-wide" style={{ color: COLOR[nextModule.color].dark }}>
              Lanjutkan belajar
            </p>
            <h2 className="font-display mt-1 text-xl font-semibold tracking-tight text-[var(--text)] sm:text-2xl">{nextModule.title}</h2>
            <p className="mt-1 font-medium leading-relaxed text-[var(--dim)]">{nextModule.description}</p>
          </div>
          <ChunkyButton color={nextModule.color} onClick={() => openModule(nextModule.id)} className="w-full px-7 py-3.5 text-base sm:w-auto">
            <Play className="h-5 w-5" aria-hidden/> Mulai
          </ChunkyButton>
        </section>) : (<section className="card-pop p-6 text-center sm:p-8" style={{ background: "var(--surface-soft)", borderColor: "transparent" }}>
          <Trophy className="mx-auto h-12 w-12" style={{ color: "var(--green-dark)" }} aria-hidden/>
          <h2 className="font-display mt-3 text-2xl font-semibold text-[var(--text)]">Semua modul tuntas!</h2>
          <p className="mx-auto mt-2 max-w-md font-semibold text-[var(--dim)]">
            Pertahankan kemampuanmu dengan kuis campuran dan jelajahi kamus untuk mengulang kata yang sulit.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <ChunkyButton color="green" onClick={() => go("quiz")}>Main Kuis</ChunkyButton>
            <ChunkyButton variant="outline" onClick={() => go("dictionary")}>Buka Kamus</ChunkyButton>
          </div>
        </section>)}

      <Reveal><section className="card-pop relative overflow-hidden p-5 sm:p-6" aria-label="Target harian">
        <div className="flex items-center gap-4 sm:gap-5">
          <DailyTargetRing todayXp={todayXp} target={dailyTarget}/>
        <div className="min-w-0 flex-1">
          <h2 className="font-display whitespace-nowrap text-lg font-semibold tracking-tight text-[var(--text)] sm:text-xl">Target harian {dailyTarget} XP</h2>
          {todayXp >= dailyTarget ? (<p className="mt-1 font-semibold" style={{ color: "var(--green-dark)" }}>
              Target hari ini tercapai. Kerja bagus, {firstName}.
            </p>) : (<p className="mt-1 flex items-start gap-2 font-semibold text-[var(--dim)]">
              <BellRing className="mt-0.5 h-5 w-5 shrink-0" style={{ color: "var(--orange)" }} aria-hidden/>
              <span>Kurang {dailyTarget - todayXp} XP lagi. Satu kuis singkat cukup.</span>
            </p>)}
        </div>
        </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
            <ChunkyButton color="green" onClick={() => openPractice("flashcard")} className="w-full px-3 sm:w-auto sm:px-6">
              <Layers className="h-5 w-5" aria-hidden/> Flashcard
            </ChunkyButton>
            <ChunkyButton variant="soft" color="orange" onClick={() => go("quiz")} className="w-full px-3 sm:w-auto sm:px-6">
              <Target className="h-5 w-5" aria-hidden/> Kuis Berlevel
            </ChunkyButton>
            <ChunkyButton variant="soft" color="blue" onClick={() => openPractice("visual")} className="col-span-2 w-full px-3 sm:col-span-1 sm:w-auto sm:px-6">
              <Eye className="h-5 w-5" aria-hidden/> Tebak Visual
            </ChunkyButton>
          </div>
      </section></Reveal>
      <Reveal delay={90}>
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5" aria-label="Statistik belajar">
        <article className="card-pop lift p-5">
          <div className="flex items-center justify-between">
            <span className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wide text-[var(--dim)] sm:text-sm">Level {level}</span>
            <Star className="h-6 w-6" style={{ color: "var(--yellow-dark)" }} aria-hidden/>
          </div>
          <p className="font-display mt-2 text-3xl font-semibold tracking-tight text-[var(--text)] sm:text-4xl"><CountUp value={xp}/> XP</p>
          <div className="mt-3">
            <ProgressBar value={levelProgress} color="yellow"/>
          </div>
          <p className="mt-2 text-sm font-bold text-[var(--dim)]">{200 - (xp % 200)} XP lagi ke level {level + 1}</p>
        </article>
        <article className="card-pop lift p-5">
          <div className="flex items-center justify-between">
            <span className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wide text-[var(--dim)] sm:text-sm">Streak</span>
            <Flame className="flame-pulse h-6 w-6" style={{ color: "var(--orange)" }} aria-hidden/>
          </div>
          <p className="font-display mt-2 text-3xl font-semibold tracking-tight text-[var(--text)] sm:text-4xl">{me.user.streak} hari</p>
          <p className="mt-3 text-sm font-bold text-[var(--dim)]">
            {me.user.streak > 0 ? "Belajar lagi besok supaya streak-nya lanjut." : "Belajar hari ini untuk memulai streak."}
          </p>
        </article>
        <article className="card-pop lift col-span-2 p-5 sm:col-span-1">
          <div className="flex items-center justify-between">
            <span className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wide text-[var(--dim)] sm:text-sm">Progres materi</span>
            <BookOpen className="h-6 w-6" style={{ color: "var(--green)" }} aria-hidden/>
          </div>
          <p className="font-display mt-2 text-3xl font-semibold tracking-tight text-[var(--text)] sm:text-4xl">
            {me.completedModules.length}/{MODULES.length} modul
          </p>
          <div className="mt-3">
            <ProgressBar value={overall} color="green"/>
          </div>
          <p className="mt-2 text-sm font-bold text-[var(--dim)]">{Math.round(overall)}% selesai</p>
        </article>
      </section>
      </Reveal>

      <VerifyEmailBox me={me} token={token}/>
      {(me.reviewItems?.length ?? 0) > 0 ? (<section aria-label="Perlu diulang">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display flex items-center gap-2 text-xl font-semibold tracking-tight text-[var(--text)] sm:text-2xl">
              <Repeat className="h-7 w-7" style={{ color: "var(--orange)" }} aria-hidden/> Perlu diulang
            </h2>
            <button type="button" onClick={() => openPractice("review")} className="shrink-0 text-sm font-extrabold hover:underline" style={{ color: "var(--orange-dark)" }}>
              Latih sekarang
            </button>
          </div>
          <p className="mt-2 font-semibold text-[var(--dim)]">
            Kata yang pernah salah di kuis atau flashcard. Tandai sudah hafal di flashcard untuk mengeluarkannya dari daftar ini.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {reviewPager.pageItems.map((item) => (<span key={item.word} className="rounded-full px-4 py-2 font-extrabold" style={{ background: "var(--orange-soft)", color: "var(--orange-dark)" }}>
                {item.word} · {item.misses}× salah
              </span>))}
          </div>
          <Pagination pager={reviewPager} label="perlu diulang"/>
        </section>) : null}
      {leaderboard && leaderboard.entries.length > 0 ? (<section aria-label="Papan peringkat">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display flex items-center gap-2 text-xl font-semibold tracking-tight text-[var(--text)] sm:text-2xl">
              <Crown className="h-7 w-7" style={{ color: "var(--yellow-dark)" }} aria-hidden/> Papan peringkat
            </h2>
            <button type="button" onClick={() => go("community")} className="shrink-0 text-sm font-extrabold hover:underline" style={{ color: "var(--blue-dark)" }}>
              Lihat komunitas
            </button>
          </div>
          <ol className="card-pop mt-5 divide-y divide-[var(--border)]">
            {leaderboard.entries.slice(0, 5).map((entry) => (<li key={entry.rank} className="flex items-center justify-between gap-4 px-5 py-3.5" style={entry.isMe ? { background: "var(--yellow-soft)" } : undefined}>
                <span className="flex min-w-0 items-center gap-3 font-semibold text-[var(--text)]">
                  <span className="font-display shrink-0 text-base sm:text-lg" style={{ color: "var(--yellow-dark)" }}>#{entry.rank}</span>
                  <Avatar name={entry.name} src={entry.avatarUrl} size={36}/>
                  <span className="min-w-0 truncate">{entry.name}{entry.isMe ? " (kamu)" : ""}</span>
                </span>
                <span className="shrink-0 whitespace-nowrap font-bold" style={{ color: "var(--accent)" }}>{entry.xp} XP</span>
              </li>))}
          </ol>
          {leaderboard.myRank && leaderboard.myRank > 5 ? (<p className="mt-3 font-bold text-[var(--dim)]">Peringkatmu #{leaderboard.myRank} dengan {leaderboard.myXp} XP. Terus belajar untuk naik!</p>) : null}
        </section>) : null}
      {recommendations.length > 0 ? (<section aria-label="Rekomendasi materi">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display whitespace-nowrap text-xl font-semibold tracking-tight text-[var(--text)] sm:text-2xl">Rekomendasi untukmu</h2>
            <button type="button" onClick={() => go("lessons")} className="shrink-0 text-sm font-extrabold hover:underline" style={{ color: "var(--blue-dark)" }}>
              Semua materi
            </button>
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {recommendations.map((m) => (<ModuleCard key={m.id} module={m} onOpen={() => openModule(m.id)}/>))}
          </div>
        </section>) : null}

      <section aria-label="Pencapaian">
        <h2 className="font-display whitespace-nowrap text-xl font-semibold tracking-tight text-[var(--text)] sm:text-2xl">Pencapaian</h2>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {achievements.map((a, i) => (<article key={a.id} className="card-pop lift card-in p-4 text-center" style={{ "--d": `${i * 60}ms`, "--lift-shadow": `${COLOR[a.color].main}59`, ...(a.unlocked ? {} : { opacity: 0.55 }) }}  aria-label={`${a.title}: ${a.text}${a.unlocked ? " (terbuka)" : " (belum terbuka)"}`}>
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full text-white" style={{
                background: a.unlocked ? "var(--ink)" : "#d8d5cd",
            }}>
                <a.icon className="h-7 w-7" aria-hidden/>
              </span>
              <h3 className="font-display mt-3 text-base font-semibold leading-tight text-[var(--text)]">{a.title}</h3>
              <p className="mt-1 text-xs font-bold text-[var(--dim)]">{a.text}</p>
              {a.unlocked ? (<p className="mt-2 inline-flex items-center gap-1 text-xs font-extrabold" style={{ color: "var(--green-dark)" }}>
                  <Check className="h-3.5 w-3.5" aria-hidden/> Terbuka
                </p>) : null}
            </article>))}
        </div>
      </section>

      <section aria-label="Riwayat kuis terakhir">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display whitespace-nowrap text-xl font-semibold tracking-tight text-[var(--text)] sm:text-2xl">Kuis terakhir</h2>
          <button type="button" onClick={() => go("practice")} className="shrink-0 text-sm font-extrabold hover:underline" style={{ color: "var(--green-dark)" }}>
            Main kuis
          </button>
        </div>
        {me.quizResults.length === 0 ? (<div className="card-pop mt-5 p-6 text-center">
            <Target className="mx-auto h-10 w-10" style={{ color: "var(--green)" }} aria-hidden/>
            <p className="mt-3 font-semibold text-[var(--dim)]">
              Belum ada hasil kuis. Kerjakan kuis pertamamu dan kumpulkan XP!
            </p>
            <ChunkyButton color="green" onClick={() => go("quiz")} className="mt-4">
              Mulai Kuis
            </ChunkyButton>
          </div>) : (<ul className="card-pop mt-5 divide-y divide-[var(--border)]">
            {quizPager.pageItems.map((q) => (<li key={q.id} className="flex items-center justify-between gap-4 px-5 py-4">
                <div>
                  <p className="font-display truncate text-base font-medium text-[var(--text)] sm:text-lg">{q.category}</p>
                  <p className="text-sm font-bold text-[var(--dim)]">
                    {new Date(q.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
                  </p>
                </div>
                <span className="shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-bold" style={{
                    background: q.score / q.total >= 0.8 ? "var(--green-soft)" : "var(--yellow-soft)",
                    color: q.score / q.total >= 0.8 ? "var(--green-dark)" : "var(--yellow-dark)",
                }}>
                  {q.score}/{q.total} benar
                </span>
              </li>))}
          </ul>)}
        <Pagination pager={quizPager} label="riwayat kuis"/>
      </section>
    </div>);
}
/* ---------------- Materi ---------------- */
function Lessons({ me, openModule, }) {
    const pager = usePagination(MODULES, 6);
    const doneSet = new Set(me.completedModules);
    const overall = (me.completedModules.length / MODULES.length) * 100;
    return (<div className="pop-in space-y-8">
      <section>
        <p className="font-hud text-[11px] font-bold" style={{ color: "var(--orange-dark)" }}>Galeri materi</p>
        <h1 className="font-display mt-1 text-3xl font-semibold text-[var(--text)] sm:text-4xl">Materi Belajar</h1>
        <p className="mt-2 max-w-2xl font-semibold text-[var(--dim)]">
          Ikuti urutan modulnya atau lompat ke topik yang kamu butuhkan. Tandai selesai setelah berlatih untuk
          mengumpulkan 50 XP per modul.
        </p>
        <div className="card-pop mt-6 flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
          <p className="font-display shrink-0 text-lg font-semibold text-[var(--text)]">
            {me.completedModules.length} dari {MODULES.length} modul selesai
          </p>
          <ProgressBar value={overall} color="green"/>
          <p className="shrink-0 font-extrabold" style={{ color: "var(--green-dark)" }}>{Math.round(overall)}%</p>
        </div>
      </section>
      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Daftar modul">
        {pager.pageItems.map((m, i) => (<Reveal key={m.id} delay={(i % 3) * 80} className="relative h-full">
            <span className="font-display absolute -left-1 -top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold text-white shadow" style={{ background: COLOR[m.color].dark }} aria-hidden>
              {pager.from + i}
            </span>
            <ModuleCard module={m} completed={doneSet.has(m.id)} onOpen={() => openModule(m.id)}/>
          </Reveal>))}
      </section>
      <Pagination pager={pager} pageSizeOptions={[6, 12]} label="modul"/>
      <p className="text-center text-sm font-semibold text-[var(--dim)]">
        Materi bersifat pengantar (BISINDO/SIBI). Bentuk isyarat dapat bervariasi antar daerah dan komunitas Tuli.
      </p>
    </div>);
}
function LessonDetail({ module, me, token, go, openModule, }) {
    const queryClient = useQueryClient();
    const [practiced, setPracticed] = useState(new Set());
    const [notice, setNotice] = useState("");
    const pager = usePagination(module.signs, 6, module.id);
    const completed = me.completedModules.includes(module.id);
    const c = COLOR[module.color];
    const Icon = MODULE_ICONS[module.icon] ?? Hand;
    const index = MODULES.findIndex((m) => m.id === module.id);
    const next = MODULES[index + 1];
    const setCompleted = useMutation({
        mutationFn: (value) => api.setModuleCompleted({ token, moduleId: module.id, completed: value, today: todayStr() }),
        onSuccess: (res, value) => {
            if (res.ok) {
                setNotice(value ? "Modul selesai! +50 XP untukmu. Kerja bagus!" : "Tanda selesai dibatalkan.");
                void queryClient.invalidateQueries({ queryKey: ["me"] });
            }
            else
                setNotice(res.error);
        },
        onError: (e) => setNotice(e.message),
    });
    const togglePracticed = (word) => {
        setPracticed((prev) => {
            const copy = new Set(prev);
            if (copy.has(word))
                copy.delete(word);
            else
                copy.add(word);
            return copy;
        });
    };
    return (<div className="pop-in space-y-8">
      <button type="button" onClick={() => go("lessons")} className="text-sm font-extrabold hover:underline" style={{ color: "var(--blue-dark)" }}>
        ← Kembali ke semua materi
      </button>

      <section className="card-pop flex flex-col items-start gap-5 !rounded-[32px] p-6 sm:flex-row sm:items-center sm:p-8" style={{ background: c.soft, borderColor: "transparent" }}>
        <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[28px] text-white" style={{ background: c.main, boxShadow: `0 6px 0 ${c.dark}` }}>
          <Icon className="h-10 w-10" aria-hidden/>
        </span>
        <div>
          <p className="text-sm font-extrabold uppercase tracking-wide" style={{ color: c.dark }}>
            Modul {index + 1} · {module.category} · {module.level}
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[var(--text)] sm:text-4xl">{module.title}</h1>
          <p className="mt-2 max-w-2xl font-semibold text-[var(--dim)]">{module.description}</p>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-sm font-extrabold" style={{ color: c.dark }}>
            <span>{module.signs.length} isyarat · ±{module.minutes} menit · {practiced.size} sudah dilatih</span>
            <SystemBadge system={module.system}/>
            <button type="button" onClick={() => go("about")} className="text-xs font-extrabold underline underline-offset-2">
              Apa beda BISINDO & SIBI?
            </button>
          </p>
        </div>
      </section>

      <section aria-label={`Daftar isyarat ${module.title}`}>
        <h2 className="font-display text-2xl font-semibold text-[var(--text)]">Pelajari gerakannya</h2>
        <p className="mt-2 font-semibold text-[var(--dim)]">
          Lihat ilustrasinya, baca deskripsi gerakannya, lalu praktikkan dan centang tanda latihannya.
          Ilustrasi ini skematis untuk pengantar, bukan video penutur asli. Gerakan BISINDO dan SIBI
          bisa berbeda antar daerah.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {pager.pageItems.map((sign, i) => {
            const done = practiced.has(sign.word);
            return (<article key={sign.word} className="card-pop p-5" style={done ? { borderColor: c.main } : undefined}>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-2xl font-semibold text-[var(--text)]">
                    <span className="mr-2 text-base font-medium" style={{ color: c.dark }}>{i + 1}.</span>
                    {sign.word}
                  </h3>
                  <label className="flex shrink-0 cursor-pointer items-center gap-2 rounded-full px-3 py-2 text-xs font-extrabold" style={{ background: done ? c.main : c.soft, color: done ? "#fff" : c.dark }}>
                    <input type="checkbox" checked={done} onChange={() => togglePracticed(sign.word)} aria-label={`Tandai isyarat ${sign.word} sudah dilatih`} className="h-4 w-4 accent-white"/>
                    Sudah latihan
                  </label>
                </div>
                <div className="mt-4">
                  <SignVisual sign={sign} color={module.color}/>
                </div>
                <p className="mt-3 flex gap-2 font-semibold leading-relaxed text-[var(--text)]">
                  <Hand className="mt-1 h-5 w-5 shrink-0" style={{ color: c.main }} aria-hidden/>
                  <span>{sign.movement}</span>
                </p>
                {sign.example ? (<p className="mt-3 text-sm font-semibold text-[var(--text)]">
                    Contoh: <span className="font-medium text-[var(--dim)]">{sign.example}</span>
                  </p>) : null}
                {sign.approx ? (<p className="mt-2 text-xs font-semibold text-[var(--dim)]">
                    Gerakan pengantar, masih perlu validasi penutur Tuli dan bisa berbeda antar daerah.
                  </p>) : null}
                {sign.tip ? (<p className="mt-3 rounded-2xl px-4 py-3 text-sm font-bold" style={{ background: c.soft, color: c.dark }}>
                    Tips: {sign.tip}
                  </p>) : null}
              </article>);
        })}
        </div>
      </section>

      <section className="card-pop !rounded-[32px] p-6 text-center sm:p-8" aria-label="Selesaikan modul">
        {notice ? (<div className="mx-auto mb-5 max-w-md">
            <SuccessBanner message={notice}/>
          </div>) : null}
        {completed ? (<>
            <CheckCircle2 className="mx-auto h-12 w-12" style={{ color: "var(--green)" }} aria-hidden/>
            <h2 className="font-display mt-3 text-2xl font-semibold text-[var(--text)]">Modul ini sudah selesai</h2>
            <p className="mx-auto mt-2 max-w-md font-semibold text-[var(--dim)]">
              Kamu sudah menguasai dasar-dasarnya. Ulangi kapan pun, atau lanjut ke modul berikutnya.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {next ? (<ChunkyButton color={next.color} onClick={() => openModule(next.id)}>
                  Lanjut: {next.title} <ArrowRight className="h-5 w-5" aria-hidden/>
                </ChunkyButton>) : (<ChunkyButton color="green" onClick={() => go("quiz")}>Main Kuis Campuran</ChunkyButton>)}
              <ChunkyButton variant="outline" onClick={() => setCompleted.mutate(false)} disabled={setCompleted.isPending}>
                Batalkan Tanda Selesai
              </ChunkyButton>
            </div>
          </>) : (<>
            <h2 className="font-display text-2xl font-semibold text-[var(--text)]">Sudah berlatih semua isyaratnya?</h2>
            <p className="mx-auto mt-2 max-w-md font-semibold text-[var(--dim)]">
              Tandai modul ini selesai untuk menyimpan progres dan mendapatkan 50 XP.
            </p>
            <ChunkyButton color={module.color} onClick={() => setCompleted.mutate(true)} disabled={setCompleted.isPending} className="mt-6 px-8 py-4 text-lg">
              <Check className="h-5 w-5" aria-hidden/>
              {setCompleted.isPending ? "Menyimpan…" : "Tandai Selesai (+50 XP)"}
            </ChunkyButton>
          </>)}
      </section>
    </div>);
}
const QUIZ_LEVELS = [
    { id: "Pemula", xp: 10, color: "green", text: "Kata ditampilkan, pilih deskripsi gerakannya." },
    { id: "Menengah", xp: 15, color: "orange", text: "Campuran dua arah: kata ke gerakan dan sebaliknya." },
    { id: "Lanjut", xp: 20, color: "pink", text: "Hanya deskripsi gerakan, pengecoh dari kategori yang sama." },
];
function buildQuiz(moduleId, level = "Menengah") {
    const pool = moduleId === "semua"
        ? ALL_SIGNS
        : ALL_SIGNS.filter((s) => s.moduleId === moduleId);
    const chosen = shuffle(pool).slice(0, Math.min(10, pool.length));
    return chosen.map((sign, i) => {
        const sameCategory = pool.filter((s) => s.word !== sign.word && s.category === sign.category);
        const others = pool.filter((s) => s.word !== sign.word && s.category !== sign.category);
        const distractors = level === "Lanjut"
            ? shuffle([...shuffle(sameCategory), ...shuffle(others)]).slice(0, 3)
            : shuffle(pool.filter((s) => s.word !== sign.word)).slice(0, 3);
        const wordToMovement = level === "Pemula" ? true : level === "Lanjut" ? false : i % 2 === 0;
        if (wordToMovement) {
            return {
                promptLabel: "Bagaimana gerakan isyarat untuk kata ini?",
                prompt: sign.word,
                options: shuffle([sign.movement, ...distractors.map((d) => d.movement)]),
                answer: sign.movement,
                word: sign.word,
                moduleId: sign.moduleId,
            };
        }
        return {
            promptLabel: "Gerakan ini adalah isyarat untuk kata apa?",
            prompt: sign.movement,
            options: shuffle([sign.word, ...distractors.map((d) => d.word)]),
            answer: sign.word,
            word: sign.word,
            moduleId: sign.moduleId,
        };
    });
}
function Quiz({ token }) {
    const queryClient = useQueryClient();
    const [category, setCategory] = useState("semua");
    const [level, setLevel] = useState("Pemula");
    const [wrongWords, setWrongWords] = useState([]);
    const [questions, setQuestions] = useState(null);
    const [index, setIndex] = useState(0);
    const [selected, setSelected] = useState(null);
    const [score, setScore] = useState(0);
    const [finished, setFinished] = useState(false);
    const savedRef = useRef(false);
    const categoryLabel = category === "semua" ? "Semua Materi" : (MODULES.find((m) => m.id === category)?.title ?? "Kuis");
    const save = useMutation({
        mutationFn: (finalScore) => api.saveQuizResult({
            token,
            category: categoryLabel,
            score: finalScore,
            total: questions?.length ?? 10,
            level,
            wrongWords,
            today: todayStr(),
        }),
        onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["me"] }),
        onError: () => { },
    });
    const start = () => {
        setQuestions(buildQuiz(category, level));
        setIndex(0);
        setSelected(null);
        setScore(0);
        setWrongWords([]);
        setFinished(false);
        savedRef.current = false;
    };
    const current = questions?.[index];
    const choose = (option) => {
        if (selected !== null || !current)
            return;
        setSelected(option);
        if (option === current.answer)
            setScore((s) => s + 1);
        else
            setWrongWords((prev) => [...prev, { word: current.word, moduleId: current.moduleId }]);
    };
    const nextQuestion = () => {
        if (!questions)
            return;
        if (index + 1 >= questions.length) {
            setFinished(true);
            if (!savedRef.current) {
                savedRef.current = true;
                save.mutate(score);
            }
        }
        else {
            setIndex(index + 1);
            setSelected(null);
        }
    };
    if (!questions) {
        return (<div className="pop-in space-y-8">
        <section>
          <h1 className="font-display text-3xl font-semibold text-[var(--text)] sm:text-4xl">Kuis Isyarat</h1>
          <p className="mt-2 max-w-2xl font-semibold text-[var(--dim)]">
            10 soal pilihan ganda tentang gerakan isyarat dengan tiga level kesulitan. XP per jawaban benar naik
            sesuai level, dan kata yang salah masuk daftar "Perlu diulang" di dashboard.
          </p>
        </section>
        <section className="card-pop !rounded-[32px] p-6 sm:p-8" aria-label="Pilih level dan kategori kuis">
          <h2 className="font-display text-2xl font-semibold text-[var(--text)]">Pilih level</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {QUIZ_LEVELS.map((lv) => {
                const active = level === lv.id;
                return (<button key={lv.id} type="button" onClick={() => setLevel(lv.id)} aria-pressed={active} aria-label={`Level ${lv.id}, ${lv.xp} XP per jawaban benar`} className="rounded-3xl border-2 p-4 text-left transition sm:p-4" style={active
                        ? { background: COLOR[lv.color].soft, borderColor: COLOR[lv.color].main }
                        : { background: "#fff", borderColor: "var(--border)" }}>
                  <span className="font-display text-xl font-semibold" style={{ color: COLOR[lv.color].dark }}>{lv.id}</span>
                  <span className="mt-1 block text-sm font-bold text-[var(--dim)]">{lv.text}</span>
                  <span className="mt-2 inline-block rounded-full px-3 py-1 text-xs font-extrabold text-white" style={{ background: COLOR[lv.color].main }}>
                    {lv.xp} XP / benar
                  </span>
                </button>);
            })}
          </div>
          <h2 className="font-display mt-8 text-2xl font-semibold text-[var(--text)]">Pilih kategori</h2>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {[{ id: "semua", title: "Semua Materi", color: "green" }, ...MODULES].map((m) => {
                const active = category === m.id;
                return (<button key={m.id} type="button" onClick={() => setCategory(m.id)} aria-pressed={active} className="chip-anim rounded-full border-2 px-4 py-2 text-sm font-extrabold sm:px-5 sm:py-2.5 sm:text-base" style={active
                        ? { background: COLOR[m.color].main, borderColor: COLOR[m.color].main, color: "#fff" }
                        : { background: "#fff", borderColor: "var(--border)", color: "var(--text)" }}>
                  {m.title}
                </button>);
            })}
          </div>
          <ChunkyButton color="green" onClick={start} className="mt-8 px-8 py-4 text-lg">
            <Play className="h-5 w-5" aria-hidden/> Mulai Kuis {categoryLabel}
          </ChunkyButton>
        </section>
      </div>);
    }
    if (finished) {
        const total = questions.length;
        const pct = Math.round((score / total) * 100);
        return (<div className="pop-in relative mx-auto max-w-2xl space-y-6 text-center">
        <Confetti burstKey={pct >= 50 ? "quiz-result" : 0}/>
        <section className="card-pop relative overflow-hidden !rounded-[32px] p-8">
          <div className="mb-2 flex items-end justify-center gap-2" aria-hidden>
            {[0, 1, 2].map((i) => (<Star key={i} className="star-pop" style={{
                "--d": `${i * 160}ms`,
                width: i === 1 ? 44 : 32,
                height: i === 1 ? 44 : 32,
                color: "var(--yellow-dark)",
                fill: pct >= [34, 67, 90][i] ? "var(--yellow)" : "var(--yellow-soft)",
            }}/>))}
          </div>
          <span className="mx-auto flex h-24 w-24 items-center justify-center rounded-full text-white" style={{
                background: pct >= 80 ? "var(--green)" : pct >= 50 ? "var(--yellow)" : "var(--orange)",
                boxShadow: `0 6px 0 ${pct >= 80 ? "var(--green-dark)" : pct >= 50 ? "var(--yellow-dark)" : "var(--orange-dark)"}`,
            }}>
            <Trophy className="h-12 w-12" aria-hidden/>
          </span>
          <h1 className="font-display mt-6 text-3xl font-semibold text-[var(--text)] sm:text-4xl">
            {pct >= 80 ? "Luar biasa!" : pct >= 50 ? "Bagus, terus berlatih!" : "Tidak apa-apa, coba lagi ya!"}
          </h1>
          <p className="mt-3 font-semibold text-[var(--dim)]">
            Kuis {categoryLabel} level {level}: kamu menjawab <strong className="text-[var(--text)]"><CountUp value={score}/> dari {total}</strong> soal
            dengan benar ({pct}%).
          </p>
          <p className="mx-auto mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2 font-extrabold" style={{ background: "var(--yellow-soft)", color: "var(--yellow-dark)" }}>
            <Zap className="h-5 w-5" aria-hidden/> +{score * (QUIZ_LEVELS.find((lv) => lv.id === level)?.xp ?? 10)} XP tersimpan
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ChunkyButton color="green" onClick={start}>
              <RotateCcw className="h-5 w-5" aria-hidden/> Main Lagi
            </ChunkyButton>
            <ChunkyButton variant="outline" onClick={() => setQuestions(null)}>
              Ganti Kategori
            </ChunkyButton>
          </div>
        </section>
      </div>);
    }
    if (!current)
        return null;
    const correct = selected !== null && selected === current.answer;
    return (<div className="pop-in mx-auto max-w-2xl space-y-6">
      <section aria-label="Kemajuan kuis">
        <div className="flex items-center justify-between font-extrabold text-[var(--dim)]">
          <span>
            Soal {index + 1} dari {questions.length}
          </span>
          <span className="inline-flex items-center gap-1.5" style={{ color: "var(--green-dark)" }}>
            <CheckCircle2 className="h-5 w-5" aria-hidden/> {score} benar
          </span>
        </div>
        <div className="mt-3">
          <ProgressBar value={((index + (selected !== null ? 1 : 0)) / questions.length) * 100} color="green"/>
        </div>
      </section>

      <section className="card-pop relative overflow-hidden !rounded-[32px] p-6 sm:p-8" aria-label="Soal kuis">
        <Confetti burstKey={correct ? `q-${index}` : 0}/>
        <p className="text-sm font-extrabold uppercase tracking-wide" style={{ color: "var(--green-dark)" }}>
          {current.promptLabel}
        </p>
        <h1 className="font-display mt-3 text-2xl font-semibold leading-snug text-[var(--text)] sm:text-3xl">
          {current.prompt}
        </h1>
        <div className="mt-7 space-y-3">
          {current.options.map((option) => {
            const isSelected = selected === option;
            const isAnswer = option === current.answer;
            let style = { background: "#fff", borderColor: "var(--border)", color: "var(--text)" };
            if (selected !== null && isAnswer) {
                style = { background: "var(--green-soft)", borderColor: "var(--green)", color: "var(--green-dark)" };
            }
            else if (isSelected && !isAnswer) {
                style = { background: "var(--pink-soft)", borderColor: "var(--pink)", color: "var(--pink-dark)" };
            }
            return (<button key={option} type="button" onClick={() => choose(option)} disabled={selected !== null} aria-label={`Pilihan jawaban: ${option}`} className={`chip-anim flex w-full items-center justify-between gap-3 rounded-3xl border-2 px-5 py-4 text-left font-bold leading-relaxed disabled:cursor-default ${selected !== null && isAnswer ? "bounce-soft" : ""} ${isSelected && !isAnswer ? "shake" : ""}`} style={style}>
                <span>{option}</span>
                {selected !== null && isAnswer ? <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden/> : null}
                {isSelected && !isAnswer ? <XCircle className="h-6 w-6 shrink-0" aria-hidden/> : null}
              </button>);
        })}
        </div>

        {selected !== null ? (<div role="status" className="toast-in mt-6 rounded-3xl px-5 py-4 font-bold" style={{
                background: correct ? "var(--green-soft)" : "var(--pink-soft)",
                color: correct ? "var(--green-dark)" : "var(--pink-dark)",
            }}>
            {correct
                ? `Benar! Isyarat "${current.word}" memang seperti itu.`
                : `Belum tepat. Jawaban yang benar untuk "${current.word}" ditandai hijau di atas.`}
          </div>) : null}

        <div className="mt-7 flex justify-end">
          <ChunkyButton color="green" onClick={nextQuestion} disabled={selected === null} className="px-8 py-3.5">
            {index + 1 >= questions.length ? "Lihat Hasil" : "Soal Berikutnya"} <ArrowRight className="h-5 w-5" aria-hidden/>
          </ChunkyButton>
        </div>
      </section>
    </div>);
}
/* ---------------- Kamus ---------------- */
function Dictionary({ openModule, go }) {
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState("Semua");
    const [system, setSystem] = useState("Semua");
    const categories = useMemo(() => ["Semua", ...Array.from(new Set(MODULES.map((m) => m.category)))], []);
    const results = useMemo(() => {
        const q = query.trim().toLowerCase();
        return ALL_SIGNS.filter((s) => {
            const inCategory = category === "Semua" || s.category === category;
            const inSystem = system === "Semua" || s.system.includes(system);
            const inQuery = !q || s.word.toLowerCase().includes(q) || s.movement.toLowerCase().includes(q);
            return inCategory && inSystem && inQuery;
        });
    }, [query, category, system]);
    const pager = usePagination(results, 12, `${query}|${category}|${system}`);
    return (<div className="pop-in space-y-8">
      <section>
        <h1 className="font-display text-3xl font-semibold text-[var(--text)] sm:text-4xl">Kamus Isyarat</h1>
        <p className="mt-2 max-w-2xl font-medium leading-relaxed text-[var(--dim)]">
          Ada {TOTAL_VOCAB} kosakata, ditambah abjad dan angka. Setiap kata ada ilustrasi dan
          deskripsi gerakannya, plus label sistemnya.{" "}
          <button type="button" onClick={() => go("about")} className="font-extrabold underline underline-offset-2" style={{ color: "var(--blue-dark)" }}>
            Apa beda BISINDO & SIBI?
          </button>
        </p>
        <div className="relative mt-6">
          <Search className="pointer-events-none absolute left-5 top-1/2 h-6 w-6 -translate-y-1/2 text-[var(--dim)]" aria-hidden/>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari kata, misalnya: terima kasih, ibu, merah…" aria-label="Cari kata dalam kamus isyarat" className={`${inputClass} !rounded-full !py-4 !pl-14 !pr-6 text-lg shadow-sm`}/>
        </div>
        <div className="-mx-4 mt-5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:overflow-visible sm:px-0 sm:pb-0" role="group" aria-label="Filter kamus">
          <div className="flex w-max items-center gap-2 sm:w-auto sm:flex-wrap sm:gap-2.5">
            <span className="shrink-0 text-xs font-bold uppercase tracking-wide text-[var(--dim)]">Sistem</span>
            {["Semua", "BISINDO", "SIBI"].map((sys) => {
            const active = system === sys;
            const activeStyle = sys === "BISINDO"
                ? { background: "#f2c230", borderColor: "#f2c230", color: "#3d2c00" }
                : sys === "SIBI"
                    ? { background: "var(--ink)", borderColor: "var(--ink)", color: "#fff" }
                    : { background: "var(--accent)", borderColor: "var(--accent)", color: "#fff" };
            return (<button key={sys} type="button" onClick={() => setSystem(sys)} aria-pressed={active} className="chip-anim min-h-11 shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold" style={active ? activeStyle : { background: "#fff", borderColor: "var(--border)", color: "var(--text)" }}>
                {sys}
              </button>);
        })}
            <span aria-hidden className="mx-1 h-6 w-px shrink-0" style={{ background: "var(--border)" }}/>
            <span className="shrink-0 text-xs font-bold uppercase tracking-wide text-[var(--dim)]">Kategori</span>
            {categories.map((cat) => {
            const active = category === cat;
            return (<button key={cat} type="button" onClick={() => setCategory(cat)} aria-pressed={active} className="chip-anim min-h-11 shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold" style={active
                    ? { background: "var(--ink)", borderColor: "var(--ink)", color: "#fff" }
                    : { background: "#fff", borderColor: "var(--border)", color: "var(--text)" }}>
                {cat}
              </button>);
        })}
          </div>
        </div>
      </section>
      <section aria-label="Hasil kamus">
        <p className="font-bold text-[var(--dim)]" role="status">
          {results.length} isyarat ditemukan{system !== "Semua" ? ` untuk ${system}` : ""}{category !== "Semua" ? ` di kategori ${category}` : ""}
          {query.trim() ? ` untuk "${query.trim()}"` : ""}
        </p>
        {results.length === 0 ? (<div className="card-pop mt-5 p-8 text-center">
            <Mascot size={76} className="mx-auto"/>
            <p className="mt-3 font-semibold text-[var(--dim)]">
              Tidak ada isyarat yang cocok. Coba kata lain atau hapus filternya.
            </p>
            <ChunkyButton variant="soft" color="blue" className="mt-5" onClick={() => {
                setQuery("");
                setCategory("Semua");
                setSystem("Semua");
            }}>
              Tampilkan Semua
            </ChunkyButton>
          </div>) : (<div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pager.pageItems.map((sign, i) => {
                const c = COLOR[sign.color];
                return (<article key={`${sign.moduleId}-${sign.word}`} className="card-pop lift card-in group p-5" style={{ "--d": `${Math.min(i, 11) * 45}ms` }}>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-2xl font-semibold text-[var(--text)]">{sign.word}</h2>
                    <span className="shrink-0 rounded-full px-3 py-1 text-xs font-extrabold" style={{ background: c.soft, color: c.dark }}>
                      {sign.category}
                    </span>
                  </div>
                  <div className="mt-3">
                    <SignVisual sign={sign} color={sign.color} compact/>
                  </div>
                  <p className="mt-3 flex gap-2 text-sm font-medium leading-relaxed text-[var(--dim)]">
                    <Hand className="mt-0.5 h-[18px] w-[18px] shrink-0" style={{ color: c.main }} aria-hidden/>
                    <span>{sign.movement}</span>
                  </p>
                  {sign.example ? (<p className="mt-2 text-sm font-semibold text-[var(--text)]">
                    Contoh: <span className="font-medium text-[var(--dim)]">{sign.example}</span>
                  </p>) : null}
                  {sign.approx ? (<p className="mt-2 text-xs font-semibold text-[var(--dim)]">
                    Gerakan pengantar, masih perlu validasi penutur Tuli dan bisa berbeda antar daerah.
                  </p>) : null}
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <SystemBadge system={sign.system}/>
                    <button type="button" onClick={() => openModule(sign.moduleId)} aria-label={`Buka modul materi untuk isyarat ${sign.word}`} className="inline-flex items-center gap-1 text-sm font-extrabold hover:underline" style={{ color: c.dark }}>
                      Buka modul <ArrowRight className="h-4 w-4 -rotate-45 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden/>
                    </button>
                  </div>
                </article>);
            })}
          </div>)}
        <Pagination pager={pager} pageSizeOptions={[12, 24, 48]} label="kamus"/>
      </section>
    </div>);
}

/* ---------------- Latihan: flashcard, tebak visual, susun kalimat ---------------- */

function Practice({ me, go, openPractice }) {
    const modes = [
        {
            id: "quiz",
            title: "Kuis Berlevel",
            text: "Pemula, Menengah, dan Lanjut dengan XP yang makin besar.",
            meta: "10 soal • 10–20 XP per benar",
            icon: Target,
            color: "green",
            action: () => go("quiz"),
        },
        {
            id: "flashcard",
            title: "Flashcard",
            text: "Kartu bolak-balik kata dan visual gerakan. Tandai yang sudah hafal.",
            meta: `${TOTAL_SIGNS} kartu • +2 XP per kata hafal`,
            icon: Layers,
            color: "blue",
            action: () => openPractice("flashcard"),
        },
        {
            id: "visual",
            title: "Tebak Visual",
            text: "Lihat ilustrasi gerakannya, tebak kata yang benar.",
            meta: "10 soal • 10 XP per benar",
            icon: Eye,
            color: "orange",
            action: () => openPractice("visual"),
        },
        {
            id: "sentence",
            title: "Susun Kalimat",
            text: "Susun kata acak menjadi kalimat sederhana yang benar.",
            meta: `${SENTENCES.length} kalimat • 10 XP per benar`,
            icon: Puzzle,
            color: "pink",
            action: () => openPractice("sentence"),
        },
        {
            id: "review",
            title: "Perlu Diulang",
            text: me.reviewItems?.length
                ? `${me.reviewItems.length} kata menunggumu dari kuis dan flashcard sebelumnya.`
                : "Belum ada kata yang perlu diulang. Kerja bagus!",
            meta: me.reviewItems?.length ? `${me.reviewItems.length} kata menunggu` : "Tidak ada kata yang perlu diulang",
            icon: Repeat,
            color: "yellow",
            action: () => openPractice("review"),
        },
    ];
    return (<div className="pop-in space-y-8">
      <section>
        <p className="font-hud text-[11px] font-bold" style={{ color: "var(--green-dark)" }}>Praktik • XP • Ulangi</p>
        <h1 className="font-display mt-1 text-3xl font-semibold text-[var(--text)] sm:text-4xl">Latihan hari ini</h1>
        <p className="mt-2 max-w-2xl font-semibold text-[var(--dim)]">
          Lima cara berlatih selain membaca materi. Kata yang salah otomatis masuk daftar "Perlu diulang"
          supaya kamu bisa mengulanginya sampai hafal.
        </p>
      </section>
      <section className="grid gap-4 sm:grid-cols-2 sm:gap-5" aria-label="Pilih mode latihan">
        {modes.map((mode, i) => (<Reveal key={mode.id} delay={i * 80} className="h-full">
          <button type="button" onClick={mode.action} aria-label={`Mulai latihan ${mode.title}`} className="card-pop lift group relative h-full w-full overflow-hidden p-5 text-left sm:p-6" style={{ "--lift-shadow": `${COLOR[mode.color].main}59` }}>
            <span aria-hidden className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-70 transition-transform duration-500 group-hover:scale-125" style={{ background: COLOR[mode.color].soft }}/>
            <span className="lift-icon relative flex h-14 w-14 items-center justify-center rounded-2xl text-white" style={{ background: COLOR[mode.color].main, boxShadow: `0 4px 0 ${COLOR[mode.color].dark}` }}>
              <mode.icon className="h-7 w-7" aria-hidden/>
            </span>
            <h2 className="font-display relative mt-4 flex items-start justify-between gap-2 text-2xl font-semibold text-[var(--text)]">
              {mode.title}
              <ArrowRight className="mt-1.5 h-5 w-5 shrink-0 -rotate-45 opacity-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:opacity-100" style={{ color: COLOR[mode.color].main }} aria-hidden/>
            </h2>
            <p className="relative mt-1 font-semibold text-[var(--dim)]">{mode.text}</p>
            {mode.meta ? (<p className="font-hud relative mt-3 text-[11px] font-bold" style={{ color: COLOR[mode.color].dark }}>{mode.meta}</p>) : null}
          </button>
          </Reveal>))}
      </section>
    </div>);
}

function Flashcard({ me, token, go, initialDeck = "semua" }) {
    const queryClient = useQueryClient();
    const [deck, setDeck] = useState(initialDeck);
    const [index, setIndex] = useState(0);
    const [flipped, setFlipped] = useState(false);
    const [notice, setNotice] = useState("");
    const cards = useMemo(() => {
        if (deck === "review") {
            const words = new Set((me.reviewItems ?? []).map((r) => r.word));
            return shuffle(ALL_SIGNS.filter((s) => words.has(s.word)));
        }
        if (deck === "semua")
            return shuffle(ALL_SIGNS);
        return shuffle(ALL_SIGNS.filter((s) => s.moduleId === deck));
    }, [deck, me.reviewItems]);
    const card = cards[index % Math.max(1, cards.length)];
    const knownSet = new Set(me.flashcardKnown ?? []);
    const save = useMutation({
        mutationFn: (known) => api.saveFlashcard({
            token,
            word: card.word,
            moduleId: card.moduleId,
            known,
            today: todayStr(),
        }),
        onSuccess: (res, known) => {
            if (res.ok) {
                setNotice(known ? `"${card.word}" ditandai sudah hafal. +2 XP bila pertama kali.` : `"${card.word}" masuk daftar Perlu diulang.`);
                void queryClient.invalidateQueries({ queryKey: ["me"] });
                setFlipped(false);
                setIndex((i) => i + 1);
            }
            else
                setNotice(res.error);
        },
        onError: (e) => setNotice(e.message),
    });
    const pickDeck = (value) => {
        setDeck(value);
        setIndex(0);
        setFlipped(false);
        setNotice("");
    };
    return (<div className="pop-in mx-auto max-w-2xl space-y-6">
      <section>
        <button type="button" onClick={() => go("practice")} className="text-sm font-extrabold hover:underline" style={{ color: "var(--blue-dark)" }}>
          ← Semua latihan
        </button>
        <h1 className="font-display mt-3 text-3xl font-semibold text-[var(--text)] sm:text-4xl">Flashcard</h1>
        <p className="mt-2 font-semibold text-[var(--dim)]">
          Ketuk kartu untuk membaliknya. {knownSet.size} dari {TOTAL_SIGNS} isyarat sudah kamu tandai hafal.
        </p>
        <label className="mt-5 block sm:hidden">
          <span className="sr-only">Pilih dek flashcard</span>
          <select value={deck} onChange={(e) => pickDeck(e.target.value)} aria-label="Pilih dek flashcard" className="w-full rounded-2xl border-2 border-[var(--border)] bg-white px-4 py-3 font-extrabold text-[var(--text)] outline-none focus:border-[var(--blue)]">
            {[{ id: "semua", title: "Semua Materi" }, { id: "review", title: `Perlu Diulang (${me.reviewItems?.length ?? 0})` }, ...MODULES].map((m) => (
              <option key={m.id} value={m.id}>{m.title}</option>
            ))}
          </select>
        </label>
        <div className="mt-5 hidden flex-wrap gap-2.5 sm:flex" role="group" aria-label="Pilih dek flashcard">
          {[{ id: "semua", title: "Semua Materi" }, { id: "review", title: `Perlu Diulang (${me.reviewItems?.length ?? 0})` }, ...MODULES].map((m) => {
            const active = deck === m.id;
            return (<button key={m.id} type="button" onClick={() => pickDeck(m.id)} aria-pressed={active} className="chip-anim rounded-full border-2 px-4 py-2 text-sm font-extrabold" style={active
                    ? { background: "var(--blue)", borderColor: "var(--blue)", color: "#fff" }
                    : { background: "#fff", borderColor: "var(--border)", color: "var(--text)" }}>
                {m.title}
              </button>);
        })}
        </div>
      </section>
      {notice ? <SuccessBanner message={notice}/> : null}
      {!card ? (<div className="card-pop p-8 text-center">
          <Repeat className="mx-auto h-10 w-10" style={{ color: "var(--green)" }} aria-hidden/>
          <p className="mt-3 font-semibold text-[var(--dim)]">
            Dek ini kosong. {deck === "review" ? "Tidak ada kata yang perlu diulang saat ini." : "Pilih dek lain ya."}
          </p>
        </div>) : (<>
          <p className="text-center font-extrabold text-[var(--dim)]" role="status">
            Kartu {(index % cards.length) + 1} dari {cards.length} · {card.category} · {card.system}
            {knownSet.has(card.word) ? " · sudah hafal" : ""}
          </p>
          <div className="flip-scene">
            <div className={`flip-inner h-[420px] ${flipped ? "flipped" : ""}`}>
              <button type="button" onClick={() => setFlipped(true)} aria-label={`Flashcard kata ${card.word}. Ketuk untuk melihat gerakan`} className="flip-face card-pop flex w-full flex-col items-center justify-center gap-4 !rounded-[32px] p-8" style={{ background: COLOR[card.color].soft, borderColor: "transparent" }}>
                <span className="rounded-full bg-white px-4 py-1 text-xs font-extrabold uppercase tracking-wide" style={{ color: COLOR[card.color].dark }}>
                  {card.category}
                </span>
                <span className="font-display text-center text-5xl font-semibold text-[var(--text)]">{card.word}</span>
                <span className="font-bold text-[var(--dim)]">Ingat-ingat gerakannya, lalu ketuk untuk membalik</span>
              </button>
              <div className="flip-face flip-back card-pop flex flex-col !rounded-[32px] p-5" aria-label={`Gerakan isyarat ${card.word}`}>
                <SignVisual sign={card} color={card.color}/>
                <p className="mt-4 flex gap-2 font-semibold leading-relaxed text-[var(--text)]">
                  <Hand className="mt-1 h-5 w-5 shrink-0" style={{ color: COLOR[card.color].main }} aria-hidden/>
                  <span>{card.movement}</span>
                </p>
                {card.tip ? (<p className="mt-3 rounded-2xl px-4 py-3 text-sm font-bold" style={{ background: COLOR[card.color].soft, color: COLOR[card.color].dark }}>
                    Tips: {card.tip}
                  </p>) : null}
                <button type="button" onClick={() => setFlipped(false)} className="mt-auto pt-4 text-sm font-extrabold hover:underline" style={{ color: "var(--blue-dark)" }}>
                  Balik ke kata
                </button>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <ChunkyButton color="orange" disabled={save.isPending} onClick={() => save.mutate(false)} className="px-7 py-3.5">
              <Repeat className="h-5 w-5" aria-hidden/> Belum Hafal
            </ChunkyButton>
            <ChunkyButton color="green" disabled={save.isPending} onClick={() => save.mutate(true)} className="px-7 py-3.5">
              <Check className="h-5 w-5" aria-hidden/> Sudah Hafal
            </ChunkyButton>
            <ChunkyButton variant="outline" onClick={() => { setFlipped(false); setIndex((i) => i + 1); }}>
              Lewati
            </ChunkyButton>
          </div>
        </>)}
    </div>);
}

function signSignature(sign) {
    const v = signVariant(sign);
    return `${v.motion}|${v.location}|${v.fingers}|${v.twoHands ? 2 : 1}|${v.expression}`;
}
function distractorsFor(sign) {
    const own = signSignature(sign);
    const pool = shuffle(ALL_SIGNS.filter((s) => s.word !== sign.word));
    const distinct = pool.filter((s) => signSignature(s) !== own);
    const picked = [];
    const usedSignatures = new Set([own]);
    for (const candidate of distinct) {
        const sig = signSignature(candidate);
        if (usedSignatures.has(sig))
            continue;
        usedSignatures.add(sig);
        picked.push(candidate);
        if (picked.length === 3)
            break;
    }
    for (const candidate of pool) {
        if (picked.length === 3)
            break;
        if (!picked.includes(candidate))
            picked.push(candidate);
    }
    return picked;
}
function VisualQuiz({ token, go }) {
    const queryClient = useQueryClient();
    const [questions, setQuestions] = useState(null);
    const [index, setIndex] = useState(0);
    const [selected, setSelected] = useState(null);
    const [score, setScore] = useState(0);
    const [wrongWords, setWrongWords] = useState([]);
    const [finished, setFinished] = useState(false);
    const savedRef = useRef(false);
    const save = useMutation({
        mutationFn: (finalScore) => api.saveQuizResult({
            token,
            category: "Tebak Visual",
            score: finalScore,
            total: questions?.length ?? 10,
            level: "Menengah",
            wrongWords,
            today: todayStr(),
        }),
        onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["me"] }),
        onError: () => { },
    });
    const start = () => {
        const chosen = shuffle(ALL_SIGNS).slice(0, 10);
        setQuestions(chosen.map((sign) => ({
            sign,
            options: shuffle([sign.word, ...distractorsFor(sign).map((d) => d.word)]),
        })));
        setIndex(0);
        setSelected(null);
        setScore(0);
        setWrongWords([]);
        setFinished(false);
        savedRef.current = false;
    };
    const current = questions?.[index];
    if (!questions) {
        return (<div className="pop-in mx-auto max-w-2xl space-y-6">
          <button type="button" onClick={() => go("practice")} className="text-sm font-extrabold hover:underline" style={{ color: "var(--blue-dark)" }}>
            ← Semua latihan
          </button>
          <section className="card-pop !rounded-[32px] p-6 text-center sm:p-8">
            <Eye className="mx-auto h-12 w-12" style={{ color: "var(--orange)" }} aria-hidden/>
            <h1 className="font-display mt-4 text-3xl font-semibold text-[var(--text)]">Tebak Visual</h1>
            <p className="mx-auto mt-3 max-w-md font-semibold text-[var(--dim)]">
              Kamu akan melihat ilustrasi skematis gerakan isyarat tanpa deskripsi teks. Tebak kata yang benar dari
              4 pilihan. 10 soal, 15 XP per jawaban benar.
            </p>
            <ChunkyButton color="orange" onClick={start} className="mt-7 px-8 py-4 text-lg">
              <Play className="h-5 w-5" aria-hidden/> Mulai Tebak Visual
            </ChunkyButton>
          </section>
        </div>);
    }
    if (finished) {
        return (<div className="pop-in mx-auto max-w-2xl text-center">
          <section className="card-pop !rounded-[32px] p-8">
            <Trophy className="mx-auto h-14 w-14" style={{ color: "var(--orange)" }} aria-hidden/>
            <h1 className="font-display mt-4 text-3xl font-semibold text-[var(--text)]">
              {score >= 8 ? "Matamu tajam!" : score >= 5 ? "Bagus, terus berlatih!" : "Tidak apa-apa, coba lagi ya!"}
            </h1>
            <p className="mt-3 font-semibold text-[var(--dim)]">
              Tebak Visual: {score} dari {questions.length} benar. +{score * 15} XP tersimpan.
              {wrongWords.length ? ` ${wrongWords.length} kata masuk daftar Perlu diulang.` : ""}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <ChunkyButton color="orange" onClick={start}>
                <RotateCcw className="h-5 w-5" aria-hidden/> Main Lagi
              </ChunkyButton>
              <ChunkyButton variant="outline" onClick={() => go("practice")}>Latihan Lain</ChunkyButton>
            </div>
          </section>
        </div>);
    }
    if (!current)
        return null;
    const correct = selected !== null && selected === current.sign.word;
    return (<div className="pop-in mx-auto max-w-2xl space-y-6">
      <section aria-label="Kemajuan tebak visual">
        <div className="flex items-center justify-between font-extrabold text-[var(--dim)]">
          <span>Soal {index + 1} dari {questions.length}</span>
          <span className="inline-flex items-center gap-1.5" style={{ color: "var(--green-dark)" }}>
            <CheckCircle2 className="h-5 w-5" aria-hidden/> {score} benar
          </span>
        </div>
        <div className="mt-3">
          <ProgressBar value={((index + (selected !== null ? 1 : 0)) / questions.length) * 100} color="orange"/>
        </div>
      </section>
      <section className="card-pop relative overflow-hidden !rounded-[32px] p-6 sm:p-8" aria-label="Soal tebak visual">
        <Confetti burstKey={selected !== null && selected === current.sign.word ? `v-${index}` : 0}/>
        <p className="text-sm font-extrabold uppercase tracking-wide" style={{ color: "var(--orange-dark)" }}>
          Gerakan ini isyarat untuk kata apa?
          <span className="ml-2 rounded-full px-2.5 py-0.5 normal-case tracking-normal" style={{ background: "var(--orange-soft)" }}>
            Kategori: {current.sign.category}
          </span>
        </p>
        <div className="mt-4">
          <SignVisual sign={current.sign} color={current.sign.color} hideWord/>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {current.options.map((option) => {
            const isSelected = selected === option;
            const isAnswer = option === current.sign.word;
            let style = { background: "#fff", borderColor: "var(--border)", color: "var(--text)" };
            if (selected !== null && isAnswer)
                style = { background: "var(--green-soft)", borderColor: "var(--green)", color: "var(--green-dark)" };
            else if (isSelected && !isAnswer)
                style = { background: "var(--pink-soft)", borderColor: "var(--pink)", color: "var(--pink-dark)" };
            return (<button key={option} type="button" disabled={selected !== null} aria-label={`Pilihan jawaban: ${option}`} onClick={() => {
                    if (selected !== null)
                        return;
                    setSelected(option);
                    if (isAnswer)
                        setScore((s) => s + 1);
                    else
                        setWrongWords((prev) => [...prev, { word: current.sign.word, moduleId: current.sign.moduleId }]);
                }} className={`chip-anim flex items-center justify-between gap-3 rounded-3xl border-2 px-5 py-4 text-left font-display text-xl font-medium disabled:cursor-default ${selected !== null && isAnswer ? "bounce-soft" : ""} ${isSelected && !isAnswer ? "shake" : ""}`} style={style}>
                <span>{option}</span>
                {selected !== null && isAnswer ? <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden/> : null}
                {isSelected && !isAnswer ? <XCircle className="h-6 w-6 shrink-0" aria-hidden/> : null}
              </button>);
        })}
        </div>
        {selected !== null ? (<div role="status" className="toast-in mt-6 rounded-3xl px-5 py-4 font-bold" style={{
                background: correct ? "var(--green-soft)" : "var(--pink-soft)",
                color: correct ? "var(--green-dark)" : "var(--pink-dark)",
            }}>
            {correct
                ? `Benar! Itu isyarat "${current.sign.word}": ${current.sign.movement}`
                : `Belum tepat. Itu isyarat "${current.sign.word}": ${current.sign.movement}`}
          </div>) : null}
        <div className="mt-7 flex justify-end">
          <ChunkyButton color="orange" disabled={selected === null} className="px-8 py-3.5" onClick={() => {
            if (index + 1 >= questions.length) {
                setFinished(true);
                if (!savedRef.current) {
                    savedRef.current = true;
                    save.mutate(score);
                }
            }
            else {
                setIndex(index + 1);
                setSelected(null);
            }
        }}>
            {index + 1 >= questions.length ? "Lihat Hasil" : "Soal Berikutnya"} <ArrowRight className="h-5 w-5" aria-hidden/>
          </ChunkyButton>
        </div>
      </section>
    </div>);
}

function SentenceGame({ token, go }) {
    const queryClient = useQueryClient();
    const [rounds, setRounds] = useState(null);
    const [round, setRound] = useState(0);
    const [built, setBuilt] = useState([]);
    const [pool, setPool] = useState([]);
    const [feedback, setFeedback] = useState(null);
    const [score, setScore] = useState(0);
    const [finished, setFinished] = useState(false);
    const savedRef = useRef(false);
    const save = useMutation({
        mutationFn: (finalScore) => api.saveQuizResult({
            token,
            category: "Susun Kalimat",
            score: finalScore,
            total: rounds?.length ?? SENTENCES.length,
            level: "Pemula",
            today: todayStr(),
        }),
        onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["me"] }),
        onError: () => { },
    });
    const setupRound = (list, idx) => {
        setBuilt([]);
        setPool(shuffle(list[idx].words.map((word, i) => ({ id: `${idx}-${i}-${word}`, word }))));
        setFeedback(null);
    };
    const start = () => {
        const list = shuffle(SENTENCES);
        setRounds(list);
        setRound(0);
        setScore(0);
        setFinished(false);
        savedRef.current = false;
        setupRound(list, 0);
    };
    const current = rounds?.[round];
    const check = () => {
        if (!current)
            return;
        const correct = built.map((b) => b.word).join(" ") === current.words.join(" ");
        setFeedback(correct ? "correct" : "wrong");
        if (correct)
            setScore((s) => s + 1);
    };
    const next = () => {
        if (!rounds)
            return;
        if (round + 1 >= rounds.length) {
            setFinished(true);
            if (!savedRef.current) {
                savedRef.current = true;
                save.mutate(score);
            }
        }
        else {
            setRound(round + 1);
            setupRound(rounds, round + 1);
        }
    };
    if (!rounds) {
        return (<div className="pop-in mx-auto max-w-2xl space-y-6">
          <button type="button" onClick={() => go("practice")} className="text-sm font-extrabold hover:underline" style={{ color: "var(--blue-dark)" }}>
            ← Semua latihan
          </button>
          <section className="card-pop !rounded-[32px] p-6 text-center sm:p-8">
            <Puzzle className="mx-auto h-12 w-12" style={{ color: "var(--pink)" }} aria-hidden/>
            <h1 className="font-display mt-4 text-3xl font-semibold text-[var(--text)]">Susun Kalimat</h1>
            <p className="mx-auto mt-3 max-w-md font-semibold text-[var(--dim)]">
              Susun kata acak menjadi kalimat sederhana. {SENTENCES.length} kalimat, 10 XP per kalimat benar.
              Urutan mengikuti bahasa Indonesia lisan sebagai latihan pengantar; urutan isyarat BISINDO alami
              bisa berbeda.
            </p>
            <ChunkyButton onClick={start} className="mt-7 px-8 py-4 text-lg">
              <Play className="h-5 w-5" aria-hidden/> Mulai Susun Kalimat
            </ChunkyButton>
          </section>
        </div>);
    }
    if (finished) {
        return (<div className="pop-in mx-auto max-w-2xl text-center">
          <section className="card-pop !rounded-[32px] p-8">
            <Trophy className="mx-auto h-14 w-14" style={{ color: "var(--pink)" }} aria-hidden/>
            <h1 className="font-display mt-4 text-3xl font-semibold text-[var(--text)]">
              {score >= 6 ? "Kalimatmu rapi!" : "Bagus, terus berlatih!"}
            </h1>
            <p className="mt-3 font-semibold text-[var(--dim)]">
              Susun Kalimat: {score} dari {rounds.length} kalimat benar. +{score * 10} XP tersimpan.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <ChunkyButton onClick={start}>
                <RotateCcw className="h-5 w-5" aria-hidden/> Main Lagi
              </ChunkyButton>
              <ChunkyButton variant="outline" onClick={() => go("practice")}>Latihan Lain</ChunkyButton>
            </div>
          </section>
        </div>);
    }
    if (!current)
        return null;
    return (<div className="pop-in mx-auto max-w-2xl space-y-6">
      <section aria-label="Kemajuan susun kalimat">
        <div className="flex items-center justify-between font-extrabold text-[var(--dim)]">
          <span>Kalimat {round + 1} dari {rounds.length}</span>
          <span className="inline-flex items-center gap-1.5" style={{ color: "var(--green-dark)" }}>
            <CheckCircle2 className="h-5 w-5" aria-hidden/> {score} benar
          </span>
        </div>
        <div className="mt-3">
          <ProgressBar value={((round + (feedback ? 1 : 0)) / rounds.length) * 100} color="pink"/>
        </div>
      </section>
      <section className="card-pop relative overflow-hidden !rounded-[32px] p-6 sm:p-8" aria-label="Susun kalimat">
        <Confetti burstKey={feedback === "correct" ? `s-${round}` : 0}/>
        <p className="text-sm font-extrabold uppercase tracking-wide" style={{ color: "var(--pink-dark)" }}>
          Petunjuk: {current.hint}
        </p>
        <div className="mt-5 flex min-h-[64px] flex-wrap items-center gap-2.5 rounded-3xl border-2 border-dashed border-[var(--border)] bg-[var(--bg)] px-4 py-3" aria-label="Kalimat yang kamu susun">
          {built.length === 0 ? (<span className="font-semibold text-[var(--dim)]">Ketuk kata di bawah untuk menyusun kalimat…</span>) : built.map((chip) => (<button key={chip.id} type="button" disabled={Boolean(feedback)} aria-label={`Hapus kata ${chip.word} dari kalimat`} onClick={() => {
                    setBuilt(built.filter((b) => b.id !== chip.id));
                    setPool([...pool, chip]);
                }} className="chip-anim card-in rounded-full px-4 py-2 font-display text-lg font-medium text-white" style={{ background: "var(--pink)", boxShadow: "0 3px 0 var(--pink-dark)" }}>
                {chip.word}
              </button>))}
        </div>
        <div className="mt-5 flex flex-wrap gap-2.5" aria-label="Pilihan kata">
          {pool.map((chip) => (<button key={chip.id} type="button" disabled={Boolean(feedback)} aria-label={`Tambahkan kata ${chip.word}`} onClick={() => {
                setPool(pool.filter((p) => p.id !== chip.id));
                setBuilt([...built, chip]);
            }} className="chip-anim rounded-full border-2 border-[var(--border)] bg-white px-4 py-2 font-display text-lg font-medium text-[var(--text)] hover:border-[var(--pink)]">
              {chip.word}
            </button>))}
        </div>
        {feedback ? (<div role="status" className={`toast-in mt-6 rounded-3xl px-5 py-4 font-bold ${feedback === "correct" ? "bounce-soft" : "shake"}`} style={{
                background: feedback === "correct" ? "var(--green-soft)" : "var(--pink-soft)",
                color: feedback === "correct" ? "var(--green-dark)" : "var(--pink-dark)",
            }}>
            {feedback === "correct"
                ? `Benar! Kalimatnya: "${current.words.join(" ")}".`
                : `Belum tepat. Susunan yang benar: "${current.words.join(" ")}".`}
          </div>) : null}
        <div className="mt-7 flex flex-wrap justify-end gap-3">
          {feedback ? (<ChunkyButton onClick={next} className="px-8 py-3.5">
              {round + 1 >= rounds.length ? "Lihat Hasil" : "Kalimat Berikutnya"} <ArrowRight className="h-5 w-5" aria-hidden/>
            </ChunkyButton>) : (<ChunkyButton disabled={built.length !== current.words.length} onClick={check} className="px-8 py-3.5">
              Periksa Kalimat
            </ChunkyButton>)}
        </div>
      </section>
    </div>);
}

/* ---------------- Komunitas: leaderboard, forum, kelas ---------------- */

function Community({ me, token, go }) {
    const queryClient = useQueryClient();
    const [title, setTitle] = useState("");
    const [body, setBody] = useState("");
    const [replyDrafts, setReplyDrafts] = useState({});
    const [openTopic, setOpenTopic] = useState(null);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");
    const communityQuery = useQuery({
        queryKey: ["community", token],
        queryFn: () => api.listCommunity({ token }),
    });
    const leaderboardQuery = useQuery({
        queryKey: ["leaderboard", token],
        queryFn: () => api.leaderboard({ token }),
    });
    const invalidate = () => {
        void queryClient.invalidateQueries({ queryKey: ["community"] });
        void queryClient.invalidateQueries({ queryKey: ["me"] });
    };
    const createTopic = useMutation({
        mutationFn: () => api.createTopic({ token, title, body, today: todayStr() }),
        onSuccess: (res) => {
            if (res.ok) {
                setTitle("");
                setBody("");
                setNotice("Topikmu terbit di forum. Selamat berdiskusi!");
                invalidate();
            }
            else
                setError(res.error);
        },
        onError: (e) => setError(e.message),
    });
    const createReply = useMutation({
        mutationFn: (topicId) => api.createReply({ token, topicId, body: replyDrafts[topicId] ?? "" }),
        onSuccess: (res, topicId) => {
            if (res.ok) {
                setReplyDrafts((prev) => ({ ...prev, [topicId]: "" }));
                invalidate();
            }
            else
                setError(res.error);
        },
        onError: (e) => setError(e.message),
    });
    const deleteTopic = useMutation({
        mutationFn: (topicId) => api.deleteTopic({ token, topicId }),
        onSuccess: (res) => {
            if (res.ok) {
                setNotice("Topik dihapus.");
                invalidate();
            }
            else
                setError(res.error);
        },
        onError: (e) => setError(e.message),
    });
    const toggleInterest = useMutation({
        mutationFn: (classId) => api.toggleClassInterest({ token, classId }),
        onSuccess: (res) => {
            if (res.ok)
                invalidate();
            else
                setError(res.error);
        },
        onError: (e) => setError(e.message),
    });
    const community = communityQuery.data?.ok ? communityQuery.data : null;
    const leaderboard = leaderboardQuery.data?.ok ? leaderboardQuery.data : null;
    const topicsPager = usePagination(community?.topics ?? [], 5);
    const classesPager = usePagination(community?.classes ?? [], 6);
    const boardPager = usePagination(leaderboard?.entries ?? [], 10);
    return (<div className="pop-in space-y-10">
      <section>
        <p className="font-hud text-[11px] font-bold" style={{ color: "var(--pink-dark)" }}>Forum • Kelas • Peringkat</p>
        <h1 className="font-display mt-1 text-3xl font-semibold text-[var(--text)] sm:text-4xl">Komunitas Jemara</h1>
        <p className="mt-2 max-w-2xl font-semibold text-[var(--dim)]">
          Belajar isyarat paling cepat kalau praktik bersama orang lain. Berdiskusi di forum, ikuti kelas,
          dan kejar papan peringkat.
        </p>
        {community?.announcement ? (<p className="mt-5 flex items-center gap-2.5 rounded-3xl px-5 py-3.5 font-bold" style={{ background: "var(--yellow-soft)", color: "var(--yellow-dark)" }} role="status">
            <Megaphone className="h-5 w-5 shrink-0" aria-hidden/> {community.announcement}
          </p>) : null}
        {notice ? <div className="mt-5"><SuccessBanner message={notice}/></div> : null}
        {error ? <div className="mt-5"><ErrorBanner message={error}/></div> : null}
      </section>

      <section aria-label="Papan peringkat">
        <h2 className="font-display flex items-center gap-2 text-2xl font-semibold text-[var(--text)] sm:text-3xl">
          <Crown className="h-7 w-7" style={{ color: "var(--yellow-dark)" }} aria-hidden/> Papan Peringkat
        </h2>
        {leaderboard && leaderboard.entries.length > 0 ? (<>
          <ol className="card-pop mt-5 divide-y divide-[var(--border)]">
            {boardPager.pageItems.map((entry) => (<li key={entry.rank} className="flex items-center justify-between gap-4 px-5 py-3.5" style={entry.isMe ? { background: "var(--yellow-soft)" } : undefined}>
                <span className="flex min-w-0 items-center gap-3 font-semibold text-[var(--text)]">
                  <span className="font-display shrink-0 text-base sm:text-lg" style={{ color: "var(--yellow-dark)" }}>#{entry.rank}</span>
                  <Avatar name={entry.name} src={entry.avatarUrl} size={36}/>
                  <span className="min-w-0 truncate">{entry.name}{entry.isMe ? " (kamu)" : ""}</span>
                </span>
                <span className="shrink-0 whitespace-nowrap font-bold" style={{ color: "var(--accent)" }}>{entry.xp} XP</span>
              </li>))}
          </ol>
          <Pagination pager={boardPager} pageSizeOptions={[10, 20, 50]} label="papan peringkat"/>
          </>) : (<p className="card-pop mt-5 p-6 font-semibold text-[var(--dim)]">Papan peringkat masih kosong. Pengguna umum yang belajar di Jemara akan tampil di sini.</p>)}
      </section>

      <section aria-label="Kelas dan mentor">
        <h2 className="font-display flex items-center gap-2 text-2xl font-semibold text-[var(--text)] sm:text-3xl">
          <CalendarDays className="h-7 w-7" style={{ color: "var(--blue)" }} aria-hidden/> Kelas & Mentor
        </h2>
        <p className="mt-2 font-semibold text-[var(--dim)]">
          Kelas sungguhan belum dibuka. Jadwal berlabel "Contoh" di bawah ini contoh yang bisa diubah admin Jemara di panel admin; tombol minat hanya mencatat ketertarikanmu.
          Tandai minatmu supaya admin tahu kelas mana yang paling ditunggu.
        </p>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {classesPager.pageItems.map((cls) => (<article key={cls.id} className="card-pop lift flex flex-col p-5" style={{ "--lift-shadow": "rgba(10,155,232,0.35)" }}>
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl text-white" style={{ background: "var(--blue)", boxShadow: "0 4px 0 var(--blue-dark)" }}>
                  <GraduationCap className="h-6 w-6" aria-hidden/>
                </span>
                {cls.isExample ? (<span className="rounded-full px-3 py-1 text-xs font-extrabold" style={{ background: "var(--yellow-soft)", color: "var(--yellow-dark)" }}>
                    Contoh jadwal
                  </span>) : null}
              </div>
              <h3 className="font-display mt-4 text-xl font-semibold text-[var(--text)]">{cls.title}</h3>
              <p className="mt-1 text-sm font-extrabold" style={{ color: "var(--blue-dark)" }}>{cls.schedule}</p>
              <p className="text-sm font-bold text-[var(--dim)]">Mentor: {cls.mentor}</p>
              <p className="mt-2 flex-1 text-sm font-semibold leading-relaxed text-[var(--dim)]">{cls.description}</p>
              <p className="mt-3 text-sm font-bold text-[var(--dim)]">{cls.interestCount} orang berminat</p>
              <ChunkyButton color={cls.interested ? "green" : "blue"} variant={cls.interested ? "solid" : "soft"} disabled={toggleInterest.isPending} onClick={() => toggleInterest.mutate(cls.id)} className="mt-3 w-full" ariaLabel={`${cls.interested ? "Batalkan minat" : "Saya minat"} kelas ${cls.title}`}>
                {cls.interested ? (<><Check className="h-5 w-5" aria-hidden/> Kamu Berminat</>) : "Saya Minat Ikut"}
              </ChunkyButton>
            </article>))}
        </div>
        <Pagination pager={classesPager} pageSizeOptions={[6, 12]} label="kelas"/>
        {community && community.classes.length === 0 ? (<p className="card-pop mt-5 p-6 font-semibold text-[var(--dim)]">Belum ada jadwal kelas. Admin Jemara bisa menambahkannya di panel admin.</p>) : null}
      </section>

      <section aria-label="Forum diskusi">
        <h2 className="font-display flex items-center gap-2 text-2xl font-semibold text-[var(--text)] sm:text-3xl">
          <MessageCircle className="h-7 w-7" style={{ color: "var(--pink)" }} aria-hidden/> Forum Diskusi
        </h2>
        <form className="card-pop mt-5 space-y-4 !rounded-[28px] p-5 sm:p-6" noValidate onSubmit={(e) => {
            e.preventDefault();
            setError("");
            setNotice("");
            if (title.trim().length < 3)
                return setError("Judul topik minimal 3 karakter.");
            if (body.trim().length < 3)
                return setError("Isi topik minimal 3 karakter.");
            createTopic.mutate();
        }}>
          <h3 className="font-display text-xl font-semibold text-[var(--text)]">Buat topik baru</h3>
          <Field label="Judul topik">
            <input type="text" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Misalnya: Cara mengingat abjad J dan Z?" aria-label="Judul topik" className={inputClass}/>
          </Field>
          <Field label="Isi topik">
            <textarea maxLength={2000} rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Ceritakan pertanyaan atau pengalaman belajarmu…" aria-label="Isi topik" className={`${inputClass} resize-y`}/>
          </Field>
          <ChunkyButton type="submit" disabled={createTopic.isPending}>
            <Send className="h-5 w-5" aria-hidden/> {createTopic.isPending ? "Menerbitkan…" : "Terbitkan Topik"}
          </ChunkyButton>
        </form>
        <div className="mt-6 space-y-4">
          {topicsPager.pageItems.map((topic) => {
            const open = openTopic === topic.id;
            return (<article key={topic.id} className="card-pop p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <Avatar name={topic.author} src={topic.authorAvatarUrl} size={44}/>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-xl font-semibold text-[var(--text)]">{topic.title}</h3>
                    <p className="mt-1 text-sm font-bold text-[var(--dim)]">
                      {topic.author} · {new Date(topic.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })} · {topic.replies.length} balasan
                    </p>
                  </div>
                  {topic.isMine || me.canAdmin ? (<button type="button" onClick={() => deleteTopic.mutate(topic.id)} aria-label={`Hapus topik ${topic.title}`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--dim)] hover:bg-[var(--pink-soft)] hover:text-[var(--pink-dark)]">
                      <Trash2 className="h-5 w-5" aria-hidden/>
                    </button>) : null}
                </div>
                <p className="mt-3 whitespace-pre-wrap font-semibold leading-relaxed text-[var(--text)]">{topic.body}</p>
                <button type="button" onClick={() => setOpenTopic(open ? null : topic.id)} aria-expanded={open} className="mt-4 text-sm font-extrabold hover:underline" style={{ color: "var(--pink-dark)" }}>
                  {open ? "Sembunyikan balasan" : `Lihat & balas (${topic.replies.length})`}
                </button>
                {open ? (<div className="mt-4 space-y-3 border-t-2 border-dashed border-[var(--border)] pt-4">
                    {topic.replies.map((reply) => (<div key={reply.id} className="rounded-3xl bg-[var(--bg)] px-4 py-3">
                        <p className="flex items-center gap-2.5 text-sm font-extrabold text-[var(--text)]">
                          <Avatar name={reply.author} src={reply.authorAvatarUrl} size={28}/>
                          <span className="min-w-0 truncate">{reply.author}</span>
                          <span className="shrink-0 font-bold text-[var(--dim)]">
                            {new Date(reply.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                          </span>
                        </p>
                        <p className="mt-1 whitespace-pre-wrap font-semibold text-[var(--text)]">{reply.body}</p>
                      </div>))}
                    <form className="flex flex-wrap gap-3" noValidate onSubmit={(e) => {
                    e.preventDefault();
                    setError("");
                    if (!(replyDrafts[topic.id] ?? "").trim())
                        return setError("Balasan wajib diisi.");
                    createReply.mutate(topic.id);
                }}>
                      <input type="text" maxLength={2000} value={replyDrafts[topic.id] ?? ""} onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [topic.id]: e.target.value }))} placeholder="Tulis balasanmu…" aria-label={`Balasan untuk topik ${topic.title}`} className={`${inputClass} min-w-[220px] flex-1`}/>
                      <ChunkyButton type="submit" disabled={createReply.isPending}>
                        <Send className="h-5 w-5" aria-hidden/> Balas
                      </ChunkyButton>
                    </form>
                  </div>) : null}
              </article>);
        })}
          {community && community.topics.length === 0 ? (<p className="card-pop p-6 text-center font-semibold text-[var(--dim)]">
              Forum masih kosong. Buka diskusi pertama, misalnya perkenalkan dirimu atau tanyakan isyarat yang masih membingungkan.
            </p>) : null}
        </div>
        <Pagination pager={topicsPager} pageSizeOptions={[5, 10, 20]} label="topik forum"/>
      </section>
    </div>);
}

/* ---------------- Tentang Jemara ---------------- */

function AboutJemara({ go, loggedIn }) {
    const audiences = [
        { icon: HeartHandshake, title: "Keluarga & teman", text: "Kalau ada anggota keluarga atau temanmu yang Tuli, beberapa isyarat dasar bisa membuat obrolan terasa jauh lebih dekat. Mulai saja dari sapaan." },
        { icon: GraduationCap, title: "Pelajar & guru", text: "Materinya pendek-pendek dan ada kuisnya, jadi enak dipakai belajar sendiri di rumah atau dikenalkan pelan-pelan di kelas." },
        { icon: MessageCircle, title: "Siapa pun yang peduli", text: "Kamu kerja melayani orang, di bidang kesehatan, atau cuma penasaran? Bisa menyapa dan bilang terima kasih dengan isyarat itu sudah berarti." },
    ];
    const ways = [
        { icon: BookOpen, title: "Materi", text: `${MODULES.length} modul pendek dari sapaan sampai cuaca dan alam. Baca deskripsi gerakannya, praktikkan, lalu tandai selesai.`, view: loggedIn ? "lessons" : "register", cta: "Lihat materi" },
        { icon: Target, title: "Latihan", text: "Flashcard, kuis berlevel, tebak visual, dan susun kalimat. Yang salah otomatis masuk daftar untuk diulang.", view: loggedIn ? "practice" : "register", cta: "Coba latihan" },
        { icon: Search, title: "Kamus", text: `Cari ${TOTAL_VOCAB} kosakata plus abjad dan angka kapan pun kamu lupa gerakannya.`, view: "dictionary", cta: "Buka kamus" },
        { icon: Users, title: "Komunitas", text: "Forum diskusi, info kelas, dan papan peringkat. Belajar bareng orang lain biasanya lebih awet daripada sendirian.", view: loggedIn ? "community" : "register", cta: "Lihat komunitas" },
    ];
    return (<div className="pop-in mx-auto max-w-4xl space-y-12">
      <section className="relative overflow-hidden">
        <span aria-hidden className="watermark -right-4 top-0 text-[110px]">Jemara</span>
        <div className="relative flex flex-col items-start gap-6 sm:flex-row sm:items-center">
          <img src={logoTransparentUrl} alt="Tangan terbuka berwarna yang terbentuk dari potongan puzzle" className="floaty w-28 shrink-0 sm:w-36"/>
          <div className="min-w-0">
            <p className="font-hud text-[11px] font-bold" style={{ color: "var(--accent)" }}>Tentang Jemara</p>
            <h1 className="font-display mt-1 text-3xl font-semibold text-[var(--text)] sm:text-4xl">
              Kenalan dengan <span className="font-serif-it" style={{ color: "var(--accent)" }}>Jemara</span>
            </h1>
            <p className="mt-3 font-semibold leading-relaxed text-[var(--dim)]">
              Jemara itu tempat belajar bahasa isyarat Indonesia buat pemula. Namanya dari kata
              &ldquo;jemari&rdquo;, karena di bahasa isyarat tanganmu yang berbicara. Di sini kamu belajar
              pelan-pelan: satu kata, satu gerakan, lalu latihan sedikit-sedikit sampai hafal. Tidak perlu
              langsung bisa, yang penting mulai dulu.
            </p>
          </div>
        </div>
      </section>

      <section aria-label="Untuk siapa Jemara">
        <h2 className="font-display text-2xl font-semibold text-[var(--text)] sm:text-3xl">Untuk siapa?</h2>
        <p className="mt-2 max-w-2xl font-semibold leading-relaxed text-[var(--dim)]">
          Buat siapa saja yang mau bisa berkomunikasi dengan teman Tuli. Tiga yang paling sering:
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {audiences.map((a, i) => (<Reveal key={a.title} delay={i * 90} className="h-full">
              <article className="card-pop lift h-full p-5">
                <span className="lift-icon flex h-12 w-12 items-center justify-center rounded-2xl text-white" style={{ background: "var(--accent)", boxShadow: "0 4px 0 var(--pink-dark)" }}>
                  <a.icon className="h-6 w-6" aria-hidden/>
                </span>
                <h3 className="font-display mt-3 text-lg font-semibold text-[var(--text)]">{a.title}</h3>
                <p className="mt-1.5 text-sm font-semibold leading-relaxed text-[var(--dim)]">{a.text}</p>
              </article>
            </Reveal>))}
        </div>
      </section>

      <section aria-label="Kenapa belajar bahasa isyarat">
        <h2 className="font-display text-2xl font-semibold text-[var(--text)] sm:text-3xl">Kenapa belajar bahasa isyarat?</h2>
        <div className="mt-3 max-w-3xl space-y-3 font-semibold leading-relaxed text-[var(--dim)]">
          <p>
            Karena tidak semua orang berkomunikasi dengan suara. Buat banyak teman Tuli, bahasa isyarat adalah
            bahasa pertama mereka. Bahasa itu yang dipakai bercanda, bercerita, dan menyampaikan perasaan.
            Kalau kita yang dengar mau belajar sedikit saja, jaraknya langsung terasa lebih dekat.
          </p>
          <p>
            Belajarnya juga tidak sesulit yang dibayangkan. Banyak isyarat yang gerakannya masuk akal, misalnya
            gerakan naik untuk matahari terbit. Mulai dari &ldquo;halo&rdquo; dan &ldquo;terima kasih&rdquo; saja sudah cukup
            untuk membuka percakapan.
          </p>
        </div>
      </section>

      <section aria-label="Beda BISINDO dan SIBI secara ringkas">
        <h2 className="font-display text-2xl font-semibold text-[var(--text)] sm:text-3xl">BISINDO dan SIBI, bedanya apa?</h2>
        <p className="mt-2 max-w-3xl font-semibold leading-relaxed text-[var(--dim)]">
          Singkatnya begini. Di Jemara setiap materi diberi label sistemnya, supaya kamu tahu sedang belajar yang mana.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <article className="card-pop p-5 sm:p-6" style={{ background: "var(--pink-soft)", borderColor: "transparent" }}>
            <h3 className="font-display text-xl font-semibold" style={{ color: "var(--pink-dark)" }}>BISINDO</h3>
            <p className="mt-2 font-semibold leading-relaxed text-[var(--text)]">
              Bahasa Isyarat Indonesia. Ini bahasa alami yang dipakai komunitas Tuli sehari-hari.
              Tata bahasanya visual dan khas, dan bentuk isyaratnya bisa berbeda antar daerah.
            </p>
          </article>
          <article className="card-pop p-5 sm:p-6">
            <h3 className="font-display text-xl font-semibold" style={{ color: "var(--pink-dark)" }}>SIBI</h3>
            <p className="mt-2 font-semibold leading-relaxed text-[var(--text)]">
              Sistem Isyarat Bahasa Indonesia. Ini sistem baku untuk pendidikan formal yang mengikuti struktur
              bahasa Indonesia lisan. Abjad jari di Jemara dipakai di kedua sistem.
            </p>
          </article>
        </div>
        <button type="button" onClick={() => go("about")} className="mt-4 inline-flex items-center gap-1.5 font-extrabold hover:underline" style={{ color: "var(--accent)" }}>
          Baca penjelasan lengkapnya di Tentang Materi <ArrowRight className="h-4 w-4" aria-hidden/>
        </button>
      </section>

      <section aria-label="Cara belajar di Jemara">
        <h2 className="font-display text-2xl font-semibold text-[var(--text)] sm:text-3xl">Cara belajar di sini</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {ways.map((w, i) => (<Reveal key={w.title} delay={i * 80} className="h-full">
              <article className="card-pop lift flex h-full flex-col p-5">
                <span className="lift-icon flex h-12 w-12 items-center justify-center rounded-2xl text-white" style={{ background: "var(--accent)", boxShadow: "0 4px 0 var(--pink-dark)" }}>
                  <w.icon className="h-6 w-6" aria-hidden/>
                </span>
                <h3 className="font-display mt-3 text-lg font-semibold text-[var(--text)]">{w.title}</h3>
                <p className="mt-1.5 flex-1 text-sm font-semibold leading-relaxed text-[var(--dim)]">{w.text}</p>
                <button type="button" onClick={() => go(w.view)} className="mt-3 inline-flex items-center gap-1.5 self-start font-extrabold hover:underline" style={{ color: "var(--accent)" }}>
                  {w.cta} <ArrowRight className="h-4 w-4" aria-hidden/>
                </button>
              </article>
            </Reveal>))}
        </div>
      </section>

      <section className="card-pop !rounded-[28px] p-5 sm:p-6" aria-label="Status materi Jemara">
        <h2 className="font-display flex items-center gap-2 whitespace-nowrap text-[clamp(1rem,5vw,1.25rem)] font-semibold text-[var(--text)] sm:text-2xl">
          <Info className="h-6 w-6 shrink-0" style={{ color: "var(--accent)" }} aria-hidden/> Satu hal yang perlu kamu tahu
        </h2>
        <p className="mt-3 font-semibold leading-relaxed text-[var(--dim)]">
          Materi di Jemara masih <strong className="text-[var(--text)]">materi pengantar</strong>. Deskripsi gerakannya
          ditulis sederhana dan ilustrasinya skematis, bukan video penutur asli, dan materinya{" "}
          <strong className="text-[var(--text)]">belum divalidasi penutur Tuli</strong>. Jadi anggap Jemara sebagai
          langkah pertama. Untuk belajar yang sesungguhnya, tetap berlatihlah bersama teman Tuli dan pengajar
          bahasa isyarat di daerahmu. Mereka yang paling tahu isyarat yang dipakai di komunitasmu.
        </p>
      </section>

      <section className="card-pop relative overflow-hidden !rounded-[32px] px-6 py-10 text-center" style={{ background: "var(--accent)", borderColor: "transparent" }} aria-label="Mulai belajar">
        <PuzzlePiece color="#ffffff" size={40} className="drift left-8 top-8 hidden opacity-30 sm:block" style={{ "--r": "0deg", "--t": "8s" }}/>
        <PuzzlePiece color="#97501f" size={30} className="drift bottom-8 right-10 hidden opacity-60 sm:block" style={{ "--r": "0deg", "--t": "9s", "--d": "600ms" }}/>
        <h2 className="font-display relative text-2xl font-semibold text-white sm:text-3xl">Mulai dari sapaan pertama</h2>
        <p className="relative mx-auto mt-2 max-w-md font-semibold text-white/85">
          Lima menit hari ini cukup. Besok tambah satu kata lagi.
        </p>
        <div className="relative mt-6 flex flex-wrap justify-center gap-3">
          <ChunkyButton variant="outline" onClick={() => go(loggedIn ? "lessons" : "register")} className="px-6 py-3.5">
            {loggedIn ? "Lanjut Belajar" : "Daftar Gratis"} <ArrowRight className="h-4 w-4" aria-hidden/>
          </ChunkyButton>
          <ChunkyButton variant="soft" onClick={() => go("dictionary")} className="px-6 py-3.5">
            Lihat Kamus
          </ChunkyButton>
        </div>
      </section>
    </div>);
}

function AboutMaterial({ go, loggedIn }) {
    return (<div className="pop-in mx-auto max-w-3xl space-y-8">
      <section>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--text)] sm:text-4xl">Tentang Materi Jemara</h1>
        <p className="mt-3 font-semibold leading-relaxed text-[var(--dim)]">
          Di Indonesia ada dua sistem yang sering disebut: <strong className="text-[var(--text)]">BISINDO</strong> dan{" "}
          <strong className="text-[var(--text)]">SIBI</strong>. Keduanya berbeda, dan Jemara menandai setiap materi
          dengan label sistemnya supaya kamu tidak mencampuradukkannya.
        </p>
      </section>
      <section className="grid gap-5 sm:grid-cols-2" aria-label="Perbandingan BISINDO dan SIBI">
        <article className="card-pop p-6" style={{ background: "var(--pink-soft)", borderColor: "transparent" }}>
          <h2 className="font-display text-2xl font-semibold" style={{ color: "var(--pink-dark)" }}>BISINDO</h2>
          <p className="mt-1 text-sm font-extrabold uppercase tracking-wide" style={{ color: "var(--pink-dark)" }}>
            Bahasa Isyarat Indonesia
          </p>
          <ul className="mt-4 list-disc space-y-2 pl-5 font-semibold leading-relaxed text-[var(--text)]">
            <li>Bahasa alami yang tumbuh dan dipakai komunitas Tuli Indonesia sehari-hari.</li>
            <li>Memiliki tata bahasa visualnya sendiri; urutan kata tidak selalu mengikuti bahasa Indonesia lisan.</li>
            <li>Bervariasi antar daerah, misalnya isyarat di Jakarta bisa berbeda dari di Yogyakarta atau Surabaya.</li>
            <li>Sebagian besar kosakata sapaan, keluarga, warna, aktivitas, dan perasaan di Jemara berlabel BISINDO (umum).</li>
          </ul>
        </article>
        <article className="card-pop p-6" style={{ background: "var(--blue-soft)", borderColor: "transparent" }}>
          <h2 className="font-display text-2xl font-semibold" style={{ color: "var(--blue-dark)" }}>SIBI</h2>
          <p className="mt-1 text-sm font-extrabold uppercase tracking-wide" style={{ color: "var(--blue-dark)" }}>
            Sistem Isyarat Bahasa Indonesia
          </p>
          <ul className="mt-4 list-disc space-y-2 pl-5 font-semibold leading-relaxed text-[var(--text)]">
            <li>Sistem baku yang disusun untuk pendidikan formal, mengikuti struktur bahasa Indonesia lisan termasuk imbuhan.</li>
            <li>Banyak dipengaruhi bahasa isyarat Amerika (ASL), termasuk abjad jarinya.</li>
            <li>Abjad dan angka di Jemara berlabel "BISINDO & SIBI" karena abjad jari yang sama dipakai di kedua sistem.</li>
            <li>Di sekolah luar biasa, SIBI masih sering diajarkan; di komunitas Tuli, BISINDO yang hidup.</li>
          </ul>
        </article>
      </section>
      <section className="card-pop !rounded-[28px] p-6" aria-label="Catatan kejujuran materi">
        <h2 className="font-display flex items-center gap-2 text-2xl font-semibold text-[var(--text)]">
          <Info className="h-6 w-6" style={{ color: "var(--orange)" }} aria-hidden/> Catatan penting
        </h2>
        <div className="mt-3 space-y-3 font-semibold leading-relaxed text-[var(--dim)]">
          <p>
            Materi Jemara adalah <strong className="text-[var(--text)]">materi pengantar</strong>: deskripsi gerakan
            ditulis generik dan ilustrasinya skematis, bukan video penutur asli. Materi ini{" "}
            <strong className="text-[var(--text)]">belum divalidasi penutur Tuli</strong> dan tidak mengklaim
            sebaliknya.
          </p>
          <p>
            Sebelum memakai isyarat ini untuk komunikasi serius, berlatihlah bersama teman Tuli dan pengajar bahasa
            isyarat di daerahmu. Mereka yang paling tahu bentuk isyarat yang hidup di komunitasmu, termasuk
            variasinya.
          </p>
          <p>
            Kalau kamu menemukan gerakan yang keliru, sampaikan di forum Komunitas supaya bisa diperbaiki bersama.
          </p>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <ChunkyButton onClick={() => go(loggedIn ? "lessons" : "register")}>
            {loggedIn ? "Lihat Materi" : "Mulai Belajar Gratis"}
          </ChunkyButton>
          {loggedIn ? (<ChunkyButton variant="soft" color="pink" onClick={() => go("community")}>
              Ke Forum Komunitas
            </ChunkyButton>) : null}
        </div>
      </section>
    </div>);
}

/* ---------------- Dashboard admin (role admin) ---------------- */

const ROLE_LABEL = { user: "Pengguna Umum", admin: "Admin" };

function ConfirmBar({ message, confirmLabel, onConfirm, onCancel, pending }) {
    return (<div className="toast-in flex flex-wrap items-center gap-3 rounded-2xl border-2 p-3" style={{ background: "var(--pink-soft)", borderColor: "var(--pink)" }} role="alertdialog" aria-label={message}>
      <p className="min-w-[200px] flex-1 text-sm font-extrabold text-[var(--text)]">{message}</p>
      <button type="button" onClick={onCancel} className="rounded-full bg-white px-4 py-2 text-sm font-extrabold text-[var(--text)]">Batal</button>
      <button type="button" onClick={onConfirm} disabled={pending} className="rounded-full px-4 py-2 text-sm font-extrabold text-white disabled:opacity-60" style={{ background: "var(--pink)" }}>
        {pending ? "Memproses…" : confirmLabel}
      </button>
    </div>);
}

function AdminDashboard({ me, token, go, onLogout }) {
    const queryClient = useQueryClient();
    const [tab, setTab] = useState("ringkasan");
    const [announcement, setAnnouncement] = useState(null);
    const [classForm, setClassForm] = useState({ id: null, title: "", mentor: "", schedule: "", description: "", isExample: false });
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [confirm, setConfirm] = useState(null);
    const adminQuery = useQuery({
        queryKey: ["admin", token],
        queryFn: () => api.adminOverview({ token }),
    });
    const data = adminQuery.data?.ok ? adminQuery.data : null;
    const invalidate = () => {
        void queryClient.invalidateQueries({ queryKey: ["admin"] });
        void queryClient.invalidateQueries({ queryKey: ["community"] });
        void queryClient.invalidateQueries({ queryKey: ["announcement"] });
        void queryClient.invalidateQueries({ queryKey: ["me"] });
    };
    const handle = (res, message) => {
        if (res.ok) {
            setNotice(message);
            setError("");
            setConfirm(null);
            invalidate();
        }
        else
            setError(res.error);
    };
    const saveAnnouncement = useMutation({
        mutationFn: () => api.adminSetAnnouncement({ token, announcement: announcement ?? "" }),
        onSuccess: (res) => handle(res, "Pengumuman tersimpan dan tampil di landing serta dashboard."),
        onError: (e) => setError(e.message),
    });
    const saveClass = useMutation({
        mutationFn: () => api.adminSaveClass({
            token,
            ...(classForm.id ? { id: classForm.id } : {}),
            title: classForm.title,
            mentor: classForm.mentor,
            schedule: classForm.schedule,
            description: classForm.description,
            isExample: classForm.isExample,
        }),
        onSuccess: (res) => {
            handle(res, "Jadwal kelas tersimpan.");
            if (res.ok)
                setClassForm({ id: null, title: "", mentor: "", schedule: "", description: "", isExample: false });
        },
        onError: (e) => setError(e.message),
    });
    const deleteClass = useMutation({
        mutationFn: (classId) => api.adminDeleteClass({ token, classId }),
        onSuccess: (res) => handle(res, "Kelas dihapus."),
        onError: (e) => setError(e.message),
    });
    const deleteTopic = useMutation({
        mutationFn: (topicId) => api.deleteTopic({ token, topicId }),
        onSuccess: (res) => handle(res, "Topik forum dihapus."),
        onError: (e) => setError(e.message),
    });
    const setRole = useMutation({
        mutationFn: ({ userId, role }) => api.adminSetRole({ token, userId, role }),
        onSuccess: (res) => handle(res, "Role pengguna diperbarui."),
        onError: (e) => setError(e.message),
    });
    const setActive = useMutation({
        mutationFn: ({ userId, isActive }) => api.adminSetActive({ token, userId, isActive }),
        onSuccess: (res) => handle(res, "Status akun diperbarui."),
        onError: (e) => setError(e.message),
    });
    const resetProgress = useMutation({
        mutationFn: (userId) => api.adminResetProgress({ token, userId }),
        onSuccess: (res) => handle(res, "Progres pengguna direset."),
        onError: (e) => setError(e.message),
    });
    const filteredUsers = (data?.users ?? []).filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(search.trim().toLowerCase()));
    const usersPager = usePagination(filteredUsers, 10, search);
    const logsPager = usePagination(data?.logs ?? [], 10);
    const classesPager = usePagination(data?.classes ?? [], 10);
    const topicsPager = usePagination(data?.topics ?? [], 10);
    const tabs = [
        { id: "ringkasan", label: "Ringkasan", icon: LayoutDashboard },
        { id: "pengguna", label: "Pengguna", icon: Users },
        { id: "kelas", label: "Kelas", icon: CalendarDays },
        { id: "forum", label: "Forum", icon: MessagesSquare },
        { id: "pengumuman", label: "Pengumuman", icon: Megaphone },
        { id: "log", label: "Log Aktivitas", icon: ScrollText },
    ];
    const shell = (children) => (<div className="min-h-screen" style={{ background: "#f4f4f1" }}>
      <header className="sticky top-0 z-30 pt-safe text-white" style={{ background: "var(--text)" }}>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <img src={logoUrl} alt="" aria-hidden className="h-10 w-10 shrink-0 rounded-xl object-cover"/>
          <div className="min-w-0 flex-1 basis-[calc(100%-3.25rem)] sm:basis-auto">
            <p className="font-display truncate text-base font-semibold leading-tight sm:text-lg">Dashboard Admin Jemara</p>
            <p className="text-xs font-bold opacity-75">
              {me.user.name} • {ROLE_LABEL[me.user.role] ?? "Admin"}
            </p>
          </div>
          <button type="button" onClick={() => go("dashboard")} className="min-h-11 flex-1 rounded-full bg-white/15 px-3 py-2 text-xs font-extrabold transition hover:bg-white/25 sm:flex-none sm:px-4 sm:text-sm">
            Ke Dashboard Belajar
          </button>
          <button type="button" onClick={onLogout} className="min-h-11 flex-1 rounded-full bg-white/15 px-3 py-2 text-xs font-extrabold transition hover:bg-white/25 sm:flex-none sm:px-4 sm:text-sm">
            Keluar
          </button>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:px-6" aria-label="Menu admin">
          {tabs.map((t) => (<button key={t.id} type="button" onClick={() => setTab(t.id)} aria-current={tab === t.id ? "page" : undefined} className="inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-extrabold transition" style={tab === t.id ? { background: "var(--pink)", color: "#fff" } : { background: "rgba(255,255,255,0.12)", color: "#fff" }}>
              <t.icon className="h-4 w-4" aria-hidden/> {t.label}
            </button>))}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6">{children}</main>
    </div>);
    if (adminQuery.isPending) {
        return shell(<p className="py-16 text-center font-display text-2xl font-semibold text-[var(--text)]">Menyiapkan dashboard admin…</p>);
    }
    if (!data) {
        return shell(<div className="pop-in mx-auto max-w-2xl space-y-5 pt-10 text-center">
          <ShieldCheck className="mx-auto h-14 w-14" style={{ color: "var(--pink)" }} aria-hidden/>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">Area Admin</h1>
          <ErrorBanner message={adminQuery.data && !adminQuery.data.ok ? adminQuery.data.error : "Area admin hanya untuk admin Jemara."}/>
          <ChunkyButton variant="outline" onClick={() => go("dashboard")}>Kembali ke Dashboard Belajar</ChunkyButton>
        </div>);
    }
    return shell(<div className="pop-in space-y-6">
      {notice ? <SuccessBanner message={notice}/> : null}
      {error ? <ErrorBanner message={error}/> : null}
      {confirm ? (<ConfirmBar message={confirm.message} confirmLabel={confirm.label} pending={confirm.pending} onCancel={() => setConfirm(null)} onConfirm={() => confirm.run()}/>) : null}

      {tab === "ringkasan" ? (<section aria-label="Ringkasan statistik">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">Ringkasan</h1>
          <p className="mt-1 font-medium text-[var(--dim)]">Angka terbaru dari seluruh pengguna Jemara.</p>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {[
            ["Total pengguna", data.stats.users],
            ["Email terverifikasi", data.stats.verifiedUsers],
            ["Modul selesai", data.stats.modulesCompleted],
            ["Kuis dimainkan", data.stats.quizzes],
            ["Topik forum", data.stats.topics],
            ["Minat kelas", data.stats.classInterests],
        ].map(([label, value]) => (<article key={label} className="card-pop p-4 text-center sm:p-5">
                <p className="font-display text-3xl font-semibold tracking-tight text-[var(--text)] sm:text-4xl">{value}</p>
                <p className="mt-1 text-xs font-extrabold uppercase tracking-wide text-[var(--dim)]">{label}</p>
              </article>))}
          </div>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <article className="card-pop overflow-hidden">
              <div className="flex items-center justify-between gap-3 px-5 py-4">
                <h2 className="font-display whitespace-nowrap text-lg font-semibold text-[var(--text)]">Pengguna terbaru</h2>
                <button type="button" onClick={() => setTab("pengguna")} className="shrink-0 whitespace-nowrap text-sm font-extrabold hover:underline" style={{ color: "var(--accent)" }}>Lihat semua</button>
              </div>
              <ul className="divide-y divide-[var(--border)] border-t border-[var(--border)]">
                {data.users.slice(-5).reverse().map((u) => (<li key={u.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <Avatar name={u.name} src={u.avatarUrl} size={38}/>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-[var(--text)]">{u.name}</span>
                      <span className="block truncate text-sm font-medium text-[var(--dim)]">{u.email}</span>
                    </span>
                    <span className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-extrabold" style={u.role === "admin" ? { background: "var(--pink-soft)", color: "var(--pink-dark)" } : { background: "var(--surface-soft)", color: "var(--dim)" }}>{ROLE_LABEL[u.role]}</span>
                  </li>))}
              </ul>
            </article>
            <article className="card-pop overflow-hidden">
              <div className="flex items-center justify-between gap-3 px-5 py-4">
                <h2 className="font-display whitespace-nowrap text-lg font-semibold text-[var(--text)]">Aktivitas terakhir</h2>
                <button type="button" onClick={() => setTab("log")} className="shrink-0 whitespace-nowrap text-sm font-extrabold hover:underline" style={{ color: "var(--accent)" }}>Lihat log</button>
              </div>
              {data.logs.length > 0 ? (<ul className="divide-y divide-[var(--border)] border-t border-[var(--border)]">
                {data.logs.slice(0, 5).map((l) => (<li key={l.id} className="px-5 py-3">
                    <p className="truncate font-semibold text-[var(--text)]">{l.action} <span className="font-medium text-[var(--dim)]">oleh {l.actorName}</span></p>
                    <p className="truncate text-sm font-medium text-[var(--dim)]">{l.detail}</p>
                  </li>))}
              </ul>) : (<p className="border-t border-[var(--border)] px-5 py-6 font-medium text-[var(--dim)]">Belum ada aktivitas admin tercatat.</p>)}
            </article>
          </div>
        </section>) : null}

      {tab === "pengguna" ? (<section aria-label="Kelola pengguna">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">Pengguna</h1>
          <p className="mt-1 font-semibold text-[var(--dim)]">
Di sini kamu bisa mengangkat atau mencabut admin, menonaktifkan akun, dan mereset progres pengguna. Role akunmu sendiri tidak bisa diubah.
          </p>
          <div className="relative mt-5 max-w-md">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--dim)]" aria-hidden/>
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama atau email…" aria-label="Cari pengguna" className={`${inputClass} !pl-12`}/>
          </div>
          <ul className="card-pop mt-5 divide-y divide-[var(--border)] overflow-hidden">
            {usersPager.pageItems.map((u) => {
            const isSelf = u.id === me.user.id;
            return (<li key={u.id} className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
                  <Avatar name={u.name} src={u.avatarUrl} size={48}/>
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="font-display truncate text-lg font-semibold text-[var(--text)]">
                      {u.name} {isSelf ? <span className="text-sm font-bold text-[var(--dim)]">(kamu)</span> : null}
                    </p>
                    <p className="truncate text-sm font-semibold text-[var(--dim)]">{u.email}</p>
                    <p className="mt-1 flex flex-wrap gap-1.5 text-xs font-extrabold">
                      <span className="rounded-full px-2.5 py-0.5" style={u.role === "admin" ? { background: "var(--pink-soft)", color: "var(--pink-dark)" } : { background: "var(--blue-soft)", color: "var(--blue-dark)" }}>
                        {ROLE_LABEL[u.role]}
                      </span>
                      <span className="rounded-full px-2.5 py-0.5" style={u.emailVerified ? { background: "var(--green-soft)", color: "var(--green-dark)" } : { background: "var(--yellow-soft)", color: "var(--yellow-dark)" }}>
                        {u.emailVerified ? "Email terverifikasi" : "Belum verifikasi"}
                      </span>
                      {!u.isActive ? (<span className="rounded-full px-2.5 py-0.5 text-white" style={{ background: "var(--pink)" }}>Nonaktif</span>) : null}
                      <span className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 text-[var(--dim)]">{u.xp} XP • {u.modulesCompleted} modul</span>
                      <span className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 text-[var(--dim)]">
                        Daftar {new Date(u.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                    </p>
                  </div>
                  {!isSelf ? (<div className="flex w-full flex-wrap gap-2 sm:w-auto">
                      <button type="button" className="min-h-11 flex-1 whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold text-white sm:flex-none" style={{ background: u.role === "admin" ? "var(--dim)" : "var(--accent)" }} onClick={() => setConfirm({
                        message: u.role === "admin" ? `Cabut role admin dari ${u.name}?` : `Jadikan ${u.name} admin Jemara? Admin bisa mengelola kelas, forum, pengumuman, dan pengguna biasa.`,
                        label: u.role === "admin" ? "Cabut Admin" : "Jadikan Admin",
                        pending: setRole.isPending,
                        run: () => setRole.mutate({ userId: u.id, role: u.role === "admin" ? "user" : "admin" }),
                    })}>
                          {u.role === "admin" ? "Cabut Admin" : "Jadikan Admin"}
                        </button>
                      <button type="button" className="min-h-11 flex-1 whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-bold text-[var(--text)] ring-1 ring-[var(--border)] sm:flex-none" onClick={() => setConfirm({
                        message: u.isActive ? `Nonaktifkan akun ${u.name}? Ia tidak bisa login sampai diaktifkan lagi.` : `Aktifkan lagi akun ${u.name}?`,
                        label: u.isActive ? "Nonaktifkan" : "Aktifkan",
                        pending: setActive.isPending,
                        run: () => setActive.mutate({ userId: u.id, isActive: !u.isActive }),
                    })}>
                        {u.isActive ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                      <button type="button" className="min-h-11 flex-1 whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-bold ring-1 ring-[var(--border)] sm:flex-none" style={{ color: "var(--accent)" }} onClick={() => setConfirm({
                        message: `Reset seluruh progres ${u.name}? XP, modul, kuis, flashcard, dan streak-nya hilang permanen.`,
                        label: "Reset Progres",
                        pending: resetProgress.isPending,
                        run: () => resetProgress.mutate(u.id),
                    })}>
                        Reset Progres
                      </button>
                    </div>) : null}
                </li>);
        })}
            {filteredUsers.length === 0 ? <li className="p-6 font-semibold text-[var(--dim)]">Tidak ada pengguna yang cocok dengan pencarian.</li> : null}
          </ul>
          <Pagination pager={usersPager} pageSizeOptions={[10, 20, 50]} label="pengguna"/>
        </section>) : null}

      {tab === "kelas" ? (<section aria-label="Kelola kelas">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">Kelas & Mentor</h1>
          <form className="card-pop mt-5 space-y-3 p-5 sm:p-6" noValidate onSubmit={(e) => {
            e.preventDefault();
            setError("");
            saveClass.mutate();
        }}>
            <h2 className="font-display text-xl font-semibold text-[var(--text)]">{classForm.id ? "Ubah Kelas" : "Tambah Kelas"}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input type="text" maxLength={120} value={classForm.title} onChange={(e) => setClassForm({ ...classForm, title: e.target.value })} placeholder="Judul kelas" aria-label="Judul kelas" className={inputClass}/>
              <input type="text" maxLength={80} value={classForm.mentor} onChange={(e) => setClassForm({ ...classForm, mentor: e.target.value })} placeholder="Nama mentor" aria-label="Nama mentor" className={inputClass}/>
              <input type="text" maxLength={120} value={classForm.schedule} onChange={(e) => setClassForm({ ...classForm, schedule: e.target.value })} placeholder="Jadwal, mis. Sabtu 10.00–11.00 WIB" aria-label="Jadwal kelas" className={inputClass}/>
              <label className="flex items-center gap-3 rounded-2xl bg-[var(--bg)] px-4 py-3 font-extrabold text-[var(--text)]">
                <input type="checkbox" checked={classForm.isExample} onChange={(e) => setClassForm({ ...classForm, isExample: e.target.checked })} className="h-5 w-5 accent-[#b15f2c]"/>
                Tandai sebagai contoh jadwal
              </label>
            </div>
            <textarea maxLength={500} value={classForm.description} onChange={(e) => setClassForm({ ...classForm, description: e.target.value })} placeholder="Deskripsi kelas" aria-label="Deskripsi kelas" rows={2} className={inputClass}/>
            <div className="flex flex-wrap gap-2">
              <ChunkyButton type="submit" disabled={saveClass.isPending}>
                {saveClass.isPending ? "Menyimpan…" : classForm.id ? "Simpan Perubahan" : "Tambah Kelas"}
              </ChunkyButton>
              {classForm.id ? (<ChunkyButton variant="outline" onClick={() => setClassForm({ id: null, title: "", mentor: "", schedule: "", description: "", isExample: false })}>
                  Batal Ubah
                </ChunkyButton>) : null}
            </div>
          </form>
          <ul className="card-pop mt-5 divide-y divide-[var(--border)] overflow-hidden">
            {classesPager.pageItems.map((c) => (<li key={c.id} className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="font-display truncate text-lg font-semibold text-[var(--text)]">
                    {c.title}{" "}
                    <span className="rounded-full px-2.5 py-0.5 text-xs font-extrabold" style={c.isExample ? { background: "var(--yellow-soft)", color: "var(--yellow-dark)" } : { background: "var(--green-soft)", color: "var(--green-dark)" }}>
                      {c.isExample ? "Contoh" : "Sungguhan"}
                    </span>
                  </p>
                  <p className="text-sm font-semibold text-[var(--dim)]">{c.mentor} • {c.schedule} • {c.interestCount} berminat</p>
                </div>
                <button type="button" className="rounded-full bg-white px-4 py-2 text-sm font-extrabold text-[var(--text)] ring-2 ring-[var(--border)]" onClick={() => setClassForm({ id: c.id, title: c.title, mentor: c.mentor, schedule: c.schedule, description: c.description, isExample: c.isExample })}>
                  Ubah
                </button>
                <button type="button" aria-label={`Hapus kelas ${c.title}`} className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--dim)] hover:bg-[var(--pink-soft)] hover:text-[var(--pink-dark)]" onClick={() => setConfirm({
                message: `Hapus kelas "${c.title}" beserta daftar peminatnya?`,
                label: "Hapus Kelas",
                pending: deleteClass.isPending,
                run: () => deleteClass.mutate(c.id),
            })}>
                  <Trash2 className="h-5 w-5" aria-hidden/>
                </button>
              </li>))}
            {data.classes.length === 0 ? <li className="p-6 font-semibold text-[var(--dim)]">Belum ada kelas.</li> : null}
          </ul>
          <Pagination pager={classesPager} pageSizeOptions={[10, 20, 50]} label="kelas admin"/>
        </section>) : null}

      {tab === "forum" ? (<section aria-label="Moderasi forum">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">Moderasi Forum</h1>
          <ul className="card-pop mt-5 divide-y divide-[var(--border)] overflow-hidden">
            {topicsPager.pageItems.map((t) => (<li key={t.id} className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="font-display truncate text-lg font-semibold text-[var(--text)]">{t.title}</p>
                  <p className="text-sm font-semibold text-[var(--dim)]">oleh {t.author} • {t.replyCount} balasan</p>
                </div>
                <button type="button" aria-label={`Hapus topik ${t.title}`} className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--dim)] hover:bg-[var(--pink-soft)] hover:text-[var(--pink-dark)]" onClick={() => setConfirm({
                message: `Hapus topik "${t.title}" beserta semua balasannya?`,
                label: "Hapus Topik",
                pending: deleteTopic.isPending,
                run: () => deleteTopic.mutate(t.id),
            })}>
                  <Trash2 className="h-5 w-5" aria-hidden/>
                </button>
              </li>))}
            {data.topics.length === 0 ? <li className="p-6 font-semibold text-[var(--dim)]">Belum ada topik forum.</li> : null}
          </ul>
          <Pagination pager={topicsPager} pageSizeOptions={[10, 20, 50]} label="topik admin"/>
        </section>) : null}

      {tab === "pengumuman" ? (<section className="card-pop p-5 sm:p-6" aria-label="Pengumuman">
          <h1 className="font-display flex items-center gap-2 text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
            <Megaphone className="h-7 w-7" style={{ color: "var(--yellow-dark)" }} aria-hidden/> Pengumuman
          </h1>
          <p className="mt-2 font-semibold text-[var(--dim)]">Tampil di landing page dan dashboard belajar. Kosongkan untuk menyembunyikan.</p>
          <form className="mt-4 flex flex-wrap gap-3" noValidate onSubmit={(e) => {
            e.preventDefault();
            setError("");
            saveAnnouncement.mutate();
        }}>
            <input type="text" maxLength={280} value={announcement ?? data.announcement} onChange={(e) => setAnnouncement(e.target.value)} placeholder="Misalnya: Kelas sapaan Sabtu ini dibuka!" aria-label="Teks pengumuman" className={`${inputClass} min-w-0 flex-1`}/>
            <ChunkyButton type="submit" color="yellow" disabled={saveAnnouncement.isPending}>
              {saveAnnouncement.isPending ? "Menyimpan…" : "Simpan Pengumuman"}
            </ChunkyButton>
          </form>
        </section>) : null}

      {tab === "log" ? (<section aria-label="Log aktivitas admin">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">Log Aktivitas Admin</h1>
          <p className="mt-1 font-medium text-[var(--dim)]">Catatan tindakan admin. Hanya admin yang bisa melihatnya.</p>
          <ul className="card-pop mt-5 divide-y divide-[var(--border)] overflow-hidden">
            {logsPager.pageItems.map((l) => (<li key={l.id} className="p-4 sm:p-5">
                <p className="font-extrabold text-[var(--text)]">
                  {l.action} <span className="font-semibold text-[var(--dim)]">oleh {l.actorName}</span>
                </p>
                <p className="mt-0.5 font-semibold text-[var(--dim)]">{l.detail}</p>
                <p className="mt-1 text-xs font-bold text-[var(--dim)]">
                  {new Date(l.createdAt).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                </p>
              </li>))}
            {data.logs.length === 0 ? <li className="p-6 font-semibold text-[var(--dim)]">Belum ada aktivitas admin tercatat.</li> : null}
          </ul>
          <Pagination pager={logsPager} pageSizeOptions={[10, 20, 50]} label="log aktivitas"/>
        </section>) : null}
    </div>);
}

/* ---------------- Profil & pengaturan ---------------- */
function Profile({ me, token, onLogout, go, }) {
    const queryClient = useQueryClient();
    const [name, setName] = useState(me.user.name);
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");
    const [photoPreview, setPhotoPreview] = useState("");
    const [photoBlob, setPhotoBlob] = useState(null);
    const photoInputRef = useRef(null);
    const xp = xpOf(me);
    const level = Math.floor(xp / 200) + 1;
    const bestQuiz = me.quizResults.reduce((best, q) => Math.max(best, q.total > 0 ? Math.round((q.score / q.total) * 100) : 0), 0);
    const updateName = useMutation({
        mutationFn: () => api.updateProfile({ token, name }),
        onSuccess: (res) => {
            if (res.ok) {
                setNotice("Nama berhasil diperbarui.");
                void queryClient.invalidateQueries({ queryKey: ["me"] });
            }
            else
                setError(res.error);
        },
        onError: (e) => setError(e.message),
    });
    const changePassword = useMutation({
        mutationFn: () => api.changePassword({ token, currentPassword, newPassword }),
        onSuccess: (res) => {
            if (res.ok) {
                setNotice("Password berhasil diganti.");
                setCurrentPassword("");
                setNewPassword("");
                setConfirm("");
            }
            else
                setError(res.error);
        },
        onError: (e) => setError(e.message),
    });

    const invalidatePhoto = () => {
        void queryClient.invalidateQueries({ queryKey: ["me"] });
        void queryClient.invalidateQueries({ queryKey: ["community"] });
        void queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
        void queryClient.invalidateQueries({ queryKey: ["admin"] });
    };
    const clearPhotoPreview = () => {
        if (photoPreview)
            URL.revokeObjectURL(photoPreview);
        setPhotoPreview("");
        setPhotoBlob(null);
        if (photoInputRef.current)
            photoInputRef.current.value = "";
    };
    const savePhoto = useMutation({
        mutationFn: async () => {
            const encoded = await fileToBase64(photoBlob);
            return api.uploadAvatar({ token, dataBase64: encoded.dataBase64, mimeType: "image/jpeg" });
        },
        onSuccess: (res) => {
            if (res.ok) {
                setNotice("Foto profil berhasil disimpan.");
                clearPhotoPreview();
                invalidatePhoto();
            }
            else
                setError(res.error);
        },
        onError: (e) => setError(e.message),
    });
    const removePhoto = useMutation({
        mutationFn: () => api.removeAvatar({ token }),
        onSuccess: (res) => {
            if (res.ok) {
                setNotice("Foto profil dihapus. Sekarang tampil inisial namamu.");
                invalidatePhoto();
            }
            else
                setError(res.error);
        },
        onError: (e) => setError(e.message),
    });
    const pickPhoto = async (file) => {
        setNotice("");
        setError("");
        if (!file)
            return;
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            setError("Format foto harus JPG, PNG, atau WebP.");
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            setError("Foto terlalu besar. Ukuran maksimal 5 MB.");
            return;
        }
        try {
            const bitmap = await createImageBitmap(file);
            const side = Math.min(bitmap.width, bitmap.height);
            const canvas = document.createElement("canvas");
            canvas.width = 512;
            canvas.height = 512;
            const context = canvas.getContext("2d");
            context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 512, 512);
            bitmap.close?.();
            const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
            if (!blob) {
                setError("Foto tidak bisa diproses. Coba foto lain ya.");
                return;
            }
            if (photoPreview)
                URL.revokeObjectURL(photoPreview);
            setPhotoBlob(blob);
            setPhotoPreview(URL.createObjectURL(blob));
        }
        catch {
            setError("Foto tidak bisa dibaca. Coba foto lain ya.");
        }
    };
    const logout = useMutation({
        mutationFn: () => api.logout({ token }),
        onSuccess: onLogout,
        onError: onLogout,
    });
    return (<div className="pop-in mx-auto max-w-3xl space-y-8">
      <section className="card-pop flex flex-col items-center gap-5 !rounded-[32px] p-6 text-center sm:flex-row sm:text-left">
        <div className="relative shrink-0">
          {photoPreview
            ? <img src={photoPreview} alt="Pratinjau foto profil baru" className="h-24 w-24 rounded-full object-cover"/>
            : <Avatar name={me.user.name} src={me.user.avatarUrl} size={96}/>}
          <button type="button" onClick={() => photoInputRef.current?.click()} aria-label={me.user.avatarUrl ? "Ganti foto profil" : "Unggah foto profil"} className="absolute -bottom-1 -right-1 flex h-10 w-10 items-center justify-center rounded-full text-white shadow-md transition hover:opacity-90" style={{ background: "var(--accent)" }}>
            <Camera className="h-5 w-5" aria-hidden/>
          </button>
          <input ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Pilih foto profil" className="sr-only" onChange={(e) => { void pickPhoto(e.target.files?.[0]); }}/>
        </div>
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
            {me.user.name}
            {me.user.emailVerified ? <BadgeCheck className="ml-2 inline h-7 w-7" style={{ color: "var(--blue)" }} aria-label="Email terverifikasi"/> : null}
          </h1>
          <p className="mt-1 font-semibold text-[var(--dim)]">
            {me.user.email} · {me.user.emailVerified ? "email terverifikasi" : "email belum terverifikasi"}
            {me.user.role !== "user" ? (<span className="ml-2 rounded-full px-2.5 py-0.5 text-xs font-extrabold" style={{ background: "var(--pink-soft)", color: "var(--pink-dark)" }}>
                {ROLE_LABEL[me.user.role]}
              </span>) : null}
          </p>
          <p className="mt-1 text-sm font-bold text-[var(--dim)]">
            Bergabung sejak{" "}
            {new Date(me.user.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
            <span className="rounded-full px-4 py-1.5 text-sm font-extrabold" style={{ background: "var(--yellow-soft)", color: "var(--yellow-dark)" }}>
              Level {level} · {xp} XP
            </span>
            <span className="rounded-full px-4 py-1.5 text-sm font-extrabold" style={{ background: "var(--orange-soft)", color: "var(--orange-dark)" }}>
              Streak {me.user.streak} hari
            </span>
            <span className="rounded-full px-4 py-1.5 text-sm font-extrabold" style={{ background: "var(--green-soft)", color: "var(--green-dark)" }}>
              {me.completedModules.length}/{MODULES.length} modul selesai
            </span>
          </div>
          {photoPreview ? (<div className="mt-4">
              <p className="text-sm font-semibold text-[var(--dim)]">Pratinjau foto baru. Simpan kalau sudah pas, foto akan dipotong persegi di tengah.</p>
              <div className="mt-3 flex flex-wrap justify-center gap-2.5 sm:justify-start">
                <ChunkyButton color="blue" disabled={savePhoto.isPending} onClick={() => { setNotice(""); setError(""); savePhoto.mutate(); }} className="px-5 py-2.5">
                  <ImagePlus className="h-5 w-5" aria-hidden/> {savePhoto.isPending ? "Menyimpan…" : "Simpan Foto"}
                </ChunkyButton>
                <ChunkyButton variant="outline" disabled={savePhoto.isPending} onClick={clearPhotoPreview} className="px-5 py-2.5">
                  Batal
                </ChunkyButton>
              </div>
            </div>) : (<div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
              <ChunkyButton variant="soft" color="blue" onClick={() => photoInputRef.current?.click()} className="px-5 py-2.5">
                <ImagePlus className="h-5 w-5" aria-hidden/> {me.user.avatarUrl ? "Ganti Foto" : "Unggah Foto"}
              </ChunkyButton>
              {me.user.avatarUrl ? (<ChunkyButton variant="outline" disabled={removePhoto.isPending} onClick={() => { setNotice(""); setError(""); removePhoto.mutate(); }} className="px-5 py-2.5">
                  <Trash2 className="h-5 w-5" aria-hidden/> {removePhoto.isPending ? "Menghapus…" : "Hapus Foto"}
                </ChunkyButton>) : null}
              <span className="text-sm font-semibold text-[var(--dim)]">JPG, PNG, atau WebP, maksimal 5 MB.</span>
            </div>)}
        </div>
      </section>

      {notice ? <SuccessBanner message={notice}/> : null}
      {error ? <ErrorBanner message={error}/> : null}
      <VerifyEmailBox me={me} token={token}/>

      <section className="grid gap-5 sm:grid-cols-3" aria-label="Statistik profil">
        {[
            { label: "Modul selesai", value: `${me.completedModules.length}`, color: "green" },
            { label: "Kuis dikerjakan", value: `${me.quizResults.length}`, color: "blue" },
            { label: "Skor kuis terbaik", value: me.quizResults.length ? `${bestQuiz}%` : "Belum ada", color: "pink" },
        ].map((stat) => (<article key={stat.label} className="card-pop p-5 text-center">
            <p className="font-display text-4xl font-semibold" style={{ color: COLOR[stat.color].dark }}>
              {stat.value}
            </p>
            <p className="mt-1 text-sm font-extrabold uppercase tracking-wide text-[var(--dim)]">{stat.label}</p>
          </article>))}
      </section>

      <section className="card-pop !rounded-[32px] p-6 sm:p-8" aria-label="Pengaturan profil">
        <h2 className="font-display flex items-center gap-2 text-2xl font-semibold text-[var(--text)]">
          <Settings className="h-6 w-6" style={{ color: "var(--blue)" }} aria-hidden/> Pengaturan
        </h2>
        <form className="mt-6 space-y-4" noValidate onSubmit={(e) => {
            e.preventDefault();
            setNotice("");
            setError("");
            if (name.trim().length < 2)
                return setError("Nama minimal 2 karakter.");
            updateName.mutate();
        }}>
          <Field label="Nama tampilan">
            <input {...FIELDS.updateProfile.name} type="text" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-label="Nama tampilan" className={inputClass}/>
          </Field>
          <Field label="Email">
            <input type="email" value={me.user.email} disabled aria-label="Email (tidak dapat diubah)" className={`${inputClass} opacity-60`}/>
          </Field>
          <ChunkyButton type="submit" color="blue" disabled={updateName.isPending}>
            {updateName.isPending ? "Menyimpan…" : "Simpan Nama"}
          </ChunkyButton>
        </form>

        <form className="mt-8 space-y-4 border-t-2 border-dashed border-[var(--border)] pt-7" noValidate onSubmit={(e) => {
            e.preventDefault();
            setNotice("");
            setError("");
            if (!currentPassword)
                return setError("Password saat ini wajib diisi.");
            if (newPassword.length < 6)
                return setError("Password baru minimal 6 karakter.");
            if (newPassword !== confirm)
                return setError("Konfirmasi password tidak sama.");
            changePassword.mutate();
        }}>
          <h3 className="font-display text-xl font-semibold text-[var(--text)]">Ganti password</h3>
          <PasswordInput label="Password saat ini" value={currentPassword} onChange={setCurrentPassword} autoComplete="current-password" fieldProps={FIELDS.changePassword.currentPassword}/>
          <PasswordInput label="Password baru" value={newPassword} onChange={setNewPassword} autoComplete="new-password" fieldProps={FIELDS.changePassword.newPassword} placeholder="Minimal 6 karakter"/>
          <PasswordInput label="Konfirmasi password baru" value={confirm} onChange={setConfirm} autoComplete="new-password" fieldProps={FIELDS.changePassword.newPassword} placeholder="Ulangi password baru"/>
          <ChunkyButton type="submit" color="orange" disabled={changePassword.isPending}>
            {changePassword.isPending ? "Memproses…" : "Ganti Password"}
          </ChunkyButton>
        </form>
      </section>

      <section aria-label="Koleksi badge pencapaian">
        <h2 className="font-display flex items-center gap-2 text-2xl font-semibold text-[var(--text)]">
          <Medal className="h-7 w-7" style={{ color: "var(--yellow-dark)" }} aria-hidden/> Koleksi Badge
        </h2>
        <p className="mt-2 font-semibold text-[var(--dim)]">
          {achievementsOf(me).filter((a) => a.unlocked).length} dari {achievementsOf(me).length} badge terbuka.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {achievementsOf(me).map((a, i) => (<article key={a.id} className="card-pop lift card-in p-4 text-center" style={{ "--d": `${i * 60}ms`, "--lift-shadow": `${COLOR[a.color].main}59`, ...(a.unlocked ? {} : { opacity: 0.55 }) }} aria-label={`Badge ${a.title}: ${a.text}${a.unlocked ? " (terbuka)" : " (belum terbuka)"}`}>
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full text-white" style={{
                background: a.unlocked ? "var(--ink)" : "#d8d5cd",
            }}>
                <a.icon className="h-7 w-7" aria-hidden/>
              </span>
              <h3 className="font-display mt-3 text-base font-semibold leading-tight text-[var(--text)]">{a.title}</h3>
              <p className="mt-1 text-xs font-bold text-[var(--dim)]">{a.text}</p>
              {a.unlocked ? (<p className="mt-2 inline-flex items-center gap-1 text-xs font-extrabold" style={{ color: "var(--green-dark)" }}>
                  <Check className="h-3.5 w-3.5" aria-hidden/> Terbuka
                </p>) : null}
            </article>))}
        </div>
      </section>
      <section className="flex flex-wrap gap-3" aria-label="Tautan lain">
        <ChunkyButton variant="soft" color="blue" onClick={() => go("about")}>
          <Info className="h-5 w-5" aria-hidden/> Tentang Materi: BISINDO vs SIBI
        </ChunkyButton>
        {me.canAdmin ? (<ChunkyButton variant="soft" color="pink" onClick={() => go("admin")}>
            <ShieldCheck className="h-5 w-5" aria-hidden/> Panel Admin
          </ChunkyButton>) : null}
      </section>
      <section className="card-pop !rounded-[32px] p-6 text-center sm:p-8" aria-label="Keluar">
        <h2 className="font-display flex items-center justify-center gap-2 text-2xl font-semibold text-[var(--text)]">
          <Award className="h-6 w-6" style={{ color: "var(--pink)" }} aria-hidden/> Sampai jumpa lagi
        </h2>
        <p className="mx-auto mt-2 max-w-md font-semibold text-[var(--dim)]">
          Progres belajarmu tersimpan aman di akun ini. Keluar sekarang dan kembali kapan pun kamu siap berlatih lagi.
        </p>
        <ChunkyButton variant="soft" color="pink" onClick={() => logout.mutate()} disabled={logout.isPending} className="mt-6">
          <LogOut className="h-5 w-5" aria-hidden/> {logout.isPending ? "Keluar…" : "Keluar dari Akun"}
        </ChunkyButton>
      </section>
    </div>);
}
/* ---------------- Root ---------------- */
const VIEW_HASH = {
    landing: "",
    login: "masuk",
    register: "daftar",
    forgot: "lupa-password",
    dashboard: "dashboard",
    lessons: "materi",
    lesson: "materi",
    practice: "latihan",
    quiz: "latihan/kuis",
    flashcard: "latihan/flashcard",
    visual: "latihan/tebak-visual",
    sentence: "latihan/susun-kalimat",
    dictionary: "kamus",
    community: "komunitas",
    profile: "profil",
    admin: "admin",
    about: "tentang-materi",
    tentang: "tentang",
};
const HASH_VIEW = Object.fromEntries(Object.entries(VIEW_HASH).filter(([view]) => view !== "lesson").map(([view, hash]) => [hash, view]));
function parseHash() {
    const raw = window.location.hash.replace(/^#\/?/, "");
    if (raw.startsWith("materi/")) {
        const moduleId = raw.slice("materi/".length);
        if (MODULES.some((m) => m.id === moduleId))
            return { view: "lesson", moduleId };
    }
    return { view: HASH_VIEW[raw] ?? "landing", moduleId: null };
}
export function App() {
    const queryClient = useQueryClient();
    const [token, setToken] = useState(() => {
        try {
            return window.localStorage.getItem(TOKEN_KEY);
        }
        catch {
            return null;
        }
    });
    const [view, setView] = useState(() => parseHash().view);
    const [practiceMode, setPracticeMode] = useState("flashcard");
    const [activeModuleId, setActiveModuleId] = useState(() => parseHash().moduleId ?? MODULES[0]?.id ?? "sapaan");
    const meQuery = useQuery({
        queryKey: ["me", token],
        queryFn: () => api.me({ token: token ?? "", today: todayStr() }),
        enabled: Boolean(token),
    });
    const me = meQuery.data && meQuery.data.ok ? meQuery.data : null;
    useEffect(() => {
        if (meQuery.data && !meQuery.data.ok) {
            setToken(null);
            try {
                window.localStorage.removeItem(TOKEN_KEY);
            }
            catch {
                /* abaikan */
            }
        }
    }, [meQuery.data]);
    useEffect(() => {
        window.scrollTo({ top: 0 });
    }, [view, activeModuleId]);
    useEffect(() => {
        const onHash = () => {
            const parsed = parseHash();
            setView(parsed.view);
            if (parsed.moduleId)
                setActiveModuleId(parsed.moduleId);
        };
        window.addEventListener("hashchange", onHash);
        return () => window.removeEventListener("hashchange", onHash);
    }, []);
    const go = (next) => {
        const hash = VIEW_HASH[next] ?? "";
        if (window.location.hash.replace(/^#\/?/, "") === hash)
            setView(next);
        else
            window.location.hash = hash ? `/${hash}` : "/";
    };
    const openModule = (moduleId) => {
        setActiveModuleId(moduleId);
        const hash = `materi/${moduleId}`;
        if (window.location.hash.replace(/^#\/?/, "") === hash)
            setView("lesson");
        else
            window.location.hash = `/${hash}`;
    };
    const openPractice = (mode) => {
        setPracticeMode(mode);
        go(mode === "review" ? "flashcard" : mode);
    };
    const onAuth = (newToken, authUser) => {
        try {
            window.localStorage.setItem(TOKEN_KEY, newToken);
        }
        catch {
            /* abaikan */
        }
        setToken(newToken);
        void queryClient.invalidateQueries({ queryKey: ["me"] });
        // Langsung ke dashboard masing-masing, tanpa layar pilihan.
        go(authUser?.role === "admin" ? "admin" : "dashboard");
    };
    const onLogout = () => {
        if (token)
            void api.logout({ token }).catch(() => undefined);
        try {
            window.localStorage.removeItem(TOKEN_KEY);
        }
        catch {
            /* abaikan */
        }
        setToken(null);
        queryClient.removeQueries({ queryKey: ["me"] });
        go("landing");
    };
    const loggedIn = Boolean(token && me);
    const activeModule = MODULES.find((m) => m.id === activeModuleId) ?? MODULES[0];
    let content;
    if (token && meQuery.isPending && view !== "landing") {
        content = (<div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 pt-safe text-center">
        <img src={logoUrl} alt="" aria-hidden className="floaty h-24 w-24 rounded-[28px] object-cover"/>
        <p className="font-display text-2xl font-semibold text-[var(--text)]">Menyiapkan Jemara…</p>
      </div>);
    }
    else if (view === "about") {
        content = (<div>
          <PublicNav loggedIn={loggedIn} go={go} dashboardView={me?.canAdmin ? "admin" : "dashboard"} current="about"/>
          <div className="mx-auto w-full max-w-6xl px-4 pb-14 pt-20 sm:px-6 sm:pt-24">
            <AboutMaterial go={go} loggedIn={loggedIn}/>
          </div>
        </div>);
    }
    else if (loggedIn && me && token && view === "admin" && me.canAdmin) {
        content = <AdminDashboard me={me} token={token} go={go} onLogout={onLogout}/>;
    }
    else if (loggedIn && me && token && view !== "landing") {
        content = (<AppShell view={view} go={go} me={me}>
        {view === "dashboard" || view === "login" || view === "register" || view === "forgot" ? (<Dashboard me={me} token={token} go={go} openModule={openModule} openPractice={openPractice}/>) : view === "lessons" ? (<Lessons me={me} openModule={openModule}/>) : view === "lesson" && activeModule ? (<LessonDetail module={activeModule} me={me} token={token} go={go} openModule={openModule}/>) : view === "practice" ? (<Practice me={me} go={go} openPractice={openPractice}/>) : view === "quiz" ? (<Quiz token={token}/>) : view === "flashcard" ? (<Flashcard key={practiceMode} me={me} token={token} go={go} initialDeck={practiceMode === "review" ? "review" : "semua"}/>) : view === "visual" ? (<VisualQuiz token={token} go={go}/>) : view === "sentence" ? (<SentenceGame token={token} go={go}/>) : view === "community" ? (<Community me={me} token={token} go={go}/>) : view === "about" ? (<AboutMaterial go={go} loggedIn/>) : view === "tentang" ? (<AboutJemara go={go} loggedIn/>) : view === "dictionary" ? (<Dictionary openModule={openModule} go={go}/>) : (<Profile me={me} token={token} onLogout={onLogout} go={go}/>)}
      </AppShell>);
    }
    else if (view === "login" || view !== "landing") {
        // Halaman terproteksi tanpa sesi: arahkan ke login, hash tetap
        // supaya setelah masuk pengguna bisa kembali ke alamatnya.
        content = view === "register" ? <RegisterPage go={go} onAuth={onAuth}/>
            : view === "forgot" ? <ForgotPage go={go}/>
            : view === "tentang" || view === "dictionary" ? (<div>
          <PublicNav loggedIn={false} go={go} current={view}/>
          <div className="mx-auto w-full max-w-6xl px-4 pb-14 pt-20 sm:px-6 sm:pt-24">
            {view === "tentang" ? <AboutJemara go={go} loggedIn={false}/> : <Dictionary openModule={openModule} go={go}/>}
          </div>
        </div>)
            : <LoginPage go={go} onAuth={onAuth}/>;
    }
    else {
        content = <Landing loggedIn={loggedIn} go={go} openModule={openModule} dashboardView={me?.canAdmin ? "admin" : "dashboard"}/>;
    }
    return (<div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)"/>
      {content}
    </div>);
}
