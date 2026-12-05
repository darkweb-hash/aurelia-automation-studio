"use client";

import { useEffect, useRef, useState } from "react";
import { SAMPLES } from "@/lib/engine";

const STAGES = [
  { name: "Intake", meta: "normalise · dedupe" },
  { name: "Classify", meta: "intent · severity" },
  { name: "Extract", meta: "entities · amounts" },
  { name: "Route", meta: "owner · SLA" },
  { name: "Draft", meta: "reply · actions" },
];

const DURATIONS = [260, 380, 320, 300, 360];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const INITIAL_HISTORY = [
  { id: "A-2416", cat: "Billing", note: "duplicate charge", time: "2m" },
  { id: "A-2415", cat: "Support", note: "sync failure", time: "18m" },
  { id: "A-2414", cat: "Sales", note: "enterprise quote", time: "1h" },
];

export default function Console() {
  const [text, setText] = useState(SAMPLES[0].text);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [stages, setStages] = useState(["idle", "idle", "idle", "idle", "idle"]);
  const [draft, setDraft] = useState("");
  const [confWidth, setConfWidth] = useState(0);
  const [history, setHistory] = useState(INITIAL_HISTORY);
  const [runs, setRuns] = useState(0);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const booted = useRef(false);

  async function run() {
    if (running) return;
    const value = text.trim();
    if (value.length < 12) {
      setError("Give me a little more to work with.");
      return;
    }

    setError("");
    setRunning(true);
    setResult(null);
    setDraft("");
    setConfWidth(0);
    setStages(["idle", "idle", "idle", "idle", "idle"]);

    const pending = fetch("/api/analyse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: value }),
    })
      .then((r) => r.json())
      .catch(() => ({ error: "Could not reach the automation service." }));

    for (let i = 0; i < STAGES.length; i++) {
      setStages((s) => s.map((v, ix) => (ix === i ? "active" : v)));
      await sleep(DURATIONS[i]);
      setStages((s) => s.map((v, ix) => (ix === i ? "done" : v)));
    }

    const data = await pending;
    if (data.error) {
      setError(data.error);
      setRunning(false);
      return;
    }

    setResult(data);
    setRuns((n) => n + 1);
    setHistory((h) =>
      [
        {
          id: data.ticket,
          cat: data.category,
          note: `${data.priority.toLowerCase()} priority`,
          time: "now",
        },
        ...h,
      ].slice(0, 5)
    );
    setRunning(false);
  }

  // reveal the draft with a short typewriter pass
  useEffect(() => {
    if (!result) return;
    const full = result.draft;
    let i = 0;
    const step = Math.max(1, Math.round(full.length / 90));
    const timer = setInterval(() => {
      i = Math.min(full.length, i + step);
      setDraft(full.slice(0, i));
      if (i >= full.length) clearInterval(timer);
    }, 14);
    return () => clearInterval(timer);
  }, [result]);

  useEffect(() => {
    if (!result) return;
    const id = requestAnimationFrame(() => setConfWidth(Math.round(result.confidence * 100)));
    return () => cancelAnimationFrame(id);
  }, [result]);

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isLoading = running;

  async function copyDraft() {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setError("Your browser blocked the clipboard.");
    }
  }

  const draftWords = draft ? draft.trim().split(/\s+/).length : 0;

  return (
    <div className="app">
      {/* ── left rail ── */}
      <aside className="rail railLeft">
        <a className="brand" href="#">
          <span className="mark">A</span>
          <span className="brandTxt">
            <span className="brandName">Aurelia</span>
            <span className="brandSub">Automation Studio</span>
          </span>
        </a>

        <nav className="nav">
          <a className="navItem active" href="#">Pipelines</a>
          <a className="navItem" href="#">Runs <span className="navTag">{runs}</span></a>
          <a className="navItem" href="#">Connections</a>
          <a className="navItem" href="#">Guardrails</a>
          <a className="navItem" href="#">Settings</a>
        </nav>

        <div>
          <div className="eyebrow" style={{ marginBottom: 15 }}>Inbound triage</div>
          <div className="pipeList">
            {STAGES.map((s, i) => (
              <div key={s.name} className={`pipeRow ${stages[i]}`}>
                <i className="pipeBullet" />
                <div>
                  <div className="pipeName">{s.name}</div>
                  <div className="pipeMeta">{s.meta}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="eyebrow" style={{ marginBottom: 12 }}>Recent runs</div>
          <div className="histList">
            {history.map((h, i) => (
              <div className="histItem fadeIn" key={`${h.id}-${i}`}>
                <div className="histTop">
                  <span className="histId">{h.id}</span>
                  <span className="histTime">{h.time}</span>
                </div>
                <div className="histCat">
                  {h.cat} · {h.note}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="railFoot">
          <div className="status">
            <i className="dot live" /> All systems nominal
          </div>
          <div className="footnote">Local inference · nothing leaves the building</div>
        </div>
      </aside>

      {/* ── main ── */}
      <main className="main">
        <div className="topbar">
          <div className="eyebrow">Workspace · Northwind Group</div>
          <div className="topbarRight">
            <button
              className="ghost"
              onClick={() => setText(SAMPLES[Math.floor(Math.random() * SAMPLES.length)].text)}
            >
              Load example
            </button>
            <div className="avatar">AR</div>
          </div>
        </div>

        <section className="hero">
          <div className="eyebrow heroEyebrow">
            <span className="rule" />
            Run <span style={{ color: "var(--bronze)" }}>{history[0]?.id ?? "A-2417"}</span> · live pipeline
          </div>
          <h1 className="heroTitle">
            Inbound, <em>handled</em> before
            <br />
            anyone opens a ticket.
          </h1>
          <p className="lede">
            Paste a message. Aurelia classifies the intent, pulls out the facts that matter, routes
            it to the right desk and writes the first reply — in under a second.
          </p>
        </section>

        <section className="composer">
          <div className="composerHead">
            <div className="eyebrow">Inbound message</div>
            <div className="engine">
              <i /> Local heuristic engine · v2.4
            </div>
          </div>

          <textarea
            className="editor"
            spellCheck={false}
            value={text}
            placeholder="Paste an email, support ticket or sales enquiry…"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") run();
            }}
          />

          <div className="samples">
            {SAMPLES.map((s) => (
              <button key={s.label} className="chip" onClick={() => setText(s.text)}>
                {s.label}
              </button>
            ))}
          </div>

          <div className="composerFoot">
            {error ? (
              <div className="err">{error}</div>
            ) : (
              <div className="hint">Autonomy · full · no approval needed</div>
            )}
            <button className="run" onClick={run} disabled={running}>
              {running ? "Running…" : "Run automation"}
            </button>
          </div>
        </section>

        <section className="strip">
          {STAGES.map((s, i) => (
            <div key={s.name} className={`stripCell ${stages[i]}`}>
              <div className="stripN">0{i + 1}</div>
              <div className="stripT">{s.name}</div>
              <div className="miniBar">
                <i className="miniBarFill" />
              </div>
            </div>
          ))}
        </section>

        <section className="results">
          <article className={`card ${isLoading ? "loading" : ""}`}>
            <div className="cardHead">
              <div className="eyebrow">Classification</div>
              <div
                className={`badge ${
                  !result ? "plain" : result.priority === "High" ? "hot" : result.priority === "Routine" ? "plain" : ""
                }`}
              >
                {result ? `${result.priority} priority` : "—"}
              </div>
            </div>
            <h2 className="verdict">
              {result ? result.category : "Awaiting input"}
              <span className="verdictSub">
                {result
                  ? result.summary
                  : "Run the pipeline to see the intent and the reasoning behind it."}
              </span>
            </h2>
            <div className="conf">
              <div className="confTop">
                <span>Confidence</span>
                <b>{result ? `${Math.round(result.confidence * 100)}%` : "—"}</b>
              </div>
              <div className="track">
                <i className="trackFill" style={{ width: result ? `${confWidth}%` : "0%" }} />
              </div>
            </div>
          </article>

          <article className={`card ${isLoading ? "loading" : ""}`}>
            <div className="cardHead">
              <div className="eyebrow">Extracted facts</div>
              <div className="badge plain">
                {result ? `${result.entities.length} ${result.entities.length === 1 ? "field" : "fields"}` : "0 fields"}
              </div>
            </div>
            <div className="ents">
              {result ? (
                result.entities.length ? (
                  result.entities.map((e, i) => (
                    <div
                      className="ent fadeIn"
                      key={e.key + e.value}
                      style={{ animationDelay: `${i * 55}ms` }}
                    >
                      <span className="entKey">{e.key}</span>
                      <span className="entVal" title={e.value}>
                        {e.value}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="empty">No structured fields detected — routed on intent alone.</div>
                )
              ) : (
                <div className="empty">Nothing extracted yet.</div>
              )}
            </div>
          </article>

          <article className={`card wide ${isLoading ? "loading" : ""}`}>
            <div className="cardHead">
              <div className="eyebrow">Draft reply · ready to send</div>
              <div className="badge plain">
                {result && result.priority === "High" ? "urgent · human" : "warm · concise"}
              </div>
            </div>
            <div className="draftBody">
              {draft ? (
                <>
                  {draft}
                  {draft.length < (result?.draft.length ?? 0) && <span className="caret" />}
                </>
              ) : (
                <span className="empty">The drafted response will appear here, written in your house voice.</span>
              )}
            </div>
            <div className="draftFoot">
              <span className="draftMeta">
                {result
                  ? `${draftWords} words · ${(result.serverMs / 1000).toFixed(2)} s server time · ${result.category}`
                  : "0 words · waiting"}
              </span>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="mini" onClick={copyDraft} disabled={!draft}>
                  {copied ? "Copied" : "Copy draft"}
                </button>
                <button className="mini" onClick={run} disabled={running}>
                  Regenerate
                </button>
              </div>
            </div>
          </article>

          <article className={`card wide ${isLoading ? "loading" : ""}`}>
            <div className="cardHead">
              <div className="eyebrow">Actions taken</div>
              <div className="badge plain">
                {result ? `${result.actions.length} actions` : "0 actions"}
              </div>
            </div>
            <div className="steps">
              {result ? (
                result.actions.map((a, i) => (
                  <div className="step fadeIn" key={a.name} style={{ animationDelay: `${i * 70}ms` }}>
                    <span className="tick">
                      <svg viewBox="0 0 12 12">
                        <path d="M2.5 6.4l2.4 2.3 4.6-5" />
                      </svg>
                    </span>
                    <span className="stepName">{a.name}</span>
                    <span className="stepWhen">{a.when}</span>
                  </div>
                ))
              ) : (
                <div className="step">
                  <span className="tick">
                    <svg viewBox="0 0 12 12">
                      <path d="M2.5 6.4l2.4 2.3 4.6-5" />
                    </svg>
                  </span>
                  <span className="stepName">Waiting for a run</span>
                  <span className="stepWhen">—</span>
                </div>
              )}
            </div>
          </article>
        </section>
      </main>

      {/* ── right rail ── */}
      <aside className="rail railRight">
        <div className="eyebrow">This run</div>

        <div className="stats">
          <div className="stat">
            <div className="statKey">Latency</div>
            <div className="statVal">
              {result ? result.latency : "—"}
              <small>ms</small>
            </div>
            <div className="statSub">end-to-end, five stages</div>
          </div>
          <div className="stat">
            <div className="statKey">Handled without a human</div>
            <div className="statVal">
              {result ? Math.round(result.autonomy) : "—"}
              <small>%</small>
            </div>
            <div className="statSub">
              <span className="up">↑</span> 12.4 pts vs. last week
            </div>
          </div>
          <div className="stat">
            <div className="statKey">Desk minutes saved</div>
            <div className="statVal">
              {result ? result.minutesSaved : "—"}
              <small>min</small>
            </div>
            <div className="statSub">at £68/hr fully loaded</div>
          </div>
          <div className="stat">
            <div className="statKey">Runs today</div>
            <div className="statVal">{runs}</div>
            <div className="statSub">across 4 connected inboxes</div>
          </div>
        </div>

        <div>
          <div className="eyebrow" style={{ marginBottom: 13 }}>Operating principle</div>
          <p className="quote">
            “Automate the first ninety seconds, and the rest of the day takes care of itself.”
          </p>
          <div className="quoteSrc">Aurelia field manual</div>
        </div>

        <div className="railFoot">
          <div className="footnote">
            Everything runs on your server. Nothing is sent to a third party.
          </div>
        </div>
      </aside>
    </div>
  );
}
