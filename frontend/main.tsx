import { createRoot } from "react-dom/client";
import { useEffect, useState, useRef } from "react";
import {
  LayoutDashboard,
  Columns3,
  Users,
  Boxes,
  Settings2,
  Search,
  Bell,
  Plus,
  ChevronRight,
  ChevronDown,
  PanelLeft,
  CalendarDays,
  ArrowRight,
  ArrowUpDown,
  Download,
  X,
  LogOut,
  Menu,
  Ellipsis,
  Trash2,
  Pencil,
  SlidersHorizontal,
  GripVertical,
  CheckCheck,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import { Charts, colors } from "./charts";
import {
  demo,
  oldTelegramDemo,
  request,
  load,
  mutate,
  csv,
  day,
  stages,
  money,
  stamp,
  type Data,
  type Lead,
} from "./data";
const pages = ["Обзор", "Воронка", "Клиенты", "Услуги", "Настройки"];
const hashes = ["overview", "board", "clients", "services", "settings"];
function route() {
  return Math.max(0, hashes.indexOf(location.hash.slice(1)));
}
function Logo() {
  return (
    <div className="logo">
      <svg width="30" height="30" viewBox="0 0 32 32" fill="#5282ff">
        <path d="M1 7 11 2v19L1 26zM14 6l10-5v10l-10 5zM14 19l17-8v10L14 30z" />
      </svg>
      LEADFLOW
    </div>
  );
}
function App() {
  const [data, set] = useState<Data>(),
    [err, error] = useState(""),
    [auth, login] = useState(false),
    [busy, lock] = useState(false);
  const [page, go] = useState(route),
    [panel, open] = useState(""),
    [mobile, menu] = useState(false),
    [small, collapse] = useState(false);
  const [period, range] = useState(7),
    [filter, status] = useState(-1),
    [query, search] = useState(""),
    [sort, order] = useState<keyof Lead>("created"),
    [desc, reverse] = useState(true),
    [limit, more] = useState(25);
  const [edit, category] = useState(""),
    [drag, over] = useState(-1),
    key = useRef(""),
    revision = useRef(0);
  function fail(e: Error) {
    if (e.message === "auth") {
      login(true);
      set(undefined);
      open("");
    } else
      error(
        e.message === "Failed to fetch"
          ? "Сервер недоступен. Проверьте соединение."
          : e.message,
      );
  }
  async function refresh() {
    const version = ++revision.current;
    try {
      const next = await load();
      if (version === revision.current) {
        set(next);
        login(false);
        error("");
      }
    } catch (e) {
      if (version === revision.current) fail(e as Error);
    }
  }
  useEffect(() => {
    const change = () => {
      go(route());
      menu(false);
      open("");
      more(25);
    };
    const shortcut = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        open("");
        menu(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        open("search");
      }
    };
    window.addEventListener("hashchange", change);
    window.addEventListener("keydown", shortcut);
    window.addEventListener("storage", refresh);
    refresh();
    return () => {
      window.removeEventListener("hashchange", change);
      window.removeEventListener("keydown", shortcut);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  useEffect(() => {
    if (!demo && data && !busy) {
      const activeRefresh = () => {
        if (document.visibilityState === "visible") void refresh();
      };
      document.addEventListener("visibilitychange", activeRefresh);
      const t = setInterval(activeRefresh, 15000);
      return () => {
        clearInterval(t);
        document.removeEventListener("visibilitychange", activeRefresh);
      };
    }
  }, [!!data, busy]);
  async function save(path: string, body: any, method = "PUT", close = false) {
    if (busy) return false;
    lock(true);
    revision.current++;
    error("");
    try {
      set(await mutate(path, body, method));
      if (close) open("");
      return true;
    } catch (e) {
      fail(e as Error);
      return false;
    } finally {
      lock(false);
    }
  }
  const notice = err && (
    <div role="alert" className="alert">
      {err}
      <button onClick={() => error("")}>
        <X />
      </button>
    </div>
  );
  if (auth)
    return (
      <div className="login">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            lock(true);
            try {
              await request("login", {
                password: new FormData(e.currentTarget).get("password"),
              });
              await refresh();
            } catch (e) {
              fail(e as Error);
            } finally {
              lock(false);
            }
          }}
        >
          <Logo />
          <h1>Вход в CRM</h1>
          <label>
            Пароль администратора
            <input
              type="password"
              autoComplete="current-password"
              name="password"
              required
            />
          </label>
          <button className="primary" disabled={busy}>
            Войти
          </button>
          {notice}
        </form>
      </div>
    );
  if (!data)
    return (
      <div className="login">
        {err ? (
          <section>
            {err}
            <button className="btn" onClick={refresh}>
              Повторить
            </button>
          </section>
        ) : (
          "Загрузка заявок…"
        )}
      </div>
    );
  const { leads, events, catalog, prefs } = data;
  const selected = leads.find((l) => String(l.id) === panel);
  const unread = events.filter((e) => e.id > (prefs.seen || 0)).length;
  const match = (l: Lead) =>
    [l.name, l.id, l.contact, l.service]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase());
  const rows = leads
    .filter(
      (l) =>
        match(l) &&
        (filter === -1 || l.status === filter) &&
        (!period || new Date(l.created) >= day(1 - period)),
    )
    .sort(
      (a, b) =>
        (desc ? -1 : 1) *
        (typeof a[sort] === "number"
          ? Number(a[sort]) - Number(b[sort])
          : String(a[sort]).localeCompare(String(b[sort]), "ru")),
    );
  function navigate(i: number, f = -1) {
    search("");
    status(f);
    menu(false);
    open("");
    location.hash = hashes[i];
    if (i === 0 && !period) range(7);
    if (!demo && (i === 1 || i === 2) && f === -1) range(0);
  }
  const patch = (id: number, body: object) =>
    save("leads/" + id, body, "PATCH");
  const add = () => {
    key.current = crypto.randomUUID();
    open("new");
  };
  const periodSelect = (
    <div className="btn period">
      <CalendarDays />
      <select
        aria-label="Период"
        value={period || (page === 0 ? 7 : 0)}
        onChange={(e) => range(+e.target.value)}
      >
        {page !== 0 && <option value="0">Всё время</option>}
        <option value="7">Последние 7 дней</option>
        <option value="14">Последние 14 дней</option>
        <option value="30">Последние 30 дней</option>
      </select>
      <ChevronDown />
    </div>
  );
  const empty = (
    <div className="empty">
      Заявок нет
      {(query || filter !== -1 || period > 0) && page !== 0 && (
        <button
          onClick={() => {
            range(0);
            status(-1);
            search("");
          }}
        >
          Сбросить фильтры
        </button>
      )}
    </div>
  );
  function avatar(l: Lead) {
    return (
      <span className={"avatar a" + (l.id % 4)}>
        {l.name
          .split(/\s+/)
          .slice(0, 2)
          .map((p) => p[0])
          .join("")
          .toUpperCase()}
      </span>
    );
  }
  function badge(l: Lead) {
    return (
      <span className={"badge s" + l.status}>
        <i style={{ background: colors[l.status] }} />
        {l.status === 2 ? "Предложение" : stages[l.status]}
      </span>
    );
  }
  function table(list: Lead[]) {
    return list.length ? (
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {(
                [
                  ["name", "Клиент"],
                  ["service", "Услуга"],
                  ["budget", "Бюджет"],
                  ["status", "Статус"],
                  ["created", "Дата"],
                ] as [keyof Lead, string][]
              ).map(([field, title]) => (
                <th key={field}>
                  <button
                    onClick={() => {
                      order(field);
                      reverse(field === sort ? !desc : false);
                    }}
                  >
                    {title}
                    <ArrowUpDown size={13} />
                  </button>
                </th>
              ))}
              <th />
            </tr>
          </thead>
          <tbody>
            {list.map((l) => (
              <tr key={l.id} onClick={() => open(String(l.id))}>
                <td>
                  <button className="flex items-center gap-3 text-left">
                    {avatar(l)}
                    <span>
                      {l.name}
                      {prefs.contacts !== false && <small>{l.contact}</small>}
                    </span>
                  </button>
                </td>
                <td>{l.service}</td>
                <td>{money(l.budget)}</td>
                <td>{badge(l)}</td>
                <td>{stamp(l.created)}</td>
                <td>
                  <Ellipsis size={18} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      empty
    );
  }
  const nav = (i: number) => {
    const Icon = [LayoutDashboard, Columns3, Users, Boxes, Settings2][i];
    return (
      <button
        key={i}
        className={page === i ? "active" : ""}
        onClick={() => navigate(i)}
      >
        <Icon />
        {pages[i]}
      </button>
    );
  };
  const searchBox = (
    <div className="searchbox">
      <Search />
      <input
        autoFocus={panel === "search"}
        placeholder="Имя, контакт, услуга или номер"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      {query && (
        <button onClick={() => search("")}>
          <X />
        </button>
      )}
    </div>
  );
  return (
    <div
      className={(small ? "collapsed " : "") + (prefs.compact ? "compact" : "")}
    >
      {notice}
      {mobile && <div className="shade" onClick={() => menu(false)} />}
      <nav className={mobile ? "visible" : ""}>
        <Logo />
        <div className="navgroup">{[0, 1, 2, 3].map(nav)}</div>
        <div className="mt-auto">{nav(4)}</div>
        <button className="profile" onClick={() => navigate(4)}>
          <span className="avatar">АМ</span>
          <div>
            {demo ? "Алексей Миронов" : "LEADFLOW"}<small>Администратор</small>
          </div>
          <ChevronRight size={15} />
        </button>
      </nav>
      <main>
        <header>
          <button
            aria-label="Меню"
            onClick={() => (innerWidth <= 900 ? menu(true) : collapse(!small))}
          >
            <PanelLeft className="desktop" />
            <Menu className="mobile" />
          </button>
          <span className="crumb">
            Рабочее пространство <ChevronRight size={14} />
          </span>
          {pages[page]}
          <div className="ml-auto flex items-center gap-4">
            {demo && (
              <span className="demo">
                <i />
                Деморежим
              </span>
            )}
            <button
              aria-label="Поиск"
              className="search"
              onClick={() => {
                search("");
                open("search");
              }}
            >
              <Search />
              <span>Поиск</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button
              className="bell"
              aria-label="Уведомления"
              onClick={() => open("events")}
            >
              <Bell />
              {unread > 0 && <i />}
            </button>
          </div>
        </header>
        <article>
          <div className="title">
            <h1>{pages[page]}</h1>
            {page < 3 && (
              <div className="flex gap-2.5">
                {periodSelect}
                <button className="primary" onClick={add}>
                  <Plus />
                  Новая заявка
                </button>
              </div>
            )}
            {page === 3 && (
              <button
                className="primary"
                onClick={() => {
                  category("");
                  open("edit");
                }}
              >
                <Plus />
                Категория
              </button>
            )}
          </div>
          {page === 0 && (
            <>
              <Charts
                leads={leads}
                period={period || 7}
                filter={(i) => navigate(2, i)}
              />
              <section className="lead-table">
                <div className="flex justify-between items-center">
                  <h2>Последние заявки</h2>
                  <button className="link" onClick={() => navigate(2)}>
                    Все заявки <ArrowRight />
                  </button>
                </div>
                {table(
                  leads
                    .filter(
                      (l) => new Date(l.created) >= day(1 - (period || 7)),
                    )
                    .slice(0, 6),
                )}
              </section>
            </>
          )}
          {(page === 1 || page === 2) && (
            <div className="controls">
              {searchBox}
              {page === 2 && (
                <select
                  value={filter}
                  aria-label="Статус"
                  onChange={(e) => status(+e.target.value)}
                >
                  <option value="-1">Все статусы</option>
                  {stages.map((s, i) => (
                    <option value={i} key={s}>
                      {s}
                    </option>
                  ))}
                </select>
              )}
              <button
                className="btn"
                onClick={() => csv(rows)}
                disabled={!rows.length}
              >
                <Download />
                CSV
              </button>
              <button
                className="btn"
                aria-label="Отображение"
                onClick={() => open("prefs")}
              >
                <SlidersHorizontal />
              </button>
            </div>
          )}
          {page === 2 && (
            <section className="lead-table">
              {table(rows.slice(0, limit))}
              {limit < rows.length && (
                <button className="link m-4" onClick={() => more(limit + 25)}>
                  Показать ещё · {rows.length - limit}
                </button>
              )}
            </section>
          )}
          {page === 1 && (
            <div className="board">
              {stages.map((s, i) => {
                const group = rows.filter((l) => l.status === i);
                return (
                  <div
                    className={drag === i ? "target" : ""}
                    key={s}
                    onDragOver={(e) => {
                      e.preventDefault();
                      over(i);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      over(-1);
                      const id = +e.dataTransfer.getData("text/plain");
                      if (leads.some((l) => l.id === id))
                        patch(id, { status: i });
                    }}
                  >
                    <h3>
                      <i style={{ background: colors[i] }} />
                      {i === 2 ? "Предложение" : s} <span>{group.length}</span>
                    </h3>
                    {group.map((l) => (
                      <button
                        className="tile"
                        key={l.id}
                        draggable
                        onDragEnd={() => over(-1)}
                        onDragStart={(e) =>
                          e.dataTransfer.setData("text/plain", String(l.id))
                        }
                        onClick={() => open(String(l.id))}
                      >
                        <small>
                          №{l.id} · {stamp(l.created)}
                          <GripVertical size={14} />
                        </small>
                        <b>{l.name}</b>
                        {l.service}
                        <strong>{money(l.budget)}</strong>
                      </button>
                    ))}
                    {!group.length && <div className="empty">Нет заявок</div>}
                  </div>
                );
              })}
            </div>
          )}
          {page === 3 && (
            <div className="grid gap-4 lg:grid-cols-2">
              {Object.entries(catalog).map(([c, items]) => (
                <section key={c}>
                  <h2 className="flex justify-between">
                    {c}
                    <button
                      aria-label="Изменить"
                      onClick={() => {
                        category(c);
                        open("edit");
                      }}
                    >
                      <Pencil size={17} />
                    </button>
                  </h2>
                  {items.map((x) => (
                    <div key={x} className="line">
                      {x}
                    </div>
                  ))}
                </section>
              ))}
              {!Object.keys(catalog).length &&
                "Добавьте первую категорию услуг"}
            </div>
          )}
          {page === 4 && (
            <section className="max-w-xl">
              <h2>Отображение данных</h2>
              {settings()}
              <div className="line">
                {demo ? (
                  "Деморежим. Изменения хранятся в этом браузере. Используйте только вымышленные данные."
                ) : (
                  <button
                    className="btn"
                    onClick={async () => {
                      try {
                        await request("logout", {});
                        login(true);
                        set(undefined);
                      } catch (e) {
                        fail(e as Error);
                      }
                    }}
                  >
                    <LogOut />
                    Выйти
                  </button>
                )}
              </div>
            </section>
          )}
        </article>
      </main>
      {panel && (
        <div
          className="shade drawer"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) open("");
          }}
        >
          <section role="dialog" aria-modal="true" key={panel}>
            <div className="flex justify-between items-center mb-6">
              <h2>
                {selected
                  ? "Заявка №" + selected.id
                  : (
                      {
                        events: "Уведомления",
                        search: "Поиск заявок",
                        new: "Новая заявка",
                        edit: edit || "Новая категория",
                        prefs: "Отображение данных",
                      } as Record<string, string>
                    )[panel]}
              </h2>
              <button aria-label="Закрыть" onClick={() => open("")}>
                <X />
              </button>
            </div>
            {panel === "prefs" && settings()}
            {panel === "search" && (
              <>
                {searchBox}
                {leads
                  .filter(match)
                  .slice(0, 50)
                  .map((l) => (
                    <button
                      key={l.id}
                      className="line w-full text-left"
                      onClick={() => {
                        search("");
                        open(String(l.id));
                      }}
                    >
                      {l.name} · №{l.id}
                      <small>{l.service}</small>
                    </button>
                  ))}
                {!leads.some(match) && "Ничего не найдено"}
              </>
            )}
            {panel === "events" && (
              <>
                <button
                  className="link"
                  onClick={() =>
                    save("prefs", { ...prefs, seen: events[0]?.id || 0 })
                  }
                >
                  <CheckCheck />
                  Прочитать все
                </button>
                {events.slice(0, 60).map((e) => (
                  <button
                    key={e.id}
                    className="line text-left w-full"
                    onClick={() => open(String(e.lead))}
                  >
                    <small>
                      {e.id > (prefs.seen || 0) ? "● " : ""}№{e.lead} ·{" "}
                      {stamp(e.created)}
                    </small>
                    {e.text}
                  </button>
                ))}
                {!events.length && "Нет уведомлений"}
              </>
            )}
            {selected && (
              <>
                <h1>{selected.name}</h1>
                <p className="my-3">{selected.contact}</p>
                <select
                  aria-label="Статус заявки"
                  value={selected.status}
                  onChange={(e) =>
                    patch(selected.id, { status: +e.target.value })
                  }
                >
                  {stages.map((s, i) => (
                    <option key={s} value={i}>
                      {s}
                    </option>
                  ))}
                </select>
                <div className="line">
                  <small>
                    {selected.category} · {stamp(selected.created)}
                  </small>
                  <b>
                    {selected.service} · {money(selected.budget)}
                  </b>
                  <p className="my-3 whitespace-pre-wrap">{selected.task}</p>
                  Срок — {selected.deadline}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const f = e.currentTarget,
                      note = String(new FormData(f).get("note")).trim();
                    if (note && (await patch(selected.id, { note }))) f.reset();
                  }}
                >
                  <textarea
                    required
                    name="note"
                    maxLength={1500}
                    placeholder="Внутренняя заметка"
                  />
                  <button className="primary" disabled={busy}>
                    Сохранить заметку
                  </button>
                </form>
                <h2 className="mt-8">История</h2>
                {events
                  .filter((e) => e.lead === selected.id)
                  .map((e) => (
                    <div className="line" key={e.id}>
                      <small>{stamp(e.created)}</small>
                      {e.text}
                    </div>
                  ))}
              </>
            )}
            {panel === "new" &&
              (Object.keys(catalog).length ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const fields = Object.fromEntries(
                      new FormData(e.currentTarget),
                    );
                    const [category, service] = JSON.parse(
                      String(fields.service),
                    );
                    save(
                      "leads",
                      {
                        ...fields,
                        category,
                        service,
                        budget: Number(fields.budget),
                        key: key.current,
                      },
                      "POST",
                      true,
                    );
                  }}
                >
                  <label>
                    Услуга
                    <select name="service">
                      {Object.entries(catalog).map(([c, items]) => (
                        <optgroup key={c} label={c}>
                          {items.map((x) => (
                            <option key={x} value={JSON.stringify([c, x])}>
                              {x}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                  {["Имя", "Контакт", "Бюджет, ₽", "Срок"].map((s, i) => (
                    <label key={s}>
                      {s}
                      <input
                        required
                        name={["name", "contact", "budget", "deadline"][i]}
                        minLength={[2, 5, 1, 1][i]}
                        maxLength={i ? 160 : 80}
                        type={i === 2 ? "number" : "text"}
                        min={0}
                        max={999999999}
                        pattern={i === 2 ? undefined : ".*\\S.*"}
                      />
                    </label>
                  ))}
                  <label>
                    Задача
                    <textarea name="task" required maxLength={1500} />
                  </label>
                  <button disabled={busy} className="primary">
                    Создать заявку
                  </button>
                </form>
              ) : (
                <button className="link" onClick={() => navigate(3)}>
                  Сначала добавьте услугу
                </button>
              ))}
            {panel === "edit" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget),
                    c = String(f.get("category")).trim(),
                    items = [
                      ...new Set(
                        String(f.get("items"))
                          .split("\n")
                          .map((x) => x.trim())
                          .filter(Boolean),
                      ),
                    ];
                  if (
                    !c ||
                    !items.length ||
                    items.some((x) => x.length > 60) ||
                    (c !== edit && Object.hasOwn(catalog, c))
                  )
                    return error(
                      "Проверьте название, повторы и длину услуг (до 60 символов)",
                    );
                  const next = { ...catalog };
                  delete next[edit];
                  save("catalog", { ...next, [c]: items }, "PUT", true);
                }}
              >
                <label>
                  Категория
                  <input
                    name="category"
                    required
                    defaultValue={edit}
                    maxLength={60}
                  />
                </label>
                <label>
                  Услуги, по одной в строке
                  <textarea
                    name="items"
                    required
                    rows={7}
                    defaultValue={catalog[edit]?.join("\n")}
                  />
                </label>
                <button className="primary">Сохранить</button>
                {edit && (
                  <button
                    className="btn"
                    type="button"
                    onClick={() => {
                      if (
                        confirm("Удалить категорию из меню? Заявки сохранятся.")
                      ) {
                        const next = { ...catalog };
                        delete next[edit];
                        save("catalog", next, "PUT", true);
                      }
                    }}
                  >
                    <Trash2 />
                    Удалить категорию
                  </button>
                )}
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
  function settings() {
    return (
      <>
        {(["compact", "contacts"] as const).map((field, i) => (
          <label key={field} className="line flex items-center gap-3">
            <input
              type="checkbox"
              checked={i ? prefs.contacts !== false : !!prefs.compact}
              onChange={(e) =>
                save("prefs", { ...prefs, [field]: e.target.checked })
              }
            />
            {i ? "Контакты в таблице" : "Компактные строки"}
          </label>
        ))}
      </>
    );
  }
}
function OutdatedButton() {
  return <div className="login">
    <section className="max-w-sm mx-4">
      <Logo/>
      <h2>Эта кнопка устарела</h2>
      <p className="my-4">Вернитесь в чат и отправьте /start, чтобы открыть новое меню.</p>
      <button className="primary" onClick={()=>{
        const tg=(window as any).Telegram?.WebApp;
        if(tg) tg.close();
        else location.href="https://t.me/LeadFlowMaxim_bot";
      }}>Вернуться в бот</button>
    </section>
  </div>
}
createRoot(document.getElementById("root")!).render(oldTelegramDemo ? <OutdatedButton/> : <App />);

