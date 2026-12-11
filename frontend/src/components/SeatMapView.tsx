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

export default function SeatMapView({ map, selected, tierFilter, bestseller, onToggle }: Props) {
  const [zoom, setZoom] = useState(1);
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const bestsellerSet = useMemo(() => new Set(bestseller), [bestseller]);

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
        positions.set(seat.id, seat.x + (index >= aisleAfter ? 36 : 0));
      });
    }
    return map.seats.map((seat) => ({ ...seat, displayX: positions.get(seat.id) ?? seat.x }));
  }, [map.seats]);

  const bounds = useMemo(() => {
    const xs = displaySeats.map((seat) => seat.displayX);
    const ys = displaySeats.map((seat) => seat.y);
    const minX = Math.min(...xs, 0) - 62;
    const maxX = Math.max(...xs, 640) + 34;
    const minY = Math.min(...ys, 100) - 94;
    const maxY = Math.max(...ys, 500) + 36;
    return { minX, maxX, minY, maxY, width: maxX - minX, height: maxY - minY };
  }, [displaySeats]);

  const centerX = bounds.minX + bounds.width / 2;
  const centerY = bounds.minY + bounds.height / 2;
  const stageY = bounds.minY + 10;
  const stageWidth = Math.min(330, bounds.width * 0.46);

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

  const dimmed = (seat: Seat) => tierFilter !== 'all' && seat.tier !== tierFilter;

  return (
    <div className="seatmap-shell">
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

      <div className="seatmap-canvas">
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
              <path
                d={`M ${centerX - stageWidth / 2 - 34} ${stageY + 58} Q ${centerX} ${stageY - 20} ${centerX + stageWidth / 2 + 34} ${stageY + 58}`}
                fill="none"
                stroke="rgba(216,255,106,.18)"
                strokeWidth="16"
              />
              <rect x={centerX - stageWidth / 2} y={stageY} width={stageWidth} height={30} rx={6} fill="url(#stage-fill)" />
              <text x={centerX} y={stageY + 19} textAnchor="middle" className="stage-text">{map.stage_label}</text>
              <path d={`M ${centerX - stageWidth / 2 + 16} ${stageY + 36} H ${centerX + stageWidth / 2 - 16}`} className="stage-glow" />
            </g>

            {sectionLabels.map((section) => (
              <text key={section.id} x={section.x} y={section.y} textAnchor="middle" className="tier-label">
                {section.label}
              </text>
            ))}

            {rowLabels.map((row) => (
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
    </div>
  );
}
