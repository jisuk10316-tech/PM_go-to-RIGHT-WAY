// PM 주차존 랜딩 페이지
// 사용법: import Landing from './landing/Landing'; <Landing />
// 스타일: 같은 폴더의 landing.css (이 파일에서 import)

import { useEffect, useRef, useState } from 'react';
import './landing.css';

// 같은 사이트의 지도 서비스(머지된 main의 /service)로 이동
const DEMO_URL = '/service';
const CONTACT_EMAIL = '[연락처 이메일]'; // TODO: 실제 주소로 교체

/* ------------------------------------------------------------------ */
/* 데이터                                                               */
/* ------------------------------------------------------------------ */

// 구역 상태: 열린 칸 수(6칸 중)
const STATES = {
  keep: { label: '페널티 유지', open: 0 },
  part: { label: '일부 개방', open: 3 },
  open: { label: '개방', open: 6 },
};

// 라이브 데모 판정 예시 (평일)
const ZONES = [
  { id: 'yeoksam', name: '역삼역 앞', short: '역삼동 804' },
  { id: 'samsung', name: '삼성중앙역 앞', short: '삼성동 111-61' },
];

const PLAN = {
  '08': [
    ['keep', '출근 피크 · 위험 구역은 사진 확인'],
    ['open', '사진 없이 바로 반납'],
  ],
  '14': [
    ['part', '일부 칸만 열림'],
    ['open', '사진 없이 바로 반납'],
  ],
  '22': [
    ['open', '사진 없이 바로 반납'],
    ['open', '사진 없이 바로 반납'],
  ],
};

const CAPTIONS = {
  '08': '출근 시간 · 역삼역 앞이 가장 붐빕니다',
  '14': '낮 시간 · 혼잡이 줄어 일부를 엽니다',
  '22': '밤 시간 · 두 구역 모두 개방합니다',
};

// 리포트 카드 히트맵 (화면 예시용, 실제 판정값 아님)
// 0 = 개방, 1 = 일부 개방, 2 = 페널티 유지 / 06시~24시 18칸
const HEAT_ROWS = [
  ['역삼역 앞', '000122100000122100'],
  ['역삼역 2번', '000121000000121000'],
  ['삼성중앙역', '000110000000011000'],
  ['논현 골목', '000000000000000000'],
  ['테헤란로', '000111000000111000'],
];
const HEAT_CLASS = ['is-open', 'is-part', 'is-keep'];

const AUDIENCES = {
  op: {
    tab: '운영사',
    variant: 'dark',
    eyebrow: '공유 킥보드 운영사',
    headline: ['견인 4만 원+ 대신', '다시 세우기 0원'],
    lead: '위험한 자리만 반납 전에 바로잡습니다.',
    points: [
      ['성과보수로 시작', '줄어든 견인 비용만큼 나눠 받습니다. 효과가 없으면 비용도 없습니다.'],
      ['기존 앱에 API 연동', '반납 단계에 붙기 때문에 이용자는 새로 배울 것이 없습니다. 한산한 시간엔 세울 곳이 늘어납니다.'],
    ],
  },
  gu: {
    tab: '자치구',
    variant: 'brand',
    eyebrow: '자치구 · 구청',
    headline: ['새 공사 없이', '견인 민원부터 줄입니다'],
    lead: '강남의 지정 PM 주차구역 58곳은 그대로 둡니다.',
    points: [
      ['운영 시간 분석 리포트', '구역별로 열 수 있는 시간과 견인이 반복되는 지점을 정리해 드립니다.'],
      ['모든 운영사에 같은 기준', '운영사마다 다른 규칙 대신 중립적인 판정을 공통 기준으로 씁니다.'],
    ],
  },
};

