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
      return () => observer && observer.disconnect();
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
    };
  }, []);

  return null;
}
