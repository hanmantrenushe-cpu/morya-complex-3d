'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { scroll } from '@/lib/sceneState';
import { Header, Hero, LocationSection, ExplodeSection, ChooseSection, InteriorSection } from './SceneSections';
import { Amenities, Specs, Progress, Emi, Contact, Footer, WhatsAppFab } from './InfoSections';
import { LabelLayer } from './LabelLayer';
import type { RoomKey } from '@/content/project';

const Scene = dynamic(() => import('./three/Scene').then((m) => m.Scene), {
  ssr: false,
  loading: () => null,
});

function useMedia(query: string) {
  const [match, setMatch] = useState(false);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setMatch(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [query]);
  return match;
}

export default function Experience() {
  const [selectedId, setSelectedId] = useState('201');
  const [enquiry, setEnquiry] = useState('');
  const [ready, setReady] = useState(false);
  const [room, setRoom] = useState<RoomKey | null>(null);
  const [active, setActive] = useState(true); // false once the info sections cover the 3D view
  const mobile = useMedia('(max-width: 820px)');
  const reduced = useMedia('(prefers-reduced-motion: reduce)');

  const onSelect = useCallback((id: string) => setSelectedId(id), []);
  const onRoom = useCallback((k: RoomKey | null) => {
    setRoom(k);
    // bring the interior section into view if a hotspot/room is chosen from elsewhere
    const s = document.querySelector<HTMLElement>('#interior');
    if (k && s) {
      const mid = s.offsetTop + s.offsetHeight / 2 - window.innerHeight / 2;
      if (Math.abs(window.scrollY - mid) > window.innerHeight * 0.6) window.scrollTo({ top: mid, behavior: 'smooth' });
    }
  }, []);

  // Pause 3D rendering while the solid info sections fill the screen (saves battery/GPU)
  useEffect(() => {
    const info = document.querySelector('.info');
    if (!info) return;
    const onScroll = () => {
      const top = info.getBoundingClientRect().top;
      setActive(top > -10);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Smooth scroll + map scroll position to a continuous scene index
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const lenis = reduced ? null : new Lenis({ lerp: 0.09 });
    let mids: number[] = [];
    const measure = () => {
      const secs = Array.from(document.querySelectorAll<HTMLElement>('[data-scene]'));
      mids = secs.map((s) => s.offsetTop + s.offsetHeight / 2 - window.innerHeight / 2);
    };
    const update = () => {
      const y = window.scrollY;
      let idx = 0;
      if (mids.length) {
        if (y <= mids[0]) idx = 0;
        else if (y >= mids[mids.length - 1]) idx = mids.length - 1;
        else {
          for (let i = 0; i < mids.length - 1; i++) {
            if (y >= mids[i] && y < mids[i + 1]) {
              idx = i + (y - mids[i]) / (mids[i + 1] - mids[i]);
              break;
            }
          }
        }
      }
      scroll.index = idx;
    };
    measure();
    update();
    const ro = new ResizeObserver(() => {
      measure();
      ScrollTrigger.refresh();
    });
    ro.observe(document.body);

    lenis?.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => {
      lenis?.raf(time * 1000);
      update();
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // anchor links go through Lenis
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!a) return;
      const el = document.querySelector(a.getAttribute('href')!);
      if (!el) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(el as HTMLElement, { offset: 0, duration: 1.6 });
      else el.scrollIntoView();
    };
    document.addEventListener('click', onClick);

    // text reveal animations
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.reveal').forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: reduced ? 0 : 40,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none reverse' },
        });
      });
    });

    const t = setTimeout(() => setReady(true), 400);
    return () => {
      clearTimeout(t);
      ctx.revert();
      ro.disconnect();
      gsap.ticker.remove(tick);
      document.removeEventListener('click', onClick);
      lenis?.destroy();
    };
  }, [reduced]);

  const enquire = (id: string) => {
    setEnquiry(id);
    document.querySelector('#contact')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <div className={`canvas-wrap ${ready ? 'is-ready' : ''} ${active ? '' : 'is-paused'}`} aria-hidden="true">
        <Scene
          selectedId={selectedId}
          onSelect={onSelect}
          mobile={mobile}
          reduced={reduced}
          room={room}
          active={active}
        />
        <LabelLayer room={room} onRoom={onRoom} />
      </div>
      <div className={`intro ${ready ? 'is-done' : ''}`}>
        <span>MORYA COMPLEX</span>
      </div>
      <Header />
      <main>
        <Hero />
        <LocationSection />
        <ExplodeSection />
        <ChooseSection selectedId={selectedId} onSelect={onSelect} onEnquire={enquire} />
        <InteriorSection room={room} onRoom={onRoom} />
        <div className="info">
          <Amenities />
          <Specs />
          <Progress />
          <Emi />
          <Contact preset={enquiry} />
          <Footer />
        </div>
      </main>
      <WhatsAppFab />
    </>
  );
}
