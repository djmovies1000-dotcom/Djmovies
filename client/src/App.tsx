import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  BookOpen,
  Check,
  ChevronDown,
  CircleUserRound,
  Clock3,
  Download,
  Film,
  Grid2X2,
  Heart,
  Home as HomeIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  MoreHorizontal,
  Play,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Ticket,
  Upload,
  Users,
  X,
} from "lucide-react";
import "./index.css";

type Movie = {
  id: string;
  title: string;
  dj: string;
  category: string;
  year: number;
  duration: string;
  price: number;
  description: string;
  poster: string;
  accent: string;
  featured?: boolean;
  owned?: boolean;
};

type View = "home" | "browse" | "library" | "purchases" | "account" | "admin";

const asset = (key: string) =>
  ({
    hero: "/manus-storage/async-images/HHhVvdq0YwYvrJAAhnVwt0/image-1.webp",
    velvet: "/manus-storage/async-images/HHhVvdq0YwYvrJAAhnVwt0/image-2.webp",
    silent: "/manus-storage/async-images/HHhVvdq0YwYvrJAAhnVwt0/image-3.webp",
    midnight: "/manus-storage/async-images/HHhVvdq0YwYvrJAAhnVwt0/image-4.webp",
    sunday: "/manus-storage/async-images/HHhVvdq0YwYvrJAAhnVwt0/image-5.webp",
  })[key as "hero" | "velvet" | "silent" | "midnight" | "sunday"];

const MOVIES: Movie[] = [
  {
    id: "velvet-echo",
    title: "Velvet Echo",
    dj: "DJ Afro",
    category: "DJ Afro",
    year: 2024,
    duration: "1h 47m",
    price: 350,
    description:
      "A midnight radio host chases the last song his late father ever recorded — and finds a love story hidden between the frequencies.",
    poster: asset("velvet"),
    accent: "#c88e68",
    featured: true,
  },
  {
    id: "silent-frequencies",
    title: "Silent Frequencies",
    dj: "DJ Classics",
    category: "DJ Classics",
    year: 2023,
    duration: "1h 32m",
    price: 280,
    description:
      "Inside an abandoned recording studio, a sound engineer discovers a signal that was never meant to be heard.",
    poster: asset("silent"),
    accent: "#8a9db5",
    owned: true,
  },
  {
    id: "after-midnight",
    title: "After Midnight",
    dj: "DJ Sky",
    category: "DJ Sky",
    year: 2024,
    duration: "2h 04m",
    price: 400,
    description:
      "Three strangers, one impossible setlist, and the city after dark. A music-driven story about choosing your own rhythm.",
    poster: asset("midnight"),
    accent: "#b77393",
    featured: true,
  },
  {
    id: "sunday-static",
    title: "Sunday Static",
    dj: "DJ Fresh",
    category: "DJ Fresh",
    year: 2022,
    duration: "1h 24m",
    price: 250,
    description:
      "A quiet coastal weekend becomes a reckoning with the memories we keep rewinding.",
    poster: asset("sunday"),
    accent: "#d2ab6d",
  },
  {
    id: "golden-hour",
    title: "Golden Hour",
    dj: "DJ Mix",
    category: "DJ Mix",
    year: 2024,
    duration: "1h 56m",
    price: 320,
    description:
      "An ambitious producer gets one day to make the track that could change everything.",
    poster: asset("midnight"),
    accent: "#e2bd74",
  },
  {
    id: "the-last-mixtape",
    title: "The Last Mixtape",
    dj: "DJ Entertainment",
    category: "DJ Entertainment",
    year: 2021,
    duration: "1h 39m",
    price: 220,
    description:
      "A found mixtape becomes a map through old friendships, forgotten places, and a city that keeps moving.",
    poster: asset("velvet"),
    accent: "#bd7c72",
  },
];

