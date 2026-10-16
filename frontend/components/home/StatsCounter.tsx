'use client';

import { useEffect, useState } from 'react';
import CountUp from 'react-countup';
import { useInView } from 'react-intersection-observer';
import { fetchStats, StatItem } from '@/lib/api';
import { getStatIcon } from '@/lib/statIcons';

const COLORS = ['#169645', '#F4B41A', '#169645', '#F4B41A'];

export function StatsCounter() {
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.3 });
  const [stats, setStats] = useState<StatItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchStats()
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch((err) => console.error('Gagal memuat statistik:', err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Tidak ada angka cadangan: kalau admin belum mengisi data, section tidak ditampilkan.
  if (!loading && stats.length === 0) return null;

  return (
    <section
      ref={ref}
      // -mt-16 : section naik 64px menimpa hero
      // gradient: 4rem pertama transparan (area di atas hero), sisanya off-white = sama dengan profile
      className="relative z-20 -mt-16 pb-0"
      style={{
        background:
          'linear-gradient(to bottom, transparent 0, transparent 4rem, var(--color-off-white) 4rem)',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {loading
            ? // Skeleton: menjaga tata letak sebelum data dari API tiba
              [...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className="animate-pulse bg-white rounded-2xl p-6 text-center shadow-xl border border-gray-100"
                >
                  <div className="w-14 h-14 rounded-2xl bg-gray-200 mx-auto mb-4" />
                  <div className="h-8 bg-gray-200 rounded w-2/3 mx-auto mb-2" />
                  <div className="h-4 bg-gray-200 rounded w-1/2 mx-auto" />
                </div>
              ))
            : stats.map((stat, i) => {
                const Icon = getStatIcon(stat.icon);
                const color = COLORS[i % COLORS.length];
                const suffix = stat.suffix ?? '';

                return (
                  <div
                    key={stat.id}
                    className="group relative bg-white rounded-2xl p-6 text-center shadow-xl border border-gray-100 card-hover overflow-hidden transition-all duration-300"
                  >
                    {/* Background blob */}
                    <div
                      className="absolute inset-0 opacity-0 group-hover:opacity-5 transition-opacity duration-300 rounded-2xl pointer-events-none"
                      style={{ background: color }}
                    />

                    {/* Icon */}
                    <div
                      className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 transition-transform duration-300 group-hover:scale-110"
                      style={{ background: `${color}15` }}
                    >
                      <Icon size={24} style={{ color }} />
                    </div>

                    {/* Number */}
                    <div className="text-3xl sm:text-4xl font-extrabold mb-1 font-mono" style={{ color }}>
                      {inView ? (
                        <CountUp
                          start={0}
                          end={stat.value}
                          duration={2.5}
                          separator="."
                          suffix={suffix}
                          useEasing
                        />
                      ) : (
                        <span>
                          0{suffix}
                        </span>
                      )}
                    </div>

                    {/* Label */}
                    <p className="text-gray-600 font-semibold text-sm">{stat.label}</p>

                    {/* Bottom accent line */}
                    <div
                      className="absolute bottom-0 left-0 right-0 h-1 rounded-b-2xl transition-all duration-300 opacity-0 group-hover:opacity-100"
                      style={{ background: color }}
                    />
                  </div>
                );
              })}
        </div>
      </div>
    </section>
  );
}
