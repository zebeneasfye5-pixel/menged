import React, { useState } from 'react';
import {
  Activity,
  Truck,
  Users,
  ShieldAlert,
  Clock,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  Search,
  Navigation,
  FileCheck2,
  PhoneCall,
  Volume2,
  Ticket,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Lock,
  LogIn,
  Layers,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { Language, QueueTurn, SafetyReport, TransportRoute, Vehicle } from '../types';
import { translations } from '../data/translations';
import { speakText } from '../utils/audio';

interface DashboardOverviewProps {
  vehicles: Vehicle[];
  queues: QueueTurn[];
  reports: SafetyReport[];
  routes?: TransportRoute[];
  currentLang: Language;
  onNavigateTab: (tab: string) => void;
  audioAlertsEnabled: boolean;
  activeRole?: 'user' | 'inspector';
  onRoleChange?: (role: 'user' | 'inspector') => void;
  onOpenShareModal?: () => void;
  onOpenContractModal?: () => void;
  cloudUser?: FirebaseUser | null;
  isAuthorizedAdmin?: boolean;
  onCloudSignIn?: () => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  vehicles,
  queues,
  reports,
  routes = [],
  currentLang,
  onNavigateTab,
  audioAlertsEnabled,
  activeRole = 'user',
  onRoleChange,
  onOpenContractModal,
  cloudUser = null,
  isAuthorizedAdmin = false,
  onCloudSignIn,
}) => {
  const t = translations[currentLang];
  const [internalRole, setInternalRole] = useState<'user' | 'inspector'>(activeRole);
  const [showInspectorAuthNotice, setShowInspectorAuthNotice] = useState<boolean>(false);
  const [showBehindDashboard, setShowBehindDashboard] = useState<boolean>(false);

  const canAccessInspector = Boolean(cloudUser && isAuthorizedAdmin);
  const requestedRole = onRoleChange ? activeRole : internalRole;
  const currentRole: 'user' | 'inspector' =
    requestedRole === 'inspector' && canAccessInspector ? 'inspector' : 'user';

  const setRole = (role: 'user' | 'inspector') => {
    if (role === 'inspector' && !canAccessInspector) {
      setShowInspectorAuthNotice(true);
      if (onRoleChange) {
        onRoleChange('inspector');
      }
      return;
    }
    setShowInspectorAuthNotice(false);
    setInternalRole(role);
    if (onRoleChange) onRoleChange(role);
  };

  // Passenger Journey Finder State (unrestricted origin & destination)
  const [searchOrigin, setSearchOrigin] = useState<string>('');
  const [searchDestination, setSearchDestination] = useState<string>('');
  const [searchResult, setSearchResult] = useState<{
    found: boolean;
    route?: string;
    fare?: number;
    distance?: string;
    availableVehicles?: number;
  } | null>(null);

  const handleSearchJourney = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchOrigin.trim() && !searchDestination.trim()) return;

    const origLower = searchOrigin.trim().toLowerCase();
    const destLower = searchDestination.trim().toLowerCase();

    const matchingRoute = routes.find((r) => {
      const rOrig = r.origin.toLowerCase();
      const rDest = r.destination.toLowerCase();
      const origMatch = !origLower || rOrig.includes(origLower) || origLower.includes(rOrig);
      const destMatch = !destLower || rDest.includes(destLower) || destLower.includes(rDest);
      return origMatch && destMatch;
    });

    const matchingQueues = queues.filter(
      (q) =>
        (!origLower || q.routeName.toLowerCase().includes(origLower)) &&
        (!destLower || q.routeName.toLowerCase().includes(destLower))
    );

    const matchingVehicles = vehicles.filter(
      (v) =>
        (v.status === 'in_queue' || v.status === 'on_route') &&
        (!origLower || (v.origin ?? '').toLowerCase().includes(origLower)) &&
        (!destLower || (v.destination ?? '').toLowerCase().includes(destLower))
    );

    const activeVehiclesTotal = vehicles.filter(
      (v) => v.status === 'in_queue' || v.status === 'on_route'
    ).length;

    const routeLabel = matchingRoute
      ? `${matchingRoute.origin} ➔ ${matchingRoute.destination}`
      : `${searchOrigin.trim() || 'መነሻ'} ➔ ${searchDestination.trim() || 'መድረሻ'}`;

    const fareAmount = matchingRoute
      ? matchingRoute.standardTariffBirr
      : matchingQueues[0]?.tariffPerSeat || 180;
    const distanceLabel = matchingRoute ? `${matchingRoute.distanceKm} ኪ.ሜ` : 'ክፍት መስመር';
    const availableCount =
      matchingQueues.length > 0 || matchingVehicles.length > 0
        ? Math.max(matchingQueues.length, matchingVehicles.length)
        : Math.max(1, activeVehiclesTotal);

    setSearchResult({
      found: true,
      route: routeLabel,
      fare: fareAmount,
      distance: distanceLabel,
      availableVehicles: availableCount,
    });

    if (audioAlertsEnabled) {
      speakText(`${routeLabel} የጉዞ መስመር ተገኝቷል`, 'am');
    }
  };

  // Metrics calculations
  const onRouteCount = vehicles.filter((v) => v.status === 'on_route').length;
  const inQueueCount = vehicles.filter((v) => v.status === 'in_queue').length;
  const overspeedCount = vehicles.filter((v) => v.currentSpeed > v.speedLimit).length;
  const criticalReports = reports.filter(
    (r) => r.status === 'pending' || r.status === 'under_investigation'
  ).length;
  const todayPassengers = queues.reduce((acc, q) => acc + q.bookedSeats, 0) + 1420;

  return (
    <div className="space-y-6">
      {/* Clean Left-Aligned Role Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-900 rounded-xl border border-slate-800 w-full sm:w-auto">
          <button
            onClick={() => setRole('user')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
              currentRole === 'user'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>የተጠቃሚና መንገደኛ ዳሽቦርድ (Passenger/Citizen)</span>
          </button>

          <button
            onClick={() => setRole('inspector')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
              currentRole === 'inspector'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            {canAccessInspector ? (
              <ShieldAlert className="w-4 h-4 shrink-0" />
            ) : (
              <Lock className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <span>የተቆጣጣሪና ባለስልጣን ዳሽቦርድ (Inspector/Command)</span>
          </button>
        </div>

        {/* Toggle for Detailed Operational Data stored behind the Dashboard */}
        <button
          onClick={() => setShowBehindDashboard((prev) => !prev)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Layers className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            {showBehindDashboard
              ? 'ዝርዝር መረጃዎችን ደብቅ'
              : 'ከዳሽቦርድ በስተጀርባ ያሉ መረጃዎች'}
          </span>
          {showBehindDashboard ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>
      </div>

      {/* Authorized Inspector Sign-In Prompt */}
      {showInspectorAuthNotice && !canAccessInspector && (
        <div className="bg-slate-900 border border-cyan-500/40 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-cyan-500/15 text-cyan-400 rounded-xl shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div className="space-y-0.5">
              <p className="font-bold text-white">
                የተቆጣጣሪና ባለስልጣን መቆጣጠሪያ ክፍል ፍቃድ ይፈልጋል
              </p>
              <p className="text-slate-300">
                {cloudUser
                  ? `የገቡበት አካውንት (${cloudUser.email}) የተፈቀደለት የባለስልጣን ተቆጣጣሪ አይደለም። በተፈቀደ የGoogle አካውንት ይግቡ።`
                  : 'የትራንስፖርት ባለስልጣን ተቆጣጣሪ መቆጣጠሪያዎችን ለመክፈት በተፈቀደ የGoogle አካውንት ይግቡ።'}
              </p>
            </div>
          </div>
          {onCloudSignIn && (
            <button
              onClick={onCloudSignIn}
              className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl flex items-center gap-2 shrink-0 whitespace-nowrap"
            >
              <LogIn className="w-4 h-4" />
              <span>በGoogle ግባ (Authorized Inspector)</span>
            </button>
          )}
        </div>
      )}

      {/* =========================================================================
          VIEW 1: CLEAN FRONT CITIZEN DASHBOARD (ፊት ለፊቱ ጽድት ያለ ገጽ)
         ========================================================================= */}
      {currentRole === 'user' && (
        <div className="space-y-6">
          {/* Clean, Spacious Welcome Header */}
          <section className="rounded-2xl bg-slate-900 border border-slate-800 p-6 sm:p-8 space-y-6">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-medium text-emerald-400">
                የመንገድ እና ትራንስፖርት ባለስልጣን · Citizen Portal
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight text-balance">
                የትራንስፖርት ጉዞዎን ያቅዱ፣ ተራና ቲኬት ይከታተሉ
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                ከባጃጅ እስከ አገር አቋራጭ አውቶቡስ ያሉ ተሽከርካሪዎችን መነሻና መዳረሻ በየትኛውም ቦታ ይፈልጉ::
              </p>
            </div>

            {/* Clean Primary Trip & Tariff Search Bar */}
            <form
              onSubmit={handleSearchJourney}
              className="pt-4 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-3"
            >
              <div className="sm:col-span-4">
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                  መነሻ ቦታ (Origin)
                </label>
                <input
                  type="text"
                  value={searchOrigin}
                  onChange={(e) => setSearchOrigin(e.target.value)}
                  placeholder="ምሳሌ፡ አዲስ አበባ / መርካቶ / ጎጃም..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                  መድረሻ ቦታ (Destination)
                </label>
                <input
                  type="text"
                  value={searchDestination}
                  onChange={(e) => setSearchDestination(e.target.value)}
                  placeholder="ምሳሌ፡ ሀዋሳ / ባህር ዳር / ጅማ / ኬላ..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="sm:col-span-4 flex items-end">
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Search className="w-4 h-4 shrink-0" />
                  <span>ተሽከርካሪና ታሪፍ ፈልግ</span>
                </button>
              </div>
            </form>

            {/* Search Result (shown only after searching) */}
            {searchResult && (
              <div className="p-4 bg-slate-950 border border-emerald-500/40 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-sm text-emerald-300">{searchResult.route}</span>
                    <span className="text-slate-500">·</span>
                    <span className="text-slate-400 font-mono tabular-nums">{searchResult.distance}</span>
                  </div>
                  <p className="text-xs text-slate-300">
                    ህጋዊ የትራንስፖርት ታሪፍ፡{' '}
                    <strong className="text-amber-400 font-mono tabular-nums text-sm">
                      {searchResult.fare} ብር
                    </strong>{' '}
                    · በቅርብ የሚገኙ ተሽከርካሪዎች፡{' '}
                    <strong className="text-white font-mono tabular-nums">
                      {searchResult.availableVehicles}
                    </strong>
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => onNavigateTab('paymentsSettlements')}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Ticket className="w-3.5 h-3.5" />
                    <span>የቲኬት ክፍያ ፈጽም</span>
                  </button>
                  <button
                    onClick={() => onNavigateTab('liveTracking')}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold border border-slate-700 whitespace-nowrap"
                  >
                    በካርታ እይ ➔
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Clean Quick Service Strip (4 quiet direct entry points) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              onClick={() => onNavigateTab('liveTracking')}
              className="text-left p-4 bg-slate-900 hover:bg-slate-800/80 border border-slate-800 rounded-2xl transition-colors group"
            >
              <Navigation className="w-5 h-5 text-emerald-400 mb-2.5" />
              <span className="block font-bold text-sm text-white group-hover:text-emerald-300 transition-colors">
                {t.liveTracking}
              </span>
              <span className="block text-xs text-slate-400 mt-0.5 font-mono tabular-nums">
                {onRouteCount} በጉዞ ላይ
              </span>
            </button>

            <button
              onClick={() => onNavigateTab('queueTurns')}
              className="text-left p-4 bg-slate-900 hover:bg-slate-800/80 border border-slate-800 rounded-2xl transition-colors group"
            >
              <Clock className="w-5 h-5 text-cyan-400 mb-2.5" />
              <span className="block font-bold text-sm text-white group-hover:text-cyan-300 transition-colors">
                {t.queueTurns}
              </span>
              <span className="block text-xs text-slate-400 mt-0.5 font-mono tabular-nums">
                {queues.length} የተመዘገቡ ተራዎች
              </span>
            </button>

            <button
              onClick={() => onNavigateTab('paymentsSettlements')}
              className="text-left p-4 bg-slate-900 hover:bg-slate-800/80 border border-slate-800 rounded-2xl transition-colors group"
            >
              <CreditCard className="w-5 h-5 text-amber-400 mb-2.5" />
              <span className="block font-bold text-sm text-white group-hover:text-amber-300 transition-colors">
                {t.paymentsSettlements}
              </span>
              <span className="block text-xs text-slate-400 mt-0.5">
                ቴሌብር · ሲቢኢ · ደረሰኝ
              </span>
            </button>

            <button
              onClick={() => onNavigateTab('voiceTranslator')}
              className="text-left p-4 bg-slate-900 hover:bg-slate-800/80 border border-slate-800 rounded-2xl transition-colors group"
            >
              <PhoneCall className="w-5 h-5 text-purple-400 mb-2.5" />
              <span className="block font-bold text-sm text-white group-hover:text-purple-300 transition-colors">
                {t.voiceTranslator}
              </span>
              <span className="block text-xs text-slate-400 mt-0.5">
                8 ቋንቋዎች · የጥቆማ መስመር 991
              </span>
            </button>
          </div>

          {/* BEHIND-THE-DASHBOARD DETAILED PANEL (Hidden by default so front remains clean) */}
          {showBehindDashboard && (
            <div className="space-y-6 pt-4 border-t border-slate-800">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Terminal Live Board */}
                <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div className="flex items-center gap-2">
                      <Clock className="w-5 h-5 text-emerald-400" />
                      <h3 className="font-bold text-white text-sm">
                        የመናኸሪያዎች የቀጥታ መነሻ ሰሌዳ (Active Departures)
                      </h3>
                    </div>
                    <button
                      onClick={() => onNavigateTab('queueTurns')}
                      className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold whitespace-nowrap"
                    >
                      ተጨማሪ ተራዎችን እይ ➔
                    </button>
                  </div>

                  <div className="divide-y divide-slate-800">
                    {queues.slice(0, 4).map((q) => (
                      <div
                        key={q.id}
                        className="py-3 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono font-bold text-amber-400 tabular-nums shrink-0">
                            #{q.turnNumber}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-white">{q.plateNumber}</span>
                              <span className="text-slate-500">·</span>
                              <span className="text-slate-400">{q.vehicleType}</span>
                            </div>
                            <p className="text-slate-400 text-xs truncate">{q.routeName}</p>
                          </div>
                        </div>

                        <div className="text-right space-y-0.5 shrink-0 ml-3">
                          <span
                            className={`block text-xs font-semibold ${
                              q.status === 'boarding'
                                ? 'text-cyan-400'
                                : q.status === 'waiting'
                                ? 'text-amber-400'
                                : 'text-emerald-400'
                            }`}
                          >
                            {q.status === 'boarding'
                              ? 'በመጫን ላይ'
                              : q.status === 'waiting'
                              ? 'በመጠበቅ ላይ'
                              : 'ተሸኝቷል'}
                          </span>
                          <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                            ክፍት ወንበር፡ {Math.max(0, q.capacity - q.bookedSeats)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Vehicle Type Directory & Passenger Tools */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3.5">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <h3 className="font-bold text-white text-sm flex items-center gap-2">
                        <Truck className="w-4 h-4 text-emerald-400" />
                        <span>ሁሉንም ያካተተ የተሽከርካሪ መደቦች</span>
                      </h3>
                      <button
                        onClick={() => onNavigateTab('vehicles')}
                        className="text-xs text-emerald-400 hover:text-emerald-300 font-bold whitespace-nowrap"
                      >
                        ሁሉንም ስሞች እይ ➔
                      </button>
                    </div>

                    <div className="divide-y divide-slate-800 text-xs">
                      <button
                        onClick={() => onNavigateTab('vehicles')}
                        className="w-full py-2.5 flex items-center justify-between text-left hover:text-emerald-300 transition-colors"
                      >
                        <strong className="text-white">ባጃጅ / ሞተርሳይክል</strong>
                        <span className="text-slate-400">Bajaj RE · TVS · Boxer</span>
                      </button>
                      <button
                        onClick={() => onNavigateTab('vehicles')}
                        className="w-full py-2.5 flex items-center justify-between text-left hover:text-emerald-300 transition-colors"
                      >
                        <strong className="text-white">ዳማስ / ሚኒባስ / EV</strong>
                        <span className="text-slate-400">HiAce · BYD EV · Corolla</span>
                      </button>
                      <button
                        onClick={() => onNavigateTab('vehicles')}
                        className="w-full py-2.5 flex items-center justify-between text-left hover:text-emerald-300 transition-colors"
                      >
                        <strong className="text-white">አውቶቡስ / ቪአይፒ / አንበሳ</strong>
                        <span className="text-slate-400">Yutong · Higer · Scania</span>
                      </button>
                      <button
                        onClick={() => onNavigateTab('vehicles')}
                        className="w-full py-2.5 flex items-center justify-between text-left hover:text-emerald-300 transition-colors"
                      >
                        <strong className="text-white">ጭነት / ቦቴ / አምቡላንስ</strong>
                        <span className="text-slate-400">Sinotruk · Isuzu · Volvo</span>
                      </button>
                    </div>

                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-300">
                      <div className="flex items-center gap-2">
                        <PhoneCall className="w-4 h-4 text-emerald-400" />
                        <span>
                          ነጻ የጥቆማ መስመር፡ <strong className="text-amber-400 font-mono">991</strong>
                        </span>
                      </div>
                      <button
                        onClick={() => onNavigateTab('voiceTranslator')}
                        className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold"
                      >
                        ባለብዙ ቋንቋ ተርጓሚ ➔
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={() => onNavigateTab('paymentsSettlements')}
                    className="w-full text-left bg-slate-900 border border-slate-800 hover:border-emerald-500/40 rounded-2xl p-4 transition-colors flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <CreditCard className="w-5 h-5 text-emerald-400 shrink-0" />
                      <div>
                        <h4 className="font-bold text-white text-xs">ዲጂታል የትራንስፖርት ክፍያና ርክክብ</h4>
                        <p className="text-xs text-slate-400">
                          የቴሌብርና ሲቢኢ የቲኬት ክፍያ ፈጽም ወይም የርክክብ ደረሰኝ እይ
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-emerald-400 shrink-0" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          VIEW 2: INSPECTOR & AUTHORITY COMMAND DASHBOARD (Authenticated Admins)
         ========================================================================= */}
      {currentRole === 'inspector' && canAccessInspector && (
        <div className="space-y-6">
          {/* Clean Authority Command Header */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 sm:p-7 space-y-2">
            <p className="text-xs font-medium text-cyan-400">
              የመንገድና ትራንስፖርት ባለስልጣን የቁጥጥርና ትእዛዝ ክፍል · Authority Command
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white text-balance">
              የአገር አቀፍ የፍሊት፣ የኬላና የተራ የቀጥታ ቁጥጥር
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              የፍጥነት ወሰን ጥሰት፣ የኬላ መውጫ ክፍያ፣ የደህንነት ጥቆማዎችና ህጋዊ የውል ስምምነት ክትትል::
            </p>
          </div>

          {/* Clean 4-Column Tabular KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              onClick={() => onNavigateTab('vehicles')}
              className="text-left bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:border-cyan-500/50 transition-colors"
            >
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-semibold">{t.totalVehicles}</span>
                <Truck className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-white font-mono tabular-nums">
                  {vehicles.length}
                </span>
                <span className="text-xs text-cyan-400 font-medium flex items-center">
                  <ArrowUpRight className="w-3.5 h-3.5" /> በጂፒኤስ ቁጥጥር ስር
                </span>
              </div>
            </button>

            <button
              onClick={() => onNavigateTab('liveTracking')}
              className="text-left bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:border-emerald-500/50 transition-colors"
            >
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-semibold">{t.activeOnRoute}</span>
                <Activity className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-emerald-400 font-mono tabular-nums">
                  {onRouteCount}
                </span>
                <span className="text-xs text-slate-400">በጉዞ ላይ</span>
              </div>
            </button>

            <button
              onClick={() => onNavigateTab('safetyCitizenTips')}
              className={`text-left rounded-2xl p-5 transition-colors border ${
                overspeedCount > 0
                  ? 'bg-red-950/30 border-red-500/60 hover:border-red-400'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-semibold">የፍጥነት ወሰን ጥሰት</span>
                <AlertTriangle className="w-4 h-4 text-red-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-red-400 font-mono tabular-nums">
                  {overspeedCount}
                </span>
                <span className="text-xs text-red-300 font-medium">
                  · {criticalReports} ጥቆማዎች
                </span>
              </div>
            </button>

            <button
              onClick={() => onNavigateTab('queueTurns')}
              className="text-left bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:border-purple-500/50 transition-colors"
            >
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-semibold">የመናኸሪያ ተራ ሁኔታ</span>
                <Clock className="w-4 h-4 text-purple-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-purple-400 font-mono tabular-nums">
                  {inQueueCount}
                </span>
                <span className="text-xs text-slate-400 font-mono tabular-nums">
                  · {todayPassengers} ተሳፋሪዎች
                </span>
              </div>
            </button>
          </div>

          {/* BEHIND-THE-DASHBOARD INSPECTOR DETAILS (Expandable drawer) */}
          {showBehindDashboard && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-slate-800">
              <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-cyan-400" />
                    <h3 className="font-bold text-white text-sm">
                      የተቆጣጣሪ የተራ ጥሪ እና የፍተሻ ሰሌዳ (Queue Dispatcher)
                    </h3>
                  </div>
                  <button
                    onClick={() => onNavigateTab('queueTurns')}
                    className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold whitespace-nowrap"
                  >
                    ተራ አስተዳድር ➔
                  </button>
                </div>

                <div className="divide-y divide-slate-800">
                  {queues.slice(0, 4).map((q) => (
                    <div
                      key={q.id}
                      className="py-3 flex items-center justify-between text-xs gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono font-bold text-amber-400 tabular-nums shrink-0">
                          #{q.turnNumber}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <strong className="text-white font-mono">{q.plateNumber}</strong>
                            <span className="text-slate-500">·</span>
                            <span className="text-slate-300 truncate">{q.driverName}</span>
                          </div>
                          <p className="text-slate-400 text-xs truncate">{q.routeName}</p>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          if (audioAlertsEnabled) {
                            speakText(
                              `ተራ ቁጥር ${q.turnNumber} ታርጋ ${q.plateNumber} ወደ መጫኛ መድረክ ይግቡ!`,
                              'am'
                            );
                          }
                        }}
                        className="px-3 py-1.5 bg-cyan-600/20 hover:bg-cyan-600 text-cyan-200 hover:text-white rounded-lg border border-cyan-500/40 text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>ጥሪ አሰማ</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-amber-400" />
                      <h4 className="font-bold text-white text-xs">
                        ስማርት የውል ስምምነት (Active Contract)
                      </h4>
                    </div>
                    <span className="text-xs text-emerald-400 font-semibold">የጸደቀ / ህጋዊ</span>
                  </div>

                  <div className="text-xs text-slate-300 space-y-2">
                    <div className="flex justify-between border-b border-slate-800 pb-1.5">
                      <span className="text-slate-400">ገንቢ / አርክቴክት፡</span>
                      <span className="font-semibold text-white">Senior Software Engineering Architect</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-800 pb-1.5">
                      <span className="text-slate-400">ተቋም / ባለስልጣን፡</span>
                      <span className="font-semibold text-white">አቶ ዘበነ አስፋው (ዋና ዳይሬክተር)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">የውል መጠንና ዋስትና፡</span>
                      <span className="font-bold text-amber-400 font-mono tabular-nums">
                        3,850,000 ብር (24 ወራት)
                      </span>
                    </div>
                  </div>

                  {onOpenContractModal && (
                    <button
                      onClick={onOpenContractModal}
                      className="w-full py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                      <span>ሙሉውን የውል ስምምነት ሰነድ ክፈት</span>
                    </button>
                  )}
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-xs space-y-1.5">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>የአገር አቀፍ የፍተሻ ኬላዎች ዝግጁነት</span>
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    ሞጆ፣ አዋሽ፣ ቆቃ፣ ደብረ ብርሃን እና ደጀን የፍተሻ ኬላዎች ከሳተላይት መቆጣጠሪያው ጋር በተገናኘ መስመር እየሰሩ ናቸው።
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