const CATEGORIES = ["All movies", "DJ Afro", "DJ Sky", "DJ Classics", "DJ Fresh", "DJ Mix", "DJ Entertainment"];

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? "brand brand-compact" : "brand"}>
      <span className="brand-mark"><span>DJ</span></span>
      {!compact && <span className="brand-wordmark">MOVIES</span>}
    </div>
  );
}

function AuthPage({ onEnter }: { onEnter: () => void }) {
  const [mode, setMode] = useState<"signin" | "create">("signin");
  const [showPassword, setShowPassword] = useState(false);
  return (
    <main className="auth-page">
      <div className="auth-visual" style={{ backgroundImage: `url(${asset("hero")})` }}>
        <div className="auth-visual-wash" />
        <div className="auth-brand"><BrandMark /></div>
        <div className="auth-caption">
          <span className="eyebrow">A new kind of screening room</span>
          <h1>Stories with<br /><em>a pulse.</em></h1>
          <p>Own the films that move you. Stream them whenever the night feels right.</p>
        </div>
        <div className="auth-quote"><span className="quote-line" /> Curated for the way you listen.</div>
      </div>
      <section className="auth-panel">
        <div className="auth-panel-inner">
          <div className="mobile-brand"><BrandMark /></div>
          <div className="auth-heading">
            <span className="eyebrow">The DJ Movies club</span>
            <h2>{mode === "signin" ? "Welcome back." : "Start your collection."}</h2>
            <p>{mode === "signin" ? "Sign in to continue your story." : "Create an account and keep every favourite close."}</p>
          </div>
          <div className="auth-tabs">
            <button className={mode === "signin" ? "active" : ""} onClick={() => setMode("signin")}>Sign in</button>
            <button className={mode === "create" ? "active" : ""} onClick={() => setMode("create")}>Create account</button>
          </div>
          <form className="auth-form" onSubmit={(event) => { event.preventDefault(); onEnter(); }}>
            {mode === "create" && <label>Full name<input required placeholder="Your full name" /></label>}
            <label>Phone number<div className="phone-input"><span>+254</span><input required placeholder="7XX XXX XXX" /></div></label>
            <label>Password<div className="password-input"><input required type={showPassword ? "text" : "password"} placeholder="••••••••" /><button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? "Hide" : "Show"}</button></div></label>
            {mode === "create" && <label>Confirm password<input required type="password" placeholder="••••••••" /></label>}
            {mode === "signin" && <div className="form-row"><label className="remember"><input type="checkbox" defaultChecked /> <span>Remember me</span></label><button type="button" className="text-button">Forgot password?</button></div>}
            <button className="gold-button auth-submit" type="submit">{mode === "signin" ? "Sign in" : "Create account"}<ArrowRight size={16} /></button>
          </form>
          <div className="auth-footnote"><ShieldCheck size={15} /> Your account and purchases are protected with secure session controls.</div>
          <p className="auth-terms">By continuing, you agree to our <button className="text-button">Terms</button> and <button className="text-button">Privacy Policy</button>.</p>
        </div>
      </section>
    </main>
  );
}

function PosterCard({ movie, onSelect, size = "normal" }: { movie: Movie; onSelect: (movie: Movie) => void; size?: "normal" | "wide" }) {
  return (
    <button className={`poster-card ${size === "wide" ? "poster-wide" : ""}`} onClick={() => onSelect(movie)}>
      <div className="poster-art" style={{ backgroundImage: `url(${movie.poster})` }}>
        <div className="poster-shade" />
        {movie.owned && <span className="owned-badge"><Check size={12} /> Owned</span>}
        <span className="poster-play"><Play size={16} fill="currentColor" /></span>
        <div className="poster-copy"><span>{movie.dj}</span><strong>{movie.title}</strong></div>
      </div>
      <div className="poster-meta"><span>{movie.category}</span><span>{movie.year}</span></div>
    </button>
  );
}

function MetricCard({ label, value, detail, icon: Icon }: { label: string; value: string; detail: string; icon: typeof BarChart3 }) {
  return <div className="metric-card"><div className="metric-icon"><Icon size={16} /></div><span className="metric-label">{label}</span><strong>{value}</strong><small>{detail}</small></div>;
}

