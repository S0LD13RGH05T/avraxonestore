import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ToastProvider } from './hooks/useToast';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { FinanceProvider } from './hooks/useFinance';
import LandingPage from './components/LandingPage';
import Onboarding from './components/Onboarding';
import Dashboard from './components/Dashboard';
import InviteScreenModal from './components/InviteScreenModal';

function AppContent() {
  const { user, profile, loading } = useAuth();

  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('invite') || params.get('token');
    const code = params.get('code');

    if (token) {
      setInviteToken(token);
      setShowInviteModal(true);
    } else if (code && code.length === 4) {
      setInviteCode(code);
      setShowInviteModal(true);
    }
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty(
      '--primary-color',
      profile?.themeColor || '#10b981'
    );
  }, [profile?.themeColor]);

  const openCodeModal = () => {
    setInviteToken(null);
    setInviteCode(null);
    setShowInviteModal(true);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#060709] bg-radial-emerald">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand font-display text-lg font-extrabold shadow-brand">
          A
        </div>
        <div className="h-1 w-28 overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full w-1/2 rounded-full bg-brand"
            animate={{ x: ['-100%', '200%'] }}
            transition={{ repeat: Infinity, duration: 1.1, ease: 'easeInOut' }}
          />
        </div>
      </div>
    );
  }

  return (
    <>
      <InviteScreenModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        initialToken={inviteToken}
        initialCode={inviteCode}
        onSuccessRedirect={() => setShowInviteModal(false)}
      />

      {!user ? (
        <LandingPage onOpenCodeModal={openCodeModal} />
      ) : !profile?.currentCoupleId ? (
        <Onboarding onOpenCodeModal={openCodeModal} />
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={profile.currentCoupleId}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Dashboard />
          </motion.div>
        </AnimatePresence>
      )}
    </>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <FinanceProvider>
          <AppContent />
        </FinanceProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
