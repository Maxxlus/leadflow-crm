import { useState } from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  Inbox,
  Wallet,
  ChartNoAxesCombined,
  Layers,
} from "lucide-react";
import { day, date, stages, money, type Lead } from "./data";
export const colors = ["#3569ed", "#799dfb", "#b6caff", "#293448", "#dce1e9"];
function path(values: number[], w: number, h: number, max: number) {
  const points = values.map((v, i) => [
    (i * w) / (values.length - 1),
    h - (v * h) / max,
  ]);
  return points
    .map(([x, y], i) => {
      if (!i) return "M0 " + y;
      const [px, py] = points[i - 1],
        delta = (x - px) * 0.44;
      return (
        "C" +
        (px + delta) +
        " " +
        py +
        " " +
        (x - delta) +
        " " +
        y +
        " " +
        x +
        " " +
        y
      );
    })
    .join(" ");
}
export function Charts({
  leads,
  period,
  filter,
}: {
  leads: Lead[];
  period: number;
  filter: (i: number) => void;
}) {
  const [hover, setHover] = useState<number>();
  const dates = Array.from({ length: period * 2 }, (_, i) =>
    day(i - period * 2 + 1),
  );
  const buckets = dates.map((d, i) =>
    leads.filter(
      (l) =>
        new Date(l.created) >= d &&
        new Date(l.created) < (dates[i + 1] || day(1)),
    ),
  );
  const current = buckets.slice(period),
    prev = buckets.slice(0, period),
    rows = current.flat();
  const paid = (arr: Lead[]) => arr.filter((l) => l.status === 3);
  const metrics = [
    (a: Lead[]) => a.length,
    (a: Lead[]) => a.filter((l) => [1, 2].includes(l.status)).length,
    (a: Lead[]) => (a.length ? (paid(a).length / a.length) * 100 : 0),
    (a: Lead[]) => paid(a).reduce((s, l) => s + l.budget, 0),
  ];
  const a = current.map((x) => x.length),
    b = prev.map((x) => x.length);
  const max = Math.ceil(Math.max(1, ...a, ...b) / 4) * 4;
  let offset = 0;
  return (
    <>
      <div className="metrics">
        {["Всего заявок", "В работе", "Конверсия", "Сумма оплат"].map(
          (title, i) => {
            const Icon = [Inbox, Layers, ChartNoAxesCombined, Wallet][i],
              fn = metrics[i],
              n = fn(rows),
              old = fn(prev.flat()),
              diff = old ? ((n - old) * 100) / old : 0;
            const values = current.map(fn),
              Arrow = diff >= 0 ? ArrowUpRight : ArrowDownRight;
            return (
              <section
                key={title}
                title={
                  [
                    "Все обращения за период",
                    "В работе и с отправленным предложением",
                    "Доля оплаченных заявок",
                    "Сумма бюджетов оплаченных заявок",
                  ][i]
                }
              >
                <div className="flex items-center gap-2 text-slate-500">
                  <Icon size={16} />
                  {title}
                </div>
                <strong>
                  {i === 3
                    ? money(n)
                    : i === 2
                      ? n.toFixed(1).replace(".", ",") + "%"
                      : n}
                </strong>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className={"diff " + (diff < 0 ? "negative" : "")}>
                    {old && diff !== 0 ? <Arrow size={14} /> : null}
                    {old
                      ? Math.abs(diff).toFixed(1).replace(".", ",") + "%"
                      : "—"}
                  </span>
                  к прошлому периоду
                </div>
                <svg className="spark" viewBox="0 -3 84 34">
                  <path
                    d={path(values, 84, 28, Math.max(...values, 1))}
                    stroke="#4679f6"
                    strokeWidth="1.7"
                    fill="none"
                  />
                </svg>
              </section>
            );
          },
        )}
      </div>
      <div className="graphs">
        <section>
          <div className="graphHead">
            <h2>Динамика заявок</h2>
            <div className="legend">
              <i />
              Текущий период
              <i />
              Прошлый
            </div>
          </div>
          <div
            className="plot"
            onMouseLeave={() => setHover(undefined)}
            onMouseMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setHover(
                Math.round(((e.clientX - r.left) / r.width) * (period - 1)),
              );
            }}
          >
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} style={{ top: i * 25 + "%" }} className="gridline">
                <span>{(max * (4 - i)) / 4}</span>
              </div>
            ))}
            <svg
              viewBox="0 0 600 180"
              preserveAspectRatio="none"
              className="absolute w-full h-full overflow-visible"
            >
              <defs>
                <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
                  <stop stopColor="#467aff" stopOpacity=".18" />
                  <stop offset="1" stopColor="#467aff" stopOpacity=".01" />
                </linearGradient>
              </defs>
              <path
                d={path(a, 600, 180, max) + " L600 180H0Z"}
                fill="url(#fill)"
              />
              <path
                d={path(b, 600, 180, max)}
                stroke="#b5bdcc"
                strokeDasharray="5 5"
                strokeWidth="2"
                fill="none"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d={path(a, 600, 180, max)}
                stroke="#3569ed"
                strokeWidth="2.6"
                fill="none"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            {a.map((v, i) => (
              <div
                key={i}
                style={{ left: (i * 100) / (period - 1) + "%" }}
                className="axis"
              >
                {(i === period - 1 ||
                  (i % Math.ceil(period / 7) === 0 &&
                    period - i > Math.ceil(period / 8))) && (
                  <small>{date(dates[i + period])}</small>
                )}
                {(period === 7 || hover === i) && (
                  <b style={{ bottom: (v * 100) / max + "%" }} />
                )}
                {hover === i && (
                  <aside style={i >= period / 2 ? { right: 4 } : { left: 4 }}>
                    {date(dates[i + period])} · {v}
                    <br />
                    Ранее · {b[i]}
                  </aside>
                )}
              </div>
            ))}
          </div>
        </section>
        <section>
          <h2>По статусам</h2>
          <div className="distribution">
            <div className="donut">
              <svg viewBox="0 0 120 120">
                {!rows.length && (
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    stroke="#eee"
                    strokeWidth="14"
                    fill="none"
                  />
                )}
                {stages.map((s, i) => {
                  const fraction =
                      (rows.filter((l) => l.status === i).length /
                        (rows.length || 1)) *
                      100,
                    start = offset;
                  offset += fraction;
                  return (
                    <circle
                      key={s}
                      cx="60"
                      cy="60"
                      r="52"
                      pathLength="100"
                      stroke={colors[i]}
                      strokeWidth="14"
                      fill="none"
                      strokeDasharray={
                        Math.max(0, fraction - Math.min(0.55, fraction / 4)) +
                        " 100"
                      }
                      strokeDashoffset={-start}
                    />
                  );
                })}
              </svg>
              <div>
                <strong>{rows.length}</strong>Всего
              </div>
            </div>
            <div className="flex-1">
              {stages.map((s, i) => (
                <button
                  key={s}
                  onClick={() => filter(i)}
                  className="flex items-center w-full gap-2 py-2 hover:text-blue-600"
                >
                  <i style={{ background: colors[i] }} />
                  {i === 2 ? "Предложение" : s}
                  <b className="ml-auto">
                    {rows.filter((l) => l.status === i).length}
                  </b>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

