import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Label } from 'recharts';

interface DonutChartProps {
  score: number;
}

const DonutChart: React.FC<DonutChartProps> = ({ score }) => {
  const data = [
    { name: 'Originality', value: score },
    { name: 'Plagiarism', value: 100 - score },
  ];

  // Determine color based on score
  const getColor = (s: number) => {
    if (s >= 80) return '#22c55e'; // Green
    if (s >= 50) return '#eab308'; // Yellow
    return '#ef4444'; // Red
  };

  const primaryColor = getColor(score);
  const secondaryColor = '#e2e8f0'; // Slate-200

  return (
    <div className="h-64 w-full relative flex justify-center items-center">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={80}
            outerRadius={100}
            startAngle={90}
            endAngle={-270}
            paddingAngle={0}
            dataKey="value"
            stroke="none"
          >
            <Cell key="cell-original" fill={primaryColor} />
            <Cell key="cell-plagiarized" fill={secondaryColor} />
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-5xl font-bold text-slate-800">{score}%</span>
        <span className="text-sm font-medium text-slate-500 uppercase tracking-wide mt-1">Originality</span>
      </div>
    </div>
  );
};

export default DonutChart;
