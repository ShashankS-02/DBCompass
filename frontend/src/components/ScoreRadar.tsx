import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from "recharts";
import { DIMENSION_LABELS } from "../lib/dimensions";
import { useChartColors } from "../lib/useTheme";

export default function ScoreRadar({ scores }: { scores: Record<string, number> }) {
  const colors = useChartColors();
  const data = Object.keys(DIMENSION_LABELS).map((dimension) => ({
    dimension: DIMENSION_LABELS[dimension],
    score: Math.round(scores[dimension] ?? 0),
  }));

  return (
    <div className="h-56 w-full" role="img" aria-label="Score by dimension">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="70%">
          <PolarGrid stroke={colors.grid} />
          <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 11, fill: colors.axis }} />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Radar
            dataKey="score"
            stroke={colors.primary}
            strokeWidth={2}
            fill={colors.secondary}
            fillOpacity={0.18}
            isAnimationActive
            animationDuration={900}
          />
          <Tooltip
            formatter={(value: number) => [`${value}/100`, "Score"]}
            contentStyle={{ background: colors.tooltipBg, border: `1px solid ${colors.grid}`, borderRadius: 12, color: colors.tooltipText }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
