/** One bar per label. Counts only, so the scale uses whole numbers. */
export function BarChart({
  caption,
  unit,
  data,
}: {
  caption: string;
  unit: string;
  data: { label: string; value: number }[];
}) {
  const max = Math.max(1, ...data.map((item) => item.value));
  const step = Math.ceil(max / 4);
  const top = step * Math.ceil(max / step);
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => top - i * step);
  return (
    <div className="chart">
      <div className="chart-plot" aria-hidden>
        {ticks.map((tick) => (
          <div
            key={tick}
            className="chart-tick"
            style={{ bottom: `${(tick / top) * 100}%` }}
          >
            <span>{tick}</span>
          </div>
        ))}
        <div className="chart-bars">
          {data.map((item) => (
            <div className="chart-slot" key={item.label}>
              <div
                className="chart-bar"
                style={{ height: `${(item.value / top) * 100}%` }}
              />
              <span className="chart-label">{item.label}</span>
              <span className="chart-tip">
                <strong>
                  {item.value} {unit}
                  {item.value === 1 ? "" : "s"}
                </strong>
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </div>
      <table className="sr-only">
        <caption>{caption}</caption>
        <tbody>
          {data.map((item) => (
            <tr key={item.label}>
              <th scope="row">{item.label}</th>
              <td>{item.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
