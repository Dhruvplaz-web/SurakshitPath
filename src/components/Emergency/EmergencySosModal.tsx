/**
 * SurakshitPath - Emergency SOS Cockpit Modal
 * 
 * Life-safety emergency cockpit designed for immediate high-stress activation:
 * - 1-Tap National Emergency (112) & Damini Squad (1091) Dialing
 * - Web Audio Acoustic Deterrent Siren & Visual Strobe
 * - Prefilled SMS & WhatsApp drafts with current coordinates for Trusted Guardians
 * - Nearest Verified Pune Police Stations with landline contacts
 * - Note: No SMS, GPS, or police alert is sent automatically by this web app.
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { sirenService } from '../../services/sirenService';
import { strobeService } from '../../services/strobeService';
import { PUNE_CATEGORIZED_POIS, PunePoi } from '../../data/punePois';
import {
  X,
  PhoneCall,
  Phone,
  MessageSquare,
  Volume2,
  VolumeX,
  Radio,
  Send,
  AlertTriangle,
  MapPin,
  Flashlight,
  Zap,
  Maximize2
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentPosition?: [number, number];
  activeRouteName?: string;
  crossTrackDistanceMeters?: number;
}

const isPlaceholderPhone = (rawPhone?: string | null): boolean => {
  if (!rawPhone) return true;
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length < 10) return true;
  const last10 = digits.slice(-10);
  return last10 === '9800000000' || /^0+$/.test(last10);
};

const formatIndianPhone = (rawPhone: string): string => {
  const digits = rawPhone.replace(/\D/g, '');
  return digits.slice(-10);
};

const buildSmsUrl = (phoneDigits10: string | null, body: string): string => {
  const isIos = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent);
  const sep = isIos ? '&' : '?';
  const recipient = phoneDigits10 ? `+91${phoneDigits10}` : '';
  return `sms:${recipient}${sep}body=${encodeURIComponent(body)}`;
};

const buildWhatsAppUrl = (phoneDigits10: string | null, body: string): string => {
  const recipient = phoneDigits10 ? `91${phoneDigits10}` : '';
  return `https://wa.me/${recipient}?text=${encodeURIComponent(body)}`;
};

export const EmergencySosModal: React.FC<Props> = ({
  isOpen,
  onClose,
  currentPosition = [18.5582, 73.7915],
  activeRouteName = 'Baner Arterial Safe Boulevard',
  crossTrackDistanceMeters = 12
}) => {
  const { user } = useAuth();
  const [isSirenActive, setIsSirenActive] = useState(false);
  const [isStrobeActive, setIsStrobeActive] = useState(false);
  const [isTorchSupported, setIsTorchSupported] = useState(false);
  const [strobePulseState, setStrobePulseState] = useState(false);
  const [isFullscreenStrobe, setIsFullscreenStrobe] = useState(false);
  const [sosChannel, setSosChannel] = useState<'sms' | 'whatsapp'>('sms');
  const [draftOpenedNotice, setDraftOpenedNotice] = useState<{
    channel: 'sms' | 'whatsapp';
    targetLabel: string | null;
    missingGuardian: boolean;
  } | null>(null);
  const [duressPin, setDuressPin] = useState('');
  const [duressState, setDuressState] = useState<'idle' | 'triggered' | 'invalid'>('idle');

    // Subscribe to strobe 8Hz pulses for real-time visual feedback
  useEffect(() => {
    const unsubscribe = strobeService.subscribe((isHigh, isTorch) => {
      setStrobePulseState(isHigh);
      setIsTorchSupported(torch => (torch !== isTorch ? isTorch : torch));
    });
    return () => {
      unsubscribe();
    };
  }, []);

  // Stop siren/strobe and clear transient notices when modal closes
  useEffect(() => {
    if (!isOpen) {
      if (isSirenActive) {
        sirenService.stopSiren();
        setIsSirenActive(false);
      }
      if (isStrobeActive) {
        strobeService.stopStrobe();
        setIsStrobeActive(false);
      }
      setIsFullscreenStrobe(false);
      setDraftOpenedNotice(null);
      setDuressPin('');
      setDuressState('idle');
    }
  }, [isOpen]);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        if (isSirenActive) sirenService.stopSiren();
        if (isStrobeActive) strobeService.stopStrobe();
        setIsFullscreenStrobe(false);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSirenActive, isStrobeActive, onClose]);

  if (!isOpen) return null;

    const toggleSiren = () => {
    if (isSirenActive) {
      sirenService.stopSiren();
      setIsSirenActive(false);
    } else {
      sirenService.startSiren();
      setIsSirenActive(true);
    }
  };

  const toggleStrobe = async () => {
    if (isStrobeActive) {
      strobeService.stopStrobe();
      setIsStrobeActive(false);
      setIsFullscreenStrobe(false);
    } else {
      setIsStrobeActive(true);
      const torchWorked = await strobeService.startStrobe();
      setIsTorchSupported(torchWorked);
    }
  };

  const toggleAllDeterrents = async () => {
    const shouldActivate = !isSirenActive || !isStrobeActive;
    if (shouldActivate) {
      if (!isSirenActive) {
        sirenService.startSiren();
        setIsSirenActive(true);
      }
      if (!isStrobeActive) {
        setIsStrobeActive(true);
        const torchWorked = await strobeService.startStrobe();
        setIsTorchSupported(torchWorked);
      }
    } else {
      sirenService.stopSiren();
      setIsSirenActive(false);
      strobeService.stopStrobe();
      setIsStrobeActive(false);
      setIsFullscreenStrobe(false);
    }
  };

  const guardians = user?.trustedGuardians || [];
  const primaryGuardian = (guardians && guardians.length > 0) ? guardians[0] : null;
  const primaryHasValidPhone = primaryGuardian ? !isPlaceholderPhone(primaryGuardian.phone) : false;
  const primaryPhone10 = primaryGuardian && primaryHasValidPhone ? formatIndianPhone(primaryGuardian.phone) : null;
  const primaryGuardianTelUrl = primaryPhone10 ? `tel:+91${primaryPhone10}` : 'tel:112';

  const sosMessageBody =
    `SURAKSHITPATH SOS ALERT\n` +
    `Commuter: ${user?.displayName || 'Citizen Commuter'}\n` +
    `Route: ${activeRouteName}\n` +
    `Coordinates: ${currentPosition[0].toFixed(5)}, ${currentPosition[1].toFixed(5)}\n` +
    `Google Maps: https://www.google.com/maps?q=${currentPosition[0]},${currentPosition[1]}\n` +
    `I need immediate assistance. Please call me or dial 112.`;

  const primaryGuardianSmsUrl = buildSmsUrl(primaryPhone10, sosMessageBody);
  const primaryGuardianWaUrl = buildWhatsAppUrl(primaryPhone10, sosMessageBody);

  const openSosDraft = (channel: 'sms' | 'whatsapp', targetPhone10: string | null = primaryPhone10, targetName?: string) => {
    const body = sosMessageBody;
    if (channel === 'whatsapp') {
      const url = buildWhatsAppUrl(targetPhone10, body);
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      const url = buildSmsUrl(targetPhone10, body);
      window.location.href = url;
    }

    setDraftOpenedNotice({
      channel,
      targetLabel: targetName || (primaryGuardian && primaryHasValidPhone ? primaryGuardian.name : null),
      missingGuardian: !targetPhone10
    });

    // Notify any paired local browser tab only (does NOT send SMS, email, or police alerts)
    try {
      const channelLocal = new BroadcastChannel('surakshit_emergency_stream');
      channelLocal.postMessage({
        type: 'EMERGENCY_SOS_PACKET',
        payload: {
          timestamp: Date.now(),
          coordinates: currentPosition,
          commuterName: user?.displayName || 'Citizen Commuter',
          commuterPhone: user?.phoneNumber || null,
          routeName: activeRouteName,
          deviationMeters: crossTrackDistanceMeters,
          guardiansCount: guardians.length
        }
      });
      channelLocal.close();
    } catch {
      // BroadcastChannel unavailable
    }
  };

  const handleDuressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (duressPin === '9999') {
      setDuressState('triggered');
      setDuressPin('');
      // Local paired-tab notice only; never sends SMS or alerts police
      try {
        const channelLocal = new BroadcastChannel('surakshit_emergency_stream');
        channelLocal.postMessage({
          type: 'EMERGENCY_SOS_PACKET',
          payload: {
            timestamp: Date.now(),
            coordinates: currentPosition,
            commuterName: user?.displayName || 'Citizen Commuter',
            commuterPhone: user?.phoneNumber || null,
            routeName: activeRouteName,
            deviationMeters: crossTrackDistanceMeters,
            guardiansCount: guardians.length,
            isSilentDuress: true,
            reason: 'Local duress PIN entered (no SMS or police alert sent)'
          }
        });
        channelLocal.close();
      } catch {
        // ignore
      }
    } else {
      setDuressPin('');
      setDuressState('invalid');
    }
  };

  // Find nearest 3 police stations from POIs
  const policeStations = PUNE_CATEGORIZED_POIS
    .filter((poi: PunePoi) => poi.category === 'police')
    .map((poi: PunePoi) => {
      const [pLat, pLng] = poi.coordinates;
      const dLat = (pLat - currentPosition[0]) * 111;
      const dLng = (pLng - currentPosition[1]) * 111 * Math.cos((pLat * Math.PI) / 180);
      const distKm = Math.sqrt(dLat * dLat + dLng * dLng);
      return {
        ...poi,
        distanceKm: distKm
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 3);

  return (
    <>
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="emergency-sos-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(10, 5, 5, 0.88)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        animation: 'fadeIn 0.15s ease-out'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          if (isSirenActive) sirenService.stopSiren();
          onClose();
        }
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '540px',
          maxHeight: '92vh',
          backgroundColor: 'var(--surface-elevated, #16181f)',
          border: '2px solid var(--danger-crimson, #ef4444)',
          borderRadius: '16px',
          boxShadow: '0 24px 64px rgba(239, 68, 68, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.08)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Urgent Pulsing Header */}
        <div
          style={{
            padding: '18px 24px',
            backgroundColor: 'rgba(239, 68, 68, 0.15)',
            borderBottom: '1px solid rgba(239, 68, 68, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: 'var(--danger-crimson, #ef4444)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                boxShadow: '0 0 16px rgba(239, 68, 68, 0.8)'
              }}
            >
              <Radio size={20} className="animate-pulse" />
            </div>
            <div>
              <h2
                id="emergency-sos-title"
                style={{
                  fontSize: '18px',
                  fontWeight: 900,
                  color: '#fff',
                  margin: 0,
                  letterSpacing: '0.02em',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <span>EMERGENCY SOS COCKPIT</span>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 800,
                    backgroundColor: 'rgba(239, 68, 68, 0.3)',
                    border: '1px solid var(--danger-crimson, #ef4444)',
                    color: '#fca5a5',
                    padding: '2px 8px',
                    borderRadius: '9999px'
                  }}
                >
                  LIVE SOS TOOLS
                </span>
              </h2>
              <p style={{ fontSize: '11px', color: '#fca5a5', margin: '2px 0 0 0' }}>
                Nothing is sent automatically. Call 112/1091 or press Send in your SMS/WhatsApp app.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (isSirenActive) sirenService.stopSiren();
              onClose();
            }}
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: 'none',
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-muted, #94a3b8)',
              cursor: 'pointer'
            }}
            title="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div style={{ padding: '20px 24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Primary Guardian Direct Call & Prefilled Message Links (Mobile & Laptop Ready) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '10px' }}>
            <a
              href={primaryGuardianTelUrl}
              style={{
                textDecoration: 'none',
                backgroundColor: 'rgba(16, 185, 129, 0.16)',
                border: '1.5px solid var(--safe-emerald, #10b981)',
                color: '#fff',
                padding: '12px 14px',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                fontWeight: 900,
                fontSize: '12px',
                boxShadow: '0 4px 14px rgba(16, 185, 129, 0.25)',
                transition: 'transform 0.1s ease',
                cursor: 'pointer'
              }}
              title={primaryHasValidPhone && primaryGuardian ? `Place direct call to ${primaryGuardian.name}` : 'No guardian saved — dials National Emergency (112)'}
            >
              <PhoneCall size={16} color="var(--safe-emerald, #10b981)" />
              <span>{primaryHasValidPhone ? 'Call Guardian' : 'Call 112'}</span>
            </a>

            <a
              href={primaryGuardianSmsUrl}
              onClick={() =>
                setDraftOpenedNotice({
                  channel: 'sms',
                  targetLabel: primaryHasValidPhone && primaryGuardian ? primaryGuardian.name : null,
                  missingGuardian: !primaryHasValidPhone
                })
              }
              style={{
                textDecoration: 'none',
                backgroundColor: 'rgba(59, 130, 246, 0.14)',
                border: '1.5px solid #3b82f6',
                color: '#fff',
                padding: '12px 14px',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                fontWeight: 900,
                fontSize: '12px',
                cursor: 'pointer'
              }}
              title="Open prefilled SMS draft with location link (you must press Send)"
            >
              <Send size={15} color="#60a5fa" />
              <span>SMS Draft</span>
            </a>

            <a
              href={primaryGuardianWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                setDraftOpenedNotice({
                  channel: 'whatsapp',
                  targetLabel: primaryHasValidPhone && primaryGuardian ? primaryGuardian.name : null,
                  missingGuardian: !primaryHasValidPhone
                })
              }
              style={{
                textDecoration: 'none',
                backgroundColor: 'rgba(37, 211, 102, 0.14)',
                border: '1.5px solid #25d366',
                color: '#fff',
                padding: '12px 14px',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                fontWeight: 900,
                fontSize: '12px',
                boxShadow: '0 4px 14px rgba(37, 211, 102, 0.25)',
                transition: 'transform 0.1s ease',
                cursor: 'pointer'
              }}
              title="Open prefilled WhatsApp draft with location link (you must press Send)"
            >
              <MessageSquare size={16} color="#25d366" />
              <span>WhatsApp Draft</span>
            </a>
          </div>

          {/* Priority Dialing Actions Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px' }}>
            <a
              href="tel:112"
              style={{
                textDecoration: 'none',
                backgroundColor: 'var(--danger-crimson, #ef4444)',
                color: '#fff',
                padding: '14px 16px',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                fontWeight: 900,
                fontSize: '14px',
                boxShadow: '0 4px 14px rgba(239, 68, 68, 0.4)',
                transition: 'transform 0.1s ease'
              }}
            >
              <PhoneCall size={18} />
              <span>Police (112)</span>
            </a>

            <a
              href="tel:1091"
              style={{
                textDecoration: 'none',
                backgroundColor: '#7c3aed',
                color: '#fff',
                padding: '14px 16px',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                fontWeight: 800,
                fontSize: '13px',
                boxShadow: '0 4px 14px rgba(124, 58, 237, 0.35)',
                transition: 'transform 0.1s ease'
              }}
            >
              <PhoneCall size={16} />
              <span>Damini (1091)</span>
            </a>
          </div>

                    {/* Hardware Strobe Beacon & Acoustic Siren Deterrent Panel */}
          <div
            style={{
              backgroundColor: (isSirenActive || isStrobeActive) ? 'rgba(239, 68, 68, 0.12)' : 'rgba(255, 255, 255, 0.03)',
              border: (isSirenActive || isStrobeActive) ? '1.5px solid var(--danger-crimson)' : '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '14px',
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              transition: 'all 0.2s ease',
              boxShadow: (isSirenActive || isStrobeActive) ? '0 0 24px rgba(239, 68, 68, 0.25)' : 'none'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                ACOUSTIC & OPTICAL DETERRENT
              </div>
              {(isSirenActive || isStrobeActive) && (
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 800,
                    color: '#ffffff',
                    backgroundColor: strobePulseState ? 'var(--danger-crimson)' : '#f59e0b',
                    padding: '2px 8px',
                    borderRadius: '9999px',
                    letterSpacing: '0.04em',
                    transition: 'background-color 0.1s ease'
                  }}
                >
                  ACTIVE 8Hz
                </span>
              )}
            </div>

            {/* Master Toggle: Maximum Deterrent (Both Siren & Strobe) */}
            <button
              type="button"
              onClick={toggleAllDeterrents}
              style={{
                padding: '12px 16px',
                backgroundColor: (isSirenActive && isStrobeActive) ? 'var(--danger-crimson)' : 'rgba(239, 68, 68, 0.18)',
                border: (isSirenActive && isStrobeActive) ? '2px solid #ffffff' : '1.5px solid var(--danger-crimson)',
                borderRadius: '10px',
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: 900,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: (isSirenActive && isStrobeActive) ? '0 0 20px rgba(239, 68, 68, 0.6)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              <Zap size={16} />
              <span>{(isSirenActive && isStrobeActive) ? 'Stop Maximum Deterrent 🛑' : '🚨 Max Deterrent (Siren + Strobe Beacon)'}</span>
            </button>

            {/* Two Granular Controls: Acoustic Siren & Strobe Beacon */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px' }}>
              {/* Siren Only Button */}
              <button
                type="button"
                onClick={toggleSiren}
                style={{
                  padding: '9px 12px',
                  backgroundColor: isSirenActive ? 'rgba(245, 158, 11, 0.25)' : 'rgba(255, 255, 255, 0.05)',
                  border: isSirenActive ? '1.5px solid var(--accent-amber)' : '1px solid rgba(255, 255, 255, 0.12)',
                  borderRadius: '8px',
                  color: isSirenActive ? 'var(--accent-amber)' : 'var(--text-primary)',
                  fontSize: '11px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                {isSirenActive ? <VolumeX size={14} /> : <Volume2 size={14} />}
                <span>{isSirenActive ? 'Stop Siren' : '🔊 Acoustic Siren'}</span>
              </button>

              {/* Hardware Strobe Only Button */}
              <button
                type="button"
                onClick={toggleStrobe}
                style={{
                  padding: '9px 12px',
                  backgroundColor: isStrobeActive ? 'rgba(239, 68, 68, 0.25)' : 'rgba(255, 255, 255, 0.05)',
                  border: isStrobeActive ? '1.5px solid var(--danger-crimson)' : '1px solid rgba(255, 255, 255, 0.12)',
                  borderRadius: '8px',
                  color: isStrobeActive ? 'var(--danger-crimson)' : 'var(--text-primary)',
                  fontSize: '11px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                <Flashlight size={14} />
                <span>{isStrobeActive ? 'Stop Strobe' : '🔦 Strobe Beacon'}</span>
              </button>
            </div>

            {/* Strobe Status & Fullscreen Trigger (when Strobe is active) */}
            {isStrobeActive && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 10px',
                  backgroundColor: 'rgba(0, 0, 0, 0.3)',
                  borderRadius: '6px',
                  fontSize: '10px'
                }}
              >
                <span style={{ color: isTorchSupported ? 'var(--safe-emerald)' : 'var(--accent-amber)', fontWeight: 700 }}>
                  {isTorchSupported ? '🔦 Physical Camera LED Strobe Active' : '🖥️ Screen Optical Strobe Active'}
                </span>
                <button
                  type="button"
                  onClick={() => setIsFullscreenStrobe(true)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer',
                    fontSize: '10px',
                    fontWeight: 700,
                    textDecoration: 'underline'
                  }}
                >
                  <Maximize2 size={11} />
                  <span>Fullscreen Beacon</span>
                </button>
              </div>
            )}
          </div>

          {/* Live Location Telematics Card */}
          <div
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '12px',
              padding: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                <MapPin size={12} color="var(--accent-amber, #f59e0b)" />
                <span>CURRENT TELEMETRY BEACON</span>
              </div>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary, #cbd5e1)' }}>
                Session coordinates
              </span>
            </div>

            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
              {activeRouteName}
            </div>

            <div style={{ display: 'flex', gap: '16px', fontSize: '11px', color: 'var(--text-muted)' }}>
              <span>
                Coordinates: <strong style={{ color: '#fff' }}>{currentPosition[0].toFixed(5)}, {currentPosition[1].toFixed(5)}</strong>
              </span>
              <span>
                Corridor Adherence: <strong style={{ color: crossTrackDistanceMeters > 50 ? 'var(--danger-crimson)' : 'var(--safe-emerald)' }}>{crossTrackDistanceMeters}m</strong>
              </span>
            </div>
          </div>

          {/* Message Trusted Guardians Section */}
          <div
            style={{
              backgroundColor: 'rgba(16, 185, 129, 0.06)',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              borderRadius: '12px',
              padding: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--safe-emerald, #10b981)' }}>
                MESSAGE TRUSTED GUARDIAN ({guardians.length})
              </div>
              <div style={{ display: 'flex', gap: '4px', backgroundColor: 'rgba(0,0,0,0.25)', padding: '2px', borderRadius: '6px' }}>
                <button
                  type="button"
                  onClick={() => setSosChannel('sms')}
                  style={{
                    padding: '3px 8px',
                    fontSize: '10px',
                    fontWeight: 700,
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    backgroundColor: sosChannel === 'sms' ? '#3b82f6' : 'transparent',
                    color: sosChannel === 'sms' ? '#fff' : 'var(--text-muted)'
                  }}
                >
                  SMS
                </button>
                <button
                  type="button"
                  onClick={() => setSosChannel('whatsapp')}
                  style={{
                    padding: '3px 8px',
                    fontSize: '10px',
                    fontWeight: 700,
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    backgroundColor: sosChannel === 'whatsapp' ? '#25d366' : 'transparent',
                    color: sosChannel === 'whatsapp' ? '#000' : 'var(--text-muted)'
                  }}
                >
                  WhatsApp
                </button>
              </div>
            </div>

            {draftOpenedNotice && (
              <div
                style={{
                  padding: '9px 12px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(245, 158, 11, 0.14)',
                  border: '1px solid rgba(245, 158, 11, 0.45)',
                  color: '#fde68a',
                  fontSize: '11px',
                  lineHeight: 1.45,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '8px'
                }}
              >
                <AlertTriangle size={14} color="#f59e0b" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>
                  {draftOpenedNotice.missingGuardian ? (
                    <>
                      <strong>Nothing sent yet.</strong> No saved guardian phone number was found, so a blank {draftOpenedNotice.channel === 'whatsapp' ? 'WhatsApp' : 'SMS'} draft was opened. Choose a contact and <strong>press Send</strong> — or <strong>call 112</strong> directly.
                    </>
                  ) : (
                    <>
                      <strong>Nothing sent yet.</strong> A prefilled {draftOpenedNotice.channel === 'whatsapp' ? 'WhatsApp' : 'SMS'} draft opened{draftOpenedNotice.targetLabel ? ` for ${draftOpenedNotice.targetLabel}` : ''}. You must <strong>press Send</strong> in your messaging app to alert them. For police, <strong>call 112</strong> directly.
                    </>
                  )}
                </span>
              </div>
            )}

            {guardians.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {guardians.map((g) => {
                  const cleanName = g.name.replace(/\s*\(.*?\)\s*/g, '').trim() || g.name;
                  const cleanRelation = g.relationship.replace(/\s+Guardian/i, '').trim() || g.relationship;
                  const isPlaceholder = isPlaceholderPhone(g.phone);
                  const phone10 = isPlaceholder ? null : formatIndianPhone(g.phone);
                  const telUrl = phone10 ? `tel:+91${phone10}` : 'tel:112';
                  const smsUrl = buildSmsUrl(phone10, sosMessageBody);
                  const waUrl = buildWhatsAppUrl(phone10, sosMessageBody);

                  return (
                    <div
                      key={g.id}
                      style={{
                        fontSize: '11px',
                        color: 'var(--text-secondary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        backgroundColor: 'rgba(255, 255, 255, 0.03)',
                        borderRadius: '8px',
                        border: '1px solid rgba(255, 255, 255, 0.06)',
                        gap: '8px'
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}>
                          <span style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{cleanName}</span>
                          <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--accent-amber, #f59e0b)', backgroundColor: 'rgba(245, 158, 11, 0.12)', padding: '1px 5px', borderRadius: '4px', textTransform: 'uppercase' }}>{cleanRelation}</span>
                        </div>
                        <div style={{ fontSize: '10px', color: isPlaceholder ? '#fbbf24' : 'var(--text-muted)', marginTop: '2px', whiteSpace: 'nowrap' }}>
                          {isPlaceholder ? 'Placeholder number — update in Trusted Guardians' : g.phone}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                        <a
                          href={telUrl}
                          style={{
                            padding: '4px 8px',
                            backgroundColor: 'rgba(16, 185, 129, 0.2)',
                            color: 'var(--safe-emerald, #10b981)',
                            border: '1px solid var(--safe-emerald, #10b981)',
                            borderRadius: '5px',
                            textDecoration: 'none',
                            fontSize: '10px',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                          title={phone10 ? `Call ${cleanName} directly` : 'No valid number — dials 112'}
                        >
                          <Phone size={11} />
                          <span>Call</span>
                        </a>

                        <a
                          href={smsUrl}
                          onClick={() =>
                            setDraftOpenedNotice({
                              channel: 'sms',
                              targetLabel: phone10 ? cleanName : null,
                              missingGuardian: !phone10
                            })
                          }
                          style={{
                            padding: '4px 8px',
                            backgroundColor: 'rgba(59, 130, 246, 0.2)',
                            color: '#60a5fa',
                            border: '1px solid #3b82f6',
                            borderRadius: '5px',
                            textDecoration: 'none',
                            fontSize: '10px',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                          title={`Open prefilled SMS draft for ${cleanName} (press Send in SMS app)`}
                        >
                          <Send size={10} />
                          <span>SMS</span>
                        </a>

                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            setDraftOpenedNotice({
                              channel: 'whatsapp',
                              targetLabel: phone10 ? cleanName : null,
                              missingGuardian: !phone10
                            })
                          }
                          style={{
                            padding: '4px 8px',
                            backgroundColor: 'rgba(37, 211, 102, 0.2)',
                            color: '#25d366',
                            border: '1px solid #25d366',
                            borderRadius: '5px',
                            textDecoration: 'none',
                            fontSize: '10px',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                          title={`Open prefilled WhatsApp draft for ${cleanName} (press Send in WhatsApp)`}
                        >
                          <MessageSquare size={11} />
                          <span>Chat</span>
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                No guardians saved yet. Add a guardian in Trusted Guardians, or call 112 directly — no automatic police alert is sent.
              </div>
            )}

            <button
              type="button"
              onClick={() => openSosDraft(sosChannel)}
              style={{
                width: '100%',
                padding: '11px 14px',
                backgroundColor: sosChannel === 'whatsapp' ? '#16a34a' : '#2563eb',
                border: 'none',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '12px',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              {sosChannel === 'whatsapp' ? <MessageSquare size={14} /> : <Send size={14} />}
              <span>
                Open Prefilled {sosChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'} SOS
                {primaryHasValidPhone && primaryGuardian ? ` to ${primaryGuardian.name.replace(/\s*\(.*?\)\s*/g, '').trim()}` : ''}
              </span>
            </button>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.35 }}>
              Opens your messaging app with your location link prefilled. You must press <strong>Send</strong> yourself — nothing is sent automatically to guardians or police.
            </div>
          </div>

          {/* Nearest Police Stations Directory */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Nearest Verified Police Stations (Pune)
            </div>

            {policeStations.map((station) => (
              <div
                key={station.id}
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px'
                }}
              >
                <div>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {station.name}
                  </div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'flex', gap: '8px', marginTop: '2px' }}>
                    <span>{station.distanceKm.toFixed(1)} km away</span>
                    <span>·</span>
                    <span style={{ color: 'var(--safe-emerald, #10b981)' }}>{station.openHours.split('·')[0]}</span>
                  </div>
                </div>

                {station.phone && (
                  <a
                    href={`tel:${station.phone.replace(/\s+/g, '')}`}
                    style={{
                      padding: '6px 12px',
                      backgroundColor: 'rgba(99, 102, 241, 0.15)',
                      border: '1px solid rgba(99, 102, 241, 0.4)',
                      borderRadius: '6px',
                      color: '#a5b4fc',
                      textDecoration: 'none',
                      fontSize: '11px',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <PhoneCall size={11} />
                    <span>Call</span>
                  </a>
                )}
              </div>
            ))}
          </div>

          {/* Local Safety PIN Form (no automatic police or SMS alert) */}
          <div
            style={{
              paddingTop: '12px',
              borderTop: '1px solid rgba(255, 255, 255, 0.06)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Safety Check PIN:
              </span>
            </div>

            {duressState === 'triggered' ? (
              <div style={{ fontSize: '11px', color: '#fde68a', padding: '8px 10px', backgroundColor: 'rgba(245, 158, 11, 0.12)', border: '1px solid rgba(245, 158, 11, 0.35)', borderRadius: '6px', lineHeight: 1.45 }}>
                PIN recorded locally in this browser only — no SMS, GPS, or police alert was sent. If you are unsafe, call <strong>112</strong> or send a message to a guardian above.
              </div>
            ) : (
              <form onSubmit={handleDuressSubmit} style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="password"
                  maxLength={4}
                  placeholder="Enter PIN"
                  value={duressPin}
                  onChange={(e) => {
                    setDuressPin(e.target.value);
                    if (duressState === 'invalid') setDuressState('idle');
                  }}
                  style={{
                    flex: 1,
                    backgroundColor: 'rgba(255, 255, 255, 0.04)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '6px',
                    padding: '6px 10px',
                    fontSize: '12px',
                    color: '#fff',
                    outline: 'none',
                    textAlign: 'center',
                    letterSpacing: '0.2em'
                  }}
                />
                <button
                  type="submit"
                  style={{
                    padding: '6px 12px',
                    backgroundColor: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid var(--danger-crimson, #ef4444)',
                    color: '#fca5a5',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Confirm
                </button>
              </form>
            )}
            {duressState === 'invalid' && (
              <div style={{ fontSize: '10px', color: '#fca5a5' }}>
                PIN not recognized. No alert was sent.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>

      {/* Fullscreen Optical Strobe Hazard Overlay */}
      {isFullscreenStrobe && (
        <div
          onClick={() => setIsFullscreenStrobe(false)}
          role="button"
          tabIndex={0}
          aria-label="Stop Fullscreen Strobe"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            backgroundColor: strobePulseState ? '#ffffff' : '#ef4444',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            padding: '24px',
            textAlign: 'center',
            transition: 'background-color 0.05s ease'
          }}
        >
          <div
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.88)',
              border: '2px solid #ffffff',
              color: '#ffffff',
              padding: '18px 28px',
              borderRadius: '16px',
              maxWidth: '380px',
              boxShadow: '0 12px 40px rgba(0, 0, 0, 0.8)'
            }}
          >
            <div style={{ fontSize: '18px', fontWeight: 900, letterSpacing: '0.04em' }}>
              🚨 EMERGENCY STROBE BEACON
            </div>
            <div style={{ fontSize: '12px', color: 'var(--accent-amber)', marginTop: '8px', fontWeight: 800 }}>
              {isTorchSupported ? '🔦 Hardware Camera Torch & Screen 8Hz Pulsing' : '🖥️ High-Contrast Display 8Hz Optical Flare'}
            </div>
            <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '14px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Tap anywhere to return to SOS Cockpit
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default EmergencySosModal;
