import { useState } from 'react';
import { Link } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CheckCircle, Loader2, Mail, X } from 'lucide-react';


export default function WaitlistModal({ isOpen, onClose }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle');

  async function handleSubmit(event) {
    event.preventDefault();
    if (!email) return;

  setStatus('loading');

  try {
    const { addEmail } = await import('../waitlist');
      await addEmail(email);
    setStatus('success');
    setEmail('');
  } catch (err) {
    setStatus('error');
  }
}
  function handleClose() {
    onClose();
    window.setTimeout(() => {
      setEmail('');
      setStatus('idle');
    }, 400);
  }

  if (!isOpen) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen ? (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm"
            data-testid="waitlist-modal-backdrop"
          />
          <div className="fixed inset-0 z-[101] flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: 'spring', bounce: 0.4, duration: 0.6 }}
              className="relative w-full max-w-sm rounded-3xl border border-border bg-background p-8 shadow-2xl pointer-events-auto"
              data-testid="modal-waitlist"
            >
              <button
                onClick={handleClose}
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                data-testid="button-close-waitlist"
              >
                <X size={18} />
              </button>

              <AnimatePresence mode="wait">
                {status === 'success' ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="py-4 text-center"
                  >
                    <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600">
                      <CheckCircle size={36} />
                    </div>
                    <h2 className="mb-2 font-heading text-2xl font-black">You&apos;re on the list!</h2>
                    <p className="font-medium text-muted-foreground">
                      We&apos;ll notify you when Shyrmex launches any{' '}
                      <span className="font-bold text-foreground">Update</span>
                    </p>
                    <motion.button
                      onClick={handleClose}
                      whileTap={{ scale: 0.97 }}
                      className="mt-8 w-full rounded-xl bg-primary py-3 text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                      Got it!
                    </motion.button>
                  </motion.div>
                ) : (
                  <motion.div key="form">
                    <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <Mail size={28} />
                    </div>
                    <h2 className="mb-2 font-heading text-2xl font-black">Join the Waitlist</h2>
                    <p className="mb-6 font-medium text-muted-foreground">
                      Be first to know when we launch any{' '}
                      <span className="font-bold text-foreground">Update</span>
                    </p>
                   <form onSubmit={handleSubmit} className="flex flex-col gap-3">
  <p className="text-xs leading-5 text-slate-600">En cliquant sur Notify Me, vous demandez les notifications Shyrmex par e-mail. Vous pouvez retirer cette demande via le contact indiqué. <Link to="/privacy" onClick={handleClose} className="underline">Confidentialité et destinataires</Link>.</p>
  <div className="relative">
    <Mail
      size={16}
      className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
    />
    <input
      type="email"
      name="email" // ✅ IMPORTANT pour Formspree
      value={email}
      onChange={(event) => setEmail(event.target.value)}
      placeholder="your@email.com"
      required
      data-testid="input-waitlist-email"
      className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-10 pr-4 font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/40"
    />
  </div>

  <motion.button
    type="submit"
    disabled={status === "loading"}
    whileTap={{ scale: status === "loading" ? 1 : 0.96 }}
    data-testid="button-waitlist-submit"
    className="flex items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-base font-black text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:scale-105 hover:bg-primary/90 active:scale-95 disabled:scale-100 disabled:opacity-70"
  >
    {status === "loading" ? (
      <>
        <Loader2 size={18} className="animate-spin" /> Joining...
      </>
    ) : (
      <>
        Notify Me <ArrowRight size={18} />
      </>
    )}
  </motion.button>

  {/* ✅ feedback utilisateur */}
  {status === "success" && (
    <p className="text-green-500 font-semibold">
      🚀 You're on the waitlist!
    </p>
  )}

  {status === "error" && (
    <p className="text-red-500 font-semibold">
      Something went wrong. Try again.
    </p>
  )}
</form>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
