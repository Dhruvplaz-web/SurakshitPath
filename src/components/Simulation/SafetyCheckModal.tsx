import React, { useEffect, useState } from 'react';
import { AnomalyCheckState, TelemetryState, RouteOption } from '../../types/routing';
import { useAuth } from '../../context/AuthContext';
import { AlertTriangle, PhoneCall, Check, MessageSquare, Send } from 'lucide-react';

interface Props {
  anomalyState: AnomalyCheckState;
  telemetry: TelemetryState;
  activeRoute: RouteOption;
  onDismiss: () => void;
  onSosDispatched: () => void;
}

const isPlaceholderPhone = (rawPhone?: string | null): boolean => {
  if (!rawPhone) return true;
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length < 10) return true;
  const last10 = digits.slice(-10);
  return last10 === '9800000000' || /^0+$/.test(last10);
};

const buildSmsUrl = (phoneDigits10: string | null, body: string): string => {
  const isIos = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent);
  const sep = isIos ? '&' : '?';
  const recipient = phoneDigits10 ? `+91${phoneDigits10}` : '';
  return `sms:${recipient}${sep}body=${encodeURIComponent(body)}`;
};

export const SafetyCheckModal: React.FC<Props> = ({
  anomalyState,
  telemetry,
  activeRoute,
  onDismiss,
  onSosDispatched
}) => {
  const { user } = useAuth();
  const [countdown, setCountdown] = useState(anomalyState.countdownSeconds || 45);
  const [isEscalated, setIsEscalated] = useState(anomalyState.sosDispatched);
  const [draftOpenedNotice, setDraftOpenedNotice] = useState<string | null>(null);

  // Play gentle web audio beep alert on modal open
  useEffect(() => {
    try {
      const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(580, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.8);
    } catch {
      // AudioContext unavailable or blocked by autoplay policy
    }
  }, []);

  // Countdown timer
  useEffect(() => {
    if (isEscalated || !anomalyState.isOpen) return;

    if (countdown <= 0) {
      setIsEscalated(true);
      return;
    }

    const timer = setInterval(() => {
      setCountdown(prev => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [countdown, isEscalated, anomalyState.isOpen]);

  // Handle escape key to dismiss
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isEscalated) {
        onDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isEscalated, onDismiss]);

  if (!anomalyState.isOpen) return null;

  const primaryGuardian = user?.trustedGuardians?.[0] || null;
  const hasValidGuardian = primaryGuardian ? !isPlaceholderPhone(primaryGuardian.phone) : false;
  const guardianPhone10 = primaryGuardian && hasValidGuardian ? primaryGuardian.phone.replace(/\D/g, '').slice(-10) : null;
  const guardianName = primaryGuardian ? primaryGuardian.name.replace(/\s*\(.*?\)\s*/g, '').trim() || primaryGuardian.name : null;

  const [lat, lng] = telemetry.currentPosition;
  const alertMessage =
    `SURAKSHITPATH SAFETY CHECK ALERT\n` +
    `Route: ${activeRoute.name}\n` +
    `Coordinates: ${lat.toFixed(5)}, ${lng.toFixed(5)}\n` +
    `Google Maps: https://www.google.com/maps?q=${lat},${lng}\n` +
    `I missed my safety check-in. Please call me or dial 112.`;

  const smsUrl = buildSmsUrl(guardianPhone10, alertMessage);
  const waUrl = `https://wa.me/${guardianPhone10 ? `91${guardianPhone10}` : ''}?text=${encodeURIComponent(alertMessage)}`;

  const handleOpenHelpOptions = () => {
    setIsEscalated(true);
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="safety-check-title">
      <div className="modal-dialog">
        {!isEscalated ? (
          <>
            <div className="modal-pulsing-icon">
              <AlertTriangle size={32} />
            </div>

            <h2 id="safety-check-title" style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
              Are You Safe?
            </h2>

            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '16px' }}>
              {anomalyState.reason === 'deviation'
                ? `Telemetry Watchdog detected that you moved ${telemetry.crossTrackDistanceMeters}m off your planned safe corridor.`
                : 'Telemetry Watchdog detected an unexpected prolonged stop along your route.'}
            </p>

            <div style={{
              backgroundColor: 'var(--surface-elevated)',
              padding: '12px',
              borderRadius: '8px',
              border: '1px solid var(--border-subtle)',
              marginBottom: '16px'
            }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Safety Check Countdown
              </div>
              <div className="countdown-timer-circle">
                {countdown}s
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                This app does not send automatic SMS or police alerts. If the countdown ends, large <strong>Call 112</strong> and <strong>Message guardian</strong> buttons will appear.
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={onDismiss}
                className="btn-civic"
                style={{ flex: 1, padding: '10px 16px', fontSize: '13px', backgroundColor: 'var(--surface-hover)' }}
              >
                <Check size={16} /> I Am Safe (Dismiss)
              </button>

              <button
                onClick={handleOpenHelpOptions}
                className="btn-civic btn-danger-crimson"
                style={{ flex: 1, padding: '10px 16px', fontSize: '13px' }}
              >
                <PhoneCall size={16} /> Get Help Now
              </button>
            </div>
          </>
        ) : (
          <>
            <div style={{
              width: '64px',
              height: '64px',
              margin: '0 auto 16px',
              borderRadius: '50%',
              backgroundColor: 'rgba(239, 68, 68, 0.16)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--danger-crimson, #ef4444)'
            }}>
              <AlertTriangle size={34} />
            </div>

            <h2 style={{ fontSize: '19px', fontWeight: 800, color: '#fca5a5', marginBottom: '8px' }}>
              No Alert Has Been Sent Automatically
            </h2>

            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '16px' }}>
              If you need help right now, call <strong>112</strong> directly or open a prefilled message to your guardian and <strong>press Send</strong> in your messaging app.
            </p>

            {/* Large Emergency Action Buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '14px' }}>
              <a
                href="tel:112"
                className="btn-civic btn-danger-crimson"
                style={{
                  width: '100%',
                  padding: '16px 20px',
                  fontSize: '17px',
                  fontWeight: 900,
                  textDecoration: 'none',
                  justifyContent: 'center',
                  gap: '10px',
                  boxSizing: 'border-box'
                }}
              >
                <PhoneCall size={22} />
                <span>Call 112</span>
              </a>

              <a
                href={smsUrl}
                onClick={() =>
                  setDraftOpenedNotice(
                    hasValidGuardian && guardianName
                      ? `SMS draft opened for ${guardianName} — nothing sent yet. Press Send in your SMS app.`
                      : 'No saved guardian number found — blank SMS draft opened. Choose a contact and press Send.'
                  )
                }
                className="btn-civic"
                style={{
                  width: '100%',
                  padding: '16px 20px',
                  fontSize: '16px',
                  fontWeight: 800,
                  textDecoration: 'none',
                  justifyContent: 'center',
                  gap: '10px',
                  backgroundColor: '#2563eb',
                  borderColor: '#3b82f6',
                  color: '#fff',
                  boxSizing: 'border-box'
                }}
              >
                <Send size={20} />
                <span>Message guardian{hasValidGuardian && guardianName ? ` (${guardianName})` : ''}</span>
              </a>

              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  setDraftOpenedNotice(
                    hasValidGuardian && guardianName
                      ? `WhatsApp draft opened for ${guardianName} — nothing sent yet. Press Send in WhatsApp.`
                      : 'No saved guardian number found — blank WhatsApp draft opened. Choose a contact and press Send.'
                  )
                }
                className="btn-civic"
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  fontSize: '13px',
                  fontWeight: 700,
                  textDecoration: 'none',
                  justifyContent: 'center',
                  gap: '8px',
                  backgroundColor: 'rgba(37, 211, 102, 0.16)',
                  borderColor: '#25d366',
                  color: '#bbf7d0',
                  boxSizing: 'border-box'
                }}
              >
                <MessageSquare size={16} />
                <span>Open WhatsApp draft instead</span>
              </a>
            </div>

            {draftOpenedNotice && (
              <div style={{
                padding: '8px 10px',
                borderRadius: '6px',
                backgroundColor: 'rgba(245, 158, 11, 0.14)',
                border: '1px solid rgba(245, 158, 11, 0.45)',
                color: '#fde68a',
                fontSize: '11px',
                lineHeight: 1.45,
                marginBottom: '12px'
              }}>
                {draftOpenedNotice}
              </div>
            )}

            <div style={{
              textAlign: 'left',
              fontSize: '11px',
              backgroundColor: 'var(--surface-elevated)',
              padding: '10px 12px',
              borderRadius: '8px',
              border: '1px solid var(--border-subtle)',
              marginBottom: '14px',
              color: 'var(--text-secondary)',
              lineHeight: 1.45
            }}>
              <div><strong>Coordinates to read to 112:</strong> {lat.toFixed(5)}, {lng.toFixed(5)}</div>
              <div><strong>Route:</strong> {activeRoute.name}</div>
              {!hasValidGuardian && (
                <div style={{ color: '#fbbf24', marginTop: '4px' }}>
                  No valid guardian phone number saved yet. Add one in Trusted Guardians.
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={onSosDispatched}
                className="btn-civic"
                style={{ flex: 1, padding: '10px', fontSize: '12px' }}
              >
                Open Full SOS Tools
              </button>
              <button
                onClick={onDismiss}
                className="btn-civic btn-primary-amber"
                style={{ flex: 1, padding: '10px', fontSize: '12px' }}
              >
                I Am Safe (Close)
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
