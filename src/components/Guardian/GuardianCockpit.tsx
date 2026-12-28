import React from 'react';
import { RouteOption, TelemetryState } from '../../types/routing';
import { ShieldCheck, BatteryCharging, Wifi, Phone, PhoneCall, AlertTriangle, ExternalLink } from 'lucide-react';

interface Props {
  activeRoute: RouteOption;
  telemetry: TelemetryState;
}

export const GuardianCockpit: React.FC<Props> = ({ activeRoute, telemetry }) => {
  const [lat, lng] = telemetry.currentPosition;
  const mapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;

  const isSafe = telemetry.crossTrackDistanceMeters <= 50 && !telemetry.isStationary;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Guardian Status Header */}
      <div style={{
        backgroundColor: isSafe ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.1)',
        border: `1px solid ${isSafe ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.4)'}`,
        borderRadius: '8px',
        padding: '12px 14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isSafe ? (
            <ShieldCheck size={20} color="var(--safe-emerald)" />
          ) : (
            <AlertTriangle size={20} color="var(--danger-crimson)" />
          )}
          <div>
            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Live Trip Companion · Dhruv
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              En-route to {activeRoute.name.split('·')[0].trim()}
            </div>
          </div>
        </div>

        <span style={{
          fontSize: '10px',
          fontWeight: 700,
          backgroundColor: isSafe ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
          color: isSafe ? 'var(--safe-emerald)' : 'var(--danger-crimson)',
          padding: '2px 8px',
          borderRadius: '4px',
          border: `1px solid ${isSafe ? 'var(--safe-emerald)' : 'var(--danger-crimson)'}`
        }}>
          {isSafe ? 'SAFE & ON-ROUTE' : 'ATTENTION REQUIRED'}
        </span>
      </div>

      {/* Device Telemetry Gauges Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        <div style={{
          backgroundColor: 'var(--surface-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '8px',
          padding: '10px 12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '10px', color: 'var(--text-muted)' }}>
            <BatteryCharging size={13} color="var(--safe-emerald)" />
            <span>PHONE BATTERY</span>
          </div>
          <div className="mono-num" style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
            78% Normal
          </div>
          <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Estimated 4.2h runtime</div>
        </div>

        <div style={{
          backgroundColor: 'var(--surface-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '8px',
          padding: '10px 12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '10px', color: 'var(--text-muted)' }}>
            <Wifi size={13} color="var(--haven-blue)" />
            <span>CELLULAR SIGNAL</span>
          </div>
          <div className="mono-num" style={{ fontSize: '16px', fontWeight: 700, color: 'var(--haven-blue)', marginTop: '2px' }}>
            5G Ultra
          </div>
          <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Jio 5G · Low Latency (24ms)</div>
        </div>
      </div>

      {/* Route Adherence & Live GPS Coordinates */}
      <div style={{
        backgroundColor: 'var(--surface-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: '8px',
        padding: '12px 14px'
      }}>
        <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
          Route Adherence & Corridor Buffer
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '11px', color: 'var(--text-secondary)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Cross-Track Corridor Error:</span>
            <strong className="mono-num" style={{
              color: telemetry.crossTrackDistanceMeters > 50 ? 'var(--danger-crimson)' : 'var(--safe-emerald)'
            }}>
              {telemetry.crossTrackDistanceMeters}m (Threshold: 50m)
            </strong>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Live Movement Speed:</span>
            <strong className="mono-num" style={{ color: 'var(--text-primary)' }}>
              {telemetry.speedKmh.toFixed(1)} km/h
            </strong>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Current Coordinate:</span>
            <strong className="mono-num" style={{ color: 'var(--haven-blue)' }}>
              {lat.toFixed(5)}° N, {lng.toFixed(5)}° E
            </strong>
          </div>
        </div>

        <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' }}>
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-civic"
            style={{ width: '100%', justifyContent: 'center', fontSize: '11px', color: '#93c5fd' }}
          >
            <ExternalLink size={12} /> Open Real-Time Location in Google Maps
          </a>
        </div>
      </div>

      {/* Guardian Escalation Actions */}
      <div style={{
        backgroundColor: 'var(--surface-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: '8px',
        padding: '12px 14px'
      }}>
        <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '10px' }}>
          Guardian Instant Escalation Hub
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{
            padding: '8px 12px',
            fontSize: '11px',
            backgroundColor: 'var(--surface-elevated)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '6px',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            lineHeight: 1.4
          }}>
            <Phone size={14} style={{ flexShrink: 0 }} />
            <span>No commuter phone number is linked in this view. Call them directly from your phone if needed.</span>
          </div>

          <a
            href="tel:112"
            className="btn-civic btn-danger-crimson"
            style={{ padding: '10px 12px', fontSize: '13px', fontWeight: 800, textDecoration: 'none', justifyContent: 'center' }}
          >
            <PhoneCall size={15} />
            <span>Call Police (112)</span>
          </a>
        </div>

        <div style={{
          marginTop: '10px',
          padding: '8px 10px',
          backgroundColor: 'rgba(245, 158, 11, 0.1)',
          border: '1px solid rgba(245, 158, 11, 0.35)',
          borderRadius: '6px',
          fontSize: '11px',
          color: '#fde68a',
          lineHeight: 1.45
        }}>
          This app cannot automatically send telematics or file tickets with police. Call <strong>112</strong> directly and share the coordinates shown above ({lat.toFixed(5)}° N, {lng.toFixed(5)}° E).
        </div>
      </div>
    </div>
  );
};
