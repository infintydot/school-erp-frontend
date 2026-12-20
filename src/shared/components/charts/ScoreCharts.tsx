import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { BAND_COLORS } from './chartColors';

const GRID_STROKE = '#e4e7f2';
const AXIS_TICK = { fontSize: 12, fill: '#5f6685' };
const PERCENT_TOOLTIP = (value: unknown) => `${Number(value).toFixed(1)}%`;

/** Score per exam, with the band limits drawn as dashed lines. */
export function ScoreTrendChart({ points }: { points: Array<{ label: string; percentage: number }> }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={points} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
        <XAxis dataKey="label" tick={AXIS_TICK} />
        <YAxis domain={[0, 100]} unit="%" tick={AXIS_TICK} width={48} />
        <Tooltip formatter={PERCENT_TOOLTIP} />
        <ReferenceLine y={40} stroke={BAND_COLORS.average} strokeDasharray="4 4" />
        <ReferenceLine y={66} stroke={BAND_COLORS.good} strokeDasharray="4 4" />
        <ReferenceLine y={86} stroke={BAND_COLORS.high} strokeDasharray="4 4" />
        <Line
          type="monotone"
          dataKey="percentage"
          name="Score"
          stroke={BAND_COLORS.good}
          strokeWidth={2.5}
          dot={{ r: 4 }}
          activeDot={{ r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

/** How many students fall in each band, with absent students shown apart. */
export function BucketChart({
  buckets,
  absentCount,
}: {
  buckets: { weak: number; average: number; good: number; high: number };
  absentCount: number;
}) {
  const data = [
    { name: 'Weak', count: buckets.weak, color: BAND_COLORS.weak },
    { name: 'Average', count: buckets.average, color: BAND_COLORS.average },
    { name: 'Good', count: buckets.good, color: BAND_COLORS.good },
    { name: 'High', count: buckets.high, color: BAND_COLORS.high },
    { name: 'Absent', count: absentCount, color: BAND_COLORS.absent },
  ];
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
        <XAxis dataKey="name" tick={AXIS_TICK} />
        <YAxis allowDecimals={false} tick={AXIS_TICK} width={36} />
        <Tooltip />
        <Bar dataKey="count" name="Students" radius={[6, 6, 0, 0]}>
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Average percentage in each section of an exam, such as 1-Mark, 2-Mark and 5-Mark. */
export function SectionChart({ sections }: { sections: Array<{ label: string; percentage: number }> }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={sections} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
        <XAxis dataKey="label" tick={AXIS_TICK} />
        <YAxis domain={[0, 100]} unit="%" tick={AXIS_TICK} width={48} />
        <Tooltip formatter={PERCENT_TOOLTIP} />
        <Bar dataKey="percentage" name="Average" fill={BAND_COLORS.good} radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
