import { useEffect, useState } from 'react';
import { CreditCard, Lock, ShieldCheck, X } from 'lucide-react';
import { money } from '../lib/format';
import { cardLast4, formatCardNumber, formatExpiry, isDeclineCard, validateCard } from '../lib/payment';

type Props = {
  amountCents: number;
  busy: boolean;
  onClose: () => void;
  onPaid: (last4: string) => void;
};

export default function PaymentModal({ amountCents, busy, onClose, onPaid }: Props) {
  const [number, setNumber] = useState('');
  const [name, setName] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !processing) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose, processing]);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const message = validateCard({ number, name, expiry, cvv });
    if (message) {
      setError(message);
      return;
    }
    setError('');
    setProcessing(true);
    window.setTimeout(() => {
      if (isDeclineCard(number)) {
        setProcessing(false);
        setError('Card declined by the bank. Try the success test card.');
        return;
      }
      onPaid(cardLast4(number));
    }, 900);
  }

  return (
    <div className="modal-backdrop payment-backdrop" onMouseDown={() => !processing && onClose()}>
      <section
        className="modal payment-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal-head">
          <div>
            <p className="eyebrow">SECURE CHECKOUT</p>
            <h2 id="payment-title">Pay {money(amountCents / 100)}</h2>
          </div>
          <button className="icon-btn" onClick={onClose} disabled={processing} aria-label="Close payment"><X size={18} /></button>
        </header>

        <div className="pay-card" aria-hidden="true">
          <div className="pay-card-top"><span>EVENTFLOW</span><CreditCard size={18} /></div>
          <b>{formatCardNumber(number) || '•••• •••• •••• ••••'}</b>
          <div className="pay-card-bottom">
            <span>{name.trim().toUpperCase() || 'CARDHOLDER'}</span>
            <span>{expiry || 'MM/YY'}</span>
          </div>
        </div>

        <form className="pay-form" onSubmit={submit}>
          <label className="form-field span-2">
            Card number
            <input
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="4242 4242 4242 4242"
              value={number}
              onChange={(event) => setNumber(formatCardNumber(event.target.value))}
              disabled={processing}
              autoFocus
            />
          </label>
          <label className="form-field span-2">
            Name on card
            <input
              autoComplete="cc-name"
              placeholder="Demo User"
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={processing}
            />
          </label>
          <label className="form-field">
            Expiry
            <input
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="MM/YY"
              value={expiry}
              onChange={(event) => setExpiry(formatExpiry(event.target.value))}
              disabled={processing}
            />
          </label>
          <label className="form-field">
            CVV
            <input
              inputMode="numeric"
              autoComplete="cc-csc"
              placeholder="123"
              value={cvv}
              onChange={(event) => setCvv(event.target.value.replace(/\D/g, '').slice(0, 4))}
              disabled={processing}
            />
          </label>

          <p className="payment-demo-note">
            <Lock size={13} /> Demo payment only — no real card is charged.
            <br />
            Success: <code>4242 4242 4242 4242</code> · Decline: <code>4000 0000 0000 0002</code>
          </p>

          {error && <p className="notice error span-2" role="alert">{error}</p>}

          <button className="primary wide span-2" disabled={processing || busy}>
            {processing ? 'Processing payment…' : <><ShieldCheck size={15} /> Pay {money(amountCents / 100)}</>}
          </button>
        </form>
      </section>
    </div>
  );
}
