"use client";
import { useEffect, useState } from "react";

/**
 * Logo-reveal intro: the HOMEIZZ wordmark itself is the logo.
 * Letters slide/stagger in with spring settle (Home ink, izz terracotta),
 * a terracotta rule sweeps under, tagline fades, overlay dissolves.
 * Plays once per session on direct landing; content renders underneath.
 */
export default function LogoReveal() {
  const [phase, setPhase] = useState("idle"); // idle | play | leaving | done

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem("homeizz-logo-reveal") === "1";
    } catch (e) {}
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (seen || reduced) {
      setPhase("done");
      return;
    }
    try {
      sessionStorage.setItem("homeizz-logo-reveal", "1");
    } catch (e) {}
    setPhase("play");
    const leave = setTimeout(() => setPhase("leaving"), 1850);
    const done = setTimeout(() => setPhase("done"), 2400);
    return () => {
      clearTimeout(leave);
      clearTimeout(done);
    };
  }, []);

  if (phase === "idle" || phase === "done") return null;

  const skip = () => setPhase("leaving");
  const letters = [
    ["H", false], ["o", false], ["m", false], ["e", false],
    ["i", true], ["z", true], ["z", true],
  ];

  return (
    <div
      className={`logo-reveal${phase === "leaving" ? " logo-reveal-leaving" : ""}`}
      onClick={skip}
      onTouchStart={skip}
      aria-hidden="true"
    >
      <div className="logo-reveal-inner">
        <div className="logo-reveal-word" role="img" aria-label="Homeizz">
          {letters.map(([ch, accent], i) => (
            <span key={i} className="logo-reveal-mask">
              <span
                className={accent ? "logo-reveal-letter accent" : "logo-reveal-letter"}
                style={{ animationDelay: `${0.15 + i * 0.085}s` }}
              >
                {ch}
              </span>
            </span>
          ))}
        </div>
        <div className="logo-reveal-rule" />
        <div className="logo-reveal-tag">Find your architect. Directly.</div>
      </div>
    </div>
  );
}