function Shell({ view, setView, onLogout, children, search, setSearch }: { view: View; setView: (view: View) => void; onLogout: () => void; children: React.ReactNode; search: string; setSearch: (value: string) => void }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const nav = [
    { id: "home" as View, label: "Home", icon: HomeIcon },
    { id: "browse" as View, label: "All movies", icon: Grid2X2 },
    { id: "library" as View, label: "My movies", icon: BookOpen },
    { id: "purchases" as View, label: "My purchases", icon: Ticket },
  ];
  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
      <div className="sidebar-top"><BrandMark /><button className="close-mobile" onClick={() => setMobileOpen(false)}><X size={18} /></button></div>
      <div className="sidebar-section"><span className="nav-kicker">Explore</span>{nav.map(item => <button key={item.id} className={`nav-item ${view === item.id ? "active" : ""}`} onClick={() => { setView(item.id); setMobileOpen(false); }}><item.icon size={17} /><span>{item.label}</span>{item.id === "library" && <span className="nav-count">2</span>}</button>)}</div>
      <div className="sidebar-section sidebar-lower"><span className="nav-kicker">Your space</span><button className={`nav-item ${view === "account" ? "active" : ""}`} onClick={() => setView("account")}><CircleUserRound size={17} /><span>My account</span></button><button className={`nav-item ${view === "admin" ? "active" : ""}`} onClick={() => setView("admin")}><LayoutDashboard size={17} /><span>Admin studio</span><span className="admin-dot" /></button></div>
      <div className="sidebar-bottom"><div className="upgrade-card"><Sparkles size={17} /><strong>Make it a movie night.</strong><span>Invite your circle to DJ Movies.</span><button>Explore plans <ArrowRight size={14} /></button></div><button className="nav-item logout" onClick={onLogout}><LogOut size={17} /><span>Sign out</span></button></div>
    </aside>
    <div className="main-frame">
      <header className="topbar"><button className="mobile-menu" onClick={() => setMobileOpen(true)}><Menu size={20} /></button><div className="search-wrap"><Search size={17} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search films, DJs, moods..." /><kbd>⌘ K</kbd></div><div className="topbar-actions"><button className="icon-button"><Bell size={18} /><span className="notification-dot" /></button><div className="avatar">AM</div><div className="top-user"><strong>Alex Mwangi</strong><span>Member since 2024</span></div><ChevronDown size={15} className="muted-icon" /></div></header>
      <main className="content-area">{children}</main>
    </div>
  </div>;
}

function HomeView({ onSelect, setView }: { onSelect: (movie: Movie) => void; setView: (view: View) => void }) {
  return <div className="page-stack">
    <section className="hero-card" style={{ backgroundImage: `url(${asset("hero")})` }}><div className="hero-overlay" /><div className="hero-content"><span className="eyebrow">Featured screening · DJ Afro</span><h1>Velvet<br /><em>Echo</em></h1><p>A lost love letter. A midnight frequency. One last song to bring it all back.</p><div className="hero-meta"><span>2024</span><i /> <span>1h 47m</span><i /> <span className="gold-text">Featured</span></div><div className="hero-actions"><button className="gold-button" onClick={() => onSelect(MOVIES[0])}><Play size={16} fill="currentColor" /> Watch trailer</button><button className="soft-button" onClick={() => onSelect(MOVIES[0])}>View details <ArrowRight size={15} /></button></div></div><div className="hero-number">01 <span>/ 04</span></div><div className="hero-progress"><span /></div></section>
    <section className="section-block"><div className="section-heading"><div><span className="eyebrow">Selected for you</span><h2>Keep watching</h2></div><button className="link-button" onClick={() => setView("library")}>See your library <ArrowRight size={15} /></button></div><div className="continue-row">{MOVIES.filter(movie => movie.owned).map(movie => <button className="continue-card" key={movie.id} onClick={() => onSelect(movie)}><div className="continue-art" style={{ backgroundImage: `url(${movie.poster})` }}><span className="continue-play"><Play size={15} fill="currentColor" /></span><span className="progress-line"><i /></span></div><div><strong>{movie.title}</strong><span>Continue watching · 42 min left</span></div><MoreHorizontal size={16} className="muted-icon" /></button>)}</div></section>
    <section className="section-block"><div className="section-heading"><div><span className="eyebrow">The latest cuts</span><h2>New on DJ Movies</h2></div><button className="link-button" onClick={() => setView("browse")}>Browse all <ArrowRight size={15} /></button></div><div className="poster-grid">{MOVIES.slice(0, 4).map(movie => <PosterCard movie={movie} key={movie.id} onSelect={onSelect} />)}</div></section>
    <section className="section-block category-section"><div className="section-heading"><div><span className="eyebrow">Curated by sound</span><h2>Browse by DJ</h2></div></div><div className="category-grid">{CATEGORIES.slice(1).map((category, index) => <button key={category} className="category-card" onClick={() => setView("browse")}><span className="category-index">0{index + 1}</span><span className="category-name">{category.replace("DJ ", "")}</span><span className="category-label">DJ {category.replace("DJ ", "")}</span><ArrowUpRight /></button>)}</div></section>
  </div>;
}

