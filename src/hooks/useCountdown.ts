"use client";

import { useEffect, useState } from "react";

export interface CountdownState {
  ready: boolean;
  isDeparted: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const INITIAL_STATE: CountdownState = {
  ready: false,
  isDeparted: false,
  days: 0,
  hours: 0,
  minutes: 0,
  seconds: 0,
};

function computeCountdown(targetTimestamp: number): CountdownState {
  const diff = targetTimestamp - Date.now();
  if (diff <= 0) {
    return {
      ready: true,
      isDeparted: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  }

  return {
    ready: true,
    isDeparted: false,
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export function useCountdown(targetIsoDate: string): CountdownState {
  const [state, setState] = useState<CountdownState>(INITIAL_STATE);

  useEffect(() => {
    const targetTimestamp = new Date(targetIsoDate).getTime();
    if (Number.isNaN(targetTimestamp)) {
      return;
    }

    const update = () => {
      setState(computeCountdown(targetTimestamp));
    };

    const initialTimer = window.setTimeout(update, 0);
    const interval = window.setInterval(update, 1000);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [targetIsoDate]);

  return state;
}