const FAQS = [
  ['이용자가 사진을 귀찮아하지 않을까요?', '대부분의 반납은 지금과 똑같습니다. 견인 위험 구역 안에서 반납할 때만 사진 한 장을 찍고, 근처 개방 칸으로 옮기면 사진 없이 바로 끝납니다. 한산한 시간에는 세울 수 있는 곳이 오히려 늘어납니다.'],
  ['운영사가 직접 만들면 되지 않나요?', '공공데이터를 쓰기 때문에 기술 자체는 따라 할 수 있습니다. 다만 구청은 운영사 한 곳의 기준보다, 모든 운영사에 같은 기준을 주는 중립적인 판정을 받아들이기 쉽습니다.'],
  ['효과가 없으면 어떻게 되나요?', '성과보수로 시작합니다. 견인이 실제로 줄어든 만큼만 나눠 받기 때문에, 효과가 없으면 운영사는 비용을 내지 않습니다.'],
  ['기존 주차구역은 어떻게 되나요?', '서울시 지정 PM 주차구역은 그대로 둡니다. 새 구역을 짓지 않고, 운영사 앱의 페널티 구역이 열리는 시간만 바꿉니다.'],
  ['보행량은 어떻게 판단하나요?', '지금은 가장 가까운 역의 시간대별 승하차를 보행량 대리지표로 씁니다. 실증 단계에서 현장 보행량을 직접 세어 기준을 조정합니다.'],
];

const STEPS = [
  ['01', '반납 위치 확인', '위험 구역이 아니면 지금과 똑같이 바로 반납'],
  ['02', '위험 구역이면 사진 한 장', '차도 위, 보도 중앙, 횡단보도, 점자블록을 막았는지 판독'],
  ['03', '문제가 있으면 몇 걸음만', '견인 전에 다시 세우도록 안내하거나 가까운 개방 칸으로'],
];

/* ------------------------------------------------------------------ */
/* 스크롤 모션: 상자가 아래에서 올라오며 자리 잡기                         */
/* ------------------------------------------------------------------ */

function useReveal(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    root.classList.add('reveal-ready'); // JS가 돌 때만 숨김 스타일 적용

    const items = root.querySelectorAll('.reveal');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-in'));
      return undefined;
    }

    // 내릴 때와 올릴 때 모두 재생:
    // 화면에 15% 이상 들어오면 올라오며 나타나고, 화면 밖으로 완전히 나가면 다시 숨겨 둔다.
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.15) {
            entry.target.classList.add('is-in');
          } else if (!entry.isIntersecting) {
            entry.target.classList.remove('is-in');
          }
        });
      },
      { threshold: [0, 0.15] },
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [rootRef]);
}

/* ------------------------------------------------------------------ */
/* 메뉴 클릭 시 부드럽게 스크롤해서 이동                                  */
/* ------------------------------------------------------------------ */

function useSmoothAnchors(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const onClick = (e) => {
      const link = e.target.closest('a[href^="#"]');
      if (!link || !root.contains(link)) return;
      const id = link.getAttribute('href').slice(1);
      const target = id ? document.getElementById(id) : null;
      if (!target) return;

      e.preventDefault();
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });

      // 주소창 #해시만 바꾸고 화면은 점프시키지 않는다
      try {
        window.history.replaceState(null, '', `#${id}`);
      } catch (err) {
        /* 일부 환경에서는 막혀 있을 수 있음 */
      }
    };

    root.addEventListener('click', onClick);
    return () => root.removeEventListener('click', onClick);
  }, [rootRef]);
}

/* ------------------------------------------------------------------ */
/* 공통 조각                                                            */
/* ------------------------------------------------------------------ */

function Logo({ small = false }) {
  return (
    <span className={`pm-logo${small ? ' pm-logo--small' : ''}`}>
      PM주차존<span className="pm-logo__dot" aria-hidden="true" />
    </span>
  );
}

