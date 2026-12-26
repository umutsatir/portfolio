import { P, css } from "../lib/ui";
import { projects, type Project } from "../data/work";
import { ArrowUpRight } from "../components/ArrowUpRight";

const MONO = "'JetBrains Mono',monospace";

export const cases = projects.filter((p) => p.hasCase);
export const findCase = (slug: string) => cases.find((p) => p.slug === slug);

/** One case study: /work/<slug>. Its title, description and link preview come from shared/seo.ts. */
export default function CaseStudy({ p }: { p: Project }) {
  const next = cases[(cases.indexOf(p) + 1) % cases.length];
  return (
    <div style={css("min-height:100vh;box-sizing:border-box;padding:20px clamp(14px,3vw,36px) 60px;background-color:#b8a4ff;background-image:radial-gradient(rgba(17,17,17,.16) 1.5px,transparent 2px);background-size:26px 26px")}>
      <header style={css("max-width:780px;margin:0 auto 34px;display:flex;align-items:center;justify-content:space-between;gap:14px")}>
        <a
          href="/"
          aria-label="umut. home"
          {...P(
            "flex:none;padding:8px 18px;background:#fff;border:3px solid #111;border-radius:16px;box-shadow:4px 4px 0 #111;font:800 21px Syne,sans-serif;letter-spacing:-.03em;color:#111;transform:rotate(-3deg);transition:transform .2s cubic-bezier(.34,1.56,.64,1),box-shadow .2s,background .15s",
            { h: "background:#ffe680;transform:rotate(3deg) scale(1.1);box-shadow:6px 7px 0 #111" },
          )}
        >
          umut<span style={{ color: "#ffd21f" }}>.</span>
        </a>
        <a
          href="/work"
          {...P(
            "flex:none;padding:10px 18px;background:#fff;border:3px solid #111;border-radius:16px;box-shadow:4px 4px 0 #111;font:700 14px 'DM Sans',sans-serif;color:#111;transition:transform .2s cubic-bezier(.34,1.56,.64,1),box-shadow .2s,background .15s",
            { h: "background:#ffe680;transform:translate(-2px,-3px);box-shadow:6px 7px 0 #111" },
          )}
        >
          ← All work
        </a>
      </header>
      <main style={css("max-width:780px;margin:0 auto;padding:clamp(22px,4vw,40px);background:#fffbea;border:3px solid #111;border-radius:30px;box-shadow:10px 10px 0 #111;box-sizing:border-box")}>
        <div style={css(`font:700 12px ${MONO};color:#6d3fd6;letter-spacing:.06em`)}>{p.num} · {p.badge}</div>
        <h1 style={css("margin:8px 0 0;font:800 clamp(34px,5vw,56px)/1 Syne,sans-serif;letter-spacing:-.04em")}>{p.title}</h1>
        <p style={css("margin:18px 0 22px;font-size:18px;line-height:1.55;font-weight:500")}>{p.tagline || ""}</p>
        <div style={css("display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:12px")}>
          {(p.facts || []).map((f) => (
            <div key={f.label} style={css("padding:12px 14px;background:#fff;border:3px solid #111;border-radius:16px")}>
              <div style={css(`font:700 10.5px ${MONO};color:#6d3fd6;letter-spacing:.08em`)}>{f.label}</div>
              <div style={css("margin-top:4px;font-weight:700;font-size:14.5px")}>{f.value}</div>
            </div>
          ))}
        </div>
        {(p.sections || []).map((s) => (
          <div key={s.label} style={css("margin-top:28px;padding-top:22px;border-top:3px solid #111")}>
            <div style={css(`font:700 12px ${MONO};color:#b8481f;letter-spacing:.06em`)}>{s.label}</div>
            <h2 style={css("margin:6px 0 0;font:800 clamp(22px,3vw,30px)/1.05 Syne,sans-serif;letter-spacing:-.03em")}>{s.heading}</h2>
            {s.code && (
              <div style={css("margin-top:14px;padding:16px 18px;background:#111;color:#b5efcf;border-radius:16px;font:500 13px/1.8 'JetBrains Mono',monospace;overflow:auto")}>
                {s.code.map((c, i) => (
                  <div key={i} style={css("white-space:pre")}>{c}</div>
                ))}
              </div>
            )}
            <p style={css("margin:12px 0 0;font-size:16.5px;line-height:1.65")}>{s.body}</p>
          </div>
        ))}
        {p.live && (
          <a href={p.live} target="_blank" {...P(
            "display:inline-block;margin:30px 12px 0 0;padding:14px 24px;background:#ffe680;color:#111;border:3px solid #111;border-radius:99px;box-shadow:4px 4px 0 #111;font:800 17px Syne,sans-serif;transition:transform .18s cubic-bezier(.3,1.6,.5,1),box-shadow .18s ease,background .2s ease,color .2s ease",
            { h: "background:#b5efcf;transform:translate(-2px,-3px) rotate(-2deg) scale(1.05);box-shadow:6px 7px 0 #111", a: "transform:translate(2px,2px) scale(.98);box-shadow:0 0 0 #111" },
          )}>
            {p.liveLabel ?? "Open live app"}<ArrowUpRight />
          </a>
        )}
        {p.hasCode && (
          <a href={p.github} target="_blank" {...P(
            "display:inline-block;margin-top:30px;padding:14px 24px;background:#111;color:#fff;border:3px solid #111;border-radius:99px;box-shadow:4px 4px 0 #111;font:800 17px Syne,sans-serif;transition:transform .18s cubic-bezier(.3,1.6,.5,1),box-shadow .18s ease,background .2s ease,color .2s ease",
            { h: "background:#ffe680;color:#111;transform:translate(-2px,-3px) rotate(-2deg) scale(1.05);box-shadow:6px 7px 0 #111", a: "transform:translate(2px,2px) scale(.98);box-shadow:0 0 0 #111" },
          )}>
            View on GitHub<ArrowUpRight />
          </a>
        )}
      </main>
      <nav style={css("max-width:780px;margin:40px auto 0;display:flex;flex-wrap:wrap;justify-content:space-between;gap:14px")}>
        <a
          href={`/work/${next.slug}`}
          {...P(
            "flex:none;padding:10px 18px;background:#fff;border:3px solid #111;border-radius:16px;box-shadow:4px 4px 0 #111;font:700 14px 'DM Sans',sans-serif;color:#111;transition:transform .2s cubic-bezier(.34,1.56,.64,1),box-shadow .2s,background .15s",
            { h: "background:#ffe680;transform:translate(-2px,-3px);box-shadow:6px 7px 0 #111" },
          )}
        >
          Next: {next.title} →
        </a>
        <a
          href="/contact"
          {...P(
            "flex:none;padding:10px 18px;background:#ffe680;border:3px solid #111;border-radius:16px;box-shadow:4px 4px 0 #111;font:700 14px 'DM Sans',sans-serif;color:#111;transition:transform .2s cubic-bezier(.34,1.56,.64,1),box-shadow .2s,background .15s",
            { h: "background:#ffa77a;transform:translate(-2px,-3px);box-shadow:6px 7px 0 #111" },
          )}
        >
          Work with me →
        </a>
      </nav>
    </div>
  );
}
