'use client';
import { useEffect } from 'react';

const TRAIL_IMAGES = [
  'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=320&q=70',
  'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=320&q=70',
  'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=320&q=70',
  'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=320&q=70',
  'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?w=320&q=70',
];

export default function PremiumEffects() {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Auto-tag below-fold cards/sections on every page for staggered reveal
    if (!reduced) {
      const auto = document.querySelectorAll(
        '.lcard,.feat,.tcard,.step,.lead-card,.lead-point,.pc3,.payblk,.prof-main,.psc,.price-c,.pro-c,.spec,.rev,.pj-card,.stat-card,.sc,.dc,.h-grid-3 > *,.h-grid-2 > *,.h-grid-auto > *'
      );
      let n = 0;
      auto.forEach(el => {
        if (el.classList.contains('reveal')) return;
        if (el.getBoundingClientRect().top > window.innerHeight * 0.88) {
          el.classList.add('reveal');
          if (n % 3 === 1) el.classList.add('reveal-d1');
          if (n % 3 === 2) el.classList.add('reveal-d2');
          n += 1;
        }
      });
    }

    // Pointer-tracked sheen (cards) + flashlight (dark headers), desktop only
    const sheenEls = document.querySelectorAll('.lcard,.premium-card,.browse-hd,.lead-hd,.sh,.prof-cover,.auth-left');
    const onSheen = e => {
      const el = e.currentTarget;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
      el.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
    };
    if (!reduced && window.matchMedia('(pointer: fine)').matches) {
      sheenEls.forEach(el => el.addEventListener('pointermove', onSheen));
    }

    // Staggered reveal on scroll (slow-in, slow-out; follow-through via CSS delay)
    const revealEls = document.querySelectorAll('.reveal');
    let observer;
    if (!reduced && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        entries => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              entry.target.classList.add('in');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );
      revealEls.forEach(el => observer.observe(el));
    } else {
      revealEls.forEach(el => el.classList.add('in'));
    }

    // Photo trail in the hero (desktop pointer only)
    const hero = document.querySelector('.hhero');
    if (!hero || reduced || !window.matchMedia('(pointer: fine)').matches) {
      return () => { if (observer) observer.disconnect(); sheenEls.forEach(el => el.removeEventListener('pointermove', onSheen)); };
    }

    let last = 0;
    let index = 0;
    const onMove = e => {
      const now = performance.now();
      if (now - last < 140) return;
      last = now;
      const rect = hero.getBoundingClientRect();
      const img = document.createElement('img');
      img.src = TRAIL_IMAGES[index % TRAIL_IMAGES.length];
      index += 1;
      img.alt = '';
      img.className = 'trail-photo';
      img.style.left = `${e.clientX - rect.left}px`;
      img.style.top = `${e.clientY - rect.top}px`;
      img.style.setProperty('--tilt', `${(index % 5 - 2) * 4}deg`);
      hero.appendChild(img);
      window.setTimeout(() => img.remove(), 950);
    };
    hero.addEventListener('pointermove', onMove);
    return () => {
      hero.removeEventListener('pointermove', onMove);
      if (observer) observer.disconnect();
      sheenEls.forEach(el => el.removeEventListener('pointermove', onSheen));
    };
  }, []);

  return null;
}
