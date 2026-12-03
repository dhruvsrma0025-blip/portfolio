const COLORS = [
  "#8a2f2b",
  "#b9863f",
  "#3f6b55",
  "#3f5f7a",
  "#6b4b6e",
  "#7a7065",
  "#9a4a35",
  "#54736a",
];

function dayLabel(isoDate) {
  if (!isoDate) return "";
  const date = new Date(`${isoDate}T00:00:00Z`);
  return new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(date);
}

export function MessagesBarChart({ data = [] }) {
  const max = Math.max(1, ...data.map((item) => item.count));
  const total = data.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="adm-chart">
      <div className="adm-chart-summary">
        <div>
          <span className="adm-chart-kicker">Last 7 days</span>
          <strong>{total}</strong>
          <span className="adm-chart-muted">
            {total === 1 ? "message" : "messages"} received
          </span>
        </div>
        <span className="adm-chart-pill">Live inbox</span>
      </div>

      <div
        className="adm-bar-chart"
        role="img"
        aria-label={`Messages over the last seven days: ${data
          .map((item) => `${dayLabel(item.date)} ${item.count}`)
          .join(", ")}`}
      >
        {data.map((item) => {
          const height = item.count === 0 ? 3 : Math.max(10, (item.count / max) * 100);
          return (
            <div className="adm-bar-col" key={item.date}>
              <span className="adm-bar-value">{item.count || ""}</span>
              <div className="adm-bar-track">
                <span
                  className={`adm-bar-fill ${item.count ? "" : "is-empty"}`}
                  style={{ height: `${height}%` }}
                />
              </div>
              <span className="adm-bar-label">{dayLabel(item.date)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SkillsDonut({ data = [] }) {
  const total = data.reduce((sum, item) => sum + item.count, 0);
  let offset = 0;

  const segments = data.map((item, index) => {
    const percent = total ? (item.count / total) * 100 : 0;
    const segment = {
      ...item,
      percent,
      offset,
      color: COLORS[index % COLORS.length],
    };
    offset += percent;
    return segment;
  });

  return (
    <div className="adm-donut-wrap">
      <div className="adm-donut-chart">
        <svg viewBox="0 0 42 42" role="img" aria-label="Skills by category">
          <circle
            className="adm-donut-track"
            cx="21"
            cy="21"
            r="15.9155"
            fill="none"
            strokeWidth="5"
          />
          {segments.map((segment) => (
            <circle
              key={segment.category}
              className="adm-donut-segment"
              cx="21"
              cy="21"
              r="15.9155"
              fill="none"
              stroke={segment.color}
              strokeWidth="5"
              pathLength="100"
              strokeDasharray={`${segment.percent} ${100 - segment.percent}`}
              strokeDashoffset={-segment.offset}
              strokeLinecap="butt"
            />
          ))}
        </svg>
        <div className="adm-donut-center">
          <strong>{total}</strong>
          <span>skills</span>
        </div>
      </div>

      <div className="adm-legend">
        {data.map((item, index) => (
          <div className="adm-legend-row" key={item.category}>
            <span
              className="adm-legend-dot"
              style={{ background: COLORS[index % COLORS.length] }}
            />
            <span className="adm-legend-label">{item.category}</span>
            <span className="adm-legend-count">{item.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