function BrowseView({ onSelect, search }: { onSelect: (movie: Movie) => void; search: string }) {
  const [category, setCategory] = useState("All movies");
  const [filtersOpen, setFiltersOpen] = useState(true);
  const filtered = useMemo(() => MOVIES.filter(movie => (category === "All movies" || movie.category === category) && (!search || [movie.title, movie.dj, movie.category, movie.description].join(" ").toLowerCase().includes(search.toLowerCase()))), [category, search]);
  return <div className="page-stack"><div className="page-title-row"><div><span className="eyebrow">The full collection</span><h1>All movies</h1><p>Find something with the right rhythm.</p></div><button className="filter-button" type="button" aria-expanded={filtersOpen} aria-controls="browse-filters" onClick={() => setFiltersOpen(open => !open)}><SlidersHorizontal size={15} /> {filtersOpen ? "Hide filters" : "Filters"} <ChevronDown size={14} /></button></div>{filtersOpen && <div id="browse-filters" className="filter-row">{CATEGORIES.map(item => <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item}</button>)}</div>}{search && <div className="search-result-note"><Search size={15} /> Showing results for <strong>“{search}”</strong></div>}<div className="poster-grid browse-grid">{filtered.map(movie => <PosterCard movie={movie} key={movie.id} onSelect={onSelect} />)}</div>{filtered.length === 0 && <div className="empty-state"><Film size={28} /><h3>No films found</h3><p>Try a different title, DJ, or keyword.</p></div>}</div>;
}

function LibraryView({ onSelect }: { onSelect: (movie: Movie) => void }) {
  const owned = MOVIES.filter(movie => movie.owned);
  return <div className="page-stack"><div className="page-title-row"><div><span className="eyebrow">Your collection</span><h1>My movies</h1><p>Everything you own, ready when you are.</p></div><div className="library-count"><strong>02</strong><span>titles owned</span></div></div><div className="library-table"><div className="library-table-head"><span>Title</span><span>Added</span><span>Progress</span><span>Actions</span></div>{owned.map((movie, index) => <div className="library-row" key={movie.id}><div className="library-title"><div className="mini-poster" style={{ backgroundImage: `url(${movie.poster})` }} /><div><strong>{movie.title}</strong><span>{movie.dj} · {movie.duration}</span></div></div><span className="table-muted">{index === 0 ? "12 Oct 2024" : "03 Sep 2024"}</span><div className="watch-progress"><span>{index === 0 ? "62% watched" : "Not started"}</span>{index === 0 && <i><b /></i>}</div><div className="row-actions"><button className="round-action gold" onClick={() => onSelect(movie)}><Play size={14} fill="currentColor" /></button><button className="round-action"><Download size={14} /></button></div></div>)}</div></div>;
}

