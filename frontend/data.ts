export const demo = import.meta.env.VITE_MODE !== "api";
const telegramWindow = window as Window & { leadflowLaunch?: string | null };
let launch = telegramWindow.leadflowLaunch ?? new URLSearchParams(location.hash.slice(1)).get("tgWebAppData");
delete telegramWindow.leadflowLaunch;
export const oldTelegramDemo = demo && (launch !== null || location.hash.includes("tgWebAppVersion=") || !!(window as any).Telegram?.WebApp?.initData);
export const stages = [
  "Новая",
  "В работе",
  "Предложение отправлено",
  "Оплачена",
  "Закрыта",
];
export type Lead = {
  id: number;
  name: string;
  contact: string;
  category: string;
  service: string;
  budget: number;
  task: string;
  deadline: string;
  created: string;
  status: number;
};
export type Data = {
  leads: Lead[];
  events: { id: number; lead: number; text: string; created: string }[];
  catalog: Record<string, string[]>;
  prefs: { seen?: number; compact?: boolean; contacts?: boolean };
};
export const money = (n: number) => n.toLocaleString("ru-RU") + " ₽";
export function day(offset: number) {
  let date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return date;
}
export const date = (v: Date | string) =>
  new Date(v)
    .toLocaleDateString("ru-RU", { day: "numeric", month: "short" })
    .replace(".", "");
export const stamp = (v: string) =>
  date(v) + ", " + new Date(v).toTimeString().slice(0, 5);
function seed(): Data {
  const catalog = {
    Разработка: ["Интернет-магазин", "Лендинг", "Корпоративный сайт"],
    Дизайн: ["UI/UX-дизайн", "Брендинг"],
    Автоматизация: ["Telegram-бот", "Интеграция CRM"],
  };
  const names =
    "Анна Соколова,Михаил Орлов,Елена Волкова,Дмитрий Смирнов,София Морозова,Илья Лебедев,Мария Ветрова,Артём Громов,Алиса Белова,Денис Крылов,Ольга Зорина,Павел Рощин,Кира Ланская,Вадим Горин,Дарья Светлова,Роман Лисин,Вера Речная,Максим Белов,Нина Астахова,Иван Сергеев".split(
      ",",
    );
  const services = Object.entries(catalog).flatMap(([category, items]) =>
    items.map((service) => ({ category, service })),
  );
  const tasks = [
    "Добавить каталог товаров, корзину и оплату онлайн.",
    "Собрать страницу для записи на открытый урок.",
    "Обновить сайт компании и добавить раздел проектов.",
    "Упростить оформление заказа в мобильном приложении.",
    "Разработать фирменный стиль для кофейни.",
    "Автоматизировать запись клиентов в студию.",
    "Передавать обращения с сайта в отдел продаж.",
  ];
  const leads: Lead[] = [];
  const counts = [
    22,
    16,
    24,
    13,
    21,
    11,
    8,
    12,
    10,
    15,
    9,
    13,
    8,
    18,
    ...Array.from({ length: 46 }, (_, i) => 4 + ((i * 7) % 12)),
  ];
  counts.forEach((count, d) => {
    for (let j = 0; j < count; j++) {
      const i = leads.length,
        k = [1, 5, 0, 3, 4, 2, 6][(i * 15) % 7],
        n = (i * 41) % names.length;
      const status =
        i >= 115 && i < 145 && i % 20 === 2 ? 4 : i < 5
          ? [0, 1, 2, 3, 0][i]
          : [0, 1, 3, 2, 1, 0, 3, 4, 1, 0, 2, 3, 1, 0, 2, 4, 3, 0, 1, 0][
              i % 20
            ];
      const created = new Date(
        day(-d).getTime() +
          ((d ? 72000000 : Date.now() - day(0).getTime()) * (count - j)) /
            (count + 0.12),
      ).toISOString();
      leads.push({
        id: 1486 - i,
        name: names[n],
        contact: "client" + (n + 1) + "@example.test",
        ...services[k],
        budget: [180000, 85000, 260000, 120000, 95000, 65000, 140000][k],
        deadline: ["2 недели", "До конца месяца", "По договорённости"][i % 3],
        task: tasks[k],
        created,
        status,
      });
    }
  });
  const events = leads.flatMap((l) => [
    ...(l.status
      ? [
          {
            id: l.id * 2 + 1,
            lead: l.id,
            text: stages[0] + " → " + stages[l.status],
            created: l.created,
          },
        ]
      : []),
    {
      id: l.id * 2,
      lead: l.id,
      text: "Заявка создана через Telegram",
      created: l.created,
    },
  ]);
  return { catalog, leads, events, prefs: { seen: events[3].id } };
}
const storage = "leadflow.v1";
export async function request(
  path = "state",
  body?: unknown,
  method = body ? "POST" : "GET",
) {
  const r = await fetch("/api/" + path, {
    method,
    headers: { "X-Leadflow": "crm", "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (r.status === 401 && path !== "login") throw Error("auth");
  if (!r.ok) {
    const msg = (await r.json().catch(() => ({}))).detail;
    throw Error(
      typeof msg === "string" ? msg : "Проверьте данные и повторите попытку",
    );
  }
  return r.json();
}
export async function load(): Promise<Data> {
  if (!demo) {
    if (launch) {
      const init_data = launch;
      launch = null;
      await request("telegram", {init_data});
    }
    return request();
  }
  const saved = localStorage.getItem(storage);
  if (saved) return JSON.parse(saved);
  const d = seed();
  localStorage.setItem(storage, JSON.stringify(d));
  return d;
}
export async function mutate(path: string, body: any, method: string) {
  if (!demo) {
    await request(path, body, method);
    return load();
  }
  const data = await load();
  function log(lead: number, text: string) {
    data.events.unshift({
      lead,
      text,
      id: (data.events[0]?.id || 0) + 1,
      created: new Date().toISOString(),
    });
  }
  if (path === "prefs") data.prefs = body;
  else if (path === "catalog") data.catalog = body;
  else if (path === "leads") {
    const id = (data.leads[0]?.id || 0) + 1;
    if (!data.leads.some((l: any) => l.key === body.key)) {
      data.leads.unshift({
        ...body,
        id,
        status: 0,
        created: new Date().toISOString(),
      });
      log(id, "Заявка создана в CRM");
    }
  } else {
    const l = data.leads.find((l) => l.id === Number(path.split("/")[1]))!;
    if (body.note) log(l.id, "Заметка · " + body.note);
    if (body.status !== undefined && l.status !== body.status) {
      log(l.id, stages[l.status] + " → " + stages[body.status]);
      l.status = body.status;
    }
  }
  localStorage.setItem(storage, JSON.stringify(data));
  return data;
}
export function csv(rows: Lead[]) {
  const lines = [
    [
      "Номер",
      "Клиент",
      "Контакт",
      "Категория",
      "Услуга",
      "Бюджет",
      "Статус",
      "Задача",
      "Срок",
      "Дата",
    ],
    ...rows.map((l) => [
      l.id,
      l.name,
      l.contact,
      l.category,
      l.service,
      l.budget,
      stages[l.status],
      l.task,
      l.deadline,
      l.created,
    ]),
  ];
  const content = lines
    .map((r) =>
      r
        .map(
          (x) =>
            '"' +
            String(x)
              .replace(/^([\s]*[=+@-])/, "'$1")
              .replaceAll('"', '""') +
            '"',
        )
        .join(";"),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff" + content], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "leadflow.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

