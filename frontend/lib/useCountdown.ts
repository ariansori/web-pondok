'use client';

import { useEffect, useState } from 'react';

export interface TimeLeft {
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
}

const ZERO: TimeLeft = { days: 0, hours: 0, minutes: 0, seconds: 0 };

/** Hitung mundur ke `target`. `expired` bernilai true setelah target terlewati. */
export function useCountdown(target: Date) {
    const [timeLeft, setTimeLeft] = useState<TimeLeft>(ZERO);
    const [expired, setExpired] = useState(false);

    useEffect(() => {
        const tick = () => {
            const diff = target.getTime() - Date.now();
            if (diff <= 0) {
                setExpired(true);
                setTimeLeft(ZERO);
                return;
            }
            setExpired(false);
            setTimeLeft({
                days: Math.floor(diff / 86400000),
                hours: Math.floor((diff % 86400000) / 3600000),
                minutes: Math.floor((diff % 3600000) / 60000),
                seconds: Math.floor((diff % 60000) / 1000),
            });
        };
        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
    }, [target]);

    return { timeLeft, expired };
}