function PurchasesView() {
  return <div className="page-stack"><div className="page-title-row"><div><span className="eyebrow">Receipts & access</span><h1>My purchases</h1><p>Every screening you have unlocked.</p></div><button className="soft-button"><Download size={15} /> Export history</button></div><div className="purchase-summary"><MetricCard label="Total spent" value="KSh 630" detail="Across 2 titles" icon={Ticket} /><MetricCard label="Movies owned" value="02" detail="Lifetime access" icon={BookOpen} /><MetricCard label="Last purchase" value="12 Oct" detail="Velvet Echo" icon={Clock3} /></div><div className="purchase-list">{MOVIES.filter(movie => movie.owned).map(movie => <div className="purchase-item" key={movie.id}><div className="mini-poster large" style={{ backgroundImage: `url(${movie.poster})` }} /><div className="purchase-main"><div><strong>{movie.title}</strong><span>Purchased 12 Oct 2024 · M-Pesa</span></div><span className="status-pill"><Check size={12} /> Paid</span></div><div className="purchase-price">KSh {movie.price.toLocaleString()}</div><button className="more-button"><MoreHorizontal size={17} /></button></div>)}</div></div>;
}

function AccountView({ onAdmin }: { onAdmin: () => void }) {
  return <div className="page-stack account-page"><div className="page-title-row"><div><span className="eyebrow">Your account</span><h1>My account</h1><p>Manage your profile and preferences.</p></div></div><div className="account-grid"><section className="settings-card profile-card"><div className="profile-header"><div className="profile-avatar">AM</div><div><strong>Alex Mwangi</strong><span>alex.mwangi@example.com</span></div><button className="soft-button small">Edit profile</button></div><div className="settings-divider" /><div className="settings-list"><div><span>Phone number</span><strong>+254 712 345 678</strong></div><div><span>Member since</span><strong>September 2024</strong></div><div><span>Password</span><strong>••••••••••</strong></div></div></section><section className="settings-card"><div className="settings-card-head"><div><span className="eyebrow">Preferences</span><h3>How you watch</h3></div><Settings2 size={18} className="muted-icon" /></div><div className="pref-row"><div><strong>Autoplay next episode</strong><span>Play the next title automatically</span></div><button className="toggle active"><i /></button></div><div className="pref-row"><div><strong>Video quality</strong><span>Best available</span></div><ChevronDown size={15} className="muted-icon" /></div><div className="pref-row"><div><strong>Notifications</strong><span>New releases and recommendations</span></div><button className="toggle"><i /></button></div></section></div><button className="admin-link" onClick={onAdmin}><ShieldCheck size={17} /><span><strong>Admin access</strong><small>Manage your DJ Movies studio</small></span><ArrowRight size={16} /></button></div>;
}

