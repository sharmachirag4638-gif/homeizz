"use client";
import { useEffect, useState } from "react";

/**
 * Logo-reveal intro: the HOMEIZZ wordmark itself is the logo.
 * Letters slide/stagger in with spring settle (Home ink, izz terracotta),
 * a terracotta rule sweeps under, tagline fades, overlay dissolves.
 * Plays on every full page load (Chirag wants it on open); content renders underneath.
 */
export default function LogoReveal() {
  const [phase, setPhase] = useState("play"); // idle | play | leaving | done

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setPhase("done");
      return;
    }
    setPhase("play");
    const leave = setTimeout(() => setPhase("leaving"), 1600);
    const done = setTimeout(() => setPhase("done"), 2150);
    return () => {
      clearTimeout(leave);
      clearTimeout(done);
    };
  }, []);

  if (phase === "done") return null;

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
