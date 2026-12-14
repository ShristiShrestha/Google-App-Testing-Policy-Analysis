/* tosem-playstore-testing dashboard */
(function () {
  const { h, fmt, card, tiles, barChart, columnChart, stackedBar, table, chips, segmented, subtabs, markdown, docList, countBy, mean, clear, icon, yesNo } = Kit;

  const THEME_INFO = {
    Frustration: "Annoyance or anger at the requirement.",
    Discrimination: "Seen as unfair to indie, student or individual developers.",
    Praise: "Support for the requirement (e.g. fewer low-quality apps).",
    Adherence: "Plans or experiences complying with it.",
    Bypass: "Ways around it: tester-exchange groups, paid testers, tools.",
  };
  const THEME_NOTE = "The third theme is headed ‘Ambivalence’ in most coded sheets, ‘Priase’ in one and ‘P’ in the summary sheet. Its comments support the policy, so it is shown as Praise.";
  const QLABEL = { q1: "Why Google Play?", q2: "How will you find testers?", q3: "Opinion of the requirement" };
  const themeColor = (t, themes) => `var(--s${themes.indexOf(t) + 1})`;
  function grid2(el, cls = "cols-2") { const g = h("div", { class: "grid " + cls }); el.appendChild(g); return () => { const c = card(null); g.appendChild(c); return c; }; }
  const titled = (ic, text, ...rest) => h("section", { class: "card" }, h("h3", { class: "card-title" }, icon(ic), text), ...rest);
  const ABOUT = `Since November 2023, new personal developer accounts on Google Play must run a **closed test with at least 20 testers for 14 days** before they can publish an app. This supplement looks at how developers reacted, from two sources:

1. **Reddit discussions.** Posts about the requirement were collected from developer subreddits. Three judges screened each post; a post was included only when all three voted it relevant. Every comment in an included post was then coded for five themes:
    - **Frustration**: annoyance or anger at the requirement.
    - **Discrimination**: seen as unfair to indie, student or individual developers.
    - **Praise**: support for the requirement, for example fewer low-quality apps.
    - **Adherence**: plans or experiences complying with it.
    - **Bypass**: ways around it, such as tester-exchange groups, paid testers or tools.
2. **Developer survey.** Developers going through the requirement answered three open questions: why they publish on Google Play, how they will find testers, and what they think of the requirement. Three judges coded the answers independently.

The original files are the survey transcripts (Word), the Reddit data and comment coding (Excel) and the judges' survey coding (Excel). All three can be downloaded under **Files**.`;
  const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

  /* ---------------- Overview ---------------- */
  function overview(el, { meta, reddit, survey }) {
    const c = meta.counts;
    tiles(el, [
      { icon: "reddit", label: "Reddit posts screened", value: c.posts, note: `from ${new Set(reddit.posts.map((p) => p.subreddit).filter(Boolean)).size} subreddits` },
      { icon: "check", label: "Posts included", value: c.included, note: "relevant to all 3 judges" },
      { icon: "chat", label: "Comments coded", value: c.comments },
      { icon: "users", label: "Developers surveyed", value: c.survey, note: `${c.coded} coded by 3 judges` },
    ]);
    const grid = h("div", { class: "grid side" });
    el.appendChild(grid);
    const charts = h("div", { class: "stack" });
    grid.append(charts, titled("info", "About this dataset", markdown(ABOUT, { link: () => null })));
    const add = () => { const x = card(null); charts.appendChild(x); return x; };
    const T = reddit.themes;
    barChart(add(), { title: "Themes in Reddit comments", subtitle: "Coded comments showing each theme. One comment can show several.", categories: T, series: [{ name: "Comments", values: T.map((t) => meta.themeTotals[t] || 0) }], note: THEME_NOTE });
    const q3 = countBy(survey.participants, (p) => p.q3Codes);
    barChart(add(), { title: "Surveyed developers' opinion of the requirement", subtitle: `Codes in answers from ${survey.participants.length} developers.`, categories: q3.map((x) => x[0]), series: [{ name: "Developers", values: q3.map((x) => x[1]), color: "var(--s2)" }], max: survey.participants.length });
  }

  /* ---------------- Reddit posts ---------------- */
  function posts(el, { reddit }) {
    const P = reddit.posts, T = reddit.themes;
    const inc = P.filter((p) => p.included);
    const tabs = [
      { id: "charts", label: "Charts", icon: "bars", render(p) {
        const add = grid2(p);
        const subs = countBy(P, (x) => x.subreddit || "(not recorded)");
        stackedBar(add(), {
          title: "Posts screened by subreddit", subtitle: "Included = all three judges voted it relevant.", normalize: false, format: (v) => fmt(v),
          categories: subs.map((s) => s[0]),
          series: [{ name: "Included", values: subs.map((s) => inc.filter((x) => (x.subreddit || "(not recorded)") === s[0]).length) },
            { name: "Excluded", color: "var(--d-mid)", ink: "var(--on-soft)", values: subs.map((s) => P.filter((x) => !x.included && (x.subreddit || "(not recorded)") === s[0]).length) }],
        });
        stackedBar(add(), {
          title: "Themes per included post", subtitle: "Coded comments in each post, by theme.", normalize: false, format: (v) => fmt(v),
          categories: inc.map((x) => `#${x.id} ${x.title}`), labelMode: "above",
          series: T.map((t) => ({ name: t, color: themeColor(t, T), ink: ["Frustration", "Discrimination"].includes(t) ? "#fff" : "#0b0b0b", values: inc.map((x) => x.themes[t]) })), note: THEME_NOTE,
        });
      } },
      { id: "table", label: "All screened posts", icon: "table", count: P.length, render(p) {
        const c = card(null); p.appendChild(c);
        table(c, {
          caption: "Screened Reddit posts", pageSize: 20,
          columns: [{ key: "id", label: "#", num: true }, { key: "subreddit", label: "Subreddit" },
            { key: "title", label: "Title", wrap: true, render: (r) => h("a", { href: r.link, target: "_blank", rel: "noopener noreferrer" }, r.title), text: (r) => r.title },
            { key: "comments", label: "Comments", num: true }, { key: "judgeText", label: "Judges (1/2/3)", sortable: false },
            { key: "incText", label: "Included", center: true, render: (r) => yesNo(!!r.included) },
            { key: "nComments", label: "Coded", num: true }],
          rows: P.map((x) => Object.assign({}, x, { judgeText: x.judges.map((j) => (j == null ? "–" : j)).join(" / "), incText: x.included ? "Yes" : "No", nComments: x.included ? x.coded : null })),
          filters: [{ key: "incText", label: "Included", options: ["Yes", "No"] }],
        });
      } },
    ];
    if (reddit.shortPosts.length) tabs.push({ id: "short", label: "Set aside (< 3 comments)", icon: "flag", count: reddit.shortPosts.length, render(p) {
      p.appendChild(card(null, h("ul", { class: "small" }, reddit.shortPosts.map((u) => h("li", null, h("a", { href: u, target: "_blank", rel: "noopener noreferrer", text: u.replace(/^https?:\/\/(www\.)?reddit\.com/, "") }))))));
    } });
    subtabs(el, tabs, { key: "posts" });
  }

  /* ---------------- Comment explorer ---------------- */
  function commentsSection(el, { comments, reddit }) {
    const T = reddit.themes;
    const state = { theme: "all" };
    const controls = h("div", { class: "controls" });
    el.appendChild(controls);
    el.appendChild(h("div", { class: "grid cols-4", style: { marginBottom: "12px", gap: "6px 16px" } }, T.map((t) => h("div", { class: "small muted" }, h("span", { class: "swatch", style: { background: themeColor(t, T) } }), h("strong", { style: { color: "var(--text)" } }, t), ": ", THEME_INFO[t]))));
    const host = h("div");
    el.appendChild(card(null, host));
    const rows = comments.map((c) => Object.assign({ postLabel: `#${c.post} ${c.title || ""}`.trim(), themeText: c.themes.join(", ") }, c));
    controls.appendChild(segmented("Theme", [["all", "All"]].concat(T.map((t) => [t, t])).concat([["none", "Uncoded"]]), state.theme, (v) => { state.theme = v; draw(); }));
    let tbl;
    function draw() {
      const view = rows.filter((r) => state.theme === "all" || (state.theme === "none" ? !r.themes.length : r.themes.includes(state.theme)));
      if (tbl) tbl.setRows(view);
      else tbl = table(host, {
        caption: "Coded Reddit comments", pageSize: 15, searchPlaceholder: "Search comments…",
        columns: [{ key: "postLabel", label: "Post", wrap: false, render: (r) => h("span", { class: "small", style: { display: "block", minWidth: "220px", whiteSpace: "normal" }, text: r.postLabel }) },
          { key: "themeText", label: "Themes", render: (r) => chips(r.themes), sortValue: (r) => r.themes.join() }, { key: "text", label: "Comment", wrap: true }],
        rows: view, filters: [{ key: "postLabel", label: "Post", options: [...new Set(rows.map((r) => r.postLabel))] }],
      });
    }
    draw();
  }

  /* ---------------- Survey ---------------- */
  function surveySection(el, { survey }) {
    const S = survey.participants;
    const ages = S.map((p) => p.age).filter((x) => x != null), exp = S.map((p) => p.experience).filter((x) => x != null);
    tiles(el, [
      { icon: "users", label: "Respondents", value: S.length },
      { icon: "user", label: "Mean age", value: fmt(mean(ages), 1), note: `range ${Math.min(...ages)}–${Math.max(...ages)}` },
      { icon: "code", label: "Mean experience", value: `${fmt(mean(exp), 1)} yrs`, note: `range ${Math.min(...exp)}–${Math.max(...exp)}` },
      { icon: "globe", label: "Countries", value: new Set(S.map((p) => p.country)).size, note: countBy(S, (p) => p.country).map((x) => `${x[0]} (${x[1]})`).join(", ") },
    ]);
    subtabs(el, [{ id: "charts", label: "Charts", icon: "bars", render(p) { surveyCharts(p, survey); } }, { id: "responses", label: "Responses", icon: "chat", count: S.length, render(p) { surveyTable(p, survey); } }], { key: "survey" });
  }
  function surveyCharts(el, survey) {
    const S = survey.participants;
    const add = grid2(el);
    for (const q of ["q1", "q2", "q3"]) {
      const cs = countBy(S, (p) => p[q + "Codes"]);
      barChart(add(), { title: QLABEL[q], subtitle: survey.questions[q], categories: cs.map((x) => x[0]), series: [{ name: "Developers", values: cs.map((x) => x[1]) }], max: S.length });
    }
    const d = add();
    const byExp = countBy(S, (p) => (p.experience == null ? null : p.experience < 1 ? "< 1" : p.experience < 2 ? "1–2" : p.experience < 3 ? "2–3" : "3+"));
    const order = ["< 1", "1–2", "2–3", "3+"];
    columnChart(d, { title: "Years of app-development experience", categories: order, values: order.map((o) => (byExp.find((x) => x[0] === o) || [0, 0])[1]), xTitle: "Years", valueLabel: "Developers", categoryLabel: "Years" });
  }
  function surveyTable(el, survey) {
    const S = survey.participants;
    const c = card(null, h("p", { class: "muted small", text: "Codes in [brackets] were added by the researchers in the original transcript." })); el.appendChild(c);
    table(c, {
      caption: "Survey responses", pageSize: 5,
      columns: [{ key: "id", label: "#", num: true }, { key: "domain", label: "App domain", wrap: true }, { key: "age", label: "Age", num: true }, { key: "experience", label: "Exp. (yrs)", num: true },
        { key: "q1", label: QLABEL.q1, wrap: true }, { key: "q2", label: QLABEL.q2, wrap: true }, { key: "q3", label: QLABEL.q3, wrap: true }],
      rows: S,
    });
  }

  /* ---------------- Coding agreement ---------------- */
  function agreement(el, { survey }) {
    const C = survey.coding;
    const stats = ["q1", "q2", "q3"].map((q) => {
      const full = C.filter((r) => sameSet(r[q][0], r[q][1]) && sameSet(r[q][1], r[q][2])).length;
      const jac = mean(C.flatMap((r) => [[0, 1], [0, 2], [1, 2]].map(([a, b]) => {
        const A = r[q][a], B = r[q][b];
        const U = new Set(A.concat(B));
        return U.size ? A.filter((x) => B.includes(x)).length / U.size : 1;
      })));
      return { q, full, jac };
    });
    tiles(el, stats.map((s) => ({ icon: "agree", label: `${QLABEL[s.q]}: all 3 judges identical`, value: s.full, note: `of ${C.length} · Jaccard ${fmt(s.jac, 2)}` })));
    const split = h("div", { class: "grid side" });
    el.appendChild(split);
    const g = card(null); split.appendChild(g);
    barChart(g, { title: "Mean pairwise agreement between judges", subtitle: "Jaccard similarity of code sets, averaged over judge pairs and participants (1 = identical).", categories: stats.map((s) => QLABEL[s.q]), series: [{ name: "Jaccard", values: stats.map((s) => s.jac) }], max: 1, format: (v) => fmt(v, 2) });
    const c = card(null); split.appendChild(c);
    const rows = [];
    for (const r of C) for (const q of ["q1", "q2", "q3"]) {
      const agree = sameSet(r[q][0], r[q][1]) && sameSet(r[q][1], r[q][2]);
      rows.push({ id: r.id, q: QLABEL[q], j1: r[q][0].join(", "), j2: r[q][1].join(", "), j3: r[q][2].join(", "), agree: agree ? "Yes" : "No" });
    }
    table(c, {
      caption: "Judge codes", pageSize: 12,
      columns: [{ key: "id", label: "Participant", num: true }, { key: "q", label: "Question" }, { key: "j1", label: "Judge 1" }, { key: "j2", label: "Judge 2" }, { key: "j3", label: "Judge 3" },
        { key: "agree", label: "All agree", center: true, render: (r) => yesNo(r.agree === "Yes") }],
      rows, filters: [{ key: "q", label: "Question", options: Object.values(QLABEL) }, { key: "agree", label: "All agree", options: ["Yes", "No"] }],
    });
  }

  /* ---------------- Files ---------------- */
  function files(el) {
    el.appendChild(card(null, docList([["Developer survey transcripts (Word)", "files/survey.docx", "doc"], ["Reddit data and comment coding (Excel)", "files/reddit-data.xlsx", "table"], ["Survey coding by three judges (Excel)", "files/survey-coding.xlsx", "table"], ["Complete supplementary data (.zip)", "files/supplement-data.zip"]])));
  }

  Kit.boot({
    title: "Google Play closed testing",
    sections: [
      { id: "overview", label: "Overview", icon: "home", data: ["meta", "reddit", "survey"], render: overview },
      { id: "posts", label: "Reddit posts", icon: "reddit", data: ["reddit"], render: posts },
      { id: "comments", label: "Comment explorer", icon: "chat", data: ["comments", "reddit"], render: commentsSection },
      { id: "survey", label: "Developer survey", icon: "clipboard", data: ["survey"], render: surveySection },
      { id: "agreement", label: "Coding agreement", icon: "agree", data: ["survey"], render: agreement },
      { id: "files", label: "Files", icon: "folder", data: [], render: files },
    ],
  });
})();