function AdminView() {
  const [tab, setTab] = useState("Overview");
  const tabs = ["Overview", "Movies", "DJ categories", "Customers", "Transactions"];
  return <div className="page-stack admin-page"><div className="admin-header"><div><span className="eyebrow">DJ Movies studio</span><h1>Good evening, Alex.</h1><p>Here is what is happening across your screening room.</p></div><button className="gold-button"><Upload size={15} /> Upload movie</button></div><div className="admin-tabs">{tabs.map(item => <button className={tab === item ? "active" : ""} key={item} onClick={() => setTab(item)}>{item}</button>)}</div>{tab === "Overview" && <><div className="metric-grid"><MetricCard label="Revenue this month" value="KSh 84,650" detail="↑ 18.4% vs last month" icon={BarChart3} /><MetricCard label="Movie sales" value="284" detail="↑ 12.8% this month" icon={Ticket} /><MetricCard label="Active customers" value="1,842" detail="↑ 6.2% this month" icon={Users} /><MetricCard label="Published titles" value="48" detail="6 drafts in review" icon={Film} /></div><div className="admin-panels"><section className="admin-panel sales-panel"><div className="panel-heading"><div><span className="eyebrow">Sales performance</span><h3>Revenue overview</h3></div><button className="period-button">Last 30 days <ChevronDown size={13} /></button></div><div className="chart"><div className="chart-y"><span>100k</span><span>75k</span><span>50k</span><span>25k</span><span>0</span></div><div className="chart-main"><div className="chart-grid"><i /><i /><i /><i /><i /></div><svg viewBox="0 0 700 220" preserveAspectRatio="none" className="chart-line"><defs><linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#d7b56d" stopOpacity=".28" /><stop offset="100%" stopColor="#d7b56d" stopOpacity="0" /></linearGradient></defs><path d="M0 185 C45 170 55 110 105 128 S160 148 195 95 S252 142 292 105 S350 74 388 92 S450 45 492 74 S548 103 578 55 S640 72 700 25 L700 220 L0 220 Z" fill="url(#chartFill)" /><path d="M0 185 C45 170 55 110 105 128 S160 148 195 95 S252 142 292 105 S350 74 388 92 S450 45 492 74 S548 103 578 55 S640 72 700 25" fill="none" stroke="#d7b56d" strokeWidth="3" /></svg><div className="chart-x"><span>Oct 20</span><span>Oct 27</span><span>Nov 03</span><span>Nov 10</span><span>Nov 17</span></div></div></div></section><section className="admin-panel activity-panel"><div className="panel-heading"><div><span className="eyebrow">Most popular</span><h3>Top titles</h3></div><button className="link-button">View report <ArrowRight size={14} /></button></div>{MOVIES.slice(0, 4).map((movie, index) => <div className="top-title" key={movie.id}><span className="rank">0{index + 1}</span><div className="mini-poster" style={{ backgroundImage: `url(${movie.poster})` }} /><div className="top-title-copy"><strong>{movie.title}</strong><span>{movie.dj}</span></div><strong className="top-sales">{[86, 64, 51, 38][index]} sales</strong></div>)}</section></div></>}{tab !== "Overview" && <div className="admin-placeholder"><div className="placeholder-icon"><Film size={22} /></div><span className="eyebrow">{tab}</span><h2>{tab} workspace</h2><p>Manage your {tab.toLowerCase()} here. Uploads, publishing, entitlements, and reporting are ready to connect to the server data layer.</p><button className="gold-button"><Plus size={15} /> Add {tab === "Movies" ? "movie" : tab === "DJ categories" ? "category" : "record"}</button></div>}</div>;
}

function MovieDetail({ movie, onClose, onBuy }: { movie: Movie; onClose: () => void; onBuy: (movie: Movie) => void }) {
  return <div className="detail-overlay"><div className="detail-drawer"><button className="detail-close" onClick={onClose}><X size={18} /></button><div className="detail-art" style={{ backgroundImage: `url(${movie.poster})` }}><div className="detail-art-shade" /><span className="detail-art-label">DJ MOVIES ORIGINAL</span><button className="trailer-button"><Play size={18} fill="currentColor" /> Watch trailer</button></div><div className="detail-body"><span className="eyebrow">{movie.dj} · {movie.category}</span><h1>{movie.title}</h1><div className="detail-meta"><span>{movie.year}</span><i /><span>{movie.duration}</span><i /><span className="gold-text">4K available</span></div><p>{movie.description}</p><div className="detail-actions">{movie.owned ? <button className="gold-button" onClick={() => onBuy(movie)}><Play size={16} fill="currentColor" /> Watch now</button> : <button className="gold-button" onClick={() => onBuy(movie)}><Ticket size={16} /> Buy movie · KSh {movie.price.toLocaleString()}</button>}<button className="round-action"><Heart size={16} /></button><button className="round-action"><MoreHorizontal size={16} /></button></div>{movie.owned ? <div className="access-note"><Check size={16} /><div><strong>You own this movie</strong><span>Watch online or download for offline viewing.</span></div><Download size={17} className="muted-icon" /></div> : <div className="access-note"><ShieldCheck size={16} /><div><strong>One purchase. Unlimited access.</strong><span>Secure payment unlocks both streaming and downloads.</span></div></div>}<div className="detail-facts"><div><span>Language</span><strong>English</strong></div><div><span>Director</span><strong>DJ Movies Studio</strong></div><div><span>Release</span><strong>{movie.year}</strong></div></div></div></div></div>;
}

function PurchaseModal({ movie, onClose, onComplete }: { movie: Movie; onClose: () => void; onComplete: () => void }) {
  const [method, setMethod] = useState("M-Pesa");
  return <div className="modal-backdrop"><div className="purchase-modal"><button className="detail-close" onClick={onClose}><X size={18} /></button><span className="eyebrow">Secure checkout</span><h2>Own {movie.title}.</h2><p className="modal-intro">One payment unlocks the full film online and offline.</p><div className="checkout-movie"><div className="mini-poster large" style={{ backgroundImage: `url(${movie.poster})` }} /><div><strong>{movie.title}</strong><span>{movie.dj} · Lifetime access</span></div><strong className="checkout-price">KSh {movie.price.toLocaleString()}</strong></div><span className="payment-label">Choose payment method</span><div className="payment-methods"><button className={method === "M-Pesa" ? "selected" : ""} onClick={() => setMethod("M-Pesa")}><span className="mpesa-logo">M</span><span><strong>M-Pesa</strong><small>Instant mobile payment</small></span>{method === "M-Pesa" && <Check size={16} />}</button><button className={method === "Card" ? "selected" : ""} onClick={() => setMethod("Card")}><span className="card-logo">▰</span><span><strong>Card</strong><small>Visa or Mastercard</small></span>{method === "Card" && <Check size={16} />}</button></div><button className="gold-button checkout-button" onClick={onComplete}>Pay KSh {movie.price.toLocaleString()} <ArrowRight size={16} /></button><div className="secure-copy"><ShieldCheck size={14} /> Payment verified server-side before access is granted.</div></div></div>;
}

export default function App() {
  const [authenticated, setAuthenticated] = useState(() => localStorage.getItem("djmovies-auth") === "true");
  const [view, setView] = useState<View>("home");
  const [search, setSearch] = useState("");
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [buyMovie, setBuyMovie] = useState<Movie | null>(null);
  const [toast, setToast] = useState("");
  const enter = () => { localStorage.setItem("djmovies-auth", "true"); setAuthenticated(true); };
  const logout = () => { localStorage.removeItem("djmovies-auth"); setAuthenticated(false); setView("home"); };
  const handleBuy = (movie: Movie) => movie.owned ? setToast("Playback ready — secure stream unlocked.") : setBuyMovie(movie);
  const completePurchase = () => { setBuyMovie(null); setSelectedMovie(null); setToast("Payment received. Velvet Echo is now in your library."); };
  if (!authenticated) return <AuthPage onEnter={enter} />;
  return <Shell view={view} setView={setView} onLogout={logout} search={search} setSearch={setSearch}>
    {view === "home" && <HomeView onSelect={setSelectedMovie} setView={setView} />}
    {view === "browse" && <BrowseView onSelect={setSelectedMovie} search={search} />}
    {view === "library" && <LibraryView onSelect={setSelectedMovie} />}
    {view === "purchases" && <PurchasesView />}
    {view === "account" && <AccountView onAdmin={() => setView("admin")} />}
    {view === "admin" && <AdminView />}
    <footer className="site-footer"><span>DJ MOVIES © 2024</span><span>Independent cinema, curated by sound.</span><span>Need help? <button>Support</button></span></footer>
    {selectedMovie && <MovieDetail movie={selectedMovie} onClose={() => setSelectedMovie(null)} onBuy={handleBuy} />}
    {buyMovie && <PurchaseModal movie={buyMovie} onClose={() => setBuyMovie(null)} onComplete={completePurchase} />}
    {toast && <div className="toast"><Check size={15} /> {toast}<button onClick={() => setToast("")}><X size={13} /></button></div>}
  </Shell>;
}
