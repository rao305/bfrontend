import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Area,
  AreaChart
} from 'recharts';

interface GPADataPoint {
  semester: string;
  semesterGPA: number;
  cumulativeGPA: number;
  credits: number;
  year: number;
  season: string;
}

interface GPAPerformanceChartProps {
  gpaData: GPADataPoint[];
  className?: string;
  height?: string;
}

const GPAPerformanceChart: React.FC<GPAPerformanceChartProps> = ({ 
  gpaData, 
  className = "",
  height = "h-64"
}) => {
  // Custom tooltip component
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-neutral-900 border border-neutral-700 rounded-lg p-3 shadow-lg">
          <p className="text-neutral-200 font-semibold mb-2">{label}</p>
          <div className="space-y-1 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
              <span className="text-neutral-400">Semester GPA:</span>
              <span className="text-yellow-400 font-semibold">{data.semesterGPA.toFixed(2)}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              <span className="text-neutral-400">Cumulative GPA:</span>
              <span className="text-blue-400 font-semibold">{data.cumulativeGPA.toFixed(2)}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-neutral-400">Credits:</span>
              <span className="text-neutral-200">{data.credits}</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  // Format semester name for x-axis
  const formatSemesterName = (semester: string) => {
    // Convert "Fall 2023" to "F'23"
    const [season, year] = semester.split(' ');
    const shortSeason = season.charAt(0);
    const shortYear = year ? `'${year.slice(-2)}` : '';
    return `${shortSeason}${shortYear}`;
  };

  // If no data, show empty state
  if (!gpaData || gpaData.length === 0) {
    return (
      <div className={`flex items-center justify-center h-64 ${className}`}>
        <div className="text-center">
          <div className="text-6xl mb-4">📊</div>
          <div className="text-neutral-400 text-lg mb-2">No GPA Data Available</div>
          <div className="text-neutral-500 text-sm">
            Upload your transcript to see your GPA performance over time
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full ${className}`}>
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold text-neutral-200">GPA Performance Over Time</h3>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
              <span className="text-neutral-400">Semester GPA</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              <span className="text-neutral-400">Cumulative GPA</span>
            </div>
          </div>
        </div>
      </div>
      
      <div className={`${height} w-full`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={gpaData}
            margin={{
              top: 10,
              right: 30,
              left: 10,
              bottom: 20,
            }}
          >
            <CartesianGrid 
              strokeDasharray="3 3" 
              stroke="#374151" 
              opacity={0.3}
            />
            <XAxis 
              dataKey="semester"
              tickFormatter={formatSemesterName}
              stroke="#9CA3AF"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis 
              domain={[0, 4]}
              stroke="#9CA3AF"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              ticks={[0, 1, 2, 3, 4]}
            />
            <Tooltip content={<CustomTooltip />} />
            
            {/* Reference line for Dean's List requirement */}
            <ReferenceLine 
              y={3.5} 
              stroke="#F59E0B" 
              strokeDasharray="5 5" 
              opacity={0.7}
              label={{ value: "Dean's List (3.5)", position: "insideTopRight" }}
            />
            
            {/* Semester GPA Line */}
            <Line
              type="monotone"
              dataKey="semesterGPA"
              stroke="#EAB308"
              strokeWidth={3}
              dot={{ 
                fill: "#EAB308", 
                strokeWidth: 2, 
                stroke: "#1F2937",
                r: 4
              }}
              activeDot={{ 
                r: 6, 
                stroke: "#EAB308",
                strokeWidth: 2,
                fill: "#FEF3C7"
              }}
            />
            
            {/* Cumulative GPA Line */}
            <Line
              type="monotone"
              dataKey="cumulativeGPA"
              stroke="#3B82F6"
              strokeWidth={2}
              dot={{ 
                fill: "#3B82F6", 
                strokeWidth: 2, 
                stroke: "#1F2937",
                r: 3
              }}
              activeDot={{ 
                r: 5, 
                stroke: "#3B82F6",
                strokeWidth: 2,
                fill: "#DBEAFE"
              }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      
      {/* Summary Statistics */}
      <div className="mt-4 grid grid-cols-3 gap-4 text-center text-sm">
        <div className="bg-neutral-800/50 rounded-lg p-3">
          <div className="text-neutral-400 mb-1">Highest Semester</div>
          <div className="text-yellow-400 font-semibold">
            {Math.max(...gpaData.map(d => d.semesterGPA)).toFixed(2)}
          </div>
        </div>
        <div className="bg-neutral-800/50 rounded-lg p-3">
          <div className="text-neutral-400 mb-1">Current Cumulative</div>
          <div className="text-blue-400 font-semibold">
            {gpaData[gpaData.length - 1]?.cumulativeGPA.toFixed(2) || 'N/A'}
          </div>
        </div>
        <div className="bg-neutral-800/50 rounded-lg p-3">
          <div className="text-neutral-400 mb-1">Total Semesters</div>
          <div className="text-neutral-200 font-semibold">
            {gpaData.length}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GPAPerformanceChart;