import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { NAV_LINKS } from '../data/site';
import { useDomains } from '../context/DomainContext';
import { getDomainSlug } from '../data/domains';
import Logo from './ui/Logo';
import AnnouncementBar from './AnnouncementBar';
import {
  ChevronDown, Menu, X,
  LayoutDashboard, LogOut, Code2, GraduationCap, FolderGit2, FolderOpen,
  Search, ArrowRight, Heart,
} from 'lucide-react';
const SERVICES = [
  {
    to: '/services/s3-development',
    label: 'S3 Development',
    note: 'Web, software, mobile & cloud solutions',
    icon: Code2,
    color: 'bg-blue-50 text-blue-600',
  },
  {
    to: '/services/s3-project-assistance',
    label: 'S3 Project Assistance',
    note: 'IEEE guidance, base papers & execution',
    icon: FolderGit2,
    color: 'bg-accent-50 text-accent-600',
  },
  {
    to: '/academy',
    label: 'S3 Academy',
    note: 'Job-oriented training & project courses',
    icon: GraduationCap,
    color: 'bg-emerald-50 text-emerald-600',
  },
  {
    to: '/projects',
    label: 'Final Year Projects',
    note: 'Browse the full IEEE project catalogue',
    icon: FolderOpen,
    color: 'bg-blue-50 text-blue-600',
  },
];
const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { count: wishlistCount } = useWishlist();
  const { domains } = useDomains();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [mobileSection, setMobileSection] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const closeMenus = () => {
    setMobileMenuOpen(false);
    setOpenDropdown(null);
    setMobileSection(null);
  };
  const handleSearchSubmit = (event) => {
    event.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/projects?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
      closeMenus();
    }
  };
  const isActive = (path) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);
  const serviceActive = location.pathname.startsWith('/services') || location.pathname === '/academy';
  const DropdownLink = ({ item }) => {
    const Icon = item.icon;
    return (
      <Link
        to={item.to}
        onClick={closeMenus}
        className="flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-slate-50"
      >
        <span className={`mt-0.5 rounded-lg p-2 ${item.color}`}>
          <Icon className="h-4 w-4" />
        </span>
        <span>
          <span className="block text-sm font-bold text-brand-900">{item.label}</span>
          <span className="block text-[11px] text-slate-500">{item.note}</span>
        </span>
      </Link>
    );
  };
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-md font-sans">
      {/* Dynamic announcement / scrolling text bar */}
      <AnnouncementBar />
      {/* Main navigation */}
      <div className="container-page">
        <div className="flex h-[74px] items-center justify-between gap-4">
          <Link to="/" onClick={closeMenus} className="flex shrink-0 items-center" aria-label="S3-PRZ home">
            <Logo height={46} />
          </Link>
          {/* Desktop links */}
          <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Main navigation">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.to);
              if (link.label === 'Services') {
                return (
                  <div
                    key={link.to}
                    className="relative"
                    onMouseEnter={() => setOpenDropdown('services')}
                    onMouseLeave={() => setOpenDropdown(null)}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenDropdown(openDropdown === 'services' ? null : 'services')}
                      className={`flex items-center gap-1 rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors ${
                        serviceActive ? 'bg-accent-50 text-accent-700' : 'text-brand-700 hover:bg-slate-50 hover:text-accent-600'
                      }`}
                    >
                      Services <ChevronDown className={`h-3.5 w-3.5 transition-transform ${openDropdown === 'services' ? 'rotate-180' : ''}`} />
                    </button>
                    {openDropdown === 'services' && (
                      <div className="absolute left-0 top-full z-50 w-[19rem] rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl animate-fadeIn">
                        <Link to="/services" onClick={closeMenus} className="mb-1 flex items-center justify-between rounded-xl bg-brand-900 px-3 py-2.5 text-xs font-bold text-white hover:bg-brand-800">
                          All services <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                        {SERVICES.map((item) => <DropdownLink key={item.to} item={item} />)}
                      </div>
                    )}
                  </div>
                );
              }
              if (link.label === 'Projects') {
                return (
                  <div
                    key={link.to}
                    className="relative"
                    onMouseEnter={() => setOpenDropdown('projects')}
                    onMouseLeave={() => setOpenDropdown(null)}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenDropdown(openDropdown === 'projects' ? null : 'projects')}
                      className={`flex items-center gap-1 rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors ${
                        active ? 'bg-accent-50 text-accent-700' : 'text-brand-700 hover:bg-slate-50 hover:text-accent-600'
                      }`}
                    >
                      Projects <ChevronDown className={`h-3.5 w-3.5 transition-transform ${openDropdown === 'projects' ? 'rotate-180' : ''}`} />
                    </button>
                    {openDropdown === 'projects' && (
                      <div className="absolute left-0 top-full z-50 w-[19rem] rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl animate-fadeIn">
                        <Link to="/projects" onClick={closeMenus} className="mb-1 flex items-center justify-between rounded-xl bg-brand-900 px-3 py-2.5 text-xs font-bold text-white hover:bg-brand-800">
                          Browse all projects <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                        <div className="max-h-64 overflow-y-auto">
                          {domains.map((domain) => (
                            <Link
                              key={domain.id}
                              to={`/projects?domain=${getDomainSlug(domain)}`}
                              onClick={closeMenus}
                              className="block rounded-lg px-3 py-2 text-xs font-semibold text-brand-700 transition-colors hover:bg-accent-50 hover:text-accent-700"
                            >
                              {domain.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              }
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={closeMenus}
                  className={`rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors ${
                    active ? 'bg-accent-50 text-accent-700' : 'text-brand-700 hover:bg-slate-50 hover:text-accent-600'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
          {/* Search + auth actions */}
          <div className="hidden items-center gap-2 xl:flex">
            <form onSubmit={handleSearchSubmit} className="relative w-48 2xl:w-60">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search projects..."
                aria-label="Search projects"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs focus:border-accent-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-accent-500/20"
              />
            </form>
            {isAuthenticated ? (
              <Link
                to="/student/wishlist"
                onClick={closeMenus}
                title="My Wishlist"
                aria-label={`My Wishlist (${wishlistCount} saved ${wishlistCount === 1 ? 'project' : 'projects'})`}
                className={`relative rounded-lg p-2 transition-colors ${
                  isActive('/student/wishlist')
                    ? 'bg-accent-50 text-accent-700'
                    : 'text-slate-500 hover:bg-rose-50 hover:text-rose-600'
                }`}
              >
                <Heart className="h-4 w-4" />
                {wishlistCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-500 px-1 text-[9px] font-black text-white shadow">
                    {wishlistCount > 99 ? '99+' : wishlistCount}
                  </span>
                )}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => { navigate('/login', { state: { from: location } }); closeMenus(); }}
                title="Log in to save projects"
                aria-label="Log in to view your wishlist"
                className="relative rounded-lg p-2 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
              >
                <Heart className="h-4 w-4" />
              </button>
            )}
            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <Link to="/student/dashboard" onClick={closeMenus} className="btn-outline !px-3 !py-2 text-xs">
                  <LayoutDashboard className="h-4 w-4" /> Dashboard
                </Link>
                <button type="button" onClick={() => { logout(); closeMenus(); }} title="Sign out" className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600">
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link to="/login" onClick={closeMenus} className="btn-primary !px-4 !py-2 text-xs">
                Student Login
              </Link>
            )}
          </div>
          {/* Mobile toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="rounded-lg p-2 text-brand-800 hover:bg-slate-100 xl:hidden"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>
      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="max-h-[calc(100vh-74px)] overflow-y-auto border-t border-slate-200 bg-white px-4 pb-8 pt-4 xl:hidden animate-fadeIn">
          <form onSubmit={handleSearchSubmit} className="relative mb-4">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search projects, titles, technology..."
              className="input pl-9"
            />
          </form>
          <nav className="space-y-1">
            {NAV_LINKS.map((link) => {
              if (link.label === 'Services' || link.label === 'Projects') {
                const subItems = link.label === 'Services'
                  ? SERVICES
                  : domains.map((domain) => ({
                    id: domain.id,
                    to: `/projects?domain=${getDomainSlug(domain)}`,
                    label: domain.name,
                  }));
                return (
                  <div key={link.to}>
                    <button
                      type="button"
                      onClick={() => setMobileSection(mobileSection === link.label ? null : link.label)}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-bold text-brand-800 hover:bg-slate-50"
                    >
                      {link.label}
                      <ChevronDown className={`h-4 w-4 transition-transform ${mobileSection === link.label ? 'rotate-180' : ''}`} />
                    </button>
                    {mobileSection === link.label && (
                      <div className="mb-2 ml-3 space-y-1 border-l-2 border-accent-200 pl-3">
                        <Link to={link.to} onClick={closeMenus} className="block rounded-md px-2 py-2 text-xs font-bold text-accent-700">
                          View all {link.label.toLowerCase()}
                        </Link>
                        {subItems.map((item) => (
                          <Link
                            key={item.id || item.to}
                            to={item.to || `/projects?domain=${item.id}`}
                            onClick={closeMenus}
                            className="block rounded-md px-2 py-1.5 text-xs text-slate-600 hover:bg-accent-50"
                          >
                            {item.label || item.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={closeMenus}
                  className={`block rounded-lg px-3 py-2.5 text-sm font-bold ${
                    isActive(link.to) ? 'bg-accent-50 text-accent-700' : 'text-brand-800 hover:bg-slate-50'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-5 space-y-2 border-t border-slate-100 pt-5">
            {isAuthenticated ? (
              <>
                <p className="px-3 text-[11px] text-slate-500">Signed in as <strong className="text-brand-800">{user?.name}</strong></p>
                <Link to="/student/wishlist" onClick={closeMenus} className="btn-outline w-full !py-2.5 text-xs">
                  <span className="relative inline-flex">
                    <Heart className="h-4 w-4 text-rose-500" />
                    {wishlistCount > 0 && (
                      <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-500 px-1 text-[9px] font-black text-white">
                        {wishlistCount > 99 ? '99+' : wishlistCount}
                      </span>
                    )}
                  </span>
                  My Wishlist ({wishlistCount})
                </Link>
                <Link to="/student/dashboard" onClick={closeMenus} className="btn-dark w-full !py-2.5 text-xs">
                  <LayoutDashboard className="h-4 w-4" /> Student Dashboard
                </Link>
                <button type="button" onClick={() => { logout(); closeMenus(); }} className="w-full py-2 text-xs font-bold text-red-600">
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={closeMenus} className="btn-primary w-full !py-2.5 text-xs">Student Login</Link>
                <Link to="/register" onClick={closeMenus} className="btn-outline w-full !py-2.5 text-xs">Create Student Account</Link>
                <button
                  type="button"
                  onClick={() => { navigate('/login', { state: { from: location } }); closeMenus(); }}
                  className="flex w-full items-center justify-center gap-1.5 py-2 text-xs font-bold text-slate-500 hover:text-rose-600"
                >
                  <Heart className="h-4 w-4" /> Log in to save projects
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
export default Navbar;