function SectionHead({ title, desc, cta, align = 'center', light = false, delay = 0 }) {
  return (
    <div className={`pm-head pm-head--${align}${light ? ' pm-head--light' : ''} reveal`} data-delay={delay}>
      <h2 className="pm-h2">
        {title.map((line, i) => (
          <span key={line}>
            {line}
            {i < title.length - 1 && <br />}
          </span>
        ))}
      </h2>
      {desc && <p className="pm-head__desc">{desc}</p>}
      {cta}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 섹션                                                                 */
/* ------------------------------------------------------------------ */

function Header() {
  return (
    <header className="pm-header">
      <nav className="pm-nav pm-container" aria-label="주요 메뉴">
        <a href="#top" className="pm-nav__brand">
          <Logo />
        </a>
        <div className="pm-nav__links">
          <a href="#solution">솔루션</a>
          <a href="#demo">작동 방식</a>
          <a href="#who">도입 대상</a>
          <a href="#faq">FAQ</a>
          <a href="#contact" className="pm-btn pm-btn--ink pm-btn--sm">도입 문의</a>
        </div>
      </nav>
    </header>
  );
}

function Hero() {
  return (
    <section id="top" className="pm-hero">
      <div className="pm-hero__bg" aria-hidden="true">
        <div className="pm-hero__road" />
        <div className="pm-streak pm-streak--1" />
        <div className="pm-streak pm-streak--2" />
        <div className="pm-streak pm-streak--3" />
        <div className="pm-streak pm-streak--4" />
        <div className="pm-hero__fade" />
      </div>
      <div className="pm-hero__inner pm-container">
        <span className="pm-pill pm-intro">
          <span className="pm-pill__dot" />
          공유 킥보드 운영사를 위한 반납 구역 솔루션
        </span>
        <h1 className="pm-hero__title pm-intro pm-intro--2">
          사람의 흐름에 맞춰
          <br />
          열리고 닫히는 주차
        </h1>
        <p className="pm-hero__lead pm-intro pm-intro--3">
          한산할 땐 열고, 위험한 자리만 사진으로. 견인 기록과 보행 혼잡으로 페널티 구역을 시간마다 바꿔, 견인은 줄이고 이용자는 지킵니다.
        </p>
        <div className="pm-hero__ctas pm-intro pm-intro--3">
          <a href="#contact" className="pm-btn pm-btn--white">도입 상담 받기</a>
          <a href={DEMO_URL} className="pm-btn pm-btn--ghost">라이브 시연 보기</a>
        </div>
      </div>
    </section>
  );
}

/* --- 솔루션 카드 일러스트 --- */

function MapArt() {
  return (
    <svg className="pm-card__art" viewBox="0 0 300 440" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="pmZoneOrange" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FF7A45" stopOpacity="0.85" />
          <stop offset="60%" stopColor="#E5582B" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#E5582B" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="pmZoneGreen" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#3DF2B0" stopOpacity="0.8" />
          <stop offset="60%" stopColor="#1FC28B" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#1FC28B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pmRoute" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4C8DFF" />
          <stop offset="100%" stopColor="#3DF2B0" />
        </linearGradient>
        <filter id="pmGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <rect width="300" height="440" fill="#08101F" />
      <g fill="#0F1A33">
        <rect x="-10" y="-10" width="96" height="72" rx="6" />
        <rect x="98" y="-10" width="70" height="72" rx="6" />
        <rect x="180" y="-10" width="140" height="72" rx="6" />
        <rect x="-10" y="76" width="60" height="96" rx="6" />
        <rect x="62" y="76" width="106" height="44" rx="6" />
        <rect x="62" y="130" width="106" height="42" rx="6" />
        <rect x="180" y="76" width="54" height="96" rx="6" />
        <rect x="246" y="76" width="70" height="96" rx="6" />
        <rect x="-10" y="210" width="110" height="80" rx="6" />
        <rect x="112" y="210" width="62" height="80" rx="6" />
        <rect x="186" y="210" width="130" height="38" rx="6" />
        <rect x="186" y="258" width="130" height="32" rx="6" />
        <rect x="-10" y="302" width="70" height="150" rx="6" />
        <rect x="72" y="302" width="102" height="150" rx="6" />
        <rect x="186" y="302" width="130" height="150" rx="6" />
      </g>
      <rect x="-10" y="180" width="330" height="22" fill="#16233F" />
      <rect x="172" y="-10" width="10" height="460" fill="#141F38" />
      <path d="M-10 420 L320 120" stroke="#141F38" strokeWidth="9" />
      <circle cx="120" cy="150" r="70" fill="url(#pmZoneOrange)" />
      <circle cx="236" cy="300" r="62" fill="url(#pmZoneGreen)" />
      <path d="M120 150 C 150 190, 190 200, 210 240 S 232 290, 236 300" fill="none" stroke="url(#pmRoute)" strokeWidth="6" strokeLinecap="round" filter="url(#pmGlow)" opacity="0.9" />
      <path d="M120 150 C 150 190, 190 200, 210 240 S 232 290, 236 300" fill="none" stroke="url(#pmRoute)" strokeWidth="2.5" strokeLinecap="round" />
      <g stroke="#FFFFFF" strokeWidth="2">
        <circle cx="104" cy="138" r="7" fill="#E5582B" />
        <circle cx="132" cy="160" r="7" fill="#E5582B" />
        <circle cx="118" cy="122" r="7" fill="#E5582B" />
        <circle cx="226" cy="306" r="7" fill="#1FC28B" />
        <circle cx="248" cy="292" r="7" fill="#1FC28B" />
        <circle cx="60" cy="246" r="6" fill="#4C8DFF" />
        <circle cx="270" cy="60" r="6" fill="#4C8DFF" />
      </g>
    </svg>
  );
}

function ScooterIcon({ color = '#1C2330', deck = '#2F6BFF' }) {
  return (
    <g>
      <circle cx="14" cy="104" r="12" fill={color} />
      <circle cx="82" cy="104" r="12" fill={color} />
      <path d="M14 98 H74" stroke={deck} strokeWidth="9" strokeLinecap="round" />
      <path d="M74 98 L62 8" stroke={color} strokeWidth="6" strokeLinecap="round" />
      <path d="M48 6 H74" stroke={color} strokeWidth="6" strokeLinecap="round" />
    </g>
  );
}

function PhotoArt() {
  return (
    <div className="pm-photo-phone" aria-hidden="true">
      <div className="pm-photo-phone__screen">
        <svg className="pm-photo-phone__scene" viewBox="0 0 174 364" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="pmSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C7D2DE" />
              <stop offset="100%" stopColor="#E6EBF0" />
            </linearGradient>
          </defs>
          <rect width="174" height="364" fill="url(#pmSky)" />
          <rect x="0" y="0" width="174" height="110" fill="#B9C4D1" />
          <rect x="10" y="20" width="40" height="90" fill="#A8B4C3" />
          <rect x="58" y="40" width="30" height="70" fill="#9FACBC" />
          <rect x="120" y="10" width="54" height="100" fill="#AEB9C7" />
          <polygon points="0,110 174,110 174,364 0,364" fill="#D3D8DE" />
          <g stroke="#BFC6CF" strokeWidth="1.2">
            <line x1="87" y1="110" x2="-60" y2="364" />
            <line x1="87" y1="110" x2="20" y2="364" />
            <line x1="87" y1="110" x2="100" y2="364" />
            <line x1="87" y1="110" x2="180" y2="364" />
            <line x1="87" y1="110" x2="260" y2="364" />
            <line x1="0" y1="150" x2="174" y2="150" />
            <line x1="0" y1="200" x2="174" y2="200" />
            <line x1="0" y1="264" x2="174" y2="264" />
          </g>
          <polygon points="0,110 30,110 -10,364 -40,364" fill="#565F6B" />
          <polygon points="30,110 40,110 6,364 -10,364" fill="#EDEFF2" />
          <polygon points="118,110 128,110 200,364 176,364" fill="#F2C230" />
          <g transform="translate(46,170)">
            <ScooterIcon />
          </g>
          <rect x="36" y="160" width="104" height="134" rx="8" fill="none" stroke="#1FC28B" strokeWidth="2.5" strokeDasharray="14 8" />
        </svg>
        <span className="pm-photo-phone__tag">보도 가장자리 · 정상</span>
        <span className="pm-photo-phone__badge">견인 위험 구역 · 사진 확인</span>
        <div className="pm-photo-phone__sheet">
          <span className="pm-photo-phone__check">
            <svg width="14" height="14" viewBox="0 0 14 14">
              <path d="M2.5 7.5l3 3 6-7" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="pm-photo-phone__sheet-text">
            <strong>반납 완료</strong>
            <small>보행을 막지 않았어요</small>
          </span>
        </div>
      </div>
    </div>
  );
}

function MissionArt() {
  return (
    <div className="pm-mission" aria-hidden="true">
      <div className="pm-mission__card pm-mission__card--violet" />
      <div className="pm-mission__card pm-mission__card--mint" />
      <div className="pm-mission__main">
        <div className="pm-mission__text">
          <span className="pm-mission__eyebrow">이동 미션</span>
          <span className="pm-mission__title">
            역삼역 앞 기기 1대를
            <br />
            개방 칸으로 옮겨 주세요
          </span>
        </div>
        <span className="pm-mission__points">+1,500P</span>
        <svg className="pm-mission__figure" width="170" height="150" viewBox="0 0 170 150">
          <ellipse cx="96" cy="144" rx="70" ry="6" fill="#E8C752" />
          <circle cx="52" cy="128" r="12" fill="#2B2000" />
          <circle cx="140" cy="128" r="12" fill="#2B2000" />
          <path d="M52 122 H132" stroke="#2F6BFF" strokeWidth="8" strokeLinecap="round" />
          <path d="M132 122 L120 50" stroke="#2B2000" strokeWidth="6" strokeLinecap="round" />
          <circle cx="88" cy="22" r="11" fill="#2B2000" />
          <path d="M88 34 C 84 54, 86 72, 92 90 L 80 128 M92 90 L 104 126" fill="none" stroke="#2B2000" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M88 46 L 116 52" stroke="#2B2000" strokeWidth="7" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}

function ReportArt() {
  return (
    <div className="pm-report" aria-hidden="true">
      <div className="pm-report__bar">
        <span className="pm-report__icon" />
        <span className="pm-report__title">구역 운영 리포트</span>
        <span className="pm-report__chip is-active">평일</span>
        <span className="pm-report__chip">주말</span>
      </div>
      <div className="pm-report__body">
        <div className="pm-report__kpis">
          <div className="pm-report__kpi">
            <small>견인 다발 지점</small>
            <strong>역삼동 804</strong>
          </div>
          <div className="pm-report__kpi">
            <small>2025 견인</small>
            <strong>478건</strong>
          </div>
        </div>
        {HEAT_ROWS.map(([name, cells]) => (
          <div className="pm-heat__row" key={name}>
            <span className="pm-heat__name">{name}</span>
            <div className="pm-heat__cells">
              {cells.split('').map((v, i) => (
                // eslint-disable-next-line react/no-array-index-key
                <span key={i} className={`pm-heat__cell ${HEAT_CLASS[Number(v)]}`} />
              ))}
            </div>
          </div>
        ))}
        <div className="pm-heat__axis">
          {['06', '09', '12', '15', '18', '21', '24'].map((h) => (
            <span key={h}>{h}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

function SolutionCard({ variant, delay, title, desc, children, extras }) {
  return (
    <article className={`pm-card pm-card--${variant} reveal`} data-delay={delay}>
      {children}
      {extras}
      <div className="pm-card__caption">
        <h3>{title}</h3>
        <p>
          {desc.map((line, i) => (
            <span key={line}>
              {line}
              {i < desc.length - 1 && <br />}
            </span>
          ))}
        </p>
      </div>
    </article>
  );
}

function Solutions() {
  return (
    <section id="solution" className="pm-section pm-section--surface">
      <div className="pm-container pm-stack-center">
        <SectionHead
          title={['견인 데이터부터 반납 순간까지', '스마트한 PM 주차 솔루션']}
          desc="기존 주차구역은 그대로 두고, 운영사 앱에 필요한 판정과 안내를 하나의 엔진으로 제공합니다."
          cta={<a href={DEMO_URL} className="pm-btn pm-btn--ink pm-btn--sm pm-head__cta">솔루션 보기</a>}
        />
        <div className="pm-cards">
          <SolutionCard
            variant="map"
            delay={0}
            title="동적 페널티 구역"
            desc={['역 승하차로 혼잡을 판정해', '시간마다 유지·일부 개방·개방']}
            extras={
              <>
                <span className="pm-card__station" aria-hidden="true">
                  <span className="pm-card__line">2</span>역삼역
                </span>
                <span className="pm-card__glass" aria-hidden="true">08:00 · 페널티 유지</span>
              </>
            }
          >
            <MapArt />
          </SolutionCard>
          <SolutionCard variant="photo" delay={1} title="위험 구역 사진 판독" desc={['견인 위험 구역에서만', '사진 한 장으로 확인 (개발 중)']}>
            <PhotoArt />
          </SolutionCard>
          <SolutionCard variant="mission" delay={2} title="시민 이동 미션" desc={['위험 자리에 남은 기기를', '열린 칸으로 옮기면 포인트 지급']}>
            <MissionArt />
          </SolutionCard>
          <SolutionCard variant="report" delay={3} title="구역 운영 리포트" desc={['언제 열 수 있는지, 견인이', '어디서 반복되는지 한눈에']}>
            <ReportArt />
          </SolutionCard>
        </div>
      </div>
    </section>
  );
}

function StatIcon({ type }) {
  const common = { fill: 'none', stroke: '#FFFFFF', strokeWidth: 1.8, strokeLinecap: 'round' };
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
      {type === 'pin' && (
        <>
          <path d="M15 27s-9-8-9-15a9 9 0 0118 0c0 7-9 15-9 15z" {...common} />
          <circle cx="15" cy="12" r="3.5" {...common} />
        </>
      )}
      {type === 'bars' && <path d="M4 24h22M8 24V14M14 24V8M20 24V16" {...common} />}
      {type === 'camera' && (
        <>
          <rect x="4" y="8" width="22" height="15" rx="3" {...common} />
          <circle cx="15" cy="15.5" r="3" {...common} />
        </>
      )}
      {type === 'clock' && (
        <>
          <circle cx="15" cy="15" r="11" {...common} />
          <path d="M15 9v6l4 3" {...common} />
        </>
      )}
    </svg>
  );
}

const STATS = [
  ['pin', '강남구 킥보드 견인', '서울 1위'],
  ['bars', '2025년 강남구 견인', '13,308건'],
  ['camera', '견인 1건 운영사 부담', '4만 원+'],
  ['clock', '역삼역 출근 피크 vs 낮', '3.1배'],
];

function StatsBand() {
  return (
    <section className="pm-stats">
      <div className="pm-container pm-stats__inner">
        <SectionHead
          align="left"
          light
          title={['견인이 가장 많은 곳에서', '먼저 시작합니다']}
          desc="강남구 역삼역·삼성중앙역 주변을 첫 시범 지구로, 서울시 공공데이터로 판정합니다."
        />
        <div className="pm-stats__grid">
          {STATS.map(([icon, label, value], i) => (
            <div className="pm-stat reveal" data-delay={i} key={label}>
              <StatIcon type={icon} />
              <span className="pm-stat__label">{label}</span>
              <span className="pm-stat__value">{value}</span>
            </div>
          ))}
        </div>
        <span className="pm-stats__source">
          서울시 전동킥보드 견인 현황(2025) · 지하철 시간대별 승하차(2026.10) · 견인료 아시아경제(2024.11.25)
        </span>
      </div>
    </section>
  );
}

function LiveDemo() {
  const [hour, setHour] = useState('08');

  return (
    <section id="demo" className="pm-section">
      <div className="pm-container pm-stack-center">
        <SectionHead
          title={['같은 자리, 시간이 바뀌면', '판정도 바뀝니다']}
          desc="시간을 눌러 역 앞 페널티 구역이 어떻게 바뀌는지 확인해 보세요."
        />
        <div className="pm-console reveal" data-delay={1}>
          <div className="pm-console__bar">
            <span className="pm-console__dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span>운영사 관제 · 강남구 시범 지구 · 평일 판정 예시</span>
          </div>
          <div className="pm-console__body">
            <div className="pm-console__map">
              <div className="pm-console__grid" aria-hidden="true" />
              <div className="pm-console__road pm-console__road--h" aria-hidden="true" />
              <span className="pm-console__road-name" aria-hidden="true">테헤란로</span>
              <div className="pm-console__road pm-console__road--v1" aria-hidden="true" />
              <div className="pm-console__road pm-console__road--v2" aria-hidden="true" />
              <span className="pm-console__station pm-console__station--yeoksam">역삼역</span>
              <span className="pm-console__station pm-console__station--samsung">삼성중앙역</span>
              {ZONES.map((z, i) => {
                const state = PLAN[hour][i][0];
                return (
                  <div key={z.id} className={`pm-zone pm-zone--${z.id} is-${state}`}>
                    <span>{z.short}</span>
                    <span>{STATES[state].label}</span>
                  </div>
                );
              })}
              <span className="pm-console__parking">P 지정 주차구역 · 유지</span>
              <span className="pm-console__note">위치는 개략도입니다</span>
            </div>

            <div className="pm-console__panel">
              <div className="pm-segment" role="group" aria-label="시간 선택">
                {Object.keys(PLAN).map((h) => (
                  <button
                    key={h}
                    type="button"
                    className={`pm-segment__btn${h === hour ? ' is-active' : ''}`}
                    aria-pressed={h === hour}
                    onClick={() => setHour(h)}
                  >
                    {h}:00
                  </button>
                ))}
              </div>
              <span className="pm-console__caption" aria-live="polite">{CAPTIONS[hour]}</span>

              {ZONES.map((z, i) => {
                const [state, note] = PLAN[hour][i];
                const { label, open } = STATES[state];
                return (
                  <div className="pm-zone-row" key={z.id}>
                    <div className="pm-zone-row__head">
                      <span className="pm-zone-row__name">{z.name}</span>
                      <span className={`pm-chip is-${state}`}>{label}</span>
                    </div>
                    <div className="pm-slots" aria-hidden="true">
                      {[0, 1, 2, 3, 4, 5].map((k) => (
                        <span key={k} className={`pm-slot ${k < open ? 'is-open' : `is-${state}`}`} />
                      ))}
                    </div>
                    <span className="pm-zone-row__note">{note}</span>
                  </div>
                );
              })}

              <div className="pm-legend">
                <span><i className="is-keep" />페널티 유지</span>
                <span><i className="is-part" />일부 개방</span>
                <span><i className="is-open" />개방</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ReturnFlow() {
  return (
    <section className="pm-section pm-section--surface">
      <div className="pm-container pm-stack-center">
        <SectionHead
          title={['이용자는 평소처럼,', '위험한 자리에서만 한 번 더']}
          desc="이미 쓰는 운영사 앱 안에서 동작합니다. 새로 깔 앱도, 새로 배울 것도 없습니다."
        />
        <div className="pm-flow">
          <div className="pm-flow__visual reveal" aria-hidden="true">
            <div className="pm-flow__phone">
              <div className="pm-flow__screen">
                <div className="pm-flow__screen-head">
                  <span>반납하기</span>
                  <strong>
                    이 자리에 세우려면
                    <br />
                    사진 한 장이 필요해요
                  </strong>
                </div>
                <div className="pm-flow__sheet">
                  <div className="pm-flow__minimap">
                    <div className="pm-flow__minimap-road" />
                    <div className="pm-flow__minimap-keep" />
                    <div className="pm-flow__minimap-open" />
                  </div>
                  <span className="pm-flow__hint">개방 칸까지 약 1분이면 사진 없이 반납돼요</span>
                  <span className="pm-flow__btn pm-flow__btn--primary">사진 찍고 반납하기</span>
                  <span className="pm-flow__btn">개방 칸으로 안내받기</span>
                </div>
              </div>
            </div>
            <svg className="pm-flow__scooter" width="230" height="260" viewBox="0 0 230 260">
              <ellipse cx="120" cy="246" rx="100" ry="10" fill="#DCE3EE" />
              <circle cx="40" cy="222" r="22" fill="#0B1220" />
              <circle cx="40" cy="222" r="9" fill="#5B6475" />
              <circle cx="196" cy="222" r="22" fill="#0B1220" />
              <circle cx="196" cy="222" r="9" fill="#5B6475" />
              <path d="M40 210 H176" stroke="#1F6BFF" strokeWidth="14" strokeLinecap="round" />
              <path d="M176 210 L150 40" stroke="#0B1220" strokeWidth="10" strokeLinecap="round" />
              <path d="M126 34 H176" stroke="#0B1220" strokeWidth="10" strokeLinecap="round" />
              <rect x="60" y="196" width="40" height="8" rx="4" fill="#48D16E" />
            </svg>
          </div>
          <ol className="pm-steps">
            {STEPS.map(([num, title, desc], i) => (
              <li className="pm-step reveal" data-delay={i} key={num}>
                <span className="pm-step__num">{num}</span>
                <span className="pm-step__text">
                  <strong>{title}</strong>
                  <span>{desc}</span>
                </span>
              </li>
            ))}
            <li className="pm-steps__note reveal" data-delay={3}>
              사진 판독은 개발 중이며, 보호구역은 사진 대신 위치로 판정합니다.
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}

function Audience() {
  const [tab, setTab] = useState('op');
  const data = AUDIENCES[tab];

  return (
    <section id="who" className="pm-section">
      <div className="pm-container pm-stack-center">
        <div className="pm-head pm-head--center reveal">
          <h2 className="pm-h2">누가 쓰든, 같은 기준으로</h2>
          <div className="pm-tabs" role="tablist" aria-label="도입 대상 선택">
            {Object.entries(AUDIENCES).map(([key, a]) => (
              <button
                key={key}
                type="button"
                role="tab"
                id={`tab-${key}`}
                aria-selected={tab === key}
                aria-controls="audience-panel"
                className={`pm-tabs__btn${tab === key ? ' is-active' : ''}`}
                onClick={() => setTab(key)}
              >
                {a.tab}
              </button>
            ))}
          </div>
        </div>
        <div id="audience-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="pm-audience reveal" data-delay={1}>
          <div className={`pm-audience__hero pm-audience__hero--${data.variant}`}>
            <span className="pm-audience__eyebrow">{data.eyebrow}</span>
            <span className="pm-audience__headline">
              {data.headline[0]}
              <br />
              {data.headline[1]}
            </span>
            <span className="pm-audience__lead">{data.lead}</span>
          </div>
          {data.points.map(([title, desc]) => (
            <div className="pm-audience__point" key={title}>
              <strong>{title}</strong>
              <span>{desc}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq() {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <section id="faq" className="pm-section pm-section--surface">
      <div className="pm-container pm-container--narrow pm-faq">
        <h2 className="pm-h2 pm-faq__title reveal">자주 묻는 질문</h2>
        <div className="pm-faq__list reveal" data-delay={1}>
          {FAQS.map(([q, a], i) => {
            const open = i === openIdx;
            return (
              <div className="pm-faq__item" key={q}>
                <button
                  type="button"
                  className="pm-faq__q"
                  aria-expanded={open}
                  aria-controls={`faq-a-${i}`}
                  onClick={() => setOpenIdx(open ? -1 : i)}
                >
                  <span>
                    <span className="pm-faq__mark">Q</span>
                    {q}
                  </span>
                  <span className={`pm-faq__icon${open ? ' is-open' : ''}`} aria-hidden="true">+</span>
                </button>
                {open && (
                  <p className="pm-faq__a" id={`faq-a-${i}`}>
                    {a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Contact() {
  const [email, setEmail] = useState('');

  const onSubmit = (e) => {
    e.preventDefault();
    // TODO: 문의 전송 연결 (지금은 UI만)
  };

  return (
    <section id="contact" className="pm-contact">
      <div className="pm-streak pm-streak--cta" aria-hidden="true" />
      <div className="pm-container pm-contact__inner">
        <h2 className="pm-h2 pm-contact__title reveal">
          우리 지역 페널티 구역,
          <br />
          언제 열 수 있는지 확인해 보세요
        </h2>
        <p className="pm-contact__lead reveal" data-delay={1}>
          운영사 한 곳, 자치구 한 곳과 함께하는 첫 실증을 준비하고 있습니다.
        </p>
        <form className="pm-contact__form reveal" data-delay={2} onSubmit={onSubmit}>
          <label htmlFor="cta-email">업무용 이메일</label>
          <div className="pm-contact__row">
            <input
              id="cta-email"
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button type="submit" className="pm-btn pm-btn--white">문의 보내기</button>
          </div>
          <span className="pm-contact__alt">또는 {CONTACT_EMAIL}</span>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="pm-footer">
      <div className="pm-container pm-footer__top">
        <div className="pm-footer__brand">
          <Logo small />
          <span>
            사람의 흐름에 맞춘 킥보드 주차
            <br />
            2026 글로컬 미래도시 혁신 프로그램 참가 프로젝트
          </span>
        </div>
        <div className="pm-footer__cols">
          <div className="pm-footer__col">
            <strong>서비스</strong>
            <a href="#solution">솔루션</a>
            <a href="#demo">작동 방식</a>
            <a href={DEMO_URL}>라이브 시연</a>
          </div>
          <div className="pm-footer__col">
            <strong>도입</strong>
            <a href="#who">운영사 · 자치구</a>
            <a href="#faq">FAQ</a>
            <a href="#contact">문의</a>
          </div>
        </div>
      </div>
      <div className="pm-container pm-footer__legal">
        데이터: 서울시 전동킥보드 견인 현황(2025), 지하철 역별 시간대별 승하차(2026.10), 서울시 지정 PM 주차구역, 견인료 아시아경제(2024.11.25). 사진 판독·잠금 해제·포인트는 시연용 모의 동작입니다.
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ */
/* 페이지                                                               */
/* ------------------------------------------------------------------ */

export default function Landing() {
  const rootRef = useRef(null);
  useReveal(rootRef);
  useSmoothAnchors(rootRef);

  return (
    <div ref={rootRef} className="pm-landing">
      <Header />
      <main>
        <Hero />
        <Solutions />
        <StatsBand />
        <LiveDemo />
        <ReturnFlow />
        <Audience />
        <Faq />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}
