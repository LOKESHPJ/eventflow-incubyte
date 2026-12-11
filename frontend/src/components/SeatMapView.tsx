import { useMemo, useState } from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import type { Seat, SeatMap } from '../api';
import { money } from '../lib/format';

type Props = {
  map: SeatMap;
  selected: number[];
  tierFilter: string;
  bestseller: number[];
  onToggle: (seat: Seat) => void;
};

type DisplaySeat = Seat & { displayX: number };

const TIER_COLORS: Record<string, string> = {
  VIP: '#f25f7a',
  PREMIUM: '#b16cff',
  REGULAR: '#4fa3ff',
  ECONOMY: '#43d17a',
  ACCESSIBLE: '#9aa4b2',
};

export default function SeatMapView({ map, selected, tierFilter, bestseller, onToggle }: Props) {
  const [zoom, setZoom] = useState(1);
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const bestsellerSet = useMemo(() => new Set(bestseller), [bestseller]);
  const circularLayout = map.layout_key === 'stadium' || map.layout_key === 'comedy';
  const theatreLayout = map.layout_key === 'theatre';
  const curvedLayout = circularLayout || theatreLayout;
  const sectionColorMap = useMemo(
    () => new Map(map.sections.map((section) => [section.code, section.color])),
    [map.sections],
  );

  const displaySeats = useMemo<DisplaySeat[]>(() => {
    const rows = new Map<string, Seat[]>();
    for (const seat of map.seats) {
      const key = `${seat.section_id}-${seat.row_label}`;
      rows.set(key, [...(rows.get(key) ?? []), seat]);
    }
    const positions = new Map<number, number>();
    for (const row of rows.values()) {
      row.sort((a, b) => a.seat_number - b.seat_number);
      const aisleAfter = Math.ceil(row.length / 2);
      row.forEach((seat, index) => {
        positions.set(seat.id, seat.x + (!curvedLayout && index >= aisleAfter ? 36 : 0));
      });
    }
    return map.seats.map((seat) => ({ ...seat, displayX: positions.get(seat.id) ?? seat.x }));
  }, [map.seats, curvedLayout]);

  const bounds = useMemo(() => {
    const xs = displaySeats.map((seat) => seat.displayX);
    const ys = displaySeats.map((seat) => seat.y);
    const minX = Math.min(...xs) - 62;
    const maxX = Math.max(...xs) + 34;
    const minY = Math.min(...ys) - (theatreLayout ? 150 : 94);
    const maxY = Math.max(...ys) + 36;
    return { minX, maxX, minY, maxY, width: maxX - minX, height: maxY - minY };
  }, [displaySeats]);

  const centerX = bounds.minX + bounds.width / 2;
  const centerY = bounds.minY + bounds.height / 2;
  const seatCenterX = displaySeats.length
    ? (Math.min(...displaySeats.map((seat) => seat.displayX)) + Math.max(...displaySeats.map((seat) => seat.displayX))) / 2
    : centerX;
  const seatCenterY = displaySeats.length
    ? (Math.min(...displaySeats.map((seat) => seat.y)) + Math.max(...displaySeats.map((seat) => seat.y))) / 2
    : centerY;
  const stageY = bounds.minY + 10;
  const stageWidth = Math.min(theatreLayout ? 360 : 330, bounds.width * 0.46);

  const sectionLabels = useMemo(() => {
    const groups = new Map<number, DisplaySeat[]>();
    for (const seat of displaySeats) {
      groups.set(seat.section_id, [...(groups.get(seat.section_id) ?? []), seat]);
    }
    return [...groups.entries()].map(([id, seats]) => {
      const xs = seats.map((seat) => seat.displayX);
      return {
        id,
        label: `${money(Math.min(...seats.map((seat) => seat.price_cents)) / 100)} · ${(seats[0]?.tier ?? '').toUpperCase()}`,
        x: (Math.min(...xs) + Math.max(...xs)) / 2,
        y: Math.min(...seats.map((seat) => seat.y)) - 18,
      };
    });
  }, [displaySeats]);

  const rowLabels = useMemo(() => {
    const rows = new Map<string, DisplaySeat>();
    for (const seat of displaySeats) {
      const key = `${seat.section_id}-${seat.row_label}`;
      const current = rows.get(key);
      if (!current || seat.displayX < current.displayX) rows.set(key, seat);
    }
    return [...rows.entries()].map(([key, seat]) => ({
      key,
      x: seat.displayX - 24,
      y: seat.y + 3,
      label: seat.row_label,
    }));
  }, [displaySeats]);

  const tierLegend = useMemo(() => {
    const found = new Map<string, { tier: string; color: string; min: number }>();
    for (const seat of map.seats) {
      const current = found.get(seat.tier);
      if (!current) {
        found.set(seat.tier, {
          tier: seat.tier,
          color: TIER_COLORS[seat.tier] ?? sectionColorMap.get(seat.section_code) ?? '#c9c1ee',
          min: seat.price_cents,
        });
      } else if (seat.price_cents < current.min) {
        current.min = seat.price_cents;
      }
    }
    return [...found.values()].sort((a, b) => b.min - a.min);
  }, [map.seats, sectionColorMap]);

  const dimmed = (seat: Seat) => tierFilter !== 'all' && seat.tier !== tierFilter;

  return (
    <div className="seatmap-shell">
      {theatreLayout && (
        <div className="theatre-price-bar" aria-label="Ticket prices from high to low">
          {tierLegend.map((tier) => (
            <span key={tier.tier}>
              <i style={{ background: tier.color }} /> {tier.tier} <b>{money(tier.min / 100)}</b>
            </span>
          ))}
        </div>
      )}
      <div className="seatmap-toolbar" role="group" aria-label="Seat map zoom">
        <button type="button" onClick={() => setZoom((value) => Math.min(1.8, Number((value + 0.15).toFixed(2))))} aria-label="Zoom in">
          <Plus size={15} />
        </button>
        <span>{Math.round(zoom * 100)}%</span>
        <button type="button" onClick={() => setZoom((value) => Math.max(1, Number((value - 0.15).toFixed(2))))} aria-label="Zoom out">
          <Minus size={15} />
        </button>
        <button type="button" onClick={() => setZoom(1)} aria-label="Reset zoom"><Maximize2 size={14} /></button>
      </div>

      <div className={`seatmap-canvas ${map.layout_key ?? 'theatre'}`}>
        <svg
          viewBox={`${bounds.minX} ${bounds.minY} ${bounds.width} ${bounds.height}`}
          role="group"
          aria-label={`Interactive seat map for ${map.show.venue_name}`}
        >
          <defs>
            <linearGradient id="stage-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1d5a44" />
              <stop offset="100%" stopColor="#0d2119" />
            </linearGradient>
            <pattern id="sold-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="5" stroke="rgba(90,90,90,.18)" strokeWidth="1" />
            </pattern>
          </defs>

          <g transform={zoom === 1 ? undefined : `translate(${centerX} ${centerY}) scale(${zoom}) translate(${-centerX} ${-centerY})`}>
            <g className="stage-group">
              {map.layout_key === 'theatre' ? (
                <>
                  <path
                    d={`M ${seatCenterX - stageWidth / 2} ${stageY + 44} Q ${seatCenterX} ${stageY - 8} ${seatCenterX + stageWidth / 2} ${stageY + 44} L ${seatCenterX + stageWidth / 2} ${stageY + 62} Q ${seatCenterX} ${stageY + 10} ${seatCenterX - stageWidth / 2} ${stageY + 62} Z`}
                    fill="url(#stage-fill)"
                  />
                  <text x={seatCenterX} y={stageY + 58} textAnchor="middle" className="stage-text theatre-stage-label">STAGE</text>
                </>
              ) : map.layout_key === 'stadium' ? (
                <>
                  <ellipse cx={seatCenterX} cy={seatCenterY} rx={92} ry={56} fill="url(#stage-fill)" />
                  <ellipse cx={seatCenterX} cy={seatCenterY} rx={92} ry={56} fill="none" stroke="rgba(216,255,106,.35)" strokeWidth="1.4" strokeDasharray="4 6" />
                  <line x1={seatCenterX} y1={seatCenterY - 56} x2={seatCenterX} y2={seatCenterY + 56} stroke="rgba(216,255,106,.22)" strokeWidth="1.2" />
                  <circle cx={seatCenterX} cy={seatCenterY} r={12} fill="none" stroke="rgba(216,255,106,.22)" strokeWidth="1.2" />
                  <text x={seatCenterX} y={seatCenterY + 4} textAnchor="middle" className="stage-text">{map.stage_label}</text>
                </>
              ) : map.layout_key === 'comedy' ? (
                <>
                  <path
                    d={`M ${seatCenterX - stageWidth / 2 - 22} ${stageY + 54} Q ${seatCenterX} ${stageY + 12} ${seatCenterX + stageWidth / 2 + 22} ${stageY + 54}`}
                    fill="none"
                    stroke="rgba(216,255,106,.18)"
                    strokeWidth="14"
                  />
                  <rect x={seatCenterX - stageWidth / 2} y={stageY + 18} width={stageWidth} height={30} rx={15} fill="url(#stage-fill)" />
                  <text x={seatCenterX} y={stageY + 37} textAnchor="middle" className="stage-text">{map.stage_label}</text>
                </>
              ) : (
                <>
                  <path
                    d={`M ${centerX - stageWidth / 2 - 34} ${stageY + 58} Q ${centerX} ${stageY - 20} ${centerX + stageWidth / 2 + 34} ${stageY + 58}`}
                    fill="none"
                    stroke="rgba(216,255,106,.18)"
                    strokeWidth="16"
                  />
                  <rect x={centerX - stageWidth / 2} y={stageY} width={stageWidth} height={30} rx={6} fill="url(#stage-fill)" />
                  <text x={centerX} y={stageY + 19} textAnchor="middle" className="stage-text">{map.stage_label}</text>
                  <path d={`M ${centerX - stageWidth / 2 + 16} ${stageY + 36} H ${centerX + stageWidth / 2 - 16}`} className="stage-glow" />
                </>
              )}
            </g>

            {!circularLayout && !theatreLayout && sectionLabels.map((section) => (
              <text key={section.id} x={section.x} y={section.y} textAnchor="middle" className="tier-label">
                {section.label}
              </text>
            ))}

            {!circularLayout && rowLabels.map((row) => (
              <text key={row.key} x={row.x} y={row.y} textAnchor="middle" className="row-label">{row.label}</text>
            ))}

            {displaySeats.map((seat) => {
              const isSelected = selectedSet.has(seat.id);
              const isBestseller = bestsellerSet.has(seat.id) && seat.status === 'available';
              const isDimmed = dimmed(seat);
              const isAvailable = seat.status === 'available';
              const isAccessible = seat.kind === 'accessible';

              let fill = '#fffdf8';
              let stroke = '#123c2e';
              let strokeWidth = 1.2;
              let textColor = '#123c2e';

              if (isSelected) {
                fill = '#d8ff6a';
                stroke = '#123c2e';
                strokeWidth = 2.2;
                textColor = '#123c2e';
              } else if (isBestseller) {
                fill = '#fff3ee';
                stroke = '#f2785c';
                strokeWidth = 1.8;
                textColor = '#a4412c';
              } else if (!isAvailable) {
                fill = seat.status === 'held' ? '#efeadf' : '#e6e1d6';
                stroke = '#d8d0bd';
                textColor = '#a8a294';
              } else if (isAccessible) {
                stroke = '#4a9fd8';
                textColor = '#2f6f96';
              }

              return (
                <g
                  key={seat.id}
                  className={`seat-node ${seat.status}${isSelected ? ' selected' : ''}${isBestseller ? ' bestseller' : ''}${isDimmed ? ' dimmed' : ''}`}
                  role="button"
                  tabIndex={isAvailable && !isDimmed ? 0 : -1}
                  aria-label={`${seat.seat_label}, ${seat.section_name}, ${money(seat.price_cents / 100)}${isSelected ? ', selected' : `, ${seat.status}`}${isAccessible ? ', accessible seat' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => { if (isAvailable && !isDimmed) onToggle(seat); }}
                  onKeyDown={(event) => {
                    if ((event.key === 'Enter' || event.key === ' ') && isAvailable && !isDimmed) {
                      event.preventDefault();
                      onToggle(seat);
                    }
                  }}
                >
                  <title>{`${seat.seat_label} · ${seat.section_name} · ${money(seat.price_cents / 100)}`}</title>
                  <rect
                    x={seat.displayX - 10}
                    y={seat.y - 10}
                    width={20}
                    height={20}
                    rx={4}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={strokeWidth}
                  />
                  {!isAvailable && !isSelected && (
                    <rect x={seat.displayX - 10} y={seat.y - 10} width={20} height={20} rx={4} fill="url(#sold-hatch)" />
                  )}
                  {isAccessible ? (
                    <text x={seat.displayX} y={seat.y + 2.7} textAnchor="middle" className="seat-symbol" fill={textColor}>♿</text>
                  ) : (
                    <text x={seat.displayX} y={seat.y + 2.4} textAnchor="middle" className="seat-number" fill={textColor}>
                      {String(seat.seat_number).padStart(2, '0')}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      <div className="seatmap-legend bms">
        <span><i className="legend-seat available" /> Available</span>
        <span><i className="legend-seat sold" /> Sold</span>
        <span><i className="legend-seat bestseller" /> Smart pick</span>
        <span><i className="legend-seat selected" /> Selected</span>
        <span><i className="legend-seat accessible">♿</i> Accessible</span>
      </div>

      {circularLayout && (
        <div className="tier-legend">
          {tierLegend.map((tier) => (
            <span key={tier.tier}>
              <i style={{ background: tier.color }} /> {tier.tier} <small>from {money(tier.min / 100)}</small>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
