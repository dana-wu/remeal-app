import { useEffect, useState } from 'react';
import { StoreProvider, useApp } from './store.jsx';
import * as S from './screens/StudentFlow.jsx';
import * as M from './screens/StudentMore.jsx';
import * as P from './screens/MapScreens.jsx';
import * as O from './screens/Organizer.jsx';

const ROUTES = {
  welcome: S.Welcome, login: S.Login, verify: S.Verify, rules: S.Rules, home: S.Home, meal: S.Meal, review: S.Review,
  pass: S.Pass, collectedMoment: S.CollectedMoment, mealCollected: S.MealCollected, joinWait: S.JoinWait, waitStatus: S.WaitStatus,
  bookings: M.Bookings, profile: M.Profile, impact: M.Impact, leaderboard: M.Leaderboard, notifications: M.Notifications, settings: M.Settings,
  map: P.MapScreen, buildingList: P.BuildingList, pickupLocation: P.PickupLocation,
  eligibility: O.Eligibility, listings: O.Listings, newListing: O.NewListing, previewListing: O.PreviewListing, manage: O.Manage,
  editListing: O.EditListing, scan: O.Scan, scanResult: O.ScanResult, listMode: O.ListMode, orgProfile: O.OrgProfile, orgNotifications: O.OrgNotifications,
};

function Router() {
  const { stack, state, dispatch, lang } = useApp();
  const top = stack[stack.length - 1];
  const View = ROUTES[top.name] || S.Welcome;
  useEffect(() => { document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en'; }, [lang]);
  useEffect(() => { if (!state.flash) return; const i = setTimeout(() => dispatch({ type: 'flash', msg: null }), 4000); return () => clearTimeout(i); }, [state.flash]);
  return <View key={stack.length + top.name} params={top.params || {}} />;
}

// On a computer the 390×844 phone is scaled down so the whole phone fits in the window.
// On a real phone (≤ 500 px wide) the app fills the screen instead (see styles.css).
const W = 390, H = 844, FRAME = 10, PAD = 24;
function useFit() {
  const calc = () => {
    if (window.innerWidth <= 500) return null;
    return Math.min(1, (window.innerHeight - PAD * 2) / (H + FRAME * 2), (window.innerWidth - PAD * 2) / (W + FRAME * 2));
  };
  const [s, setS] = useState(calc);
  useEffect(() => { const on = () => setS(calc()); window.addEventListener('resize', on); return () => window.removeEventListener('resize', on); }, []);
  return s;
}

export default function App() {
  const s = useFit();
  const phone = <div className="phone" style={s ? { transform: `scale(${s})`, transformOrigin: 'top left' } : undefined}><Router /></div>;
  return (
    <StoreProvider>
      <div className="stage">{s ? <div style={{ width: W * s, height: H * s, flex: 'none' }}>{phone}</div> : phone}</div>
    </StoreProvider>
  );
}
